import { uuid } from '../../../utils/id'

export type GameActionType = 'flip' | 'reset' | 'complete'

export type GameAction = {
  gameId: string
  actionId: string
  playerId: string
  type: GameActionType
  cardId?: string
  roundId: string
  turn: number
  expectedRevision: number
  ts: number
}

export type CardSide = {
  id: string
  pairId: string
  /** Accessible name — not shown as the primary face (photos are). */
  label: string
  hint: string
  imageSrc: string
}

export type MemoryPairInput = {
  pairId: string
  /** Same photo used on both matching cards. */
  imageSrc: string
  label: string
  hint: string
}

export type MemoryGameState = {
  gameId: string
  mode: 'cooperative' | 'competitive'
  players?: string[]
  lastMiss?: string[]
  seed: string
  revision: number
  turn: number
  roundId: string
  cards: Array<CardSide & { faceUp: boolean; matched: boolean }>
  flipped: string[]
  scores: Record<string, number>
  matchedPairs: number
  totalPairs: number
  completed: boolean
  unlockedExhibitId?: string
}

export type GameError = { ok: false; reason: string }
export type GameOk = { ok: true; state: MemoryGameState }

/** Mulberry32 seeded PRNG for deterministic shuffle */
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashSeed(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items]
  const rand = mulberry32(hashSeed(seed))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function createMemoryGame(input: {
  gameId: string
  seed: string
  players?: string[]
  pairs: MemoryPairInput[]
  unlockedExhibitId?: string
}): MemoryGameState {
  // Two identical photos per pair — find both matching images.
  const sides: CardSide[] = input.pairs.flatMap((p) => [
    {
      id: `${p.pairId}:a`,
      pairId: p.pairId,
      label: p.label,
      hint: p.hint,
      imageSrc: p.imageSrc,
    },
    {
      id: `${p.pairId}:b`,
      pairId: p.pairId,
      label: p.label,
      hint: p.hint,
      imageSrc: p.imageSrc,
    },
  ])
  const shuffled = deterministicShuffle(sides, input.seed)
  return {
    gameId: input.gameId,
    mode: input.players ? 'competitive' : 'cooperative',
    ...(input.players && { players: input.players }),
    seed: input.seed,
    revision: 0,
    turn: 0,
    roundId: uuid(),
    cards: shuffled.map((c) => ({ ...c, faceUp: false, matched: false })),
    flipped: [],
    scores: {},
    matchedPairs: 0,
    totalPairs: input.pairs.length,
    completed: false,
    unlockedExhibitId: input.unlockedExhibitId,
  }
}

export function validateMemoryAction(state: MemoryGameState, action: GameAction): boolean {
  if (action.gameId !== state.gameId) return false
  if (state.players && (action.turn !== state.turn || action.roundId !== state.roundId || action.playerId !== state.players[state.turn % state.players.length])) return false
  if (action.expectedRevision !== state.revision) return false
  if (state.completed && action.type !== 'reset') return false
  if (action.type === 'flip') {
    if (!action.cardId) return false
    const card = state.cards.find((c) => c.id === action.cardId)
    if (!card || card.matched || card.faceUp) return false
    if (state.flipped.length >= 2) return false
  }
  return true
}

export function reduceMemoryAction(state: MemoryGameState, action: GameAction): GameOk | GameError {
  if (!validateMemoryAction(state, action)) {
    return { ok: false, reason: 'Invalid or stale action' }
  }

  const next: MemoryGameState = structuredClone(state)

  if (action.type === 'reset') {
    const rebuilt = createMemoryGame({
      gameId: state.gameId,
      seed: `${state.seed}:r${state.revision + 1}`,
      pairs: uniquePairsFromState(state),
      players: state.players,
      unlockedExhibitId: state.unlockedExhibitId,
    })
    rebuilt.revision = state.revision + 1
    return { ok: true, state: rebuilt }
  }

  if (action.type === 'flip' && action.cardId) {
    const card = next.cards.find((c) => c.id === action.cardId)!
    delete next.lastMiss
    card.faceUp = true
    next.flipped.push(card.id)

    if (next.flipped.length === 2) {
      const [aId, bId] = next.flipped
      const a = next.cards.find((c) => c.id === aId)!
      const b = next.cards.find((c) => c.id === bId)!
      if (a.pairId === b.pairId) {
        a.matched = true
        b.matched = true
        next.matchedPairs += 1
        next.scores[action.playerId] = (next.scores[action.playerId] ?? 0) + 1
        next.flipped = []
        if (next.matchedPairs >= next.totalPairs) {
          next.completed = true
        }
      } else {
        next.flipped = []
        if (next.players) next.lastMiss = [aId, bId]
        a.faceUp = false
        b.faceUp = false
      }
      next.turn += 1
    }

    next.revision += 1
    next.roundId = action.roundId
    return { ok: true, state: next }
  }

  return { ok: false, reason: 'Unsupported action' }
}

function uniquePairsFromState(state: MemoryGameState): MemoryPairInput[] {
  const map = new Map<string, MemoryPairInput>()
  for (const card of state.cards) {
    if (!map.has(card.pairId)) {
      map.set(card.pairId, {
        pairId: card.pairId,
        imageSrc: card.imageSrc,
        label: card.label,
        hint: card.hint,
      })
    }
  }
  return [...map.values()]
}
