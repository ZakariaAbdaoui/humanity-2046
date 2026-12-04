import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MemoryBoard } from '../components/MemoryBoard'
import { PageHeader } from '../components/ui'
import { IconArrowRight, IconRefresh, IconUsers } from '../components/ui/Icons'
import { CATALOGUE } from '../data/catalogue'
import {
  createMemoryGame,
  reduceMemoryAction,
  type MemoryGameState,
  type MemoryPairInput,
} from '../features/games/engine/GameEngine'
import { uuid } from '../utils/id'

/* ──────────────────────────────────────────────────────────────
 * Jeu de paires (solo) — nouvelle section « Jeu » de la navigation.
 * Réutilise le moteur déterministe GameEngine (le même que la session
 * collaborative) ; seul l'état est local à la page.
 * ────────────────────────────────────────────────────────────── */

type Deck = 'catalogue' | 'chefs'
type Level = 'facile' | 'normal' | 'expert'

/** Chefs-d'œuvre du domaine public, déjà livrés avec le jeu MEMORIA (hors ligne). */
const MASTERPIECES: MemoryPairInput[] = [
  ['mona-lisa', 'La Joconde — Léonard de Vinci'],
  ['nuit-etoilee', 'La Nuit étoilée — Vincent van Gogh'],
  ['naufrage', 'Le Naufrage — William Turner'],
  ['le-cri', 'Le Cri — Edvard Munch'],
  ['grande-vague', 'La Grande Vague de Kanagawa — Hokusai'],
  ['composition-vii', 'Composition VII — Vassily Kandinsky'],
  ['metzinger', 'Portrait de Jean Metzinger — Robert Delaunay'],
].map(([id, label]) => ({
  pairId: `art:${id}`,
  imageSrc: `/memoria/masterpieces/${id}.jpg`,
  label,
  hint: `Chef-d'œuvre : ${label}`,
}))

const CATALOGUE_PAIRS: MemoryPairInput[] = CATALOGUE.map((e) => ({
  pairId: e.id,
  imageSrc: e.image,
  label: e.title,
  hint: `Photo de l'œuvre ${e.year}`,
}))

const DECKS: Record<Deck, { label: string; pairs: MemoryPairInput[] }> = {
  catalogue: { label: 'Photos réelles', pairs: CATALOGUE_PAIRS },
  chefs: { label: "Chefs-d'œuvre", pairs: MASTERPIECES },
}

const LEVELS: Record<Level, { label: string; pairs: number }> = {
  facile: { label: 'Facile', pairs: 4 },
  normal: { label: 'Normal', pairs: 6 },
  expert: { label: 'Expert', pairs: 99 }, // = tout le paquet
}

type Best = { moves: number; seconds: number }
const bestKey = (d: Deck, l: Level) => `h2046.memory.best.${d}.${l}`

function readBest(d: Deck, l: Level): Best | null {
  try {
    const raw = localStorage.getItem(bestKey(d, l))
    return raw ? (JSON.parse(raw) as Best) : null
  } catch {
    return null
  }
}

/** Mélange aléatoire (Fisher–Yates) pour choisir quelles paires jouer. */
function pick<T>(items: T[], n: number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, Math.min(n, a.length))
}

function newGame(deck: Deck, level: Level): MemoryGameState {
  const seed = uuid()
  return createMemoryGame({
    gameId: `solo:${seed}`,
    seed,
    pairs: pick(DECKS[deck].pairs, LEVELS[level].pairs),
    unlockedExhibitId: deck === 'catalogue' ? 'soil-memory-banks-2046' : undefined,
  })
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function MemoryGamePage() {
  const [deck, setDeck] = useState<Deck>('catalogue')
  const [level, setLevel] = useState<Level>('normal')
  const [game, setGame] = useState<MemoryGameState>(() => newGame('catalogue', 'normal'))
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [best, setBest] = useState<Best | null>(() => readBest('catalogue', 'normal'))
  const [newRecord, setNewRecord] = useState(false)

  // Chronomètre : tourne seulement entre le premier coup et la victoire.
  const running = startedAt !== null && !game.completed
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [running])

  const seconds = startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0
  const moves = game.turn

  function restart(d = deck, l = level) {
    setGame(newGame(d, l))
    setStartedAt(null)
    setNewRecord(false)
    setBest(readBest(d, l))
  }

  function flip(cardId: string) {
    const t = Date.now()
    if (startedAt === null) setStartedAt(t)
    setNow(t)
    const result = reduceMemoryAction(game, {
      gameId: game.gameId,
      actionId: uuid(),
      playerId: 'solo',
      type: 'flip',
      cardId,
      roundId: game.roundId,
      turn: game.turn,
      expectedRevision: game.revision,
      ts: t,
    })
    if (!result.ok) return
    setGame(result.state)

    // Victoire : enregistrer le record (moins de coups, puis moins de temps).
    if (result.state.completed) {
      const finalSeconds = Math.round((t - (startedAt ?? t)) / 1000)
      const score = { moves: result.state.turn, seconds: finalSeconds }
      const prev = readBest(deck, level)
      if (!prev || score.moves < prev.moves || (score.moves === prev.moves && score.seconds < prev.seconds)) {
        try {
          localStorage.setItem(bestKey(deck, level), JSON.stringify(score))
        } catch {
          /* stockage indisponible */
        }
        setBest(score)
        setNewRecord(true)
      }
    }
  }

  const progress = useMemo(() => (game.matchedPairs / game.totalPairs) * 100, [game])

  return (
    <>
      <PageHeader
        kicker="Jeu · Mémoire"
        title="Le jeu des paires"
        lead="Retournez les cartes deux par deux et retrouvez les photographies identiques. Moins de coups, meilleur score !"
        actions={
          <Link className="btn btn-secondary" to="/session">
            <IconUsers /> Jouer à plusieurs
          </Link>
        }
      />

      <div className="game-layout">
        {/* ── Panneau latéral : réglages + score ── */}
        <aside className="card game-side" aria-label="Réglages et score">
          <div className="score-grid" role="status" aria-live="off">
            <div className="score">
              <strong>{moves}</strong>
              <span>Coups</span>
            </div>
            <div className="score">
              <strong>{fmt(seconds)}</strong>
              <span>Temps</span>
            </div>
            <div className="score">
              <strong>
                {game.matchedPairs}/{game.totalPairs}
              </strong>
              <span>Paires</span>
            </div>
          </div>

          <div
            className="progress"
            role="progressbar"
            aria-label="Paires trouvées"
            aria-valuemin={0}
            aria-valuemax={game.totalPairs}
            aria-valuenow={game.matchedPairs}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <div className="option-group">
            <span className="field-label">Paquet</span>
            <div className="chips" role="group" aria-label="Paquet de cartes">
              {(Object.keys(DECKS) as Deck[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className="chip"
                  aria-pressed={deck === d}
                  onClick={() => {
                    setDeck(d)
                    restart(d, level)
                  }}
                >
                  {DECKS[d].label}
                </button>
              ))}
            </div>
          </div>

          <div className="option-group">
            <span className="field-label">Difficulté</span>
            <div className="chips" role="group" aria-label="Difficulté">
              {(Object.keys(LEVELS) as Level[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  className="chip"
                  aria-pressed={level === l}
                  onClick={() => {
                    setLevel(l)
                    restart(deck, l)
                  }}
                >
                  {LEVELS[l].label}
                </button>
              ))}
            </div>
          </div>

          <p className="muted small">
            Record :{' '}
            {best ? (
              <strong style={{ color: 'var(--ink)' }}>
                {best.moves} coups · {fmt(best.seconds)}
              </strong>
            ) : (
              'aucun pour l’instant'
            )}
          </p>

          <button type="button" className="btn btn-ghost btn-block" onClick={() => restart()}>
            <IconRefresh /> Nouvelle partie
          </button>
        </aside>

        {/* ── Plateau ── */}
        <section className="stack" aria-label="Plateau de jeu">
          {game.completed ? (
            <div className="win-banner" role="status">
              <p className="kicker" style={{ color: '#ecd096' }}>
                {newRecord ? 'Nouveau record !' : 'Bravo'}
              </p>
              <h2>Mémoire restaurée</h2>
              <p>
                {moves} coups en {fmt(seconds)}.
                {game.unlockedExhibitId ? ' Vous avez débloqué un souvenir perdu de 2046.' : ''}
              </p>
              <div className="cluster" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn btn-primary" onClick={() => restart()}>
                  <IconRefresh /> Rejouer
                </button>
                {game.unlockedExhibitId ? (
                  <Link className="btn btn-secondary" to={`/exhibit/${game.unlockedExhibitId}`}>
                    Voir le souvenir <IconArrowRight />
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* `key` : remonte le plateau à chaque nouvelle partie (annule un coup d'œil en cours). */}
          <MemoryBoard key={game.gameId} game={game} onFlip={flip} />
        </section>
      </div>
    </>
  )
}
