import { useEffect, useState } from 'react'
import { PageHeader } from '../components/ui'
import { IconCheck, IconEye, IconType } from '../components/ui/Icons'
import {
  applyFontScale,
  applyReduceMotion,
  getFontScale,
  getReduceMotion,
} from '../utils/preferences'

const COMMITMENTS = [
  "Lien « Aller au contenu » sur chaque page",
  'Catalogue, chronologie et cartes de mémoire utilisables au clavier',
  "Région « live » pour l'état de connexion de la session",
  'Badges historique / spéculatif distingués par la forme et le texte, pas seulement la couleur',
  'Contrastes conformes AA dans les deux thèmes (Salon et Hall)',
]

export function AccessibilityPage() {
  const [fontScale, setFontScale] = useState(getFontScale)
  const [reduceMotion, setReduceMotion] = useState(getReduceMotion)

  // Les réglages s'appliquent immédiatement et sont restaurés au prochain chargement (main.tsx).
  useEffect(() => applyFontScale(fontScale), [fontScale])
  useEffect(() => applyReduceMotion(reduceMotion), [reduceMotion])

  return (
    <div className="narrow" style={{ marginInline: 'auto' }}>
      <PageHeader
        kicker="Pour tous les visiteurs"
        title="Accessibilité"
        lead="Le musée vise les principes WCAG 2.2 AA : accès clavier, structure sémantique, contrastes, mouvement réduit et libellés clairs."
      />

      <div className="stack fade-up">
        <section className="card">
          <div className="setting">
            <div className="cluster" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <span className="fact-icon" aria-hidden="true">
                <IconType />
              </span>
              <div>
                <h2>Taille du texte</h2>
                <p>Agrandit l&apos;ensemble de l&apos;interface.</p>
              </div>
            </div>
            <span className="value-pill" aria-hidden="true">
              {Math.round(fontScale * 100)} %
            </span>
          </div>
          <div className="range-row">
            <span className="small" aria-hidden="true">
              A
            </span>
            <input
              type="range"
              min={0.9}
              max={1.4}
              step={0.05}
              value={fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
              aria-label="Taille du texte"
              aria-valuetext={`${Math.round(fontScale * 100)} %`}
            />
            <span style={{ fontSize: '1.3rem' }} aria-hidden="true">
              A
            </span>
          </div>
        </section>

        <section className="card">
          <label className="setting" style={{ cursor: 'pointer' }}>
            <span className="cluster" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <span className="fact-icon" aria-hidden="true">
                <IconEye />
              </span>
              {/* Contenu « phrasing » uniquement dans un <label> (HTML valide) */}
              <span>
                <span className="setting-title">Réduire les animations</span>
                <span className="setting-desc">Désactive transitions, apparitions et effets de retournement.</span>
              </span>
            </span>
            <span className="switch">
              <input
                type="checkbox"
                role="switch"
                checked={reduceMotion}
                onChange={(e) => setReduceMotion(e.target.checked)}
              />
              <span className="switch-track" aria-hidden="true" />
            </span>
          </label>
        </section>

        <section className="card" aria-labelledby="commit-title">
          <h2 id="commit-title" className="card-title" style={{ marginBottom: 'var(--space-4)' }}>
            Nos engagements
          </h2>
          <ul className="check-list">
            {COMMITMENTS.map((c) => (
              <li key={c}>
                <IconCheck />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
