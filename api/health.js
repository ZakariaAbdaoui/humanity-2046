import { cors } from './_lib/store.js'

export default function handler(req, res) {
  cors(res)
  res.status(200).json({
    ok: true,
    service: 'humanity-2046-discovery-vercel',
    storesCollaborativeData: false,
  })
}
