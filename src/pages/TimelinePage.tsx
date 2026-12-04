import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClassificationBadge, Img, PageHeader } from '../components/ui'
import { CATALOGUE } from '../data/catalogue'
import { useDeletedCategories } from '../data/categoryStore'
import { ERAS } from '../data/eras'

const DECADES = [2000, 2010, 2020, 2030, 2040] as const

/**
 * Le filtre est désormais stocké dans l'URL (?decade=2020 ou ?era=3) :
 * les portes des époques de l'accueil peuvent y renvoyer directement,
 * et un filtre se partage par simple lien.
 */
export function TimelinePage() {
  const [params, setParams] = useSearchParams()
  const decadeParam = Number(params.get('decade'))
  const decade = DECADES.includes(decadeParam as (typeof DECADES)[number]) ? decadeParam : null
  const era = ERAS.find((e) => String(e.id) === params.get('era')) ?? null

  const deleted = useDeletedCategories()

  const items = useMemo(() => {
    return CATALOGUE.filter((e) => {
      if (deleted.includes(e.category)) return false
      if (era) return e.year >= era.from && e.year <= era.to
      if (decade !== null) return e.year >= decade && e.year < decade + 10
      return true
    }).sort((a, b) => a.year - b.year)
  }, [decade, era, deleted])

  const isAll = !era && decade === null

  return (
    <>
      <PageHeader
        kicker="2006 — 2046"
        title="La chronologie"
        lead={
          era ? (
            <>
              Époque {era.roman} · <em>{era.title}</em> — {era.summary}
            </>
          ) : (
            'Parcourez quarante ans de réalisations, par époque ou par décennie. Les futurs spéculatifs restent visuellement distincts.'
          )
        }
      />

      <div className="stack-sm fade-up" style={{ marginBottom: 'var(--space-7)' }}>
        <div className="chips" role="group" aria-label="Filtrer par époque">
          <button type="button" className="chip" aria-pressed={isAll} onClick={() => setParams({})}>
            Toutes les années
          </button>
          {ERAS.map((e) => (
            <button
              key={e.id}
              type="button"
              className="chip"
              aria-pressed={era?.id === e.id}
              onClick={() => setParams({ era: String(e.id) })}
            >
              Époque {e.roman}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Filtrer par décennie">
          {DECADES.map((d) => (
            <button
              key={d}
              type="button"
              className="chip"
              aria-pressed={decade === d}
              onClick={() => setParams({ decade: String(d) })}
            >
              {`Années ${d}`}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="muted">Aucune œuvre pour cette période.</p>
      ) : (
        <ol className="timeline">
          {items.map((e) => (
            <li key={e.id} className={`timeline-item is-${e.classification}`}>
              <span className="timeline-year" aria-hidden="true">
                {e.year}
              </span>
              <span className="timeline-node" aria-hidden="true" />
              <Link to={`/exhibit/${e.id}`} className="card card-interactive timeline-card">
                <div className="frame">
                  <Img src={e.image} fallback={e.imageFallback} alt="" loading="lazy" width={96} height={96} />
                </div>
                <div>
                  <div className="meta">
                    <span className="card-year">{e.year}</span>
                    <ClassificationBadge value={e.classification} />
                  </div>
                  <h2>{e.title}</h2>
                  <p>{e.shortDescription}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
