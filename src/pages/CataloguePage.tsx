import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ExhibitCard, PageHeader } from '../components/ui'
import { IconPlus, IconSearch } from '../components/ui/Icons'
import { userCatalogue } from '../core/persistence/UserCatalogue'
import { CATALOGUE, CATEGORIES, type Exhibit, type ExhibitClassification } from '../data/catalogue'
import { categoryLabel } from '../data/eras'

type ClassFilter = ExhibitClassification | 'all'

const CLASS_FILTERS: Array<[ClassFilter, string]> = [
  ['all', 'Toutes les œuvres'],
  ['historical', 'Historiques'],
  ['speculative', 'Spéculatives'],
]

export function CataloguePage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [classification, setClassification] = useState<ClassFilter>('all')
  const [userPosts, setUserPosts] = useState<Exhibit[]>([])

  useEffect(() => {
    void userCatalogue.list().then(setUserPosts)
  }, [])

  // Publications locales + catalogue intégré (logique de filtrage inchangée).
  const merged = useMemo(() => [...userPosts, ...CATALOGUE], [userPosts])

  const items = useMemo(() => {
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
  }, [merged, query, category, classification])

  // Compteurs affichés dans les puces (avant filtre de classification).
  const counts = useMemo(() => {
    const base = merged.filter((e) => !category || e.category === category)
    return {
      all: base.length,
      historical: base.filter((e) => e.classification === 'historical').length,
      speculative: base.filter((e) => e.classification === 'speculative').length,
    }
  }, [merged, category])

  const hasFilters = query !== '' || category !== '' || classification !== 'all'
  const reset = () => {
    setQuery('')
    setCategory('')
    setClassification('all')
  }

  return (
    <>
      <PageHeader
        kicker="Collections permanentes"
        title="Le catalogue du musée"
        lead="Les réalisations de 2006 à 2046. Les œuvres spéculatives sont toujours signalées comme telles."
        actions={
          <Link className="btn btn-primary" to="/museum/post">
            <IconPlus /> Publier une œuvre
          </Link>
        }
      />

      <form className="card filter-bar fade-up" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="field">
          <span className="sr-only">Mots-clés</span>
          <span className="input-icon">
            <IconSearch />
            <input
              className="input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une œuvre, un thème, un mot-clé…"
            />
          </span>
        </label>
        <label className="field">
          <span className="sr-only">Catégorie</span>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Toutes les catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <div className="chips" role="group" aria-label="Classification">
          {CLASS_FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="chip"
              aria-pressed={classification === value}
              onClick={() => setClassification(value)}
            >
              {label} <span className="chip-count">{counts[value]}</span>
            </button>
          ))}
        </div>
      </form>

      <div className="results-bar" aria-live="polite">
        <span>
          {items.length} œuvre{items.length > 1 ? 's' : ''} exposée{items.length > 1 ? 's' : ''}
        </span>
        {hasFilters ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            Réinitialiser les filtres
          </button>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul className="grid-cards stagger">
          {items.map((e) => (
            <li key={e.id}>
              <ExhibitCard exhibit={e} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<IconSearch />}
          title="Aucune œuvre ne correspond"
          action={
            <button type="button" className="btn btn-secondary" onClick={reset}>
              Réinitialiser les filtres
            </button>
          }
        >
          Essayez un autre mot-clé ou élargissez la catégorie.
        </EmptyState>
      )}
    </>
  )
}
