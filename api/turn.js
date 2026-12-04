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
 *   Metered.ca API:           METERED_DOMAIN (e.g. myapp.metered.live) + METERED_API_KEY
 *   Static credentials:       TURN_URLS (comma-separated) + TURN_USERNAME + TURN_CREDENTIAL
 *                             (e.g. a Metered credential; kept out of the JS bundle,
 *                             but browsers still receive it at runtime)
 */
const DEFAULT_STUN = { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }

// turn:host:port[?transport=udp|tcp] — rejects truncated values like "turn:host:80?"
const ICE_URL = /^(stuns?|turns?):[^\s?,]+(\?transport=(udp|tcp))?$/

function fromStatic(urls, username, credential) {
  const list = urls
    .split(',')
    .map((s) => s.trim())
    .filter((u) => ICE_URL.test(u))
  if (!list.length) throw new Error('TURN_URLS has no valid turn:/turns: URL')
  return [DEFAULT_STUN, { urls: list, username, credential }]
}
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

  const {
    CF_TURN_KEY_ID,
    CF_TURN_API_TOKEN,
    METERED_DOMAIN,
    METERED_API_KEY,
    TURN_URLS,
    TURN_USERNAME,
    TURN_CREDENTIAL,
  } = process.env
  try {
    let iceServers = []
    let provider = 'none'
    if (CF_TURN_KEY_ID && CF_TURN_API_TOKEN) {
      iceServers = await fromCloudflare(CF_TURN_KEY_ID, CF_TURN_API_TOKEN)
      provider = 'cloudflare'
    } else if (METERED_DOMAIN && METERED_API_KEY) {
      iceServers = await fromMetered(METERED_DOMAIN, METERED_API_KEY)
      provider = 'metered'
    } else if (TURN_URLS && TURN_USERNAME && TURN_CREDENTIAL) {
      iceServers = fromStatic(TURN_URLS, TURN_USERNAME, TURN_CREDENTIAL)
      provider = 'static'
    }
    res.setHeader('cache-control', 'no-store')
    return res.status(200).json({ provider, iceServers })
  } catch (err) {
    return res.status(502).json({ provider: 'error', iceServers: [], error: String(err?.message ?? err) })
  }
}
