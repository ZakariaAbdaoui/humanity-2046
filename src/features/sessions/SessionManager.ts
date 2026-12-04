import { createDiscoveryService, type DiscoveryService } from '../../core/p2p/DiscoveryService'
import { p2pDebug } from '../../core/p2p/debugLog'
import { buildPeerOptions, peerManager } from '../../core/p2p/PeerManager'
import { RoomBeacon, type RosterEntry } from '../../core/p2p/RoomBeacon'
import { loadOrCreateIdentity } from '../../core/persistence/identity'
import { requestPersistentStorage } from '../../core/persistence/LocalDatabase'
import { sessionRepository } from '../../core/persistence/SessionRepository'
import { syncEngine } from '../../core/sync/SyncEngine'
import type {
  ConnectionStatus,
  CreateSessionInput,
  DiscoveredPeer,
  SessionRecord,
  SessionStatus,
} from '../../types/session'
import { createEnvelope } from '../../types/protocol'
import { randomId, sessionIdFromBytes, uuid } from '../../utils/id'
import type * as Y from 'yjs'

export type SessionHandle = {
  sessionId: string
  roomName: string
  inviteUrl: string
  accessSecret?: string
}

/**
 * Presence is per tab, not per user: two tabs (or windows) of the same browser
 * share the IndexedDB identity, and deduping by userId made them invisible to
 * each other. A fresh id per page load also lets stale entries from a reload
 * simply expire.
 */
const TAB_INSTANCE = randomId(6)

export class SessionManager {
  private discovery: DiscoveryService = createDiscoveryService()
  private beacon = new RoomBeacon(
    () => buildPeerOptions(),
    (id) => peerManager.connectRaw(id),
  )
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private current: SessionHandle | null = null
  private status: SessionStatus = 'idle'
  private userId: string | null = null
  private joinInFlight: Promise<SessionHandle> | null = null

  getSessionStatus(): SessionStatus {
    return this.status
  }

  getCurrent(): SessionHandle | null {
    return this.current
  }

  subscribeConnection(handler: (s: ConnectionStatus) => void): () => void {
    return peerManager.subscribeToConnectionStatus(handler)
  }

  async createSession(input: CreateSessionInput): Promise<SessionHandle> {
    void requestPersistentStorage()
    const identity = await loadOrCreateIdentity(input.displayName)
    this.userId = identity.userId
    const sessionId = sessionIdFromBytes()
    const accessSecret = input.accessSecret || undefined

    this.status = 'connecting'
    const peerId = await peerManager.initialize()
    peerManager.bindSession(sessionId, identity.userId)

    await syncEngine.initializeDocument(sessionId, peerManager, identity.userId)
    syncEngine.applyLocalOperation((doc) => {
      const meta = doc.getMap('meta')
      meta.set('sessionId', sessionId)
      meta.set('roomName', input.roomName)
      meta.set('createdAt', Date.now())
      meta.set('createdBy', identity.userId)
      if (accessSecret) meta.set('accessSecret', accessSecret)
    })

    const record: SessionRecord = {
      sessionId,
      roomName: input.roomName,
      accessSecret,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastPeerCount: 1,
    }
    await sessionRepository.saveSession(record)

    this.status = 'discovering'
    await this.announcePresence(sessionId, peerId, identity)
    this.startHeartbeat(sessionId, peerId, identity)

    const handle: SessionHandle = {
      sessionId,
      roomName: input.roomName,
      accessSecret,
      inviteUrl: this.buildInviteUrl(sessionId, accessSecret),
    }
    this.current = handle
    this.status = 'waiting_for_peer'
    return handle
  }

  async joinSession(sessionId: string, secret?: string, displayName?: string): Promise<SessionHandle> {
    if (this.current?.sessionId === sessionId) {
      p2pDebug('info', 'SessionManager', 'Already in session — refresh mesh only', { sessionId })
      await this.refreshMesh()
      return this.current
    }
    if (this.joinInFlight) {
      p2pDebug('warn', 'SessionManager', 'joinSession already in flight — reusing promise')
      return this.joinInFlight
    }

    this.joinInFlight = this.doJoinSession(sessionId, secret, displayName).finally(() => {
      this.joinInFlight = null
    })
    return this.joinInFlight
  }

  private async doJoinSession(
    sessionId: string,
    secret?: string,
    displayName?: string,
  ): Promise<SessionHandle> {
    void requestPersistentStorage()
    const identity = await loadOrCreateIdentity(displayName)
    this.userId = identity.userId
    this.status = 'restoring_local'

    const existing = await sessionRepository.loadSession(sessionId)
    this.status = 'connecting'
    const peerId = await peerManager.initialize()
    peerManager.bindSession(sessionId, identity.userId)

    await syncEngine.initializeDocument(sessionId, peerManager, identity.userId)

    if (secret) {
      const meta = syncEngine.getDoc()?.getMap('meta')
      const expected = meta?.get('accessSecret')
      if (typeof expected === 'string' && expected.length > 0 && expected !== secret) {
        throw new Error('Invalid room secret')
      }
    }

    this.status = 'discovering'
    await this.announcePresence(sessionId, peerId, identity)
    this.startHeartbeat(sessionId, peerId, identity)

    // Newcomer dials everyone it knows about (openshare-style).
    const peers = await this.discoverSessionPeers(sessionId)
    await this.connectAndSync(peers, true)

    const roomName =
      existing?.roomName ||
      String(syncEngine.getDoc()?.getMap('meta').get('roomName') ?? 'Shared museum session')

    const record: SessionRecord = {
      sessionId,
      roomName,
      accessSecret: secret ?? existing?.accessSecret,
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      lastPeerCount: peerManager.getConnectedPeers().length + 1,
    }
    await sessionRepository.saveSession(record)

    const handle: SessionHandle = {
      sessionId,
      roomName,
      accessSecret: record.accessSecret,
      inviteUrl: this.buildInviteUrl(sessionId, record.accessSecret),
    }
    this.current = handle
    this.status =
      peerManager.getConnectedPeers().length > 0 ? 'fully_synchronized' : 'waiting_for_peer'
    return handle
  }

  async restoreSession(sessionId: string): Promise<SessionHandle> {
    const record = await sessionRepository.loadSession(sessionId)
    if (!record) throw new Error('No local session replica found')
    return this.joinSession(sessionId, record.accessSecret)
  }

  private presenceId(): string {
    return `${this.userId ?? 'anon'}:${TAB_INSTANCE}`
  }

  /**
   * Register presence on both rendezvous paths:
   * 1. Room beacon over PeerJS signaling (works with zero backend; primary).
   * 2. Optional HTTP discovery (local Express / Vercel /api) — best effort only,
   *    because Vercel serverless instances do not share memory.
   */
  private async announcePresence(
    sessionId: string,
    peerId: string,
    identity: { userId: string; displayName: string },
  ) {
    const self: RosterEntry = {
      peerId,
      presenceId: this.presenceId(),
      displayName: identity.displayName,
    }
    const beaconReady = this.beacon.start(sessionId, self, (peers, reason) => {
      if (reason === 'welcome' || reason === 'roster') {
        const connected = new Set(peerManager.getConnectedPeers())
        const missing = peers.map((p) => p.peerId).filter((id) => !connected.has(id))
        // Members learning of others via the beacon dial them; the glare rule
        // keeps exactly one connection per pair.
        if (missing.length) void this.dialAndSync(missing, reason === 'welcome')
      }
    })
    await Promise.allSettled([beaconReady, this.httpAnnounce(sessionId, peerId, identity)])
  }

  private async httpAnnounce(
    sessionId: string,
    peerId: string,
    identity: { userId: string; displayName: string },
  ) {
    try {
      await this.discovery.announce({
        sessionId,
        peerId,
        userId: this.presenceId(),
        displayName: identity.displayName,
      })
    } catch (err) {
      p2pDebug('warn', 'SessionManager', 'HTTP discovery unavailable — relying on room beacon', String(err))
    }
  }

  private async dialAndSync(peerIds: string[], force: boolean) {
    await peerManager.connectMesh(peerIds, force)
    for (const id of peerManager.getConnectedPeers()) syncEngine.synchronizePeer(id)
    this.status =
      peerManager.getConnectedPeers().length > 0 ? 'fully_synchronized' : 'waiting_for_peer'
  }

  async discoverSessionPeers(sessionId: string): Promise<DiscoveredPeer[]> {
    let httpPeers: DiscoveredPeer[] = []
    try {
      httpPeers = await this.discovery.getPeers(sessionId)
    } catch (err) {
      p2pDebug('warn', 'SessionManager', 'HTTP discovery getPeers failed', String(err))
    }
    const now = Date.now()
    const beaconPeers: DiscoveredPeer[] = this.beacon.getRoster().map((p) => ({
      peerId: p.peerId,
      userId: p.presenceId,
      displayName: p.displayName,
      lastSeen: now,
    }))

    const myId = peerManager.getPeerId()
    const me = this.presenceId()
    // Keep only the freshest peerId per tab presence (drops stale reconnect leftovers).
    const newest = new Map<string, DiscoveredPeer>()
    for (const p of [...httpPeers, ...beaconPeers]) {
      if (p.peerId === myId || p.userId === me) continue
      const prev = newest.get(p.userId)
      if (!prev || p.lastSeen > prev.lastSeen) newest.set(p.userId, p)
    }
    const filtered = [...newest.values()]
    p2pDebug('info', 'SessionManager', 'Discovered peers', {
      http: httpPeers.length,
      beacon: beaconPeers.length,
      filtered,
      myId,
    })
    return filtered
  }

  private async connectAndSync(peers: DiscoveredPeer[], force = false) {
    this.status = 'synchronizing'
    p2pDebug('info', 'SessionManager', 'connectAndSync start', {
      targets: peers.map((p) => p.peerId),
      force,
    })
    await peerManager.connectMesh(
      peers.map((p) => p.peerId),
      force,
    )
    // Give ICE a moment, then exit as soon as one link is up.
    for (let i = 0; i < 8 && peers.length && peerManager.getConnectedPeers().length === 0; i++) {
      await new Promise((r) => setTimeout(r, 500))
    }
    for (const peerId of peerManager.getConnectedPeers()) {
      syncEngine.synchronizePeer(peerId)
      p2pDebug('ok', 'SessionManager', `Yjs sync requested with ${peerId}`)
    }
    this.broadcastPeerList()
    p2pDebug('info', 'SessionManager', 'connectAndSync done', peerManager.getDebugSnapshot())
  }

  private broadcastPeerList() {
    const sessionId = this.current?.sessionId
    const peerId = peerManager.getPeerId()
    if (!sessionId || !peerId || !this.userId) return
    const env = createEnvelope({
      sessionId,
      senderId: this.userId,
      senderPeerId: peerId,
      type: 'PEER_LIST',
      payload: { peerIds: [peerId, ...peerManager.getConnectedPeers()] },
    })
    peerManager.broadcast(env)
  }

  async leaveSession(): Promise<void> {
    const sessionId = this.current?.sessionId
    const peerId = peerManager.getPeerId()
    this.stopHeartbeat()
    this.beacon.stop()
    if (sessionId && peerId) {
      try {
        await this.discovery.leave(sessionId, peerId)
      } catch {
        /* ignore */
      }
    }
    await syncEngine.destroy()
    await peerManager.disconnect()
    this.current = null
    this.status = 'idle'
  }

  /** Best-effort synchronous teardown for pagehide (no awaits possible). */
  releaseOnUnload(): void {
    if (!this.current) return
    this.stopHeartbeat()
    this.beacon.stop()
    void peerManager.disconnect()
  }

  /** Refresh mesh from discovery (call on visibility / reconnect). */
  async refreshMesh(): Promise<void> {
    if (!this.current) return
    const peers = await this.discoverSessionPeers(this.current.sessionId)
    await this.connectAndSync(peers, true)
    this.status =
      peerManager.getConnectedPeers().length > 0 ? 'fully_synchronized' : 'waiting_for_peer'
  }

  private startHeartbeat(
    sessionId: string,
    peerId: string,
    identity: { userId: string; displayName: string },
  ) {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      void this.httpAnnounce(sessionId, peerId, identity)
        .then(async () => {
          const peers = await this.discoverSessionPeers(sessionId)
          const connected = new Set(peerManager.getConnectedPeers())
          const missing = peers.map((p) => p.peerId).filter((id) => !connected.has(id))
          if (missing.length) {
            p2pDebug('info', 'SessionManager', 'Heartbeat connecting missing peers', missing)
            await peerManager.connectMesh(missing, true)
            await new Promise((r) => setTimeout(r, 1500))
            for (const id of peerManager.getConnectedPeers()) {
              syncEngine.synchronizePeer(id)
            }
          }
          this.status =
            peerManager.getConnectedPeers().length > 0 ? 'fully_synchronized' : 'waiting_for_peer'
        })
        .catch((err) => {
          this.status = 'reconnecting'
          p2pDebug('error', 'SessionManager', 'Heartbeat/discovery failed', String(err))
        })
    }, 5000)
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer)
    this.heartbeatTimer = null
  }

  private buildInviteUrl(sessionId: string, secret?: string): string {
    const url = new URL(window.location.href)
    url.pathname = '/session/join'
    url.searchParams.set('room', sessionId)
    if (secret) url.searchParams.set('secret', secret)
    return url.toString()
  }

  /** Helper used by chat / contributions */
  appendChat(text: string, senderName: string, senderId: string) {
    const peers = peerManager.getConnectedPeers()
    p2pDebug('info', 'SessionManager', 'appendChat', {
      text: text.slice(0, 80),
      connectedPeers: peers,
    })
    if (peers.length === 0) {
      p2pDebug(
        'warn',
        'SessionManager',
        'Chat saved locally only — no DataConnection peers yet. Use Refresh peers / wait for mesh.',
      )
    }
    syncEngine.applyLocalOperation((doc) => {
      const chat = doc.getArray('chat')
      chat.push([
        {
          id: uuid(),
          text,
          senderId,
          senderName,
          ts: Date.now(),
        },
      ])
    })
  }

  addExhibitContribution(input: {
    title: string
    year: number
    description: string
    authorId: string
    authorName: string
    image?: string
    imageAlt?: string
    category?: string
    classification?: 'historical' | 'speculative'
  }) {
    syncEngine.applyLocalOperation((doc) => {
      const exhibits = doc.getMap('exhibits')
      const id = `contrib_${uuid()}`
      const classification = input.classification ?? 'speculative'
      exhibits.set(id, {
        id,
        title: input.title,
        year: input.year,
        category: input.category ?? 'Collaborative contributions',
        shortDescription: input.description.slice(0, 160),
        detailedDescription: input.description,
        image: input.image ?? '/catalogue/ai-future.svg',
        imageAlt: input.imageAlt ?? input.title,
        classification,
        problemAddressed: 'Collective memory of possible futures',
        innovation: input.title,
        impact: 'Shared imagination within the session',
        sources:
          classification === 'speculative'
            ? [{ label: 'Collaborative contribution — speculative / not a historical claim' }]
            : [{ label: 'Collaborative historical note — verify independently' }],
        imageAttribution: `Shared by ${input.authorName}`,
        author: { id: input.authorId, name: input.authorName },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tags: ['lost-memory', 'collaborative', classification],
      })
      const discoveries = doc.getArray('discoveries')
      discoveries.push([{ exhibitId: id, by: input.authorId, ts: Date.now() }])
    })
  }

  observeDoc(cb: () => void): () => void {
    return syncEngine.subscribeToState(cb)
  }

  getChat(): Array<{ id: string; text: string; senderId: string; senderName: string; ts: number }> {
    const doc = syncEngine.getDoc()
    if (!doc) return []
    return doc.getArray('chat').toArray() as Array<{
      id: string
      text: string
      senderId: string
      senderName: string
      ts: number
    }>
  }

  getContribExhibits(): unknown[] {
    const doc = syncEngine.getDoc()
    if (!doc) return []
    return [...doc.getMap('exhibits').values()]
  }

  getYDoc(): Y.Doc | null {
    return syncEngine.getDoc()
  }
}

export const sessionManager = new SessionManager()

// Free the room beacon id and close links right away when the tab goes away,
// so remaining members detect it and one of them takes over the beacon.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => sessionManager.releaseOnUnload())
}
