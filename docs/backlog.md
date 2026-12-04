# Implementation backlog & priorities

## Done (foundation)

- [x] Challenge compliance docs
- [x] Architecture, protocol, recovery, team contracts
- [x] Vite + React + TS scaffold
- [x] PeerManager + framing + MessageRouter
- [x] Ephemeral discovery service
- [x] Yjs + y-indexeddb + PeerJS adapter
- [x] Session create/join/restore/export
- [x] Catalogue + timeline + exhibit pages
- [x] P2P chat + shared contributions UI
- [x] Cooperative memory-card game (deterministic seed)
- [x] Unit tests for protocol + game engine

## Next (integration night)

1. Multi-device PeerJS PoC verification (2–3 browsers)
2. Asset chunk transfer for user photos
3. Hardening game LWW map → action log CRDT
4. PWA/service worker offline shell
5. Playwright e2e for recovery scenarios
6. Deploy static frontend + discovery + document measurements

## Parallel team assignments (current)

| Team | Focus now |
|---|---|
| A | Peer reconnect edge cases, TURN config |
| B | AssetRepository + missing-update UX |
| C | Richer catalogue content + responsive polish |
| D | Timeline quiz game using GameEngine |
| E | Contrast audit, reduced-motion QA |
| F | Deploy scripts, jury demo checklist |

## Technical risks

| Risk | Mitigation |
|---|---|
| PeerJS cloud outage | Optional self-hosted PeerServer |
| NAT failure | Document TURN; keep discovery for rejoin |
| Game state LWW races | Revision checks; later action-log CRDT |
| Storage quota | Export/import; surface quota errors |
| Malicious peers | Validate envelopes; no trust assumptions |
| Discovery SPOF for join | Mesh PEER_LIST + local restore still works for existing members |
