/**
 * GET /api/turn — short-lived ICE servers (STUN + TURN) for WebRTC.
 *
 * TURN only relays encrypted WebRTC packets for peers whose NATs block a
 * direct path (symmetric NAT, mobile CGNAT, venue Wi-Fi client isolation).
 * It is explicitly allowed by the challenge and never sees app payloads in
 * clear text. Secrets stay server-side; the browser only gets short-lived
 * credentials.
 *
 * Configure ONE provider in Vercel env vars:
 *   Cloudflare Realtime TURN: CF_TURN_KEY_ID + CF_TURN_API_TOKEN
 *   Metered.ca:               METERED_DOMAIN (e.g. myapp.metered.live) + METERED_API_KEY
 */
import { cors } from './_lib/store.js'

const TTL_SECONDS = 6 * 60 * 60

async function fromCloudflare(keyId, token) {
  const res = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
    {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ttl: TTL_SECONDS }),
    },
  )
  if (!res.ok) throw new Error(`Cloudflare TURN ${res.status}`)
  const data = await res.json()
  const servers = Array.isArray(data.iceServers) ? data.iceServers : [data.iceServers]
  return servers.filter(Boolean)
}

async function fromMetered(domain, apiKey) {
  const res = await fetch(
    `https://${domain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`,
  )
  if (!res.ok) throw new Error(`Metered TURN ${res.status}`)
  const data = await res.json()
  return Array.isArray(data) ? data : []
}

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const { CF_TURN_KEY_ID, CF_TURN_API_TOKEN, METERED_DOMAIN, METERED_API_KEY } = process.env
  try {
    let iceServers = []
    let provider = 'none'
    if (CF_TURN_KEY_ID && CF_TURN_API_TOKEN) {
      iceServers = await fromCloudflare(CF_TURN_KEY_ID, CF_TURN_API_TOKEN)
      provider = 'cloudflare'
    } else if (METERED_DOMAIN && METERED_API_KEY) {
      iceServers = await fromMetered(METERED_DOMAIN, METERED_API_KEY)
      provider = 'metered'
    }
    res.setHeader('cache-control', 'no-store')
    return res.status(200).json({ provider, iceServers })
  } catch (err) {
    return res.status(502).json({ provider: 'error', iceServers: [], error: String(err?.message ?? err) })
  }
}
