import { announcePeer, cors } from '../../_lib/store.js'

export default function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { sessionId } = req.query
  const { peerId, userId, displayName } = req.body ?? {}
  if (
    typeof sessionId !== 'string' ||
    typeof peerId !== 'string' ||
    typeof userId !== 'string' ||
    typeof displayName !== 'string'
  ) {
    return res.status(400).json({ error: 'Invalid announce payload' })
  }
  const forbidden = ['message', 'chat', 'update', 'yjs', 'game', 'image', 'payload']
  if (forbidden.some((k) => k in (req.body ?? {}))) {
    return res.status(400).json({ error: 'Collaborative payloads are not allowed on discovery' })
  }

  const peerCount = announcePeer(sessionId, { peerId, userId, displayName })
  return res.status(200).json({ ok: true, peerCount, storesCollaborativeData: false })
}
