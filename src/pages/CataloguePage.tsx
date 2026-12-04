import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  CATALOGUE,
  CATEGORIES,
  type Exhibit,
  type ExhibitClassification,
} from '../data/catalogue'
import { userCatalogue } from '../core/persistence/UserCatalogue'

export function CataloguePage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [classification, setClassification] = useState<ExhibitClassification | 'all'>('all')
  const [userPosts, setUserPosts] = useState<Exhibit[]>([])

  useEffect(() => {
    void userCatalogue.list().then(setUserPosts)
  }, [])

  const items = useMemo(() => {
    const merged = [...userPosts, ...CATALOGUE]
    const q = query.trim().toLowerCase()
    return merged
      .filter((e) => {
        if (category && e.category !== category) return false
        if (classification !== 'all' && e.classification !== classification) return false
        if (q) {
          const hay = `${e.title} ${e.shortDescription} ${e.tags.join(' ')}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))
  }, [query, category, classification, userPosts])

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 5vw, 3rem)' }}>
            Museum catalogue
          </h1>
          <p style={{ color: 'var(--muted)', marginTop: '0.5rem', marginBottom: 0 }}>
            Achievements from 2006–2046. Speculative entries are visually distinct.
          </p>
        </div>
        <Link className="btn btn-primary" to="/museum/post">
          Post an exhibit
        </Link>
      </header>

      <form
        className="panel"
        style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
        onSubmit={(e) => e.preventDefault()}
      >
        <label>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Keywords</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={inputStyle}
            placeholder="Search exhibits"
          />
        </label>
        <label>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
            Classification
          </span>
          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value as ExhibitClassification | 'all')}
            style={inputStyle}
          >
            <option value="all">Historical + speculative</option>
            <option value="historical">Historical only</option>
            <option value="speculative">Speculative only</option>
          </select>
        </label>
      </form>

      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        }}
      >
        {items.map((e) => (
          <li key={e.id}>
            <Link
              to={`/exhibit/${e.id}`}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
              className="panel"
            >
              <img
                src={e.image}
                alt={e.imageAlt}
                loading="lazy"
                width={320}
                height={200}
                style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: '0.25rem' }}
              />
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className={`badge badge-${e.classification}`}>
                  {e.classification === 'historical' ? 'Historical' : 'Speculative'}
                </span>
                <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{e.year}</span>
              </div>
              <h2 style={{ fontSize: '1.15rem', margin: '0.5rem 0 0.35rem' }}>{e.title}</h2>
              <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>{e.shortDescription}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const inputStyle: CSSProperties = {
  width: '100%',
  padding: '0.55rem 0.65rem',
  borderRadius: '0.35rem',
  border: '1px solid color-mix(in oklab, var(--ink) 18%, transparent)',
  background: 'var(--bg)',
  color: 'var(--ink)',
  font: 'inherit',
}
