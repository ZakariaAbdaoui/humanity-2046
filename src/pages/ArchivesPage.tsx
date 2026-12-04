import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, EmptyState, FileDrop, PageHeader } from '../components/ui'
import { IconArchive, IconArrowRight, IconDownload, IconRefresh, IconTrash } from '../components/ui/Icons'
import { sessionRepository } from '../core/persistence/SessionRepository'
import { sessionManager } from '../features/sessions/SessionManager'
import type { SessionRecord } from '../types/session'

export function ArchivesPage() {
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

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
      setMessage({
        tone: 'success',
        text: `Réplique locale restaurée pour ${sessionId}. Ouvrez « Collaborer » pour continuer.`,
      })
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : String(err) })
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
    try {
      await sessionRepository.importSession(file)
      await refresh()
      setMessage({ tone: 'success', text: 'Import terminé. Session enregistrée localement.' })
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : String(err) })
    }
  }

  async function remove(sessionId: string) {
    // Confirmation ajoutée : la suppression locale est irréversible sans export.
    if (!window.confirm('Supprimer la copie locale de cette session ? Sans export, elle sera perdue.')) return
    await sessionRepository.deleteSession(sessionId)
    await refresh()
  }

  return (
    <>
      <PageHeader
        kicker="Réserves du musée"
        title="Archives locales & récupération"
        lead="Les sessions vivent dans votre navigateur (IndexedDB). Si tous les participants effacent leurs données sans export, la session ne peut pas être récupérée — il n'existe aucune sauvegarde centrale."
      />

      <div className="stack">
        {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

        <FileDrop
          label="Importer une sauvegarde de session"
          hint="Fichier .h2046.json exporté depuis cette page"
          accept="application/json,.json"
          onFile={(file) => {
            if (file) void importSession(file)
          }}
        />

        {sessions.length === 0 ? (
          <EmptyState
            icon={<IconArchive />}
            title="Aucune session archivée"
            action={
              <Link className="btn btn-primary" to="/session">
                Démarrer une visite <IconArrowRight />
              </Link>
            }
          >
            Les visites collaboratives que vous créez ou rejoignez apparaîtront ici.
          </EmptyState>
        ) : (
          <ul className="archive-list stagger">
            {sessions.map((s) => (
              <li key={s.sessionId} className="card archive-item">
                <span className="archive-icon" aria-hidden="true">
                  <IconArchive />
                </span>
                <div style={{ minWidth: 0 }}>
                  <h2>{s.roomName}</h2>
                  <div className="archive-id">{s.sessionId}</div>
                </div>
                <div className="cluster">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => void restore(s.sessionId)}>
                    <IconRefresh /> Restaurer
                  </button>
                  <Link
                    className="btn btn-secondary btn-sm"
                    to={`/session/join?room=${encodeURIComponent(s.sessionId)}`}
                  >
                    Ouvrir
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void exportSession(s.sessionId)}>
                    <IconDownload /> Exporter
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => void remove(s.sessionId)}
                    aria-label={`Supprimer la copie locale de ${s.roomName}`}
                  >
                    <IconTrash />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
