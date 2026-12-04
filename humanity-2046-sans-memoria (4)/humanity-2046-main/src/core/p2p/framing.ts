import {
  EnvelopeSchema,
  MAX_BINARY_PAYLOAD_BYTES,
  MAX_JSON_PAYLOAD_BYTES,
  type DecodedMessage,
  type Envelope,
} from '../../types/protocol'

const BINARY_TAG = 0x01

export function encodeBinaryFrame(envelope: Envelope, payload: Uint8Array): ArrayBuffer {
  if (payload.byteLength > MAX_BINARY_PAYLOAD_BYTES) {
    throw new Error('Binary payload too large')
  }
  const meta = { ...envelope, payload: null }
  const metaBytes = new TextEncoder().encode(JSON.stringify(meta))
  if (metaBytes.byteLength > MAX_JSON_PAYLOAD_BYTES) {
    throw new Error('Envelope too large')
  }
  const buffer = new ArrayBuffer(1 + 4 + metaBytes.byteLength + payload.byteLength)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  view.setUint8(0, BINARY_TAG)
  view.setUint32(1, metaBytes.byteLength, false)
  bytes.set(metaBytes, 5)
  bytes.set(payload, 5 + metaBytes.byteLength)
  return buffer
}

export function decodeIncoming(data: unknown): DecodedMessage {
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    if (bytes.byteLength < 5 || bytes[0] !== BINARY_TAG) {
      throw new Error('Invalid binary frame')
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const metaLen = view.getUint32(1, false)
    if (metaLen > MAX_JSON_PAYLOAD_BYTES || 5 + metaLen > bytes.byteLength) {
      throw new Error('Invalid binary metadata length')
    }
    const metaJson = new TextDecoder().decode(bytes.subarray(5, 5 + metaLen))
    const parsed = EnvelopeSchema.parse(JSON.parse(metaJson))
    const binaryPayload = bytes.subarray(5 + metaLen)
    if (binaryPayload.byteLength > MAX_BINARY_PAYLOAD_BYTES) {
      throw new Error('Binary payload too large')
    }
    return { ...parsed, binaryPayload }
  }

  if (typeof data === 'string') {
    const parsed = EnvelopeSchema.parse(JSON.parse(data))
    return parsed
  }

  const parsed = EnvelopeSchema.parse(data)
  return parsed
}

export function encodeJsonMessage(envelope: Envelope): string {
  const json = JSON.stringify(envelope)
  if (new TextEncoder().encode(json).byteLength > MAX_JSON_PAYLOAD_BYTES) {
    throw new Error('Message too large')
  }
  return json
}
