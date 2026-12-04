/**
 * Ephemeral session discovery — NOT a collaboration relay.
 * Stores only: sessionId, peerId, userId, displayName, lastSeen.
 * On announce, replaces older peerIds for the same userId (avoids stale mesh targets).
 */
import express from 'express'

const PORT = Number(process.env.DISCOVERY_PORT || 8787)
const HOST = process.env.DISCOVERY_HOST || '0.0.0.0'
const TTL_MS = Number(process.env.DISCOVERY_TTL_MS || 25_000)

/** @type {Map<string, Map<string, { peerId: string, userId: string, displayName: string, lastSeen: number }>>} */
const sessions = new Map()

const app = express()
app.use(express.json({ limit: '4kb' }))

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'content-type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

function prune(sessionId) {
  const peers = sessions.get(sessionId)
  if (!peers) return
  const now = Date.now()
  for (const [peerId, info] of peers) {
    if (now - info.lastSeen > TTL_MS) peers.delete(peerId)
  }
  if (peers.size === 0) sessions.delete(sessionId)
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'humanity-2046-discovery',
    storesCollaborativeData: false,
    ttlMs: TTL_MS,
  })
})

app.post('/sessions/:sessionId/announce', (req, res) => {
  const { sessionId } = req.params
  const { peerId, userId, displayName } = req.body ?? {}
  if (
    typeof sessionId !== 'string' ||
    typeof peerId !== 'string' ||
    typeof userId !== 'string' ||
    typeof displayName !== 'string'
  ) {
    return res.status(400).json({ error: 'Invalid announce payload' })
  }
  if (peerId.length > 128 || userId.length > 128 || displayName.length > 64 || sessionId.length > 128) {
    return res.status(400).json({ error: 'Field too long' })
  }
  const forbidden = ['message', 'chat', 'update', 'yjs', 'game', 'image', 'payload']
  if (forbidden.some((k) => k in (req.body ?? {}))) {
    return res.status(400).json({ error: 'Collaborative payloads are not allowed on discovery' })
  }

  if (!sessions.has(sessionId)) sessions.set(sessionId, new Map())
  const peers = sessions.get(sessionId)

  // Drop previous peerIds for this logical user — they are dead after refresh/reconnect.
  for (const [existingPeerId, info] of [...peers.entries()]) {
    if (info.userId === userId && existingPeerId !== peerId) {
      peers.delete(existingPeerId)
    }
  }

  peers.set(peerId, { peerId, userId, displayName, lastSeen: Date.now() })
  prune(sessionId)
  res.json({ ok: true, peerCount: peers.size })
})

app.get('/sessions/:sessionId/peers', (req, res) => {
  const { sessionId } = req.params
  prune(sessionId)
  const peers = sessions.get(sessionId)
  res.json({ peers: peers ? [...peers.values()] : [] })
})

app.delete('/sessions/:sessionId/peers/:peerId', (req, res) => {
  const { sessionId, peerId } = req.params
  sessions.get(sessionId)?.delete(peerId)
  prune(sessionId)
  res.json({ ok: true })
})

setInterval(() => {
  for (const sessionId of [...sessions.keys()]) prune(sessionId)
}, 5_000)

app.listen(PORT, HOST, () => {
  console.log(`[discovery] listening on http://${HOST}:${PORT}`)
  console.log('[discovery] stores ONLY peer presence metadata — never collaborative payloads')
})
