import { describe, expect, it } from 'vitest'
import { decodeIncoming, encodeBinaryFrame, encodeJsonMessage } from '../../src/core/p2p/framing'
import { createEnvelope } from '../../src/types/protocol'
import { MessageRouter } from '../../src/core/p2p/MessageRouter'

describe('protocol framing', () => {
  it('round-trips JSON envelopes', () => {
    const env = createEnvelope({
      sessionId: 's_12345678',
      senderId: 'u_12345678',
      senderPeerId: 'peerA',
      type: 'CHAT_MESSAGE',
      payload: { text: 'hello' },
    })
    const decoded = decodeIncoming(encodeJsonMessage(env))
    expect(decoded.type).toBe('CHAT_MESSAGE')
    expect(decoded.payload).toEqual({ text: 'hello' })
  })

  it('round-trips binary CRDT frames without JSON corruption', () => {
    const env = createEnvelope({
      sessionId: 's_12345678',
      senderId: 'u_12345678',
      senderPeerId: 'peerA',
      type: 'CRDT_UPDATE',
      payload: null,
    })
    const bytes = new Uint8Array([1, 2, 3, 250, 0])
    const frame = encodeBinaryFrame(env, bytes)
    const decoded = decodeIncoming(frame)
    expect(decoded.type).toBe('CRDT_UPDATE')
    expect(Array.from(decoded.binaryPayload ?? [])).toEqual([1, 2, 3, 250, 0])
  })
})

describe('MessageRouter', () => {
  it('deduplicates message ids', () => {
    const router = new MessageRouter()
    let count = 0
    router.on('PING', () => {
      count += 1
    })
    const msg = createEnvelope({
      sessionId: 's_12345678',
      senderId: 'u_12345678',
      senderPeerId: 'peerA',
      type: 'PING',
      payload: {},
      id: 'same-id-0001',
    })
    expect(router.route(msg, 'peerA')).toBe(true)
    expect(router.route(msg, 'peerA')).toBe(false)
    expect(count).toBe(1)
  })
})
