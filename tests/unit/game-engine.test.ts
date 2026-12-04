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

it('gives each player exactly two flips and credits the matching player', () => {
  let state = createMemoryGame({
    gameId: 'match', seed: 'test', players: ['alice', 'bob'],
    pairs: ['a', 'b'].map(pairId => ({ pairId, imageSrc: '', label: pairId, hint: '' })),
  })
  function flip(playerId: string, cardId: string) {
    const result = reduceMemoryAction(state, {
      gameId: state.gameId, actionId: cardId, playerId, type: 'flip', cardId,
      roundId: state.roundId, turn: state.turn, expectedRevision: state.revision, ts: 0,
    })
    if (result.ok) state = result.state
    return result.ok
  }
  expect(flip('bob', 'a:a')).toBe(false)
  expect(flip('alice', 'a:a')).toBe(true)
  expect(flip('bob', 'a:b')).toBe(false)
  expect(flip('alice', 'b:a')).toBe(true)
  expect(state.lastMiss).toEqual(['a:a', 'b:a'])
  expect(flip('alice', 'a:b')).toBe(false)
  expect(flip('bob', 'b:a')).toBe(true)
  expect(flip('bob', 'b:b')).toBe(true)
  expect(state.scores).toEqual({ bob: 1 })
  expect(flip('bob', 'a:a')).toBe(false)
  expect(flip('alice', 'a:a')).toBe(true)
  expect(flip('alice', 'a:b')).toBe(true)
  expect(state.completed).toBe(true)
  expect(state.scores).toEqual({ alice: 1, bob: 1 })
})
