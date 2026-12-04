import { Peer, type DataConnection, type PeerOptions } from 'peerjs'
import type { ConnectionStatus, SessionStatus } from '../../types/session'
import { createEnvelope, type Envelope } from '../../types/protocol'
import { shouldInitiateConnection } from '../../utils/id'
import { watchConnectionHealth } from './connectionWatchdog'
import { describeIceServers, getIceServers, hasTurn, loadIceServers } from './iceServers'
import { p2pDebug } from './debugLog'
import { decodeIncoming, encodeBinaryFrame, encodeJsonMessage } from './framing'
import { MessageRouter } from './MessageRouter'

export type PeerManagerOptions = {
  peerId?: string
  host?: string
  port?: number
  path?: string
  secure?: boolean
  debug?: number
}

type StatusListener = (status: ConnectionStatus) => void
type MessageListener = (fromPeerId: string, msg: ReturnType<typeof decodeIncoming>) => void

/**
 * Debug/demo switch: `?relay=1` in the URL or localStorage `h2046.forceRelay=1`
 * forces all traffic through TURN — proves the relay works without a 2nd network.
 */
export function forceRelay(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('relay') === '1') return true
    return localStorage.getItem('h2046.forceRelay') === '1'
  } catch {
    return false
  }
}

/**
 * PeerJS options shared by the mesh peer and the room beacon. ICE servers come
 * from iceServers.ts (STUN + optional TURN); call loadIceServers() first.
 */
export function buildPeerOptions(overrides: PeerManagerOptions = {}): PeerOptions {
  const envHost = import.meta.env.VITE_PEER_HOST as string | undefined
  const host = overrides.host ?? envHost
  return {
    debug: overrides.debug ?? 1,
    config: {
      iceServers: getIceServers(),
      ...(forceRelay() ? { iceTransportPolicy: 'relay' as RTCIceTransportPolicy } : {}),
    },
    ...(host
      ? {
          host,
          port: overrides.port ?? Number(import.meta.env.VITE_PEER_PORT || 9000),
          path: overrides.path ?? (import.meta.env.VITE_PEER_PATH || '/peerjs'),
          secure:
            overrides.secure ?? String(import.meta.env.VITE_PEER_SECURE || 'false') === 'true',
        }
      : {}),
  }
}

export class PeerManager {
  private peer: Peer | null = null
  private initGeneration = 0
  private connections = new Map<string, DataConnection>()
  /** In-flight handshakes (not open yet). Never kill these for duplicates. */
  private opening = new Map<string, DataConnection>()
  private router = new MessageRouter()
  private statusListeners = new Set<StatusListener>()
  private messageListeners = new Set<MessageListener>()
  private sessionId: string | null = null
  private userId: string | null = null
  private status: SessionStatus = 'idle'
  private lastError?: string
  private signalingOpen = false
  private failedAttempts = new Map<string, number>()

  getRouter(): MessageRouter {
    return this.router
  }

  async initialize(options: PeerManagerOptions = {}): Promise<string> {
    const generation = ++this.initGeneration

    if (this.peer) {
      p2pDebug('warn', 'PeerManager', 'Destroying previous Peer before re-init', {
        oldId: this.peer.id,
      })
      try {
        this.peer.destroy()
      } catch {
        /* ignore */
      }
      this.peer = null
    }
    this.connections.clear()
    this.opening.clear()
    this.setStatus('connecting')

    await loadIceServers()
    if (generation !== this.initGeneration) throw new Error('Superseded PeerJS init')
    const peerOptions = buildPeerOptions(options)

    p2pDebug('info', 'PeerManager', 'Initializing PeerJS', {
      host: peerOptions.host || '0.peerjs.com (cloud)',
      ice: describeIceServers(),
      generation,
    })

    const peer = options.peerId ? new Peer(options.peerId, peerOptions) : new Peer(peerOptions)
    this.peer = peer

    return await new Promise<string>((resolve, reject) => {
      const onOpen = (id: string) => {
        if (generation !== this.initGeneration) {
          p2pDebug('warn', 'PeerManager', 'Ignoring stale Peer open from superseded init', { id })
          try {
            peer.destroy()
          } catch {
            /* ignore */
          }
          return
        }
        this.signalingOpen = true
        this.setStatus('connected')
        p2pDebug('ok', 'PeerManager', `Signaling open — my peerId=${id}`)
        cleanup()
        resolve(id)
      }
      const onError = (err: Error) => {
        if (generation !== this.initGeneration) return
        this.lastError = err.message
        p2pDebug('error', 'PeerManager', `Peer error: ${err.message}`, err)
        if (!peer.open) {
          this.setStatus('sync_error')
          cleanup()
          reject(err)
        }
      }
      const cleanup = () => {
        peer.off('open', onOpen)
        peer.off('error', onError)
      }
      peer.on('open', onOpen)
      peer.on('error', onError)
      // After open, onError is removed by cleanup(); keep logging later errors
      // (e.g. peer-unavailable when dialing a beacon/peer that is gone).
      peer.on('error', (err: Error & { type?: string }) => {
        if (generation !== this.initGeneration || !peer.open) return
        p2pDebug('warn', 'PeerManager', `Peer error (after open): ${err.type ?? ''} ${err.message}`)
      })
      peer.on('connection', (conn) => {
        if (generation !== this.initGeneration) {
          conn.close()
          return
        }
        p2pDebug('info', 'PeerManager', `Incoming DataConnection from ${conn.peer}`)
        this.acceptConnection(conn)
      })
      peer.on('disconnected', () => {
        if (generation !== this.initGeneration) return
        this.signalingOpen = false
        this.setStatus('reconnecting')
        p2pDebug('warn', 'PeerManager', 'Signaling disconnected — attempting peer.reconnect()')
        try {
          peer.reconnect()
        } catch (err) {
          p2pDebug('error', 'PeerManager', 'reconnect() failed', err)
        }
      })
      peer.on('close', () => {
        if (generation !== this.initGeneration) return
        this.signalingOpen = false
        this.setStatus('offline')
        p2pDebug('warn', 'PeerManager', 'Peer closed')
      })
    })
  }

  bindSession(sessionId: string, userId: string) {
    this.sessionId = sessionId
    this.userId = userId
    p2pDebug('info', 'PeerManager', 'Bound session', { sessionId, userId })
  }

  getPeerId(): string | null {
    return this.peer?.id ?? null
  }

  /**
   * Open a plain DataConnection that is NOT part of the mesh (used for the room
   * beacon). Returns null when the mesh peer is not ready.
   */
  connectRaw(remoteId: string): DataConnection | null {
    if (!this.peer?.open) return null
    return this.peer.connect(remoteId, { reliable: true, metadata: { kind: 'beacon' } })
  }

  /**
   * By default only the lexicographically smaller peer dials. `force` lets a
   * newcomer dial everyone it learned about (openshare-style "joiner offers");
   * simultaneous dials are resolved by the glare rule in wireConnection.
   */
  async connect(remotePeerId: string, force = false): Promise<void> {
    if (!this.peer || !this.peer.id) throw new Error('Peer not initialized')
    if (remotePeerId === this.peer.id) return
    if (this.connections.get(remotePeerId)?.open) return
    if (this.opening.has(remotePeerId)) {
      p2pDebug('info', 'PeerManager', `Already handshaking with ${remotePeerId} — skip dial`)
      return
    }

    if (!force && !shouldInitiateConnection(this.peer.id, remotePeerId)) {
      p2pDebug(
        'info',
        'PeerManager',
        `Not dialing ${remotePeerId} (we wait; remote should dial). Listening for incoming…`,
      )
      return
    }

    await this.dial(remotePeerId)
  }

  private async dial(remotePeerId: string): Promise<void> {
    if (!this.peer) return
    if (this.opening.has(remotePeerId) || this.connections.get(remotePeerId)?.open) return

    p2pDebug('info', 'PeerManager', `Dialing DataConnection → ${remotePeerId}`)
    const conn = this.peer.connect(remotePeerId, { reliable: true })
    try {
      await this.wireConnection(conn, 'out')
      this.failedAttempts.delete(remotePeerId)
      p2pDebug('ok', 'PeerManager', `Connected to ${remotePeerId}`)
    } catch (err) {
      const n = (this.failedAttempts.get(remotePeerId) ?? 0) + 1
      this.failedAttempts.set(remotePeerId, n)
      p2pDebug('error', 'PeerManager', `Dial failed to ${remotePeerId} (attempt ${n})`, String(err))
      throw err
    }
  }

  async connectMesh(peerIds: string[], force = false): Promise<void> {
    const unique = [...new Set(peerIds.filter(Boolean))]
    if (unique.length === 0) return
    p2pDebug('info', 'PeerManager', 'Mesh connect targets', { unique, myId: this.peer?.id, force })
    await Promise.allSettled(unique.map((id) => this.connect(id, force)))
    this.emitStatus()
  }

  private acceptConnection(conn: DataConnection) {
    void this.wireConnection(conn, 'in')
      .then(() => p2pDebug('ok', 'PeerManager', `Accepted connection from ${conn.peer}`))
      .catch((err) =>
        p2pDebug('error', 'PeerManager', `Incoming connection failed from ${conn.peer}`, String(err)),
      )
  }

  private attachIceDebug(conn: DataConnection) {
    const pc = conn.peerConnection
    if (!pc) return
    const remoteId = conn.peer
    const logIce = () => {
      p2pDebug('info', 'ICE', `${remoteId} ice=${pc.iceConnectionState} gather=${pc.iceGatheringState} sig=${pc.signalingState}`)
    }
    pc.addEventListener('iceconnectionstatechange', logIce)
    pc.addEventListener('icegatheringstatechange', logIce)
    const localTypes = new Set<string>()
    const remoteTypes = new Set<string>()
    pc.addEventListener('icecandidate', (e) => {
      const t = e.candidate?.type
      if (t) localTypes.add(t)
    })
    pc.addEventListener('connectionstatechange', () => {
      p2pDebug('info', 'ICE', `${remoteId} connectionState=${pc.connectionState}`)
      if (pc.connectionState !== 'failed') return
      void pc.getStats().then((stats) => {
        stats.forEach((s) => {
          if (s.type === 'remote-candidate' && s.candidateType) remoteTypes.add(s.candidateType)
        })
        this.lastError = hasTurn()
          ? `ICE failed with ${remoteId} even with TURN — check TURN credentials/quotas`
          : `ICE failed with ${remoteId}: no TURN relay configured. Devices on different networks or behind symmetric NAT / Wi-Fi client isolation need TURN (see README: TURN setup).`
        p2pDebug('error', 'ICE', this.lastError, {
          local: [...localTypes],
          remote: [...remoteTypes],
          ice: describeIceServers(),
        })
        this.emitStatus()
      })
    })
    logIce()
  }

  private async wireConnection(conn: DataConnection, role: 'in' | 'out'): Promise<void> {
    const remoteId = conn.peer

    if (this.connections.get(remoteId)?.open) {
      p2pDebug('info', 'PeerManager', `Already open with ${remoteId} — closing ${role} duplicate`)
      conn.close()
      return
    }

    const existingOpening = this.opening.get(remoteId)
    if (existingOpening && existingOpening !== conn) {
      // Keep the preferred handshake; do NOT close both.
      const myId = this.peer?.id ?? ''
      const weShouldDial = shouldInitiateConnection(myId, remoteId)
      const preferThis = (weShouldDial && role === 'out') || (!weShouldDial && role === 'in')
      if (!preferThis) {
        p2pDebug(
          'info',
          'PeerManager',
          `Ignoring ${role} duplicate while handshake exists for ${remoteId}`,
        )
        conn.close()
        return
      }
      p2pDebug(
        'info',
        'PeerManager',
        `Replacing opening handshake for ${remoteId} with preferred ${role}`,
      )
      this.opening.delete(remoteId)
      try {
        existingOpening.close()
      } catch {
        /* ignore */
      }
    }

    this.opening.set(remoteId, conn)
    this.attachIceDebug(conn)

    const waitOpen = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Connection timeout to ${remoteId} (ice may still be running)`))
      }, 20000)

      const finish = () => {
        clearTimeout(timer)
        resolve()
      }

      if (conn.open) {
        finish()
        return
      }
      const onOpen = () => finish()
      conn.on('open', onOpen)
      conn.on('error', (err) => {
        clearTimeout(timer)
        conn.off('open', onOpen)
        reject(err instanceof Error ? err : new Error(String(err)))
      })
      // A handshake closed by the remote (e.g. glare duplicate) must not linger
      // in `opening`, or we would never redial this peer.
      conn.on('close', () => {
        clearTimeout(timer)
        if (this.opening.get(remoteId) === conn) this.opening.delete(remoteId)
        if (!conn.open) reject(new Error(`Handshake closed by ${remoteId}`))
      })
    })

    try {
      await waitOpen
    } catch (err) {
      if (this.opening.get(remoteId) === conn) {
        // Free the slot so heartbeat can redial, but still accept a late ICE success.
        this.opening.delete(remoteId)
        if (!conn.open) {
          conn.on('open', () => this.promote(conn))
          p2pDebug('warn', 'PeerManager', `Handshake slow with ${remoteId} — will accept late open`)
        }
      }
      throw err
    }

    this.promote(conn)
  }

  private promote(conn: DataConnection) {
    const remoteId = conn.peer
    if (!conn.open) return
    if (this.connections.get(remoteId)?.open && this.connections.get(remoteId) !== conn) {
      conn.close()
      return
    }
    this.opening.delete(remoteId)
    this.connections.set(remoteId, conn)
    this.failedAttempts.delete(remoteId)
    watchConnectionHealth(conn)
    this.setStatus('connected')
    this.sendHello(conn)

    conn.on('data', (data) => this.onData(remoteId, data))
    conn.on('close', () => {
      p2pDebug('warn', 'PeerManager', `DataConnection closed with ${remoteId}`)
      if (this.connections.get(remoteId) === conn) this.connections.delete(remoteId)
      this.opening.delete(remoteId)
      this.emitStatus()
    })
    this.emitStatus()
  }

  private sendHello(conn: DataConnection) {
    if (!this.sessionId || !this.userId || !this.peer?.id) return
    const env = createEnvelope({
      sessionId: this.sessionId,
      senderId: this.userId,
      senderPeerId: this.peer.id,
      type: 'HELLO',
      payload: {
        userId: this.userId,
        peerIds: [this.peer.id, ...this.getConnectedPeers()],
      },
    })
    conn.send(encodeJsonMessage(env))
    p2pDebug('info', 'PeerManager', `Sent HELLO → ${conn.peer}`)
  }

  private onData(fromPeerId: string, data: unknown) {
    try {
      const msg = decodeIncoming(data)
      if (this.sessionId && msg.sessionId !== this.sessionId) {
        p2pDebug('warn', 'PeerManager', `Ignored message for other session from ${fromPeerId}`, {
          got: msg.sessionId,
          expected: this.sessionId,
        })
        return
      }
      const accepted = this.router.route(msg, fromPeerId)
      if (!accepted) return
      p2pDebug('info', 'PeerManager', `← ${msg.type} from ${fromPeerId}`, {
        id: msg.id,
        hasBinary: !!msg.binaryPayload,
      })
      this.messageListeners.forEach((l) => l(fromPeerId, msg))

      if (msg.type === 'HELLO' || msg.type === 'PEER_LIST') {
        const peers = (msg.payload as { peerIds?: string[] })?.peerIds ?? []
        void this.connectMesh(peers)
      }
      if (msg.type === 'PING' && this.sessionId && this.userId && this.peer?.id) {
        this.send(
          fromPeerId,
          createEnvelope({
            sessionId: this.sessionId,
            senderId: this.userId,
            senderPeerId: this.peer.id,
            type: 'PONG',
            payload: { pingId: msg.id },
          }),
        )
      }
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err)
      p2pDebug('error', 'PeerManager', `Failed to handle data from ${fromPeerId}`, this.lastError)
      this.emitStatus()
    }
  }

  send(peerId: string, message: Envelope, binary?: Uint8Array): void {
    const conn = this.connections.get(peerId)
    if (!conn || !conn.open) {
      p2pDebug('warn', 'PeerManager', `Cannot send ${message.type} — no open connection to ${peerId}`)
      return
    }
    if (binary) conn.send(encodeBinaryFrame(message, binary))
    else conn.send(encodeJsonMessage(message))
    p2pDebug('info', 'PeerManager', `→ ${message.type} to ${peerId}`)
  }

  broadcast(message: Envelope, binary?: Uint8Array): void {
    const peers = this.getConnectedPeers()
    if (peers.length === 0) {
      p2pDebug('warn', 'PeerManager', `Broadcast ${message.type} skipped — 0 connected peers`)
      return
    }
    for (const peerId of peers) this.send(peerId, message, binary)
  }

  getConnectedPeers(): string[] {
    return [...this.connections.entries()].filter(([, c]) => c.open).map(([id]) => id)
  }

  getDebugSnapshot() {
    return {
      myPeerId: this.peer?.id ?? null,
      signalingOpen: this.signalingOpen,
      peerDestroyed: this.peer?.destroyed ?? true,
      peerDisconnected: this.peer?.disconnected ?? true,
      connected: this.getConnectedPeers(),
      opening: [...this.opening.keys()],
      failedAttempts: Object.fromEntries(this.failedAttempts),
      sessionId: this.sessionId,
      userId: this.userId,
      status: this.status,
      lastError: this.lastError ?? null,
      signalingHost: (import.meta.env.VITE_PEER_HOST as string | undefined) || '0.peerjs.com',
      ice: { ...describeIceServers(), relayOnly: forceRelay() },
    }
  }

  async disconnect(): Promise<void> {
    this.initGeneration += 1
    for (const conn of this.connections.values()) {
      try {
        conn.close()
      } catch {
        /* ignore */
      }
    }
    for (const conn of this.opening.values()) {
      try {
        conn.close()
      } catch {
        /* ignore */
      }
    }
    this.connections.clear()
    this.opening.clear()
    this.peer?.destroy()
    this.peer = null
    this.signalingOpen = false
    this.setStatus('offline')
    p2pDebug('info', 'PeerManager', 'Disconnected / destroyed peer')
  }

  async reconnect(): Promise<void> {
    if (this.peer && this.peer.disconnected) {
      this.setStatus('reconnecting')
      this.peer.reconnect()
      return
    }
    await this.initialize()
  }

  subscribeToMessages(handler: MessageListener): () => void {
    this.messageListeners.add(handler)
    return () => this.messageListeners.delete(handler)
  }

  subscribeToConnectionStatus(handler: StatusListener): () => void {
    this.statusListeners.add(handler)
    handler(this.getStatusSnapshot())
    return () => this.statusListeners.delete(handler)
  }

  getStatusSnapshot(): ConnectionStatus {
    return {
      peerId: this.peer?.id ?? null,
      signalingOpen: this.signalingOpen,
      connectedPeerIds: this.getConnectedPeers(),
      status: this.status,
      lastError: this.lastError,
    }
  }

  private setStatus(status: SessionStatus) {
    this.status = status
    this.emitStatus()
  }

  private emitStatus() {
    const snap = this.getStatusSnapshot()
    this.statusListeners.forEach((l) => l(snap))
  }
}

export const peerManager = new PeerManager()
