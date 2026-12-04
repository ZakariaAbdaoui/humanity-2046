# HUMANITY 2046

## Restitution du défi AXOPEN « Débranchez le serveur ! »

- [Dépôt du code source](https://github.com/ZakariaAbdaoui/humanity-2046)
- [Version hébergée du musée](https://humanity-2046-ten.vercel.app/)
- [Parcours de démonstration pour le jury](docs/guide-jury-axopen.md)

### Comment deux visiteurs échangent une œuvre ou un message

**Dans une salle**, les navigateurs ouvrent des canaux de données WebRTC avec PeerJS. Un message de chat, une contribution ou un coup de jeu modifie un document Yjs local. Notre adaptateur transmet les modifications aux pairs connectés. À la connexion, les navigateurs comparent leurs vecteurs d’état pour retrouver les modifications manquantes. Ce choix permet à un visiteur de rejoindre une partie en cours et de conserver sa copie dans IndexedDB. [Adaptateur Yjs](src/core/sync/YjsPeerAdapter.ts)

**Dans le catalogue public**, un navigateur annonce les identifiants des œuvres qu’il partage. Un autre navigateur demande uniquement les œuvres qui lui manquent, reçoit les fiches et les photos par WebRTC, puis confirme leur enregistrement dans IndexedDB. Cette méthode évite de renvoyer toutes les photos à chaque visite. Un nouvel arrivant peut obtenir une œuvre auprès de tout pair connecté qui en possède une copie. [Synchronisation du catalogue](src/core/persistence/PublicCatalogue.ts)

### Pourquoi conserver quelques services réseau ?

| Composant | Rôle dans le musée |
|---|---|
| Hébergement Vercel | Distribue le site compilé et ses ressources statiques. |
| Découverte et signalisation PeerJS | La présence associe les salles aux identifiants de pairs. La signalisation aide les navigateurs à établir leurs connexions WebRTC. |
| STUN et TURN | STUN aide à trouver un chemin direct. Si le réseau le nécessite, TURN relaie les paquets WebRTC chiffrés. Une fonction peut fournir les identifiants de connexion au relais. |
| Connexion visiteur facultative | Une fonction sans base de comptes crée ou vérifie une clé privée pour retrouver une identité sur plusieurs appareils. |

Le contenu collaboratif circule sur les canaux WebRTC. Les fonctions applicatives ne reçoivent ni les messages, ni les photos publiées, ni les coups de jeu. La disponibilité d’une publication dépend des pairs qui en conservent une copie. Le masquage d’une œuvre agit dans le navigateur du visiteur.

**Vérification sur le site hébergé.** Deux navigateurs Chrome indépendants sur un même ordinateur ont échangé une œuvre, confirmé sa réception, envoyé des messages dans les deux sens et alterné deux tours de jeu. Le test entre un téléphone en données mobiles et un ordinateur en Wi-Fi reste à confirmer.

Decentralized interactive museum for **Nuit de l'Info 2026**, answering the national subject (achievements 2006–2046) and the AXOPEN challenge **Débranchez le serveur !**.

Collaborative chat, shared exhibits, game state, and CRDT updates travel over **PeerJS / WebRTC data channels**. A tiny discovery service only maps `sessionId → peerId` presence. Local replicas live in **IndexedDB**.

> Speculative exhibits are clearly labeled and are **not** presented as historical facts.

## 1. Project overview

Visitors explore a catalogue/timeline museum, then create or join a collaborative session to:

- chat peer-to-peer
- contribute shared future inventions
- compete in a memory-card game with two flips per turn and individual scores
- disconnect, restore from local storage, and merge with returning peers

## 2. National subject

Museum of humanity’s path from 2006 to 2046, mixing documented milestones and educational speculative futures after a fictional 2026→2046 time incident.

## 3. AXOPEN interpretation

See [`docs/challenge-compliance.md`](docs/challenge-compliance.md). Core rule: **application collaboration is not relayed by our backend**.

## 4. Implemented functionality

| Feature | Status |
|---|---|
| Catalogue + timeline + exhibit detail | Implemented |
| Historical vs speculative labeling | Implemented |
| Session create / invite / join | Implemented |
| PeerJS mesh + deterministic dial | Implemented |
| Ephemeral discovery (presence only) | Implemented |
| Yjs sync over PeerJS adapter | Implemented |
| IndexedDB persistence (`y-indexeddb`) | Implemented |
| P2P chat (via shared Yjs doc) | Implemented |
| Shared exhibit contributions | Implemented |
| Turn-based multiplayer memory cards | Implemented |
| Local archives export/import | Implemented |
| Accessibility settings + keyboard cards | Basic |
| Multi-device jury demo measurements | Pending live run |
| User photo chunk transfer | Planned |
| TURN / self-hosted PeerServer prod | Configurable / pending |

## 5. Technology stack

React 19, TypeScript, Vite, Tailwind CSS v4, React Router, PeerJS, Yjs, y-indexeddb, Zod, Vitest, Express (discovery only).

## 6–14. Architecture deep dive

- Architecture: [`docs/architecture.md`](docs/architecture.md)
- Protocol: [`docs/protocol.md`](docs/protocol.md)
- Recovery scenarios A–G: [`docs/recovery.md`](docs/recovery.md)
- Team contracts: [`docs/team-contracts.md`](docs/team-contracts.md)
- Backlog: [`docs/backlog.md`](docs/backlog.md)

### PeerJS integration

`PeerManager` wraps `peerjs` `Peer` + `DataConnection` (`reliable: true`). Message framing supports JSON envelopes and binary frames for Yjs updates. Lexicographic peer-id rule avoids duplicate dials.

### Distributed state

`YjsPeerAdapter` exchanges `STATE_VECTOR` / `SYNC_RESPONSE` / `CRDT_UPDATE` over PeerJS. We do **not** use `y-webrtc`.

### Discovery

`infrastructure/discovery/server.mjs` — announce / list / leave. TTL heartbeats. Rejects bodies containing collaborative payload keys.

### Persistence

Session index + identity in IndexedDB; Yjs updates via `y-indexeddb`; export/import JSON backups.

## 15. Infrastructure justification

| Piece | Why |
|---|---|
| Static SPA | Serves museum UI/assets |
| PeerServer (cloud default) | WebRTC signaling only |
| Discovery `:8787` | Stable `sessionId` ≠ volatile `peerId` |
| IndexedDB | Local-first ownership |

Optional visitor login uses a single stateless function, `POST /api/visitor-login`. It issues a random 256-bit private visitor key and verifies possession to restore the same public visitor ID across devices. Save the key privately. A lost key cannot be recovered or revoked. Guest access and existing local profiles work offline. Login restores identity only. Joining a room synchronizes its data over WebRTC. The login endpoint stores no accounts, receives no collaboration content, and grants no moderation or room privileges.

No central DB for chat/game/exhibits.

## 16. Security & privacy limitations

WebRTC encrypts transport, but peers are not strongly authenticated. Display names and user ids are local. Malicious peers can send junk (validated/rejected at protocol layer, not cryptographically proven). Client rules do not prevent cheating. Invitation secrets are optional shared knowledge, not server-enforced ACLs after join.

## 17. Cost comparison (honest)

| Architecture | Typical collab MVP |
|---|---|
| Classic socket server + DB | Always-on VM/DB + bandwidth for all messages |
| HUMANITY 2046 | Static host (~€0–few €) + tiny discovery + free/cheap signaling |

Savings are real for **collaboration traffic**, not a claim of zero carbon or infinite scale.

## 18. Performance measurements

Not fabricated. After multi-device tests, record: bundle size (`npm run build`), discovery payload sizes, sync latency, PeerJS bytes if measurable.

## 19. Installation

```bash
npm install
```

## 20. Deployment / local run

Terminal A — discovery:

```bash
npm run dev:discovery
```

Terminal B — frontend:

```bash
npm run dev
```

Open `http://127.0.0.1:5173`.

Production: build with `npm run build`, host `dist/` statically, run discovery on a small always-on process, set `VITE_DISCOVERY_URL`, optionally self-host PeerServer.

### TURN setup (needed across different devices/networks)

Two tabs on one PC connect with STUN alone. **Different devices** often do not:
behind a symmetric NAT (a different public port per destination — common on
mobile data, campus and event Wi-Fi) or Wi-Fi client isolation, WebRTC needs a
**TURN relay**. TURN is explicitly allowed by the challenge; it only forwards
encrypted WebRTC packets and never sees app data in clear.

The debug panel tells you which case you are in: `ice.turn: false` plus an
`ICE failed … no TURN relay configured` line means you need this.

**Production (Vercel)** — set ONE provider in Project → Settings → Environment
Variables; `/api/turn` mints short-lived credentials so no secret ships in the bundle:

| Provider | Env vars |
|---|---|
| Cloudflare Realtime TURN (free tier) | `CF_TURN_KEY_ID`, `CF_TURN_API_TOKEN` |
| Metered.ca (free tier) | `METERED_DOMAIN` (e.g. `yourapp.metered.live`), `METERED_API_KEY` |
| Static credential (e.g. a Metered TURN credential) | `TURN_URLS` (comma-separated), `TURN_USERNAME`, `TURN_CREDENTIAL` |

**Local dev / LAN demo** — put static credentials in `.env.local`
(`VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`) or point
`VITE_TURN_ENDPOINT` at a deployed `/api/turn`.

**Prove the relay works without a second network:** open the session with
`?relay=1` on both tabs (or set localStorage `h2046.forceRelay=1`). All traffic
is then forced through TURN; the debug snapshot shows `ice.relayOnly: true`.

## 21. Testing results (actual)

```bash
npm test
```

Automated: protocol framing, message dedupe, deterministic shuffle, memory reducer validation.

Three isolated Chrome profiles on one computer verified chat delivery, late-join catch-up, offline IndexedDB recovery, identical boards, and exclusive alternating turns. Physical multi-device WebRTC jury scenario: **to be executed and recorded** (not claimed until run).

## 22. Team responsibilities

See [`docs/team-contracts.md`](docs/team-contracts.md) and [`docs/backlog.md`](docs/backlog.md).

## 23. Live demonstration URL

https://humanity-2046-ten.vercel.app

## 24. Licenses & acknowledgments

- PeerJS — MIT
- Yjs / y-indexeddb — MIT
- React / Vite — MIT
- Challenge brief — AXOPEN / Nuit de l'Info 2026

## Repository note

This project was scaffolded as a **new** codebase. The previously opened `crypto/` workspace was an unrelated educational replay-attack lab and was not modified.

### Public catalogue distribution

Publishing to the shared catalogue is selected by default. Uncheck it for a personal entry. Earlier local entries stay private. A separate WebRTC network discovers museum visitors through a PeerJS room beacon. Peers announce exhibit IDs, request missing entries, and acknowledge receipt after IndexedDB saves the copy. The exhibit page counts acknowledgements from currently connected peers. A later visitor can receive an exhibit from any online copy holder. When every holder is offline, distribution resumes when one returns. Public contributions are visitor-supplied and have no centralized moderation.

[Guide de démonstration pour le jury AXOPEN](docs/guide-jury-axopen.md)
