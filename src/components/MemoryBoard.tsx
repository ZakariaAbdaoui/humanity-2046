import { useEffect, useRef, useState } from 'react'
import { CATALOGUE } from '../data/catalogue'
import type { MemoryGameState } from '../features/games/engine/GameEngine'
import { Img } from './ui'

/** Durée pendant laquelle deux cartes différentes restent visibles (ms). */
const PEEK_MS = 900

/** Repli local d'une photo de carte, retrouvé via l'id de l'œuvre (= pairId). */
const FALLBACKS = new Map(CATALOGUE.map((e) => [e.id, e.imageFallback]))

/**
 * Plateau de cartes réutilisable (jeu solo et session collaborative).
 *
 * Le moteur (GameEngine) retourne immédiatement une paire ratée face cachée :
 * le joueur ne voyait donc jamais sa deuxième carte. Ce composant ajoute un
 * « coup d'œil » purement visuel : la 2ᵉ carte reste affichée PEEK_MS avant
 * que l'action ne soit réellement appliquée. L'état partagé n'est pas modifié.
 */
export function MemoryBoard({
  game,
  onFlip,
  columns,
  disabled = false,
}: {
  game: MemoryGameState
  onFlip: (cardId: string) => void
  disabled?: boolean
  columns?: number
}) {
  const [peek, setPeek] = useState<string[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  useEffect(() => {
    if (!game.lastMiss) return
    setPeek(game.lastMiss)
    const timeout = setTimeout(() => setPeek([]), PEEK_MS)
    return () => { clearTimeout(timeout); setPeek([]) }
  }, [game.lastMiss])

  function handle(cardId: string) {
    if (peek.length) return // un coup d'œil est en cours : on attend
    const first = game.flipped.length === 1 ? game.cards.find((c) => c.id === game.flipped[0]) : null
    const card = game.cards.find((c) => c.id === cardId)
    if (!game.players && first && card && first.pairId !== card.pairId) {
      setPeek([first.id, card.id])
      timer.current = setTimeout(() => {
        setPeek([])
        onFlip(cardId)
      }, PEEK_MS)
      return
    }
    onFlip(cardId)
  }

  return (
    <ul
      className="memory-grid"
      aria-label="Plateau de cartes"
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {game.cards.map((card, index) => {
        const peeking = peek.includes(card.id)
        const revealed = card.faceUp || card.matched || peeking
        return (
          <li key={card.id}>
            <button
              type="button"
              className={[
                'memory-card',
                revealed ? 'is-revealed' : '',
                card.matched ? 'is-matched' : '',
                peeking && peek[1] === card.id ? 'is-miss' : '',
              ].join(' ')}
              disabled={disabled || peek.length > 0 || revealed || game.completed}
              onClick={() => handle(card.id)}
              aria-label={revealed ? `Carte ${index + 1} : photo de ${card.label}` : `Carte ${index + 1}, face cachée`}
            >
              <span className="memory-card-inner">
                <span className="memory-face memory-back" aria-hidden="true">
                  <span>M</span>
                </span>
                <span className="memory-face memory-front" aria-hidden="true">
                  {/* Image insérée seulement une fois révélée : aucune réponse dans le DOM. */}
                  {revealed ? (
                    <Img src={card.imageSrc} fallback={FALLBACKS.get(card.pairId)} alt="" draggable={false} />
                  ) : null}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
