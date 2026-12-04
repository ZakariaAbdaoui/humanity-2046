import { Link } from 'react-router-dom'
import { Ornament } from '../components/ui'
import {
  IconArrowRight,
  IconDatabase,
  IconGamepad,
  IconShield,
  IconUsers,
  IconWifi,
} from '../components/ui/Icons'
import { CATALOGUE } from '../data/catalogue'
import { ERAS } from '../data/eras'

/** Tableaux du domaine public déjà livrés avec le jeu (public/memoria/masterpieces). */
const WALL = [
  { cls: 'w1', src: '/memoria/masterpieces/naufrage.jpg', alt: 'Le Naufrage, William Turner (1805)' },
  { cls: 'w2', src: '/memoria/masterpieces/mona-lisa.jpg', alt: 'La Joconde, Léonard de Vinci' },
  { cls: 'w3', src: '/memoria/masterpieces/grande-vague.jpg', alt: 'La Grande Vague de Kanagawa, Hokusai' },
  { cls: 'w4', src: '/memoria/masterpieces/nuit-etoilee.jpg', alt: 'La Nuit étoilée, Vincent van Gogh' },
  { cls: 'w5', src: '/memoria/masterpieces/le-cri.jpg', alt: 'Le Cri, Edvard Munch' },
  { cls: 'w6', src: '/memoria/masterpieces/metzinger.jpg', alt: 'Portrait de Jean Metzinger, Robert Delaunay' },
]

const FEATURES = [
  {
    icon: <IconWifi />,
    title: 'Pair-à-pair',
    text: 'Chat, contributions et parties transitent par des canaux WebRTC chiffrés — aucun serveur de collaboration.',
  },
  {
    icon: <IconDatabase />,
    title: 'Local-first',
    text: 'Chaque visiteur garde une réplique complète dans IndexedDB, exportable et restaurable à tout moment.',
  },
  {
    icon: <IconUsers />,
    title: 'Visites à plusieurs',
    text: "Créez une salle, partagez le lien d'invitation et enrichissez ensemble l'exposition du futur.",
  },
  {
    icon: <IconShield />,
    title: 'Honnête par conception',
    text: 'Faits documentés et futurs imaginés sont toujours distingués, par le texte et par la forme.',
  },
]

export function LandingPage() {
  const historical = CATALOGUE.filter((e) => e.classification === 'historical').length
  const speculative = CATALOGUE.length - historical

  return (
    <div className="stack-lg">
      {/* ── Héros : le salon de l'Époque I ── */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy fade-up">
          <p className="kicker">Nuit de l&apos;Info 2026 · Défi AXOPEN</p>
          <h1 id="hero-title" className="hero-title">
            HUMANITY 2046
            <em>le musée de notre mémoire</em>
          </h1>
          <p className="lead">
            Traversez quarante ans de réalisations humaines, de 2006 à 2046. Explorez seul ou à plusieurs, en
            pair-à-pair — sans serveur de collaboration entre vous.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to="/entrance">
              Entrer dans le musée <IconArrowRight />
            </Link>
            <Link className="btn btn-secondary btn-lg" to="/session">
              Créer une visite collaborative
            </Link>
          </div>
          <ul className="hero-trust">
            <li>
              <IconWifi /> WebRTC · PeerJS
            </li>
            <li>
              <IconDatabase /> IndexedDB · Yjs
            </li>
            <li>
              <IconShield /> WCAG 2.2 AA
            </li>
          </ul>
        </div>

        <div className="salon-wall fade-up" style={{ animationDelay: '120ms' }} aria-label="Mur de tableaux du salon">
          {WALL.map((w) => (
            <div key={w.cls} className={`frame frame-thin ${w.cls}`}>
              <img src={w.src} alt={w.alt} loading="eager" decoding="async" />
            </div>
          ))}
          <div className="salon-plaque" aria-hidden="true">
            <strong>Époque I</strong>
            <span>2006 — 2015 · Salon classique</span>
          </div>
        </div>
      </section>

      {/* ── Chiffres clés ── */}
      <section aria-label="Le musée en chiffres" className="stats">
        <div className="stat">
          <span className="stat-value">40</span>
          <span className="stat-label">années explorées</span>
        </div>
        <div className="stat">
          <span className="stat-value">4</span>
          <span className="stat-label">époques à visiter</span>
        </div>
        <div className="stat">
          <span className="stat-value">{historical}</span>
          <span className="stat-label">œuvres historiques</span>
        </div>
        <div className="stat">
          <span className="stat-value">{speculative}</span>
          <span className="stat-label">futurs imaginés</span>
        </div>
      </section>

      {/* ── Les quatre portes du hall ── */}
      <section aria-labelledby="eras-title">
        <div className="section-head">
          <p className="kicker">Le hall du musée</p>
          <h2 id="eras-title">Quatre portes, quatre époques</h2>
          <p className="lead">
            Chaque salle raconte une décennie. Les deux dernières sont des prévisions : à vous de les rendre réelles.
          </p>
        </div>
        <div className="era-doors stagger">
          {ERAS.map((era) => (
            <Link
              key={era.id}
              to={`/timeline?era=${era.id}`}
              className="era-door"
              style={{ ['--era' as string]: `var(--era-${era.id})` }}
            >
              <div className="era-glass" aria-hidden="true">
                <span>{era.roman}</span>
              </div>
              <div className="era-body">
                <span className="era-years">
                  {era.from} — {era.to}
                </span>
                <h3>{era.title}</h3>
                <p>{era.summary}</p>
                <span className="era-cta">
                  {era.forecast ? 'Voir les prévisions' : 'Visiter la salle'} <IconArrowRight />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Ornament />

      {/* ── Pourquoi ce musée est différent ── */}
      <section aria-labelledby="features-title">
        <div className="section-head">
          <p className="kicker">Débranchez le serveur</p>
          <h2 id="features-title">Un musée qui vous appartient</h2>
        </div>
        <div className="features stagger">
          {FEATURES.map((f) => (
            <article key={f.title} className="card feature">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Appel vers le jeu 3D ── */}
      <section className="cta-band" aria-labelledby="game-cta">
        <div className="stack-sm">
          <p className="kicker">Expérience 3D</p>
          <h2 id="game-cta">Réveillez-vous en 2046 avec MNÉMO</h2>
          <p>
            Parcourez les salles du musée à la première personne, guidé par l&apos;IA du musée, et redécouvrez les
            chefs-d&apos;œuvre qui ont traversé le temps.
          </p>
        </div>
        <div className="cluster">
          <Link className="btn btn-primary btn-lg" to="/game">
            <IconGamepad /> Lancer MEMORIA
          </Link>
          <Link className="btn btn-secondary btn-lg" to="/museum">
            Le catalogue
          </Link>
        </div>
      </section>
    </div>
  )
}
