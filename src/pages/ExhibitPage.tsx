import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, ClassificationBadge, EmptyState, ExhibitCard, Img } from '../components/ui'
import { IconArrowLeft, IconBook, IconImage, IconSearch, IconSpark, IconTarget, IconGlobe } from '../components/ui/Icons'
import { userCatalogue } from '../core/persistence/UserCatalogue'
import { CATALOGUE, type Exhibit } from '../data/catalogue'
import { isCategoryDeleted } from '../data/categoryStore'
import { categoryLabel, eraForYear } from '../data/eras'

import { receiptCount } from '../core/persistence/PublicCatalogue'

import { setExhibitHidden, useHiddenExhibits } from '../data/hiddenExhibits'

export function ExhibitPage() {
  const hidden = useHiddenExhibits()
  const { id } = useParams()
  const [exhibit, setExhibit] = useState<Exhibit | null>(() => CATALOGUE.find((e) => e.id === id) ?? null)
  const [copies, setCopies] = useState(0)
  useEffect(() => {
    const refresh = () => setCopies(receiptCount(id ?? ''))
    refresh()
    window.addEventListener('catalogue-receipt', refresh)
    return () => window.removeEventListener('catalogue-receipt', refresh)
  }, [id])
  const [loading, setLoading] = useState(!exhibit)

  useEffect(() => {
    const builtIn = CATALOGUE.find((e) => e.id === id)
    if (builtIn) {
      setExhibit(builtIn)
      setLoading(false)
      return
    }
    setLoading(true)
    const refresh = () => { void userCatalogue.list().then((posts) => {
      setExhibit(posts.find((e) => e.id === id) ?? null)
      setLoading(false)
    }) }
    refresh()
    window.addEventListener('catalogue-change', refresh)
    return () => window.removeEventListener('catalogue-change', refresh)
  }, [id])

  if (id && hidden.has(id)) return <EmptyState icon={<IconSearch />} title="Œuvre masquée sur cet appareil"
    action={<button className="btn btn-secondary" onClick={() => setExhibitHidden(id, false)}>Réafficher</button>}>
    Votre préférence est enregistrée dans ce navigateur.
  </EmptyState>
  if (loading) {
    return (
      <p className="muted" role="status">
        Chargement de l&apos;œuvre…
      </p>
    )
  }

  if (!exhibit) {
    return (
      <EmptyState
        icon={<IconSearch />}
        title="Œuvre introuvable"
        action={
          <Link className="btn btn-primary" to="/museum">
            Retour au catalogue
          </Link>
        }
      >
        Elle a peut-être été supprimée de cet appareil.
      </EmptyState>
    )
  }

  const era = eraForYear(exhibit.year)
  // Suggestions : autres œuvres de la même catégorie, sinon les plus proches dans le temps.
  const related = CATALOGUE.filter((e) => e.id !== exhibit.id && !isCategoryDeleted(e.category))
    .sort(
      (a, b) =>
        Number(b.category === exhibit.category) - Number(a.category === exhibit.category) ||
        Math.abs(a.year - exhibit.year) - Math.abs(b.year - exhibit.year),
    )
    .slice(0, 3)

  const facts: Array<{ icon: ReactNode; label: string; value: ReactNode }> = [
    { icon: <IconTarget />, label: 'Problème traité', value: exhibit.problemAddressed },
    { icon: <IconSpark />, label: 'Innovation', value: exhibit.innovation },
    { icon: <IconGlobe />, label: 'Impact', value: exhibit.impact },
    {
      icon: <IconBook />,
      label: 'Sources',
      value: (
        <ul>
          {exhibit.sources.map((s) => (
            <li key={s.label}>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ) : (
                s.label
              )}
            </li>
          ))}
        </ul>
      ),
    },
    {
      icon: <IconImage />,
      label: 'Image',
      value: exhibit.imageSourceUrl ? (
        <a href={exhibit.imageSourceUrl} target="_blank" rel="noopener noreferrer">
          {exhibit.imageAttribution}
        </a>
      ) : (
        exhibit.imageAttribution
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <article className="stack">
        <Link to="/museum" className="back-link">
          <IconArrowLeft width={16} height={16} /> Catalogue
        </Link>

        <div className="exhibit-layout fade-up">
          <figure className="exhibit-media" style={{ margin: 0 }}>
            <div className="frame">
              <Img
                src={exhibit.image}
                fallback={exhibit.imageFallback}
                alt={exhibit.imageAlt}
                width={800}
                height={600}
              />
            </div>
            <figcaption>{exhibit.imageAlt}</figcaption>
          </figure>

          <div className="exhibit-content">
            <div className="meta">
              <ClassificationBadge value={exhibit.classification} long />
              <span className="card-year">{exhibit.year}</span>
              <span className="meta-dot">{categoryLabel(exhibit.category)}</span>
              {era ? <span className="meta-dot">Époque {era.roman}</span> : null}
            </div>
            <h1>{exhibit.title}</h1>
            {'source' in exhibit && <p role="status" className="muted small">
              {'shared' in exhibit && exhibit.shared
                ? copies ? `Catalogue partagé · copie confirmée par ${copies} pair(s) connecté(s).` : 'Catalogue partagé · enregistré ici, en attente de confirmation d’un autre navigateur.'
                : 'Catalogue personnel · enregistré sur cet appareil.'}
            </p>}

            {exhibit.classification === 'speculative' ? (
              <div role="note">
                <Alert tone="info">
                  Cette œuvre est un scénario d&apos;avenir imaginé, à des fins pédagogiques et de discussion. Ce
                  n&apos;est pas un fait historique documenté.
                </Alert>
              </div>
            ) : null}

            <p className="lead" style={{ color: 'var(--ink-soft)' }}>
              {exhibit.detailedDescription}
            </p>

            <dl className="facts">
              {facts.map((f) => (
                <div key={f.label} className="fact">
                  <span className="fact-icon" aria-hidden="true">
                    {f.icon}
                  </span>
                  <div>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </article>

      <section aria-labelledby="related-title">
        <div className="card-head">
          <h2 id="related-title">Dans la même salle</h2>
          <Link to="/museum" className="btn btn-ghost btn-sm">
            Tout le catalogue
          </Link>
        </div>
        <ul className="grid-cards">
          {related.map((e) => (
            <li key={e.id}>
              <ExhibitCard exhibit={e} headingLevel={3} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
