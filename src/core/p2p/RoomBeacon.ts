import { Peer, type DataConnection, type PeerOptions } from 'peerjs'
import { watchConnectionHealth } from './connectionWatchdog'
import { p2pDebug } from './debugLog'
import { hasTurn } from './iceServers'

/**
 * Room beacon — serverless rendezvous on top of PeerJS signaling.
 *
 * One member of a session holds a deterministic PeerJS id derived from the
 * sessionId (`h2046-room-<sessionId>`). Newcomers connect to that id, send
 * `join`, and receive a `welcome` roster of every member's mesh peerId. The
 * newcomer then dials everyone (same pattern as openshare.app's per-room
 * signaling socket, but with no server of our own).
 *
 * The beacon only exchanges peer ids + display names. No chat, Yjs updates,
 * game actions or images ever travel through it.
 *
 * If the holder leaves, members see their beacon link close and race to claim
 * the id; PeerJS signaling guarantees one winner, the rest reconnect to it.
 */

export type RosterEntry = {
  peerId: string
  presenceId: string
  displayName: string
}

type BeaconMessage =
  | { type: 'join'; entry: RosterEntry }
  | { type: 'welcome'; peers: RosterEntry[] }
  | { type: 'roster'; peers: RosterEntry[] }

type RosterListener = (peers: RosterEntry[], reason: 'welcome' | 'roster') => void

export function beaconIdFor(sessionId: string): string {
  return `h2046-room-${sessionId.replace(/[^A-Za-z0-9_-]/g, '')}`
}

const CLAIM_TIMEOUT_MS = 8000
const MEMBER_OPEN_TIMEOUT_MS = 10000

export class RoomBeacon {
  private sessionId: string | null = null
  private self: RosterEntry | null = null
  private listener: RosterListener | null = null

  /** Set while we hold the beacon id. */
  private beaconPeer: Peer | null = null
  private members = new Map<string, { entry: RosterEntry; conn: DataConnection }>()

  /** Set while we are a member linked to someone else's beacon. */
  private memberConn: DataConnection | null = null
  private lastRoster: RosterEntry[] = []

  private stopped = true
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private ensuring: Promise<void> | null = null

  private peerOptions: () => PeerOptions
  private dialRaw: (remoteId: string) => DataConnection | null

  constructor(
    peerOptions: () => PeerOptions,
    dialRaw: (remoteId: string) => DataConnection | null,
  ) {
    this.peerOptions = peerOptions
    this.dialRaw = dialRaw
  }

  /**
   * Start participating. Resolves once we either hold the beacon or received
   * a welcome roster (or gave up for this round — retries continue).
   */
  async start(sessionId: string, self: RosterEntry, onRoster: RosterListener): Promise<void> {
    this.stop()
    this.stopped = false
    this.sessionId = sessionId
    this.self = self
    this.listener = onRoster
    await this.ensure()
  }

  isHolder(): boolean {
    return !!this.beaconPeer?.open
  }

  /** Current best-known roster of other members (never includes self). */
  getRoster(): RosterEntry[] {
    if (this.beaconPeer) return [...this.members.values()].map((m) => m.entry)
    return this.lastRoster.filter((p) => p.peerId !== this.self?.peerId)
  }

  stop() {
    this.stopped = true
    if (this.retryTimer) clearTimeout(this.retryTimer)
    this.retryTimer = null
    try {
      this.memberConn?.close()
    } catch {
      /* ignore */
    }
    this.memberConn = null
    for (const { conn } of this.members.values()) {
      try {
        conn.close()
      } catch {
        /* ignore */
      }
    }
    this.members.clear()
    try {
      this.beaconPeer?.destroy()
    } catch {
      /* ignore */
    }
    this.beaconPeer = null
    this.lastRoster = []
  }

  private ensure(): Promise<void> {
    if (this.ensuring) return this.ensuring
    this.ensuring = this.doEnsure()
      .catch((err) => {
        // Never let an exception (e.g. RTCPeerConnection construction) end the
        // retry loop silently.
        p2pDebug('error', 'RoomBeacon', 'Beacon step threw — retrying', String(err))
        this.scheduleRetry(4000 + Math.random() * 2000)
      })
      .finally(() => {
        this.ensuring = null
      })
    return this.ensuring
  }

  private async doEnsure() {
    if (this.stopped || !this.sessionId) return
    if (this.beaconPeer?.open || this.memberConn?.open) return

    const claimed = await this.tryClaim()
    if (this.stopped) return
    if (claimed) return

    const joined = await this.joinAsMember()
    if (!joined && !this.stopped) {
      p2pDebug('info', 'RoomBeacon', 'Beacon join failed — retrying shortly')
      this.scheduleRetry(3000 + Math.random() * 2000)
    }
  }

  private scheduleRetry(ms: number) {
    if (this.stopped) return
    if (this.retryTimer) clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      void this.ensure()
    }, ms)
  }

  private tryClaim(): Promise<boolean> {
    const sessionId = this.sessionId!
    const beaconId = beaconIdFor(sessionId)
    return new Promise<boolean>((resolve) => {
      let settled = false
      const peer = new Peer(beaconId, this.peerOptions())
      const settle = (ok: boolean) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (!ok) {
          try {
            peer.destroy()
          } catch {
            /* ignore */
          }
        }
        resolve(ok)
      }
      const timer = setTimeout(() => {
        p2pDebug('warn', 'RoomBeacon', 'Beacon claim timed out (signaling slow)')
        settle(false)
      }, CLAIM_TIMEOUT_MS)

      peer.on('open', () => {
        if (this.stopped || this.sessionId !== sessionId) {
          settle(false)
          return
        }
        this.beaconPeer = peer
        this.members.clear()
        p2pDebug('ok', 'RoomBeacon', `Holding room beacon ${beaconId}`)
        peer.on('connection', (conn) => this.onMemberConnection(conn))
        peer.on('disconnected', () => {
          if (this.beaconPeer === peer && !this.stopped) {
            p2pDebug('warn', 'RoomBeacon', 'Beacon signaling dropped — reconnecting')
            try {
              peer.reconnect()
            } catch {
              /* ignore */
            }
          }
        })
        peer.on('close', () => {
          if (this.beaconPeer !== peer) return
          this.beaconPeer = null
          this.members.clear()
          this.scheduleRetry(1000 + Math.random() * 1500)
        })
        settle(true)
      })
      peer.on('error', (err: Error & { type?: string }) => {
        if (peer.open) {
          p2pDebug('warn', 'RoomBeacon', `Beacon error: ${err.type ?? err.message}`)
          return
        }
        if (err.type === 'unavailable-id') {
          p2pDebug('info', 'RoomBeacon', 'Beacon already held by another member — joining it')
        } else {
          p2pDebug('warn', 'RoomBeacon', `Beacon claim failed: ${err.type ?? err.message}`)
        }
        settle(false)
      })
    })
  }

  private onMemberConnection(conn: DataConnection) {
    conn.on('open', () => watchConnectionHealth(conn))
    conn.on('data', (raw) => {
      const msg = raw as BeaconMessage
      if (!msg || typeof msg !== 'object' || msg.type !== 'join') return
      const entry = sanitizeEntry(msg.entry)
      if (!entry || entry.peerId !== conn.peer) return
      // Replace older links from the same tab/presence (refresh leftovers).
      for (const [peerId, m] of this.members) {
        if (m.entry.presenceId === entry.presenceId && peerId !== entry.peerId) {
          this.members.delete(peerId)
          try {
            m.conn.close()
          } catch {
            /* ignore */
          }
        }
      }
      this.members.set(entry.peerId, { entry, conn })
      const peers = this.fullRoster().filter((p) => p.peerId !== entry.peerId)
      conn.send({ type: 'welcome', peers } satisfies BeaconMessage)
      p2pDebug('info', 'RoomBeacon', `Member joined via beacon: ${entry.displayName}`, {
        peerId: entry.peerId,
        rosterSize: peers.length,
      })
      this.broadcastRoster()
      this.listener?.(this.getRoster(), 'roster')
    })
    conn.on('close', () => {
      const m = this.members.get(conn.peer)
      if (m?.conn === conn) {
        this.members.delete(conn.peer)
        this.broadcastRoster()
        this.listener?.(this.getRoster(), 'roster')
      }
    })
    conn.on('error', () => {
      /* close handler does cleanup */
    })
  }

  private fullRoster(): RosterEntry[] {
    const list = [...this.members.values()].map((m) => m.entry)
    if (this.self) list.unshift(this.self)
    return list
  }

  private broadcastRoster() {
    const peers = this.fullRoster()
    for (const { conn } of this.members.values()) {
      if (conn.open) conn.send({ type: 'roster', peers } satisfies BeaconMessage)
    }
  }

  private joinAsMember(): Promise<boolean> {
    const sessionId = this.sessionId!
    const self = this.self!
    const conn = this.dialRaw(beaconIdFor(sessionId))
    if (!conn) {
      p2pDebug('warn', 'RoomBeacon', 'Cannot dial beacon — mesh peer not open yet')
      return Promise.resolve(false)
    }
    p2pDebug('info', 'RoomBeacon', `Dialing beacon ${beaconIdFor(sessionId)}`)

    return new Promise<boolean>((resolve) => {
      let settled = false
      const settle = (ok: boolean) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (!ok) {
          try {
            conn.close()
          } catch {
            /* ignore */
          }
        }
        resolve(ok)
      }
      const timer = setTimeout(() => {
        const pc = conn.peerConnection as RTCPeerConnection | undefined
        const state = pc?.connectionState ?? pc?.iceConnectionState ?? 'no-peer-connection'
        p2pDebug(
          'warn',
          'RoomBeacon',
          state === 'no-peer-connection' || state === 'new'
            ? 'Beacon link timed out — room not found yet (wrong link, or the creator is offline)'
            : `Beacon link timed out (ice=${state}) — WebRTC cannot reach the room holder.` +
                (hasTurn() ? ' Check TURN credentials.' : ' No TURN relay configured: different networks / symmetric NAT need TURN.'),
        )
        settle(false)
      }, MEMBER_OPEN_TIMEOUT_MS)

      conn.on('open', () => {
        if (this.stopped || this.sessionId !== sessionId) {
          settle(false)
          return
        }
        this.memberConn = conn
        watchConnectionHealth(conn)
        p2pDebug('info', 'RoomBeacon', 'Beacon link open — sending join')
        conn.send({ type: 'join', entry: self } satisfies BeaconMessage)
      })
      conn.on('data', (raw) => {
        const msg = raw as BeaconMessage
        if (!msg || typeof msg !== 'object') return
        if (msg.type !== 'welcome' && msg.type !== 'roster') return
        const peers = (Array.isArray(msg.peers) ? msg.peers : [])
          .map(sanitizeEntry)
          .filter((p): p is RosterEntry => !!p && p.peerId !== self.peerId)
        this.lastRoster = peers
        if (msg.type === 'welcome') {
          p2pDebug('ok', 'RoomBeacon', `Welcome from beacon — ${peers.length} member(s)`, peers)
        }
        this.listener?.(peers, msg.type)
        settle(true)
      })
      conn.on('close', () => {
        if (this.memberConn === conn) {
          this.memberConn = null
          if (!this.stopped) {
            p2pDebug('warn', 'RoomBeacon', 'Beacon holder left — trying to take over')
            this.scheduleRetry(300 + Math.random() * 1500)
          }
        } else if (!settled) {
          p2pDebug('warn', 'RoomBeacon', 'Beacon link closed before welcome')
        }
        settle(false)
      })
      conn.on('error', (err: Error & { type?: string }) => {
        p2pDebug('warn', 'RoomBeacon', `Beacon link error: ${err?.type ?? ''} ${err?.message ?? err}`)
        settle(false)
      })
    })
  }
}

function sanitizeEntry(raw: unknown): RosterEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.peerId !== 'string' || typeof r.presenceId !== 'string') return null
  if (r.peerId.length > 128 || r.presenceId.length > 128) return null
  return {
    peerId: r.peerId,
    presenceId: r.presenceId,
    displayName: typeof r.displayName === 'string' ? r.displayName.slice(0, 64) : 'Visitor',
  }
}
