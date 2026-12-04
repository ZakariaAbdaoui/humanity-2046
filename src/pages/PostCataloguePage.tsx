import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Field, FileDrop, PageHeader } from '../components/ui'
import { IconCamera } from '../components/ui/Icons'
import { loadOrCreateIdentity } from '../core/persistence/identity'
import { userCatalogue, type UserExhibit } from '../core/persistence/UserCatalogue'
import { type ExhibitClassification } from '../data/catalogue'
import { getActiveCategories, useDeletedCategories } from '../data/categoryStore'
import { categoryLabel } from '../data/eras'
import { sessionManager } from '../features/sessions/SessionManager'
import { uuid } from '../utils/id'
import { compressImageFile } from '../utils/image'

import { announcePost, validatePublicPost } from '../core/persistence/PublicCatalogue'

export function PostCataloguePage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [year, setYear] = useState(2046)
  const deletedCategories = useDeletedCategories()
  const categories = getActiveCategories()
  const [category, setCategory] = useState<string>(() => getActiveCategories()[0])
  if (deletedCategories.includes(category)) setCategory(categories[0])
  const [classification, setClassification] = useState<ExhibitClassification>('speculative')
  const [description, setDescription] = useState('')
  const [problem, setProblem] = useState('')
  const [innovation, setInnovation] = useState('')
  const [impact, setImpact] = useState('')
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [imageAlt, setImageAlt] = useState('')
  const [authorId, setAuthorId] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [shareToSession, setShareToSession] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const [shared, setShared] = useState(true)
  const inSession = !!sessionManager.getCurrent()

  useEffect(() => {
    void loadOrCreateIdentity().then((id) => {
      setAuthorId(id.userId)
      setAuthorName(id.displayName)
    })
    setShareToSession(!!sessionManager.getCurrent())
  }, [])

  async function onFile(file: File | null) {
    if (!file) return
    setError(null)
    try {
      const { dataUrl } = await compressImageFile(file)
      setImageDataUrl(dataUrl)
      setPreview(dataUrl)
      if (!imageAlt) setImageAlt(file.name.replace(/\.[^.]+$/, ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!imageDataUrl) {
      setError("Ajoutez une photographie pour l'œuvre")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const id = `post_${uuid()}`
      const exhibit: UserExhibit = {
        id,
        title: title.trim(),
        year,
        category,
        shortDescription: description.trim().slice(0, 160),
        detailedDescription: description.trim(),
        image: imageDataUrl,
        imageAlt: imageAlt.trim() || title.trim(),
        classification,
        problemAddressed: problem.trim() || 'Sujet proposé par un visiteur',
        innovation: innovation.trim() || title.trim(),
        impact: impact.trim() || 'Partagé avec la communauté du musée',
        sources:
          classification === 'speculative'
            ? [{ label: 'Contribution de visiteur — spéculative, pas une affirmation historique' }]
            : [{ label: 'Note historique proposée par un visiteur — à vérifier de manière indépendante' }],
        imageAttribution: `Envoyée par ${authorName}`,
        tags: ['user-post', classification],
        authorId,
        authorName,
        createdAt: Date.now(),
        source: 'local-post', shared,
      }
      if (shared) validatePublicPost(exhibit)
      await userCatalogue.save(exhibit)
      announcePost(exhibit)

      if (shareToSession && sessionManager.getCurrent()) {
        sessionManager.addExhibitContribution({
          title: exhibit.title,
          year: exhibit.year,
          description: exhibit.detailedDescription,
          authorId,
          authorName,
          image: exhibit.image,
          imageAlt: exhibit.imageAlt,
          category: exhibit.category,
          classification: exhibit.classification,
        })
      }

      navigate(`/exhibit/${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="narrow" style={{ marginInline: 'auto' }}>
      <PageHeader
        back={{ to: '/museum', label: 'Retour au catalogue' }}
        kicker="Contribuer"
        title="Publier une œuvre"
        lead="Ajoutez une œuvre accompagnée d'une photographie. Choisissez qui pourra la recevoir."
      />

      <form className="stack fade-up" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}

        {/* 1. L'essentiel */}
        <section className="card form" aria-labelledby="s-essentials">
          <h2 id="s-essentials" className="card-title">
            L&apos;essentiel
          </h2>
          <Field label="Titre">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <div className="form-row">
            <Field label="Année" hint="Entre 2006 et 2046">
              <input
                className="input"
                type="number"
                min={2006}
                max={2046}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                required
              />
            </Field>
            <Field label="Classification">
              <select
                className="select"
                value={classification}
                onChange={(e) => setClassification(e.target.value as ExhibitClassification)}
              >
                <option value="speculative">Futur spéculatif</option>
                <option value="historical">Historique (documenté)</option>
              </select>
            </Field>
          </div>
          <Field label="Catégorie">
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Description">
            <textarea
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
            />
          </Field>
        </section>

        {/* 2. Le cartel détaillé (facultatif) */}
        <section className="card form" aria-labelledby="s-details">
          <div>
            <h2 id="s-details" className="card-title">
              Le cartel
            </h2>
            <p className="muted small">Facultatif — des valeurs par défaut sont utilisées si vous laissez vide.</p>
          </div>
          <Field label="Problème traité">
            <input className="input" value={problem} onChange={(e) => setProblem(e.target.value)} />
          </Field>
          <Field label="Innovation">
            <input className="input" value={innovation} onChange={(e) => setInnovation(e.target.value)} />
          </Field>
          <Field label="Impact">
            <input className="input" value={impact} onChange={(e) => setImpact(e.target.value)} />
          </Field>
        </section>

        {/* 3. La photographie */}
        <section className="card form" aria-labelledby="s-photo">
          <h2 id="s-photo" className="card-title">
            La photographie
          </h2>
          {preview ? (
            <div className="frame">
              <img
                src={preview}
                alt={imageAlt || "Aperçu de l'œuvre sélectionnée"}
                style={{ maxHeight: 300 }}
              />
            </div>
          ) : null}
          <FileDrop
            label={preview ? 'Remplacer la photo' : 'Choisir une photo'}
            hint="JPG, PNG ou WebP — compressée automatiquement"
            accept="image/*"
            required={!imageDataUrl}
            onFile={(f) => void onFile(f)}
          />
          <Field label="Texte alternatif" hint="Décrivez l'image pour les lecteurs d'écran.">
            <input className="input" value={imageAlt} onChange={(e) => setImageAlt(e.target.value)} required />
          </Field>
        </section>

        {/* 4. Publication */}
        <section className="card form">
          <label className="check">
            <input type="checkbox" checked={shared} onChange={e => setShared(e.target.checked)} />
            Publier dans le catalogue partagé avec tous les visiteurs
          </label>
          <p className="muted small">Les visiteurs reçoivent une copie lorsqu’un navigateur qui possède l’œuvre est en ligne.</p>
          <label className="check">
            <input
              type="checkbox"
              checked={shareToSession}
              onChange={(e) => setShareToSession(e.target.checked)}
              disabled={!inSession}
            />
            <span>
              Partager aussi dans la session collaborative active
              {!inSession ? (
                <span className="muted">
                  {' '}
                  (<Link to="/session">rejoignez d&apos;abord une session</Link>)
                </span>
              ) : null}
            </span>
          </label>
          <div className="cluster" style={{ justifyContent: 'space-between' }}>
            <span className="meta">
              <IconCamera width={16} height={16} /> Publié par <strong>{authorName || '…'}</strong>
              <Link to="/login" className="small">
                changer
              </Link>
            </span>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Publication…' : "Publier l'œuvre"}
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}
