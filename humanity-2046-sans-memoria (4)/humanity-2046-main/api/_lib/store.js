/**
 * Ephemeral in-memory discovery store for Vercel serverless.
 * Fine for light demos; not durable across all cold isolates.
 * Never stores chat/Yjs/game payloads.
 */
const TTL_MS = 25_000
const g = globalThis

if (!g.__h2046Discovery) {
  g.__h2046Discovery = {
    sessions: new Map(),
  }
}

function prune(sessionId) {
  const peers = g.__h2046Discovery.sessions.get(sessionId)
  if (!peers) return
  const now = Date.now()
  for (const [peerId, info] of peers) {
    if (now - info.lastSeen > TTL_MS) peers.delete(peerId)
  }
  if (peers.size === 0) g.__h2046Discovery.sessions.delete(sessionId)
}

export function announcePeer(sessionId, { peerId, userId, displayName }) {
  if (!g.__h2046Discovery.sessions.has(sessionId)) {
    g.__h2046Discovery.sessions.set(sessionId, new Map())
  }
  const peers = g.__h2046Discovery.sessions.get(sessionId)
  for (const [existingPeerId, info] of [...peers.entries()]) {
    if (info.userId === userId && existingPeerId !== peerId) peers.delete(existingPeerId)
  }
  peers.set(peerId, { peerId, userId, displayName, lastSeen: Date.now() })
  prune(sessionId)
  return peers.size
}

export function listPeers(sessionId) {
  prune(sessionId)
  const peers = g.__h2046Discovery.sessions.get(sessionId)
  return peers ? [...peers.values()] : []
}

export function removePeer(sessionId, peerId) {
  g.__h2046Discovery.sessions.get(sessionId)?.delete(peerId)
  prune(sessionId)
}

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'content-type')
}
