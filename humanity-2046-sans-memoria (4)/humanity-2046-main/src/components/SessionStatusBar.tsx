import type { ConnectionStatus } from '../types/session'
import { IconAlert, IconUsers, IconWifi } from './ui/Icons'

const labels: Record<string, string> = {
  idle: 'En attente',
  connecting: 'Connexion…',
  discovering: 'Recherche de pairs',
  connected: 'Connecté',
  synchronizing: 'Synchronisation…',
  fully_synchronized: 'Entièrement synchronisé',
  reconnecting: 'Reconnexion…',
  offline: 'Hors ligne',
  restoring_local: 'Restauration de la session locale',
  waiting_for_peer: "En attente d'un autre pair",
  sync_error: 'Erreur de synchronisation',
}

/** Barre d'état de connexion — région « live » annoncée aux lecteurs d'écran. */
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
        : status.status === 'idle'
          ? ''
          : 'sync'

  return (
    <div className="card status-bar" role="status" aria-live="polite">
      <span className="status-item" style={{ color: 'var(--ink)' }}>
        <span className={`status-dot ${dotClass}`} aria-hidden="true" />
        <strong>{labels[status.status] ?? status.status}</strong>
      </span>
      <span className="status-item">
        <IconUsers />
        {online} pair{online > 1 ? 's' : ''} connecté{online > 1 ? 's' : ''}
      </span>
      {status.peerId ? (
        <span className="status-item">
          <IconWifi /> vous : <code>{status.peerId.slice(0, 8)}…</code>
        </span>
      ) : null}
      {sessionId ? <span className="status-item">Session {sessionId.slice(0, 12)}…</span> : null}
      {status.lastError ? (
        <span className="status-item" style={{ color: 'var(--danger)' }}>
          <IconAlert style={{ color: 'var(--danger)' }} /> {status.lastError}
        </span>
      ) : null}
    </div>
  )
}
