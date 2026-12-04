import { useEffect, useState } from 'react'
import { clearP2pDebug, subscribeP2pDebug, type DebugEvent } from '../core/p2p/debugLog'
import { peerManager } from '../core/p2p/PeerManager'
import { sessionManager } from '../features/sessions/SessionManager'
import { IconRefresh, IconTerminal, IconTrash } from './ui/Icons'

/**
 * Console de diagnostic P2P (pour la démo jury).
 * Désormais repliée par défaut : elle reste à un clic, sans encombrer la visite.
 * Les intervalles de rafraîchissement ne tournent que lorsqu'elle est ouverte.
 */
export function P2PDebugPanel({ sessionId }: { sessionId?: string | null }) {
  const [events, setEvents] = useState<DebugEvent[]>([])
  const [snap, setSnap] = useState(() => peerManager.getDebugSnapshot())
  const [discoveryJson, setDiscoveryJson] = useState<string>('…')
  const [open, setOpen] = useState(false)

  useEffect(() => subscribeP2pDebug(setEvents), [])

  useEffect(() => {
    if (!open) return
    const tick = () => setSnap(peerManager.getDebugSnapshot())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [open])

  useEffect(() => {
    if (!open) return
    if (!sessionId) {
      setDiscoveryJson('(aucune session)')
      return
    }
    // Même résolution que createDiscoveryService() : /api same-origin en production.
    const base =
      import.meta.env.VITE_DISCOVERY_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:8787' : '/api')
    const load = () => {
      void fetch(`${base}/sessions/${encodeURIComponent(sessionId)}/peers`)
        .then(async (r) => {
          const text = await r.text()
          setDiscoveryJson(`${r.status} ${text}`)
        })
        .catch((err) => setDiscoveryJson(`échec de la découverte : ${String(err)}`))
    }
    load()
    const id = setInterval(load, 3000)
    return () => clearInterval(id)
  }, [sessionId, open])

  const levelColor: Record<string, string> = {
    ok: 'var(--success)',
    info: 'var(--muted)',
    warn: 'var(--speculative)',
    error: 'var(--danger)',
  }

  return (
    <section className="card debug-panel" aria-label="Diagnostic P2P en direct">
      <div className="card-head" style={{ marginBottom: open ? undefined : 0 }}>
        <span className="cluster" style={{ fontFamily: 'var(--font-body)' }}>
          <IconTerminal width={20} height={20} style={{ color: 'var(--gold)' }} />
          <strong>Diagnostic P2P</strong>
          <span className="badge badge-neutral">{events.length} évènements</span>
        </span>
        <div className="cluster">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Masquer' : 'Afficher'}
          </button>
          {open ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void sessionManager.refreshMesh()}>
                <IconRefresh /> Rafraîchir le maillage
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => clearP2pDebug()}>
                <IconTrash /> Vider
              </button>
            </>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="stack">
          <div className="grid-2">
            <div>
              <div className="debug-label">Instantané PeerManager</div>
              <pre>{JSON.stringify(snap, null, 2)}</pre>
            </div>
            <div>
              <div className="debug-label">Découverte /peers (brut)</div>
              <pre>{discoveryJson}</pre>
            </div>
          </div>
          <div>
            <div className="debug-label">Journal (plus récent en bas)</div>
            <ul className="debug-log">
              {events.map((e) => (
                <li key={e.id} style={{ color: levelColor[e.level] ?? 'inherit' }}>
                  <span style={{ opacity: 0.7 }}>{new Date(e.ts).toLocaleTimeString()}</span> [{e.level}] {e.source}:{' '}
                  {e.message}
                  {e.detail !== undefined ? <span style={{ opacity: 0.85 }}> — {safeDetail(e.detail)}</span> : null}
                </li>
              ))}
            </ul>
          </div>
          <p className="muted small" style={{ fontFamily: 'var(--font-body)' }}>
            Maillage sain : <code>connected.length &gt;= 1</code> et le journal du chat affiche{' '}
            <code>→ CRDT_UPDATE</code> / <code>← CRDT_UPDATE</code>. Voir des pairs dans la découverte ne suffit
            pas : la DataConnection WebRTC doit être ouverte.
          </p>
        </div>
      ) : null}
    </section>
  )
}

function safeDetail(detail: unknown): string {
  try {
    const s = typeof detail === 'string' ? detail : JSON.stringify(detail)
    return s.length > 180 ? `${s.slice(0, 180)}…` : s
  } catch {
    return String(detail)
  }
}
