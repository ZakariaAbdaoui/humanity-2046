import { cors, listPeers, removePeer } from '../../_lib/store.js'

export default function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()

  const { sessionId } = req.query
  if (typeof sessionId !== 'string') return res.status(400).json({ error: 'Missing sessionId' })

  // DELETE /api/sessions/:id/peers?peerId=xxx  (query fallback)
  // Also support path via rewrite: we use peers/[peerId].js for DELETE
  if (req.method === 'GET') {
    return res.status(200).json({ peers: listPeers(sessionId) })
  }

  if (req.method === 'DELETE') {
    const peerId = req.query.peerId
    if (typeof peerId !== 'string') return res.status(400).json({ error: 'Missing peerId' })
    removePeer(sessionId, peerId)
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
