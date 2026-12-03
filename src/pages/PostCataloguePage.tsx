import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CATEGORIES, type ExhibitClassification } from '../data/catalogue'
import { loadOrCreateIdentity } from '../core/persistence/identity'
import { userCatalogue, type UserExhibit } from '../core/persistence/UserCatalogue'
import { sessionManager } from '../features/sessions/SessionManager'
import { compressImageFile } from '../utils/image'
import { uuid } from '../utils/id'

export function PostCataloguePage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [year, setYear] = useState(2046)
  const [category, setCategory] = useState<string>(CATEGORIES[0])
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
      setError('Please add a photo for the exhibit')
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
        problemAddressed: problem.trim() || 'Visitor-contributed topic',
        innovation: innovation.trim() || title.trim(),
        impact: impact.trim() || 'Shared with the museum community',
        sources:
          classification === 'speculative'
            ? [{ label: 'Visitor contribution — speculative / not a historical claim' }]
            : [{ label: 'Visitor-submitted historical note — verify independently' }],
        imageAttribution: `Uploaded by ${authorName}`,
        tags: ['user-post', classification],
        authorId,
        authorName,
        createdAt: Date.now(),
        source: 'local-post',
      }
      await userCatalogue.save(exhibit)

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
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem', maxWidth: '40rem' }}>
      <header>
        <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 5vw, 2.8rem)' }}>
          Post to the catalogue
        </h1>
        <p style={{ color: 'var(--muted)' }}>
          Add an exhibit with a photograph. Speculative futures must stay clearly labeled. Photos are
          stored locally; if you are in a collaborative session you can also share the post with peers.
        </p>
        <p>
          <Link to="/museum">← Back to catalogue</Link>
          {' · '}
          <Link to="/login">Optional login</Link>
        </p>
      </header>

      {error ? (
        <p role="alert" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      ) : null}

      <form className="panel" onSubmit={onSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required style={field} />
        </label>
        <div style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
          <label>
            Year
            <input
              type="number"
              min={2006}
              max={2046}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              required
              style={field}
            />
          </label>
          <label>
            Classification
            <select
              value={classification}
              onChange={(e) => setClassification(e.target.value as ExhibitClassification)}
              style={field}
            >
              <option value="speculative">Speculative future</option>
              <option value="historical">Historical (documented)</option>
            </select>
          </label>
        </div>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={field}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={4} style={field} />
        </label>
        <label>
          Problem addressed
          <input value={problem} onChange={(e) => setProblem(e.target.value)} style={field} />
        </label>
        <label>
          Innovation
          <input value={innovation} onChange={(e) => setInnovation(e.target.value)} style={field} />
        </label>
        <label>
          Impact
          <input value={impact} onChange={(e) => setImpact(e.target.value)} style={field} />
        </label>
        <label>
          Photograph
          <input
            type="file"
            accept="image/*"
            required={!imageDataUrl}
            onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            style={{ ...field, padding: '0.4rem' }}
          />
        </label>
        <label>
          Image alternative text
          <input value={imageAlt} onChange={(e) => setImageAlt(e.target.value)} required style={field} />
        </label>
        {preview ? (
          <img
            src={preview}
            alt={imageAlt || 'Selected exhibit preview'}
            style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: '0.35rem' }}
          />
        ) : null}
        <label style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={shareToSession}
            onChange={(e) => setShareToSession(e.target.checked)}
            disabled={!sessionManager.getCurrent()}
          />
          Also share into the active collaborative session
          {!sessionManager.getCurrent() ? ' (join a session first)' : ''}
        </label>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.85rem' }}>
          Posting as <strong>{authorName || '…'}</strong>
        </p>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Publishing…' : 'Publish exhibit'}
        </button>
      </form>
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
