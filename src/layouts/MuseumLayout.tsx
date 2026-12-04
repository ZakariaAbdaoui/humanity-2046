import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BrandMark, IconClose, IconGamepad, IconMenu, IconMoon, IconSun } from '../components/ui/Icons'
import { loadOrCreateIdentity } from '../core/persistence/identity'
import { useScrollReveal } from '../utils/useScrollReveal'
import { applyTheme, getTheme, type Theme } from '../utils/preferences'

/** Ailes du musée — même ordre et mêmes routes que la version d'origine. */
const LINKS = [
  { to: '/museum', label: 'Catalogue', end: true },
  { to: '/museum/post', label: 'Publier' },
  { to: '/timeline', label: 'Chronologie' },
  { to: '/session', label: 'Collaborer' },
  { to: '/archives', label: 'Archives' },
  { to: '/accessibility', label: 'Accessibilité' },
  // Nouvelle section : jeu de paires en solo (cartes photo du catalogue)
  { to: '/memory', label: 'Jeu', game: true },
]

const FOOTER_EXPLORE = LINKS.slice(0, 3)
const FOOTER_VISIT = [
  { to: '/entrance', label: 'Prologue' },
  { to: '/session', label: 'Visite collaborative' },
  { to: '/memory', label: 'Jeu de paires' },
  { to: '/login', label: 'Profil visiteur' },
]

export function MuseumLayout() {
  const [theme, setTheme] = useState<Theme>(getTheme)
  const [who, setWho] = useState('Invité')
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => applyTheme(theme), [theme])

  // Identité locale rafraîchie à chaque navigation (ex. après connexion).
  useEffect(() => {
    void loadOrCreateIdentity().then((id) => {
      setWho(id.mode === 'profile' && id.handle ? `@${id.handle}` : id.displayName)
    })
  }, [location.pathname])

  // Changement de page : fermer le menu mobile (ajustement pendant le rendu,
  // sans effet en cascade) puis remonter en haut de page.
  const [prevPath, setPrevPath] = useState(location.pathname)
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname)
    setMenuOpen(false)
  }
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  // Menu mobile : Échap pour fermer + blocage du défilement en arrière-plan.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  // En-tête qui se resserre au défilement + apparitions au scroll.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useScrollReveal(location.pathname)

  const initial = who.replace(/^@/, '').charAt(0).toUpperCase() || '?'
  const nextTheme = theme === 'dark' ? 'Hall (clair)' : 'Salon (sombre)'

  const navItems = (
    <ul className="nav-list">
      {LINKS.map((l) => (
        <li key={l.to}>
          <NavLink
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              ['nav-link', l.game ? 'nav-game' : '', isActive ? 'active' : ''].filter(Boolean).join(' ')
            }
          >
            {l.game ? <IconGamepad width={16} height={16} /> : null}
            {l.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onFocus={(e) => e.currentTarget.classList.add('is-focused')}
        onBlur={(e) => e.currentTarget.classList.remove('is-focused')}
      >
        Aller au contenu
      </a>

      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="HUMANITY 2046 — accueil">
            <BrandMark className="brand-mark" />
            <span>
              <span className="brand-title">HUMANITY 2046</span>
              <span className="brand-sub">Musée de la Mémoire</span>
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="nav">
            {navItems}
          </nav>

          <div className="header-actions">
            <Link to="/login" className="user-chip" title="Profil visiteur (facultatif)">
              <span className="avatar" aria-hidden="true">
                {initial}
              </span>
              <span className="user-chip-label">{who}</span>
            </Link>
            <button
              type="button"
              className="icon-btn theme-toggle"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={`Passer au thème ${nextTheme}`}
              title={`Thème ${nextTheme}`}
            >
              <span key={theme} className="theme-icon">
                {theme === 'dark' ? <IconSun /> : <IconMoon />}
              </span>
            </button>
            <button
              type="button"
              className="icon-btn nav-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <IconClose /> : <IconMenu />}
            </button>
          </div>
        </div>
      </header>

      {/* Tiroir mobile : rendu en permanence pour l'animation, masqué via CSS (visibility). */}
      <nav id="mobile-nav" aria-label="Navigation mobile" className={`mobile-nav ${menuOpen ? 'open' : ''}`}>
        {navItems}
      </nav>

      <main id="main" className="site-main" tabIndex={-1}>
        <div className="container">
          {/* La clé relance l'animation d'entrée à chaque changement de salle */}
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="stack-sm">
            <Link to="/" className="brand">
              <BrandMark className="brand-mark" />
              <span>
                <span className="brand-title">HUMANITY 2046</span>
                <span className="brand-sub">Nuit de l&apos;Info 2026</span>
              </span>
            </Link>
            <p className="muted small" style={{ maxWidth: '26rem' }}>
              Un musée local-first : les échanges collaboratifs voyagent en pair-à-pair via PeerJS / WebRTC,
              sans serveur de collaboration au milieu.
            </p>
          </div>
          <nav aria-label="Explorer">
            <h2>Explorer</h2>
            <ul>
              {FOOTER_EXPLORE.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Visiter">
            <h2>Visiter</h2>
            <ul>
              {FOOTER_VISIT.map((l) => (
                <li key={l.to + l.label}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="container footer-note">
          Les œuvres spéculatives sont clairement signalées et ne sont pas présentées comme des faits historiques.
        </div>
      </footer>
    </>
  )
}
