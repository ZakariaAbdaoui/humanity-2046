import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { loadOrCreateIdentity } from '../core/persistence/identity'

const links = [
  { to: '/museum', label: 'Catalogue' },
  { to: '/museum/post', label: 'Post' },
  { to: '/timeline', label: 'Timeline' },
  { to: '/session', label: 'Collaborate' },
  { to: '/archives', label: 'Archives' },
  { to: '/accessibility', label: 'Accessibility' },
]

export function MuseumLayout() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('h2046.theme') as 'dark' | 'light') || 'dark'
  })
  const [who, setWho] = useState('Guest')
  const location = useLocation()

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('h2046.theme', theme)
  }, [theme])

  useEffect(() => {
    void loadOrCreateIdentity().then((id) => {
      setWho(id.mode === 'profile' && id.handle ? `@${id.handle}` : id.displayName)
    })
  }, [location.pathname])

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onFocus={(e) => e.currentTarget.classList.add('is-focused')}
        onBlur={(e) => e.currentTarget.classList.remove('is-focused')}
      >
        Skip to content
      </a>
      <header className="museum-shell" style={{ paddingTop: '1.25rem', paddingBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="display" style={{ fontSize: '1.35rem' }}>
              HUMANITY 2046
            </div>
            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
              Decentralized interactive museum
            </div>
          </Link>
          <nav aria-label="Primary">
            <ul
              style={{
                listStyle: 'none',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.75rem',
                margin: 0,
                padding: 0,
              }}
            >
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    style={({ isActive }) => ({
                      textDecoration: 'none',
                      color: isActive ? 'var(--accent)' : 'var(--ink)',
                      fontWeight: isActive ? 600 : 500,
                    })}
                  >
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <Link to="/login" className="btn btn-ghost" style={{ textDecoration: 'none' }}>
              {who} · Login
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-pressed={theme === 'light'}
            >
              {theme === 'dark' ? 'Light gallery' : 'Dark gallery'}
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="museum-shell" tabIndex={-1} style={{ paddingBottom: '3rem' }}>
        <Outlet />
      </main>
      <footer
        className="museum-shell"
        style={{ paddingBottom: '2rem', color: 'var(--muted)', fontSize: '0.85rem' }}
      >
        <p>
          Collaborative data travels peer-to-peer via PeerJS/WebRTC. Speculative exhibits are clearly
          labeled and are not historical facts.
        </p>
      </footer>
    </>
  )
}
