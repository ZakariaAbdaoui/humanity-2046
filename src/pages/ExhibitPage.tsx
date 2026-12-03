import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CATALOGUE, type Exhibit } from '../data/catalogue'
import { userCatalogue } from '../core/persistence/UserCatalogue'

export function ExhibitPage() {
  const { id } = useParams()
  const [exhibit, setExhibit] = useState<Exhibit | null>(() => CATALOGUE.find((e) => e.id === id) ?? null)
  const [loading, setLoading] = useState(!exhibit)

  useEffect(() => {
    const builtIn = CATALOGUE.find((e) => e.id === id)
    if (builtIn) {
      setExhibit(builtIn)
      setLoading(false)
      return
    }
    setLoading(true)
    void userCatalogue.list().then((posts) => {
      setExhibit(posts.find((e) => e.id === id) ?? null)
      setLoading(false)
    })
  }, [id])

  if (loading) {
    return (
      <section>
        <p>Loading exhibit…</p>
      </section>
    )
  }

  if (!exhibit) {
    return (
      <section>
        <h1>Exhibit not found</h1>
        <Link to="/museum">Back to catalogue</Link>
      </section>
    )
  }

  return (
    <article className="fade-up" style={{ display: 'grid', gap: '1rem', maxWidth: '48rem' }}>
      <p style={{ margin: 0 }}>
        <Link to="/museum">← Catalogue</Link>
      </p>
      <img
        src={exhibit.image}
        alt={exhibit.imageAlt}
        width={800}
        height={420}
        style={{ width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: '0.35rem' }}
      />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span className={`badge badge-${exhibit.classification}`}>
          {exhibit.classification === 'historical' ? 'Historical achievement' : 'Speculative future'}
        </span>
        <span style={{ color: 'var(--muted)' }}>
          {exhibit.year} · {exhibit.category}
        </span>
      </div>
      <h1 className="display" style={{ margin: 0, fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>
        {exhibit.title}
      </h1>
      {exhibit.classification === 'speculative' ? (
        <p role="note" className="panel" style={{ borderColor: 'var(--speculative)' }}>
          This exhibit is an imagined future scenario for education and discussion. It is not a
          documented historical fact.
        </p>
      ) : null}
      <p>{exhibit.detailedDescription}</p>
      <dl style={{ display: 'grid', gap: '0.75rem' }}>
        <div>
          <dt style={{ color: 'var(--muted)' }}>Problem addressed</dt>
          <dd style={{ margin: 0 }}>{exhibit.problemAddressed}</dd>
        </div>
        <div>
          <dt style={{ color: 'var(--muted)' }}>Innovation</dt>
          <dd style={{ margin: 0 }}>{exhibit.innovation}</dd>
        </div>
        <div>
          <dt style={{ color: 'var(--muted)' }}>Impact</dt>
          <dd style={{ margin: 0 }}>{exhibit.impact}</dd>
        </div>
        <div>
          <dt style={{ color: 'var(--muted)' }}>Sources</dt>
          <dd style={{ margin: 0 }}>
            <ul>
              {exhibit.sources.map((s) => (
                <li key={s.label}>{s.url ? <a href={s.url}>{s.label}</a> : s.label}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt style={{ color: 'var(--muted)' }}>Image</dt>
          <dd style={{ margin: 0 }}>{exhibit.imageAttribution}</dd>
        </div>
      </dl>
    </article>
  )
}
