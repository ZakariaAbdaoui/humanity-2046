import { Link } from 'react-router-dom'
import { ClassificationBadge, PageHeader } from '../components/ui'
import { IconArrowRight, IconClock } from '../components/ui/Icons'

export function EntrancePage() {
  return (
    <>
      <PageHeader
        kicker="Prologue"
        title={
          <>
            Un voyage dans le temps <span className="display-italic">qui a mal tourné</span>
          </>
        }
      />

      <section className="prologue fade-up">
        <div className="prose">
          <p className="dropcap">
            Dans cette fiction, des visiteurs ont brièvement entrevu 2046 après un incident lié à l&apos;IA en 2026.
            Ils sont revenus avec le souvenir d&apos;innovations qui ont aidé l&apos;humanité à traverser des années
            difficiles.
          </p>
          <p>
            Ils ont bâti ce musée pour que ces souvenirs puissent être partagés, questionnés et enrichis
            collectivement — salle après salle, de l&apos;ère numérique jusqu&apos;à la station 2046.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/museum">
              Parcourir le catalogue <IconArrowRight />
            </Link>
            <Link className="btn btn-secondary" to="/timeline">
              <IconClock /> Suivre la chronologie
            </Link>
          </div>
        </div>

        {/* Cartel de lecture : comment distinguer le réel de l'imaginé */}
        <aside className="plaque" aria-labelledby="legend-title">
          <p className="kicker" style={{ justifyContent: 'center' }}>
            Avant d&apos;entrer
          </p>
          <h2 id="legend-title" style={{ fontSize: '1.7rem', marginTop: 'var(--space-2)' }}>
            Lire les cartels
          </h2>
          <ul className="legend-list">
            <li>
              <ClassificationBadge value="historical" />
              <span className="muted small">
                Une étape réelle et documentée, accompagnée de ses sources.
              </span>
            </li>
            <li>
              <ClassificationBadge value="speculative" />
              <span className="muted small">
                Un futur imaginé, à visée pédagogique — jamais présenté comme un fait établi.
              </span>
            </li>
          </ul>
        </aside>
      </section>
    </>
  )
}
