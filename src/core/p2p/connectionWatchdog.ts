import type { DataConnection } from 'peerjs'

/**
 * PeerJS does not reliably emit `close` when the remote tab is killed: the
 * RTCPeerConnection goes `failed` but the DataConnection still says `open`.
 * Watch the underlying ICE/connection state and close the DataConnection
 * ourselves so `close` handlers (mesh cleanup, beacon takeover) actually run.
 */
export function watchConnectionHealth(conn: DataConnection, graceMs = 4000): void {
  const pc = conn.peerConnection as RTCPeerConnection | undefined
  if (!pc) return
  let timer: ReturnType<typeof setTimeout> | null = null

  const kill = () => {
    if (timer) clearTimeout(timer)
    timer = null
    try {
      conn.close()
    } catch {
      /* ignore */
    }
  }

  const check = () => {
    const state = pc.connectionState ?? pc.iceConnectionState
    if (state === 'failed' || state === 'closed') {
      kill()
    } else if (state === 'disconnected') {
      // Transient on network blips — give ICE a moment to recover.
      if (!timer) timer = setTimeout(kill, graceMs)
    } else if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  pc.addEventListener('connectionstatechange', check)
  pc.addEventListener('iceconnectionstatechange', check)
  conn.dataChannel?.addEventListener?.('close', kill)
}
