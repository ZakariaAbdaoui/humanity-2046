# AXOPEN Challenge Compliance — HUMANITY 2046

## Official challenge understanding

**Challenge:** *Débranchez le serveur !* (AXOPEN / Nuit de l'Info 2026)

Build the national museum subject so that **collaborative exchanges between users travel peer-to-peer**. A backend may exist only if minimized and justified. Signaling, STUN/TURN, and public relays are allowed. The backend must **not** relay application messages (chat, edits, game events, photos, scores).

Three evaluation axes:

1. **POC speed** — P2P libraries replace a custom collaboration backend.
2. **Near-zero infra cost** — static frontend + minimal allowed infra.
3. **User ownership** — local replicas; honest limits on moderation, persistence, trust.

## Compliance matrix

| Official requirement | Our implementation | Status |
|---|---|---|
| Collaborative P2P exchanges | PeerJS `DataConnection` mesh for chat, Yjs updates, game actions, assets | Implemented (foundation) |
| Backend not an intermediary for collab data | Discovery service stores only session↔peer presence; no app payloads | Implemented |
| Static hosting allowed | Vite SPA build | Planned deploy |
| Minimal backend justified | Ephemeral discovery (TTL/heartbeat) + optional PeerServer signaling | Implemented |
| Signaling / STUN / TURN allowed | PeerJS cloud or self-hosted PeerServer; browser default STUN | Configured |
| Local-first storage | IndexedDB via `y-indexeddb` + asset store | Implemented |
| Justify every infra component | This doc + README + `docs/architecture.md` | Documented |
| National museum subject | Catalogue 2006–2046, historical vs speculative labels | Seed catalogue |
| Honest limits | Recovery/security docs — no zero-loss or trust guarantees | Documented |

## Infrastructure components (justified)

| Component | Role | Stores / relays collab data? |
|---|---|---|
| Static host (Vite build) | HTML/CSS/JS + catalogue assets | No (static only) |
| PeerJS PeerServer (cloud or local) | WebRTC signaling only | No application payloads |
| Discovery service (`:8787`) | Map `sessionId` → reachable `peerId`s + heartbeats | **No** — IDs/metadata only |
| Browser IndexedDB | Authoritative local replica per participant | Local only |
| STUN (browser/default) | NAT traversal candidates | No |

## What we deliberately do **not** use

- Firebase / Supabase Realtime / Socket.IO / central game server for sync
- Central DB as source of truth for session state
- Uploading chat, contributions, or game state to discovery
