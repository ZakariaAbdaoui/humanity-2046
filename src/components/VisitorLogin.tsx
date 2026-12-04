import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Field } from '../components/ui'
import { saveVisitorIdentity } from '../core/persistence/identity'

export function VisitorLogin() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [issued, setIssued] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(create: boolean) {
    setBusy(true)
    setError('')
    try {
      const headers = new Headers(create ? { 'X-Visitor-Action': 'create' } : { Authorization: 'Bearer ' + key.trim() })
      const response = await fetch('/api/visitor-login', { method: 'POST', headers, cache: 'no-store' })
      if (!response.ok) throw new Error(response.status === 401 ? 'Clé de visiteur invalide.' : 'Connexion indisponible.')
      const result = await response.json()
      if (create) {
        setKey(result.key)
        setIssued(true)
      } else {
        await saveVisitorIdentity(result.userId, name)
        navigate('/museum')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion indisponible.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="form" onSubmit={e => { e.preventDefault(); void submit(false) }}>
    <Field label="Nom affiché"><input className="input" value={name} maxLength={60} onChange={e => setName(e.target.value)} /></Field>
    <Field label="Clé privée de visiteur" hint={issued ? 'Enregistrez cette clé dans votre gestionnaire de mots de passe avant de continuer.' : 'Utilisez la même clé sur vos appareils pour retrouver votre identité.'}>
      <input className="input" type={issued ? 'text' : 'password'} autoComplete="off" spellCheck={false} required value={key} onChange={e => setKey(e.target.value)} />
    </Field>
    {error && <Alert>{error}</Alert>}
    <button type="submit" disabled={busy || !key.trim()} className="btn btn-primary">Se connecter avec la clé</button>
    {!issued && <button type="button" disabled={busy} className="btn btn-secondary" onClick={() => void submit(true)}>Créer une clé de visiteur</button>}
  </form>
}
