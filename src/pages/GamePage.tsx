import { PageHeader } from '../components/ui'
import { IconExternal } from '../components/ui/Icons'

const GAME_URL = '/memoria/index.html'

/**
 * MEMORIA — le jeu 3D du musée, embarqué comme build statique autonome
 * (public/memoria/). Il tourne dans son propre cadre et ne touche jamais
 * à la session pair-à-pair, au catalogue ni à l'identité de HUMANITY 2046.
 */
export function GamePage() {
  return (
    <>
      <PageHeader
        kicker="Récit interactif · 2006 → 2046"
        title="MEMORIA"
        lead="Réveillez-vous dans le Musée de la Mémoire en 2046 et traversez quatre époques avec MNÉMO, l'IA du musée."
        actions={
          <a className="btn btn-primary" href={GAME_URL} target="_blank" rel="noopener">
            Plein écran <IconExternal />
          </a>
        }
      />

      {/* Le cadre doré reprend les tableaux du salon de l'Époque I */}
      <div className="game-frame fade-up">
        <iframe
          src={GAME_URL}
          title="MEMORIA — musée 3D de la mémoire humaine"
          allow="fullscreen; autoplay"
          allowFullScreen
        />
      </div>

      <div className="tips">
        <div className="tip">
          <kbd>Clic</kbd>
          <span>Cliquez dans le jeu pour commencer la visite.</span>
        </div>
        <div className="tip">
          <kbd>Échap</kbd>
          <span>Ouvre les réglages et libère la souris.</span>
        </div>
        <div className="tip">
          <kbd>🔊</kbd>
          <span>Idéal sur Chrome ou Edge, accélération matérielle et son activés.</span>
        </div>
      </div>

      <p className="muted small" style={{ marginTop: 'var(--space-5)' }}>
        Les époques III et IV sont des prévisions spéculatives, pas des faits historiques.
      </p>
    </>
  )
}
