import { useEffect, useState } from 'react'
import {
  clearP2pDebug,
  subscribeP2pDebug,
  type DebugEvent,
} from '../core/p2p/debugLog'
import { peerManager } from '../core/p2p/PeerManager'
import { sessionManager } from '../features/sessions/SessionManager'

export function P2PDebugPanel({ sessionId }: { sessionId?: string | null }) {
  const [events, setEvents] = useState<DebugEvent[]>([])
  const [snap, setSnap] = useState(() => peerManager.getDebugSnapshot())
  const [discoveryJson, setDiscoveryJson] = useState<string>('…')
  const [open, setOpen] = useState(true)

  useEffect(() => subscribeP2pDebug(setEvents), [])

  useEffect(() => {
    const tick = () => setSnap(peerManager.getDebugSnapshot())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!sessionId) {
      setDiscoveryJson('(no session)')
      return
    }
    // Same resolution as createDiscoveryService(): same-origin /api in production.
    const base =
      import.meta.env.VITE_DISCOVERY_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:8787' : '/api')
    const load = () => {
      void fetch(`${base}/sessions/${encodeURIComponent(sessionId)}/peers`)
        .then(async (r) => {
          const text = await r.text()
          setDiscoveryJson(`${r.status} ${text}`)
        })
        .catch((err) => setDiscoveryJson(`discovery fetch failed: ${String(err)}`))
    }
    load()
    const id = setInterval(load, 3000)
    return () => clearInterval(id)
  }, [sessionId])

  const levelColor: Record<string, string> = {
    ok: 'var(--accent-2)',
    info: 'var(--muted)',
    warn: 'var(--speculative)',
    error: 'var(--danger)',
  }

  return (
    <section className="panel" aria-label="P2P live debug" style={{ fontFamily: 'ui-monospace, monospace' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
        <strong style={{ fontFamily: 'var(--font-display)' }}>P2P live debug</strong>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide' : 'Show'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void sessionManager.refreshMesh()}
        >
          Refresh mesh now
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => clearP2pDebug()}>
          Clear log
        </button>
      </div>

      {open ? (
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem', fontSize: '0.78rem' }}>
          <div>
            <div style={{ color: 'var(--muted)' }}>PeerManager snapshot</div>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {JSON.stringify(snap, null, 2)}
            </pre>
          </div>
          <div>
            <div style={{ color: 'var(--muted)' }}>Discovery /peers (raw)</div>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{discoveryJson}</pre>
          </div>
          <div>
            <div style={{ color: 'var(--muted)' }}>Event log (newest last)</div>
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                maxHeight: 260,
                overflow: 'auto',
                display: 'grid',
                gap: '0.25rem',
              }}
            >
              {events.map((e) => (
                <li key={e.id} style={{ color: levelColor[e.level] ?? 'inherit' }}>
                  <span style={{ opacity: 0.7 }}>{new Date(e.ts).toLocaleTimeString()}</span> [{e.level}]{' '}
                  {e.source}: {e.message}
                  {e.detail !== undefined ? (
                    <span style={{ opacity: 0.85 }}> — {safeDetail(e.detail)}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Healthy mesh: <code>connected.length &gt;= 1</code> and chat logs show{' '}
            <code>→ CRDT_UPDATE</code> / <code>← CRDT_UPDATE</code>. Discovery listing peers is not enough —
            WebRTC DataConnection must open.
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
