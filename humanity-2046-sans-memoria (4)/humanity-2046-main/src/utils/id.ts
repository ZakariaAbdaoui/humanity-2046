/**
 * IDs that work on LAN HTTP (non-secure contexts).
 * `crypto.randomUUID` is only available on localhost/HTTPS.
 */

function fillRandom(byteLength: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(byteLength)
  const c = globalThis.crypto
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes)
    return bytes
  }
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Math.floor(Math.random() * 256)
  }
  return bytes
}

export function randomId(bytes = 16): string {
  const arr = fillRandom(bytes)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** RFC 4122 version-4 UUID, with secure-context fallback. */
export function uuid(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID()
  }
  const bytes = fillRandom(16)
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function sessionIdFromBytes(): string {
  return `s_${randomId(16)}`
}

export function shouldInitiateConnection(localPeerId: string, remotePeerId: string): boolean {
  // Deterministic: only the lexicographically smaller id dials.
  return localPeerId < remotePeerId
}
