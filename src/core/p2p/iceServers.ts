import { p2pDebug } from './debugLog'

/**
 * ICE servers for every RTCPeerConnection (mesh + room beacon).
 *
 * STUN alone only works when at least one side's NAT allows a direct path.
 * Behind a symmetric NAT (different public port per destination — common on
 * mobile CGNAT, campus and venue Wi-Fi) devices on different networks need a
 * TURN relay. Sources, in order:
 *   1. Static env: VITE_TURN_URLS (comma-separated), VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL
 *   2. Short-lived credentials from GET {VITE_TURN_ENDPOINT || '/api/turn'}
 *      (Vercel function; secrets stay server-side). Skipped in dev unless
 *      VITE_TURN_ENDPOINT is set.
 */

const STUN: RTCIceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
]

let current: RTCIceServer[] = [...STUN]
let source: 'stun-only' | 'env' | 'endpoint' = 'stun-only'
let loading: Promise<RTCIceServer[]> | null = null
let loadedAt = 0
const REFRESH_MS = 60 * 60 * 1000

function staticTurn(): RTCIceServer | null {
  const urls = (import.meta.env.VITE_TURN_URLS as string | undefined)
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!urls?.length) return null
  return {
    urls,
    username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
    credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
  }
}

async function fetchEndpoint(): Promise<RTCIceServer[]> {
  const configured = import.meta.env.VITE_TURN_ENDPOINT as string | undefined
  const url = configured || (import.meta.env.DEV ? '' : '/api/turn')
  if (!url) return []
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { iceServers?: RTCIceServer[]; provider?: string }
    const list = Array.isArray(data.iceServers) ? data.iceServers : []
    p2pDebug(list.length ? 'ok' : 'warn', 'ICE', `TURN endpoint provider=${data.provider ?? '?'}`, {
      servers: list.length,
    })
    return list
  } catch (err) {
    p2pDebug('warn', 'ICE', 'TURN endpoint unavailable — STUN only', String(err))
    return []
  } finally {
    clearTimeout(timer)
  }
}

/**
 * One malformed URL (e.g. a truncated env value like "turn:host:80?") makes
 * `new RTCPeerConnection()` throw for EVERY connection. Drop bad URLs instead,
 * checking each with the browser's own ICE parser.
 */
function sanitize(servers: RTCIceServer[]): RTCIceServer[] {
  const out: RTCIceServer[] = []
  for (const s of servers) {
    const good = urlsOf(s).filter((url) => {
      try {
        new RTCPeerConnection({ iceServers: [{ ...s, urls: url }] }).close()
        return true
      } catch (err) {
        p2pDebug('error', 'ICE', `Ignoring invalid ICE server URL "${url}" — fix TURN_URLS / VITE_TURN_URLS`, String(err))
        return false
      }
    })
    if (good.length) out.push({ ...s, urls: good })
  }
  return out
}

/** Load (once per hour) and cache ICE servers. Never throws. */
export function loadIceServers(): Promise<RTCIceServer[]> {
  if (loading) return loading
  if (loadedAt && Date.now() - loadedAt < REFRESH_MS) return Promise.resolve(current)
  loading = (async () => {
    const env = staticTurn()
    if (env) {
      current = [...STUN, env]
      source = 'env'
    } else {
      const fetched = await fetchEndpoint()
      if (fetched.length) {
        current = fetched.some((s) => urlsOf(s).some((u) => u.startsWith('stun:')))
          ? fetched
          : [...STUN, ...fetched]
        source = 'endpoint'
      } else {
        current = [...STUN]
        source = 'stun-only'
      }
    }
    current = sanitize(current)
    if (current.length === 0) current = [...STUN]
    loadedAt = Date.now()
    if (!hasTurn()) {
      p2pDebug(
        'warn',
        'ICE',
        'No TURN relay configured — devices on different networks or behind symmetric NAT may fail to connect',
      )
    }
    return current
  })().finally(() => {
    loading = null
  })
  return loading
}

export function getIceServers(): RTCIceServer[] {
  return current
}

function urlsOf(s: RTCIceServer): string[] {
  return Array.isArray(s.urls) ? s.urls : [s.urls]
}

export function hasTurn(): boolean {
  return current.some((s) => urlsOf(s).some((u) => /^turns?:/.test(u)))
}

/** Safe summary for logs/debug panel (no credentials). */
export function describeIceServers() {
  return { source, turn: hasTurn(), urls: current.flatMap(urlsOf) }
}
