import type { DiscoveredPeer } from '../../types/session'

export type DiscoveryConfig = {
  baseUrl: string
}

export class DiscoveryService {
  private config: DiscoveryConfig

  constructor(config: DiscoveryConfig) {
    this.config = config
  }

  async announce(input: {
    sessionId: string
    peerId: string
    userId: string
    displayName: string
  }): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/sessions/${encodeURIComponent(input.sessionId)}/announce`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        peerId: input.peerId,
        userId: input.userId,
        displayName: input.displayName,
      }),
    })
    if (!res.ok) {
      throw new Error(`Discovery announce failed: ${res.status}`)
    }
  }

  async getPeers(sessionId: string): Promise<DiscoveredPeer[]> {
    const res = await fetch(`${this.config.baseUrl}/sessions/${encodeURIComponent(sessionId)}/peers`)
    if (!res.ok) {
      throw new Error(`Discovery getPeers failed: ${res.status}`)
    }
    const data = (await res.json()) as { peers: DiscoveredPeer[] }
    return data.peers
  }

  async leave(sessionId: string, peerId: string): Promise<void> {
    await fetch(
      `${this.config.baseUrl}/sessions/${encodeURIComponent(sessionId)}/peers/${encodeURIComponent(peerId)}`,
      { method: 'DELETE' },
    )
  }
}

export function createDiscoveryService(): DiscoveryService {
  // Local: Express discovery. Production/Vercel: same-origin /api serverless routes.
  const baseUrl =
    import.meta.env.VITE_DISCOVERY_URL ??
    (import.meta.env.DEV ? 'http://127.0.0.1:8787' : '/api')
  return new DiscoveryService({ baseUrl })
}
