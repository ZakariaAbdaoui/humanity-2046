import { cors, removePeer } from '../../../../_lib/store.js'

export default function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'DELETE') return res.status(405).json({ error: 'Method not allowed' })

  const { sessionId, peerId } = req.query
  if (typeof sessionId !== 'string' || typeof peerId !== 'string') {
    return res.status(400).json({ error: 'Missing sessionId or peerId' })
  }
  removePeer(sessionId, peerId)
  return res.status(200).json({ ok: true })
}
