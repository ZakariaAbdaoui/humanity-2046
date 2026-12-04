import { useEffect, useRef, useState } from 'react'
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

/** Tableaux du domaine public du domaine public (public/masterpieces). */
const WALL = [
  { cls: 'w1', src: '/masterpieces/naufrage.jpg', alt: 'Le Naufrage, William Turner (1805)' },
  { cls: 'w2', src: '/masterpieces/mona-lisa.jpg', alt: 'La Joconde, Léonard de Vinci' },
  { cls: 'w3', src: '/masterpieces/grande-vague.jpg', alt: 'La Grande Vague de Kanagawa, Hokusai' },
  { cls: 'w4', src: '/masterpieces/nuit-etoilee.jpg', alt: 'La Nuit étoilée, Vincent van Gogh' },
  { cls: 'w5', src: '/masterpieces/le-cri.jpg', alt: 'Le Cri, Edvard Munch' },
  { cls: 'w6', src: '/masterpieces/metzinger.jpg', alt: 'Portrait de Jean Metzinger, Robert Delaunay' },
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
      <section aria-label="Le musée en chiffres" className="stats reveal">
        <div className="stat">
          <CountUp className="stat-value" to={40} />
          <span className="stat-label">années explorées</span>
        </div>
        <div className="stat">
          <CountUp className="stat-value" to={4} />
          <span className="stat-label">époques à visiter</span>
        </div>
        <div className="stat">
          <CountUp className="stat-value" to={historical} />
          <span className="stat-label">œuvres historiques</span>
        </div>
        <div className="stat">
          <CountUp className="stat-value" to={speculative} />
          <span className="stat-label">futurs imaginés</span>
        </div>
      </section>

      {/* ── Les quatre portes du hall ── */}
      <section aria-labelledby="eras-title" className="reveal">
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
      <section aria-labelledby="features-title" className="reveal">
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

      {/* ── Appel vers le jeu de paires ── */}
      <section className="cta-band reveal" aria-labelledby="game-cta">
        <div className="stack-sm">
          <p className="kicker">Jeu de mémoire</p>
          <h2 id="game-cta">Retrouvez les paires des chefs-d&apos;œuvre</h2>
          <p>
            Retournez les cartes, associez les œuvres du catalogue et des grands maîtres, et testez votre mémoire
            en solo.
          </p>
        </div>
        <div className="cluster">
          <Link className="btn btn-primary btn-lg" to="/memory">
            <IconGamepad /> Jouer
          </Link>
          <Link className="btn btn-secondary btn-lg" to="/museum">
            Le catalogue
          </Link>
        </div>
      </section>
    </div>
  )
}

/** Chiffre qui défile de 0 à sa valeur quand il apparaît à l'écran. */
function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(to)

  useEffect(() => {
    const el = ref.current
    const reduced =
      document.documentElement.dataset.reducedMotion === '1' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!el || reduced || !('IntersectionObserver' in window)) return
    let raf = 0
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1100)
        setValue(Math.round(to * (1 - Math.pow(1 - t, 3))))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      setValue(0)
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])

  return (
    <span ref={ref} className={className} aria-label={String(to)}>
      <span aria-hidden="true">{value}</span>
    </span>
  )
}
