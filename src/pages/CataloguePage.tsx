import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ExhibitCard, PageHeader } from '../components/ui'
import { IconGrid, IconPlus, IconRefresh, IconSearch, IconTrash } from '../components/ui/Icons'
import { userCatalogue } from '../core/persistence/UserCatalogue'
import { CATALOGUE, CATEGORIES, type Exhibit, type ExhibitClassification } from '../data/catalogue'
import {
  deleteCategory,
  restoreAllCategories,
  restoreCategory,
  useDeletedCategories,
} from '../data/categoryStore'
import { categoryLabel } from '../data/eras'

import { setExhibitHidden, useHiddenExhibits } from '../data/hiddenExhibits'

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
  const [managerOpen, setManagerOpen] = useState(false)
  const hidden = useHiddenExhibits()
  const deleted = useDeletedCategories()

  useEffect(() => {
    const refresh = () => { void userCatalogue.list().then(setUserPosts) }
    refresh()
    window.addEventListener('catalogue-change', refresh)
    return () => window.removeEventListener('catalogue-change', refresh)
  }, [])

  // Publications locales + catalogue intégré, sans les catégories supprimées.
  const all = [...userPosts.filter(post => !hidden.has(post.id)), ...CATALOGUE]
  const merged = useMemo(() => all.filter((e) => !deleted.includes(e.category)), [all, deleted])
  const activeCategories = CATEGORIES.filter((c) => !deleted.includes(c))

  // Le filtre courant pointe vers une catégorie supprimée : on le relâche.
  if (category && deleted.includes(category)) setCategory('')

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
          <>
            <button
              type="button"
              className="btn btn-secondary"
              aria-expanded={managerOpen}
              aria-controls="cat-manager"
              onClick={() => setManagerOpen((v) => !v)}
            >
              <IconGrid /> Gérer les catégories
            </button>
            <Link className="btn btn-primary" to="/museum/post">
              <IconPlus /> Publier une œuvre
            </Link>
          </>
        }
      />

      {userPosts.some(post => hidden.has(post.id)) && <details className="card">
        <summary>Œuvres masquées sur cet appareil</summary>
        <ul>{userPosts.filter(post => hidden.has(post.id)).map(post => <li key={post.id}>
          {post.title} <button className="btn btn-ghost btn-sm" onClick={() => setExhibitHidden(post.id, false)}>Réafficher</button>
        </li>)}</ul>
      </details>}
      <CategoryManager open={managerOpen} all={all} deleted={deleted} />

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
            {activeCategories.map((c) => (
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
        <ul className="grid-cards stagger" key={`${category}|${classification}|${deleted.length}`}>
          {items.map((e) => (
            <li key={e.id}>
              <ExhibitCard exhibit={e} />
              {'source' in e && <button className="btn btn-ghost btn-sm" aria-label={`Masquer sur cet appareil : ${e.title}`} onClick={() => setExhibitHidden(e.id, true)}>Masquer sur cet appareil</button>}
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

/* ─────────────── Gestion des catégories (suppression / restauration) ─────────────── */

function CategoryManager({ open, all, deleted }: { open: boolean; all: Exhibit[]; deleted: string[] }) {
  const [pending, setPending] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<string | null>(null)
  const [toast, setToast] = useState<{ category: string; key: number } | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of all) m.set(e.category, (m.get(e.category) ?? 0) + 1)
    return m
  }, [all])

  const active = CATEGORIES.filter((c) => !deleted.includes(c))
  const lastOne = active.length <= 1

  // Ouvre / ferme la boîte de confirmation native (focus piégé, Échap géré).
  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (pending && !d.open) d.showModal()
    if (!pending && d.open) d.close()
  }, [pending])

  // Le toast « Annuler » disparaît tout seul.
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(t)
  }, [toast])

  function confirmDelete() {
    const c = pending
    if (!c) return
    setPending(null)
    setLeaving(c) // la ligne glisse puis disparaît
    window.setTimeout(() => {
      if (deleteCategory(c)) setToast({ category: c, key: Date.now() })
      setLeaving(null)
    }, 320)
  }

  const pendingCount = pending ? (counts.get(pending) ?? 0) : 0

  return (
    <>
      <section
        id="cat-manager"
        className={`cat-collapse ${open ? 'is-open' : ''}`}
        aria-label="Gestion des catégories"
        inert={!open}
      >
        <div className="cat-collapse-inner">
          <div className="card cat-manager">
            <div className="cat-manager-head">
              <h2 className="card-title">Catégories</h2>
              <p className="muted small">
                Supprimer une catégorie masque ses œuvres du catalogue et de la chronologie. Vous pourrez la
                restaurer à tout moment.
              </p>
            </div>

            <ul className="cat-list">
              {active.map((c) => (
                <li key={c} className={`cat-row ${leaving === c ? 'is-leaving' : ''}`}>
                  <span className="cat-name">{categoryLabel(c)}</span>
                  <span className="chip-count" title="Œuvres dans cette catégorie">
                    {counts.get(c) ?? 0}
                  </span>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => setPending(c)}
                    disabled={lastOne || leaving !== null}
                    aria-label={`Supprimer la catégorie ${categoryLabel(c)}`}
                    title={lastOne ? 'Il faut garder au moins une catégorie' : 'Supprimer'}
                  >
                    <IconTrash width={18} height={18} />
                  </button>
                </li>
              ))}
            </ul>

            {deleted.length > 0 ? (
              <div className="cat-deleted">
                <div className="cluster" style={{ justifyContent: 'space-between' }}>
                  <h3 className="small muted">Supprimées ({deleted.length})</h3>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={restoreAllCategories}>
                    <IconRefresh width={16} height={16} /> Tout restaurer
                  </button>
                </div>
                <ul className="chips">
                  {deleted.map((c) => (
                    <li key={c} className="pop-in">
                      <button type="button" className="chip chip-restore" onClick={() => restoreCategory(c)}>
                        <IconRefresh width={14} height={14} /> {categoryLabel(c)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="del-title"
        onClose={() => setPending(null)}
        onClick={(e) => e.target === e.currentTarget && setPending(null)}
      >
        <div className="modal-body">
          <div className="modal-icon">
            <IconTrash />
          </div>
          <h2 id="del-title">Supprimer « {pending ? categoryLabel(pending) : ''} » ?</h2>
          <p className="muted">
            {pendingCount > 0
              ? `${pendingCount} œuvre${pendingCount > 1 ? 's' : ''} ser${pendingCount > 1 ? 'ont' : 'a'} masquée${pendingCount > 1 ? 's' : ''} du catalogue.`
              : 'Aucune œuvre n’est classée dans cette catégorie.'}{' '}
            Rien n&apos;est effacé : vous pourrez la restaurer.
          </p>
          <div className="cluster modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)} autoFocus>
              Annuler
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>
              <IconTrash width={16} height={16} /> Supprimer
            </button>
          </div>
        </div>
      </dialog>

      <div className="toast-region" role="status" aria-live="polite">
        {toast ? (
          <div className="toast" key={toast.key}>
            <span>
              Catégorie <strong>{categoryLabel(toast.category)}</strong> supprimée
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                restoreCategory(toast.category)
                setToast(null)
              }}
            >
              Annuler
            </button>
          </div>
        ) : null}
      </div>
    </>
  )
}
