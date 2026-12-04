import { z } from 'zod'
import { uuid } from '../utils/id'

export const PROTOCOL_VERSION = 1 as const
export const MAX_JSON_PAYLOAD_BYTES = 256_000
export const MAX_BINARY_PAYLOAD_BYTES = 512_000

export const MessageTypeSchema = z.enum([
  'HELLO',
  'PEER_LIST',
  'PING',
  'PONG',
  'PRESENCE_UPDATE',
  'SYNC_REQUEST',
  'SYNC_RESPONSE',
  'STATE_VECTOR',
  'CRDT_UPDATE',
  'CHAT_MESSAGE',
  'GAME_ACTION',
  'GAME_CHECKPOINT',
  'GAME_COORDINATOR_CHANGE',
  'ASSET_REQUEST',
  'ASSET_METADATA',
  'ASSET_CHUNK',
  'ASSET_COMPLETE',
  'ERROR',
])

export type MessageType = z.infer<typeof MessageTypeSchema>

export const EnvelopeSchema = z.object({
  v: z.literal(PROTOCOL_VERSION),
  id: z.string().min(8),
  sessionId: z.string().min(8),
  senderId: z.string().min(8),
  senderPeerId: z.string().min(1),
  type: MessageTypeSchema,
  ts: z.number().int().nonnegative(),
  payload: z.unknown(),
})

export type Envelope = z.infer<typeof EnvelopeSchema>

export type DecodedMessage = Envelope & {
  binaryPayload?: Uint8Array
}

export function createEnvelope(
  partial: Omit<Envelope, 'v' | 'id' | 'ts'> & { id?: string; ts?: number },
): Envelope {
  return {
    v: PROTOCOL_VERSION,
    id: partial.id ?? uuid(),
    ts: partial.ts ?? Date.now(),
    sessionId: partial.sessionId,
    senderId: partial.senderId,
    senderPeerId: partial.senderPeerId,
    type: partial.type,
    payload: partial.payload,
  }
}
