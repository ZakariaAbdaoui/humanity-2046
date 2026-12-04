import { useState, type ImgHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Exhibit, ExhibitClassification } from '../../data/catalogue'
import { IconAlert, IconArrowLeft, IconCheck, IconUpload } from './Icons'

/* ─────────────────────────────────────────────────────────────
 * Composants d'interface partagés.
 * Ils remplacent les styles inline répétés dans chaque page :
 * une seule source de vérité visuelle (classes de index.css).
 * ───────────────────────────────────────────────────────────── */

/** En-tête de page : surtitre, titre, chapeau et actions optionnelles. */
export function PageHeader({
  kicker,
  title,
  lead,
  actions,
  back,
}: {
  kicker?: string
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
}) {
  return (
    <header className="page-header fade-up">
      <div className="page-header-text">
        {back ? (
          <Link to={back.to} className="back-link">
            <IconArrowLeft width={16} height={16} /> {back.label}
          </Link>
        ) : null}
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1>{title}</h1>
        {lead ? <p className="lead">{lead}</p> : null}
      </div>
      {actions ? <div className="cluster">{actions}</div> : null}
    </header>
  )
}

/** Libellé + champ + aide, avec association label/input native. */
export function Field({
  label,
  hint,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

/** Message d'alerte accessible (role=alert pour les erreurs, status sinon). */
export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success' | 'info'
  children: ReactNode
}) {
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'success' ? <IconCheck /> : <IconAlert />}
      <div>{children}</div>
    </div>
  )
}

/** Badge historique / spéculatif — forme + texte, jamais la couleur seule. */
export function ClassificationBadge({
  value,
  long = false,
}: {
  value: ExhibitClassification
  long?: boolean
}) {
  const label =
    value === 'historical'
      ? long
        ? 'Réalisation historique'
        : 'Historique'
      : long
        ? 'Futur spéculatif'
        : 'Spéculatif'
  return <span className={`badge badge-${value}`}>{label}</span>
}

/**
 * Image avec repli : si la photo distante (Wikimedia Commons) ne charge pas —
 * hors ligne, réseau filtré — on affiche l'illustration locale d'origine.
 */
export function Img({
  src,
  fallback,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { src: string; fallback?: string }) {
  // On mémorise *quelle* source a échoué : si `src` change, on retente.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const current = failedSrc === src && fallback ? fallback : src
  return (
    <img
      {...rest}
      src={current}
      referrerPolicy="no-referrer"
      onError={() => {
        if (fallback && failedSrc !== src) setFailedSrc(src)
      }}
    />
  )
}

/** Carte d'œuvre du catalogue : image dans un cadre doré + cartel. */
export function ExhibitCard({ exhibit, headingLevel = 2 }: { exhibit: Exhibit; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <Link to={`/exhibit/${exhibit.id}`} className="card card-interactive exhibit-card">
      <div className="exhibit-card-media">
        <div className="frame frame-thin">
          <Img
            src={exhibit.image}
            fallback={exhibit.imageFallback}
            alt={exhibit.imageAlt}
            loading="lazy"
            decoding="async"
            width={320}
            height={200}
          />
        </div>
      </div>
      <div className="exhibit-card-body">
        <div className="meta">
          <span className="card-year">{exhibit.year}</span>
          <ClassificationBadge value={exhibit.classification} />
        </div>
        <Heading>{exhibit.title}</Heading>
        <p>{exhibit.shortDescription}</p>
      </div>
    </Link>
  )
}

/** Zone de dépôt de fichier : l'input natif couvre toute la zone (clavier OK). */
export function FileDrop({
  label,
  hint,
  accept,
  required,
  onFile,
}: {
  label: string
  hint?: string
  accept: string
  required?: boolean
  onFile: (file: File | null) => void
}) {
  return (
    <label className="dropzone">
      <IconUpload />
      <strong>{label}</strong>
      {hint ? <span className="small">{hint}</span> : null}
      <input
        type="file"
        accept={accept}
        required={required}
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
    </label>
  )
}

/** État vide illustré. */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      {icon}
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  )
}

/** Séparateur ornemental doré. */
export function Ornament() {
  return (
    <div className="ornament" aria-hidden="true">
      <span />
    </div>
  )
}
