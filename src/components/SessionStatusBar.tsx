import type { ConnectionStatus } from '../types/session'

const labels: Record<string, string> = {
  idle: 'Idle',
  connecting: 'Connecting',
  discovering: 'Discovering peers',
  connected: 'Connected',
  synchronizing: 'Synchronizing',
  fully_synchronized: 'Fully synchronized',
  reconnecting: 'Reconnecting',
  offline: 'Offline',
  restoring_local: 'Restoring local session',
  waiting_for_peer: 'Waiting for another peer',
  sync_error: 'Synchronization error',
}

export function SessionStatusBar({
  status,
  sessionId,
}: {
  status: ConnectionStatus
  sessionId?: string | null
}) {
  const online = status.connectedPeerIds.length
  const dotClass =
    status.status === 'sync_error'
      ? 'error'
      : status.status === 'fully_synchronized' || status.status === 'connected'
        ? 'online'
        : 'sync'

  return (
    <div className="panel" role="status" aria-live="polite" style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <span className={`status-dot ${dotClass}`} aria-hidden="true" />
        <strong>{labels[status.status] ?? status.status}</strong>
        <span>
          {online} peer{online === 1 ? '' : 's'} connected
          {status.peerId ? ` · you: ${status.peerId.slice(0, 8)}…` : ''}
        </span>
        {sessionId ? (
          <span style={{ color: 'var(--muted)' }}>Session {sessionId.slice(0, 12)}…</span>
        ) : null}
        {status.lastError ? (
          <span style={{ color: 'var(--danger)' }}>{status.lastError}</span>
        ) : null}
      </div>
    </div>
  )
}
