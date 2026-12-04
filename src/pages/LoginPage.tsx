import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Field, PageHeader } from '../components/ui'
import { IconArrowRight, IconShield } from '../components/ui/Icons'
import {
  continueAsGuest,
  listProfiles,
  loadOrCreateIdentity,
  loginProfile,
  registerProfile,
  type UserProfile,
} from '../core/persistence/identity'

import { VisitorLogin } from '../components/VisitorLogin'

type Tab = 'visitor' | 'guest' | 'login' | 'register'

const TABS: ReadonlyArray<readonly [Tab, string]> = [
  ['guest', 'Invité'],
  ['visitor', 'Compte visiteur'],
  ['login', 'Connexion locale'],
  ['register', 'Créer un profil'],
]

export function LoginPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('guest')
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
      setCurrent(`${id.displayName}${id.mode === 'profile' && id.handle ? ` (@${id.handle})` : id.mode === 'visitor' ? ' · compte visiteur' : ' · invité'}`)
      setGuestName(id.displayName)
    })
    void listProfiles().then(setProfiles)
  }, [])

  /** Enveloppe commune : état « occupé », gestion d'erreur, redirection. */
  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      navigate('/museum')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const onGuest = (e: FormEvent) => {
    e.preventDefault()
    void run(() => continueAsGuest(guestName))
  }
  const onLogin = (e: FormEvent) => {
    e.preventDefault()
    void run(() => loginProfile(handle, pin || undefined))
  }
  const onRegister = (e: FormEvent) => {
    e.preventDefault()
    void run(() => registerProfile({ handle, displayName: displayName || handle, pin: pin || undefined }))
  }

  /** Navigation clavier entre onglets (flèches gauche/droite), motif ARIA « tabs ». */
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length
    setTab(TABS[next][0])
    document.getElementById(`tab-${TABS[next][0]}`)?.focus()
  }

  return (
    <div className="narrow-sm" style={{ marginInline: 'auto' }}>
      <PageHeader
        kicker="Facultatif"
        title="Votre carte de visiteur"
        lead="Entrez en invité, utilisez un profil local ou retrouvez votre identité sur plusieurs appareils avec une clé privée."
      />

      <div className="stack fade-up">
        {current ? (
          <Alert tone="info">
            Connecté en tant que <strong>{current}</strong>
          </Alert>
        ) : null}

        <div role="tablist" aria-label="Options de connexion" className="tabs">
          {TABS.map(([id, label], i) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              className="tab"
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? <Alert>{error}</Alert> : null}

        <div className="card" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'guest' ? (
            <form className="form" onSubmit={onGuest}>
              <Field label="Nom affiché" hint="Visible par les autres visiteurs d'une session collaborative.">
                <input className="input" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
              </Field>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                Entrer en invité <IconArrowRight />
              </button>
            </form>
          ) : null}

          {tab === 'visitor' && <VisitorLogin />}
          {tab === 'login' ? (
            <form className="form" onSubmit={onLogin}>
              <Field label="Identifiant">
                <input
                  className="input"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  required
                  autoComplete="username"
                />
              </Field>
              <Field label="Code PIN" hint="Seulement si vous en avez défini un.">
                <input
                  className="input"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  autoComplete="current-password"
                />
              </Field>
              <p className="muted small">
                {profiles.length > 0
                  ? `Profils sur cet appareil : ${profiles.map((p) => p.handle).join(', ')}`
                  : "Aucun profil local pour l'instant — créez-en un d'abord."}
              </p>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                Se connecter localement
              </button>
            </form>
          ) : null}

          {tab === 'register' ? (
            <form className="form" onSubmit={onRegister}>
              <Field label="Identifiant" hint="3 à 24 caractères : lettres, chiffres, _ ou -">
                <input
                  className="input"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  required
                  pattern="[A-Za-z0-9_-]{3,24}"
                  title="3 à 24 caractères : lettres, chiffres, _ ou -"
                  autoComplete="username"
                />
              </Field>
              <Field label="Nom affiché">
                <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </Field>
              <Field label="Code PIN (facultatif)">
                <input
                  className="input"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                Créer le profil sur cet appareil
              </button>
            </form>
          ) : null}
        </div>

        <div className="cluster" style={{ justifyContent: 'space-between' }}>
          <span className="meta">
            <IconShield width={16} height={16} /> Données de visite stockées localement
          </span>
          <Link to="/museum">Passer — voir le catalogue</Link>
        </div>
      </div>
    </div>
  )
}
