import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATALOGUE } from '../data/catalogue'

const DECADES = [2000, 2010, 2020, 2030, 2040] as const

export function TimelinePage() {
  const [decade, setDecade] = useState<number | 'all'>('all')

  const items = useMemo(() => {
    return CATALOGUE.filter((e) => {
      if (decade === 'all') return true
      return e.year >= decade && e.year < decade + 10
    }).sort((a, b) => a.year - b.year)
  }, [decade])

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem' }}>
      <header>
        <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 5vw, 3rem)' }}>
          Timeline 2006–2046
        </h1>
        <p style={{ color: 'var(--muted)' }}>Navigate by decade. Speculative futures stay visually distinct.</p>
      </header>

      <div role="group" aria-label="Decade filter" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn-ghost"
          aria-pressed={decade === 'all'}
          onClick={() => setDecade('all')}
        >
          All years
        </button>
        {DECADES.map((d) => (
          <button
            key={d}
            type="button"
            className="btn btn-ghost"
            aria-pressed={decade === d}
            onClick={() => setDecade(d)}
          >
            {`${d}s`}
          </button>
        ))}
      </div>

      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.85rem' }}>
        {items.map((e) => (
          <li key={e.id} className="panel" style={{ display: 'grid', gridTemplateColumns: '5rem 1fr', gap: '1rem' }}>
            <div>
              <div className="display" style={{ fontSize: '1.4rem' }}>
                {e.year}
              </div>
              <span className={`badge badge-${e.classification}`}>
                {e.classification === 'historical' ? 'Historical' : 'Speculative'}
              </span>
            </div>
            <div>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>
                <Link to={`/exhibit/${e.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                  {e.title}
                </Link>
              </h2>
              <p style={{ margin: 0, color: 'var(--muted)' }}>{e.shortDescription}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
