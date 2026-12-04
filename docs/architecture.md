# System Architecture — HUMANITY 2046

## Layers

```
Presentation  → museum UI, timeline, games, a11y
Domain        → exhibits, game rules, chat, session models
Collaboration → Yjs document, merge, recovery
P2P Transport → PeerJS mesh, protocol router, reconnect
Persistence   → IndexedDB (Yjs + assets + session index)
Infrastructure→ static host, signaling, ephemeral discovery
```

## Peer discovery strategy

**Chosen:** minimal ephemeral rendezvous registry.

Why not “room Peer ID = session ID”?
- Only one peer can own a PeerJS ID.
- Creator leaving would break join for newcomers.

Why not DHT / full libp2p?
- Overkill for 2–8 peers in a competition MVP.

**Flow:**

1. Create stable `sessionId` (crypto random, independent of PeerJS id).
2. Open PeerJS peer → obtain `peerId`.
3. `POST /announce` to discovery with `{ sessionId, peerId, userId, displayName }`.
4. `GET /peers` → list reachable peers (TTL filtered).
5. Mesh: connect with deterministic initiator (`peerId` lexicographic order).
6. Heartbeat every 15s; stale entries expire (~45s).
7. After mesh is up, exchange `PEER_LIST` over data channels for recovery when discovery blips.

Discovery never sees chat, Yjs updates, game actions, or images.

### Room beacon (primary rendezvous, no backend)

The HTTP discovery above is now **optional**. Vercel serverless functions do
not share memory between instances, so a creator and a joiner could hit
different instances and never see each other.

The primary path mirrors openshare.app's per-room signaling, but runs on the
PeerJS signaling server we already use:

1. A member claims the deterministic PeerJS id `h2046-room-<sessionId>` (the beacon).
2. If the id is taken, the member connects to it and sends `join`; the beacon
   replies `welcome` with every member's mesh `peerId` (ids + names only).
3. **The newcomer dials everyone** (forced dial); simultaneous dials resolve via
   the lexicographic glare rule.
4. If the beacon holder leaves, members' beacon links close (watchdog on ICE
   `failed`/`disconnected`), they race to claim the id, and the winner becomes
   the new beacon.

Presence is per tab (`userId:tabInstance`), so two tabs of one browser can join
the same session.

## Distributed synchronization

- **Transport:** PeerJS binary/JSON envelopes (`protocol.ts`).
- **CRDT:** Yjs document per session (`session:{id}`).
- **Adapter:** `YjsPeerAdapter` sends `CRDT_UPDATE` / `STATE_VECTOR` / `SYNC_*`.
- **Not** `y-webrtc` (that provider does not use PeerJS).

Shared Yjs maps/arrays:

- `meta`, `exhibits`, `chat`, `discoveries`, `games`, `votes`

Ephemeral presence stays out of durable CRDT state (or is pruned).

## Session recovery algorithm (A–G)

1. On load → restore local user id + session list from IndexedDB.
2. Open Yjs doc via `y-indexeddb` (loads persisted updates).
3. Re-announce to discovery with **same sessionId**, new PeerJS id if needed.
4. Connect mesh → state-vector sync → merge.
5. No peer is permanently authoritative (including creator / last leaver).
6. Partial sync UI: “Restored local replica — may be incomplete until peers return.”
7. Permanent loss if all local copies + exports deleted → documented limitation.

## Multiplayer game consistency

- Memory cards: shared seed + deterministic shuffle → identical board.
- Cooperative mode: actions through `GAME_ACTION` with validation metadata.
- Reducer validates move legality; Yjs stores checkpoint + action log.
- Partitions: pause conflicting competitive modes; coop merges safely for scores/unlocks.

## Local persistence model

| Store | Content |
|---|---|
| `localStorage` | display name, theme, a11y prefs, localUserId |
| IndexedDB `yjs` | Y.Doc updates (`y-indexeddb`) |
| IndexedDB `h2046-assets` | content-hashed user images |
| IndexedDB `h2046-sessions` | session index, export metadata |

Continuous persistence via Yjs update observers — not only `beforeunload`.
