# P2P Protocol v1 — HUMANITY 2046

## Envelope

```ts
{
  v: 1,                    // protocol version
  id: string,              // message UUID
  sessionId: string,
  senderId: string,        // logical user id
  senderPeerId: string,    // current PeerJS id
  type: MessageType,
  ts: number,              // wall clock (hint only, not authority)
  payload: unknown
}
```

Binary payloads (Yjs updates, asset chunks) use a tagged binary frame:

`[0x01][uint32 jsonLength][jsonEnvelopeWithoutPayload][payloadBytes]`

JSON-only messages use standard PeerJS JSON serialization.

## Message types

| Type | Purpose |
|---|---|
| `HELLO` | Introduce logical identity + protocol version |
| `PEER_LIST` | Propagate known peerIds for mesh healing |
| `PING` / `PONG` | Liveness |
| `PRESENCE_UPDATE` | Ephemeral online status |
| `SYNC_REQUEST` / `SYNC_RESPONSE` | State-vector sync handshake |
| `STATE_VECTOR` | Yjs state vector |
| `CRDT_UPDATE` | Incremental Yjs update (binary) |
| `CHAT_MESSAGE` | Also mirrored into Yjs for persistence |
| `GAME_ACTION` | Validated game reducer input |
| `GAME_CHECKPOINT` | Compact agreed game snapshot |
| `GAME_COORDINATOR_CHANGE` | Deterministic failover notice |
| `ASSET_REQUEST` / `ASSET_METADATA` / `ASSET_CHUNK` / `ASSET_COMPLETE` | Content-addressed images |
| `ERROR` | Protocol/validation error |

## Rules

- Reject unknown version, oversized payloads, wrong `sessionId`.
- Deduplicate by `id` (LRU set).
- Do not forward blindly (mesh is full; no epidemic rebroadcast of already-seen ids).
- Never JSON-encode raw Uint8Array Yjs updates without binary framing.
