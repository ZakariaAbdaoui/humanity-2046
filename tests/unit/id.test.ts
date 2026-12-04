import { describe, expect, it, vi } from 'vitest'
import { randomId, uuid } from '../../src/utils/id'

describe('uuid / randomId', () => {
  it('returns RFC-like UUID when randomUUID is missing', () => {
    const original = globalThis.crypto
    vi.stubGlobal('crypto', {
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) arr[i] = i
        return arr
      },
    })
    const value = uuid()
    expect(value).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    vi.stubGlobal('crypto', original)
  })

  it('randomId produces hex of expected length', () => {
    expect(randomId(8)).toHaveLength(16)
  })
})
