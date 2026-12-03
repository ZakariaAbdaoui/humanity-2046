import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  continueAsGuest,
  listProfiles,
  loadOrCreateIdentity,
  loginProfile,
  registerProfile,
  type UserProfile,
} from '../core/persistence/identity'

export function LoginPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<'guest' | 'login' | 'register'>('guest')
  const [guestName, setGuestName] = useState('')
  const [handle, setHandle] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [pin, setPin] = useState('')
  const [profiles, setProfiles] = useState<UserProfile[]>([])
  const [current, setCurrent] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void loadOrCreateIdentity().then((id) => {
      setCurrent(`${id.displayName}${id.mode === 'profile' && id.handle ? ` (@${id.handle})` : ' · guest'}`)
      setGuestName(id.displayName)
    })
    void listProfiles().then(setProfiles)
  }, [])

  async function onGuest(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await continueAsGuest(guestName)
      navigate('/museum')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function onLogin(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await loginProfile(handle, pin || undefined)
      navigate('/museum')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function onRegister(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await registerProfile({
        handle,
        displayName: displayName || handle,
        pin: pin || undefined,
      })
      navigate('/museum')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem', maxWidth: '32rem' }}>
      <header>
        <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 5vw, 2.8rem)' }}>
          Optional login
        </h1>
        <p style={{ color: 'var(--muted)' }}>
          Login is optional and stays on this device. There is no central account server — choose
          guest access, or a local profile with an optional PIN.
        </p>
        {current ? (
          <p role="status">
            Signed in as <strong>{current}</strong>
          </p>
        ) : null}
      </header>

      <div role="tablist" aria-label="Login options" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {(
          [
            ['guest', 'Continue as guest'],
            ['login', 'Local login'],
            ['register', 'Create local profile'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="btn btn-ghost"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      ) : null}

      {tab === 'guest' ? (
        <form className="panel" onSubmit={onGuest} style={{ display: 'grid', gap: '0.75rem' }}>
          <label>
            Display name
            <input value={guestName} onChange={(e) => setGuestName(e.target.value)} style={field} />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Enter museum as guest
          </button>
        </form>
      ) : null}

      {tab === 'login' ? (
        <form className="panel" onSubmit={onLogin} style={{ display: 'grid', gap: '0.75rem' }}>
          <label>
            Handle
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              required
              autoComplete="username"
              style={field}
            />
          </label>
          <label>
            PIN (if you set one)
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoComplete="current-password"
              style={field}
            />
          </label>
          {profiles.length > 0 ? (
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
              Profiles on this device: {profiles.map((p) => p.handle).join(', ')}
            </p>
          ) : (
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
              No local profiles yet — create one first.
            </p>
          )}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Sign in locally
          </button>
        </form>
      ) : null}

      {tab === 'register' ? (
        <form className="panel" onSubmit={onRegister} style={{ display: 'grid', gap: '0.75rem' }}>
          <label>
            Handle
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              required
              pattern="[A-Za-z0-9_-]{3,24}"
              title="3–24 characters: letters, numbers, _ or -"
              autoComplete="username"
              style={field}
            />
          </label>
          <label>
            Display name
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={field} />
          </label>
          <label>
            Optional PIN
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoComplete="new-password"
              style={field}
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Create profile on this device
          </button>
        </form>
      ) : null}

      <p>
        <Link to="/museum">Skip — browse catalogue</Link>
      </p>
    </section>
  )
}

const field: CSSProperties = {
  display: 'block',
  width: '100%',
  marginTop: '0.25rem',
  padding: '0.55rem 0.65rem',
  borderRadius: '0.35rem',
  border: '1px solid color-mix(in oklab, var(--ink) 18%, transparent)',
  background: 'var(--bg)',
  color: 'var(--ink)',
  font: 'inherit',
}
