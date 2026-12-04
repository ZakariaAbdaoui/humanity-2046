import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { sessionRepository } from '../core/persistence/SessionRepository'
import { sessionManager } from '../features/sessions/SessionManager'
import type { SessionRecord } from '../types/session'

export function ArchivesPage() {
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [message, setMessage] = useState<string | null>(null)

  async function refresh() {
    setSessions(await sessionRepository.listSessions())
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function restore(sessionId: string) {
    setMessage(null)
    try {
      await sessionManager.restoreSession(sessionId)
      setMessage(`Restored local replica for ${sessionId}. Open Collaborate to continue.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err))
    }
  }

  async function exportSession(sessionId: string) {
    const blob = await sessionRepository.exportSession(sessionId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${sessionId}.h2046.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importSession(file: File) {
    await sessionRepository.importSession(file)
    await refresh()
    setMessage('Import complete. Session stored locally.')
  }

  async function remove(sessionId: string) {
    await sessionRepository.deleteSession(sessionId)
    await refresh()
  }

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1rem' }}>
      <h1 className="display" style={{ margin: 0 }}>
        Local archives & recovery
      </h1>
      <p style={{ color: 'var(--muted)' }}>
        Sessions live in your browser (IndexedDB). If every participant deletes local data and no
        export exists, the session cannot be recovered — there is no central backup.
      </p>
      {message ? <p role="status">{message}</p> : null}

      <label className="panel" style={{ display: 'grid', gap: '0.5rem' }}>
        Import session backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void importSession(file)
          }}
        />
      </label>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.75rem' }}>
        {sessions.map((s) => (
          <li key={s.sessionId} className="panel">
            <strong>{s.roomName}</strong>
            <div style={{ wordBreak: 'break-all', color: 'var(--muted)' }}>{s.sessionId}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={() => void restore(s.sessionId)}>
                Restore
              </button>
              <Link className="btn btn-secondary" to={`/session/join?room=${encodeURIComponent(s.sessionId)}`}>
                Open session
              </Link>
              <button type="button" className="btn btn-ghost" onClick={() => void exportSession(s.sessionId)}>
                Export
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => void remove(s.sessionId)}>
                Delete local copy
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
