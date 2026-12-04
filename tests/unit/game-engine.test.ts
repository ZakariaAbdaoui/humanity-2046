import { describe, expect, it } from 'vitest'
import {
  createMemoryGame,
  deterministicShuffle,
  reduceMemoryAction,
  type GameAction,
} from '../../src/features/games/engine/GameEngine'

describe('deterministicShuffle', () => {
  it('produces identical order for the same seed', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(deterministicShuffle(input, 'room-seed')).toEqual(deterministicShuffle(input, 'room-seed'))
  })

  it('changes order for different seeds', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(deterministicShuffle(input, 'a')).not.toEqual(deterministicShuffle(input, 'b'))
  })
})

describe('photo memory reducer', () => {
  it('builds two cards with the same image per pair', () => {
    const state = createMemoryGame({
      gameId: 'g1',
      seed: 'seed',
      pairs: [
        {
          pairId: 'p1',
          imageSrc: '/catalogue/phone.svg',
          label: 'Phone',
          hint: '',
        },
        {
          pairId: 'p2',
          imageSrc: '/catalogue/dna.svg',
          label: 'DNA',
          hint: '',
        },
      ],
    })
    expect(state.cards).toHaveLength(4)
    const phoneCards = state.cards.filter((c) => c.pairId === 'p1')
    expect(phoneCards).toHaveLength(2)
    expect(phoneCards[0].imageSrc).toBe(phoneCards[1].imageSrc)
  })

  it('rejects stale revisions and accepts valid flips', () => {
    const state = createMemoryGame({
      gameId: 'g1',
      seed: 'seed',
      pairs: [
        { pairId: 'p1', imageSrc: '/a.svg', label: 'A', hint: '' },
        { pairId: 'p2', imageSrc: '/b.svg', label: 'B', hint: '' },
      ],
    })

    const stale: GameAction = {
      gameId: 'g1',
      actionId: '1',
      playerId: 'u1',
      type: 'flip',
      cardId: state.cards[0].id,
      roundId: state.roundId,
      turn: 0,
      expectedRevision: 99,
      ts: Date.now(),
    }
    expect(reduceMemoryAction(state, stale).ok).toBe(false)

    const ok: GameAction = {
      ...stale,
      actionId: '2',
      expectedRevision: 0,
    }
    const result = reduceMemoryAction(state, ok)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.revision).toBe(1)
      expect(result.state.cards.find((c) => c.id === state.cards[0].id)?.faceUp).toBe(true)
      expect(result.state.cards.find((c) => c.id === state.cards[0].id)?.imageSrc).toBeTruthy()
    }
  })
})
