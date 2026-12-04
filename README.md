# HUMANITY 2046 — Musée de la Mémoire

A decentralized, local-first interactive museum built for **Nuit de l'Info 2026**. It answers the national subject (human achievements from 2006 to 2046) and the AXOPEN challenge **« Débranchez le serveur ! »**.

Visitors explore a catalogue and a timeline of achievements, publish their own works, play a memory game, and run collaborative visits. Chat, shared exhibits, game state and CRDT updates travel **peer-to-peer over PeerJS / WebRTC**. No collaboration server sits in the middle. Each visitor keeps a full local replica in **IndexedDB**.

> Speculative exhibits (2026 → 2046) are always labeled as such and are **never** presented as historical fact.

---

## Table of contents

1. [Features](#1-features)
2. [Tech stack](#2-tech-stack)
3. [Getting started](#3-getting-started)
4. [Scripts](#4-scripts)
5. [Configuration](#5-configuration)
6. [Project structure](#6-project-structure)
7. [Category management](#7-category-management)
8. [Animations & accessibility](#8-animations--accessibility)
9. [Architecture](#9-architecture)
10. [Deployment](#10-deployment)
11. [Testing](#11-testing)
12. [Security & privacy limits](#12-security--privacy-limits)
13. [Cost comparison](#13-cost-comparison)
14. [Changelog](#14-changelog)
15. [Licenses](#15-licenses)

---

## 1. Features

| Feature | Route | Status |
|---|---|---|
| Landing page (hero, key figures, four eras, features) | `/` | ✅ |
| Prologue | `/entrance` | ✅ |
| Catalogue with search, category and classification filters | `/museum` | ✅ |
| **Category management (delete / restore)** | `/museum` | ✅ New |
| Publish a work with a photo (stored locally) | `/museum/post` | ✅ |
| Timeline by era or decade (filter kept in the URL) | `/timeline` | ✅ |
| Exhibit detail page with related works | `/exhibit/:id` | ✅ |
| Collaborative session: create / invite / join | `/session` | ✅ |
| Peer-to-peer chat and shared contributions (Yjs) | `/session` | ✅ |
| Cooperative memory cards (in session) | `/session` | ✅ |
| Solo pairs game with public-domain masterpieces | `/memory` | ✅ |
| Local archives: export / import JSON backups | `/archives` | ✅ |
| Accessibility settings (theme, text size, reduced motion) | `/accessibility` | ✅ |
| Optional local profile | `/login` | ✅ |
| **Page transitions and scroll animations** | everywhere | ✅ New |
| Dark « Salon » theme and light « Hall » theme | everywhere | ✅ |
| User photo chunk transfer between peers | — | Planned |
| Multi-device jury measurements | — | Pending live run |

## 2. Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7
- **Peer-to-peer:** PeerJS (WebRTC data channels)
- **Shared state:** Yjs (CRDT) with a custom PeerJS adapter (not `y-webrtc`)
- **Persistence:** IndexedDB, `y-indexeddb`, `localStorage` for preferences
- **Validation:** Zod
- **Tests:** Vitest
- **Lint:** oxlint
- **Small servers:** Express discovery service, PeerJS signaling server
- **Hosting:** Vercel (static SPA + serverless `/api/turn` and `/api/health`)

## 3. Getting started

**Requirements:** Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env.local   # then edit the values (see section 5)
```

Run the three local services in separate terminals:

```bash
npm run dev:discovery   # presence service on :8787
npm run dev:signaling   # PeerJS signaling on :9000 (optional; PeerJS cloud is used if unset)
npm run dev             # frontend on :5173
```

Or start all three at once:

```bash
npm run dev:all
```

Open <http://127.0.0.1:5173>.

To test a collaborative visit, open the site in two tabs (or on two devices on the same network), create a session in the first one and open the invite link in the second.

## 4. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server |
| `npm run dev:discovery` | Starts the discovery service (`infrastructure/discovery/server.mjs`) |
| `npm run dev:signaling` | Starts a self-hosted PeerJS server (`infrastructure/signaling/server.mjs`) |
| `npm run dev:all` | Starts discovery, signaling and Vite together |
| `npm run build` | Type-checks and builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs oxlint |
| `npm test` | Runs the Vitest suite once |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run deploy` | Deploys to Vercel production |

## 5. Configuration

All variables are listed in [`.env.example`](.env.example).

| Variable | Purpose |
|---|---|
| `VITE_DISCOVERY_URL` | URL of the discovery service. Use your LAN IP so phones can reach it. |
| `VITE_PEER_HOST`, `VITE_PEER_PORT`, `VITE_PEER_PATH`, `VITE_PEER_SECURE` | Self-hosted PeerJS server. Leave unset to use PeerJS cloud signaling. |
| `VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` | Static TURN credentials for local or LAN demos |
| `VITE_TURN_ENDPOINT` | URL of a deployed `/api/turn` that returns short-lived credentials |
| `CF_TURN_KEY_ID`, `CF_TURN_API_TOKEN` | Server-side: Cloudflare Realtime TURN |
| `METERED_DOMAIN`, `METERED_API_KEY` | Server-side: Metered.ca TURN |
| `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Server-side: static TURN credential |

### TURN relay (devices on different networks)

Two tabs on one computer connect with STUN alone. **Different devices** often do not: symmetric NAT (mobile data, campus or event Wi-Fi) and Wi-Fi client isolation require a **TURN relay**. TURN only forwards encrypted WebRTC packets and never sees application data in clear, so it is allowed by the challenge.

- The debug panel shows `ice.turn: false` and `ICE failed … no TURN relay configured` when you need one.
- **Production (Vercel):** set one provider's server-side variables. `/api/turn` then issues short-lived credentials, so no secret ships in the bundle.
- **Proof without a second network:** open the session with `?relay=1` on both tabs, or set `localStorage` key `h2046.forceRelay` to `1`. All traffic is forced through TURN, and the debug snapshot shows `ice.relayOnly: true`.

## 6. Project structure

```
humanity-2046/
├── api/                       Vercel serverless functions (health, TURN credentials)
├── docs/                      Architecture, protocol, recovery, backlog, team contracts
├── infrastructure/
│   ├── discovery/server.mjs   Presence only: sessionId ↔ peerId, TTL heartbeats
│   └── signaling/server.mjs   Optional self-hosted PeerServer
├── public/
│   ├── catalogue/             Offline fallback illustrations for exhibits
│   └── masterpieces/          Public-domain paintings (landing wall, pairs game)
└── src/
    ├── components/            UI kit, icons, memory board, debug panel, status bar
    ├── core/
    │   ├── p2p/               PeerManager, framing, routing, discovery, watchdog, ICE
    │   ├── persistence/       IndexedDB, identity, sessions, user catalogue
    │   └── sync/              Yjs sync engine and PeerJS adapter
    ├── data/
    │   ├── catalogue.ts       Built-in exhibits and category list
    │   ├── categoryStore.ts   Deleted categories (local, reactive)
    │   └── eras.ts            The four eras and French category labels
    ├── features/              Session manager, game engine, memory-card pairs
    ├── layouts/               MuseumLayout (header, nav, footer, page transitions)
    ├── pages/                 One component per route
    ├── types/                 Protocol and session types
    ├── utils/                 Preferences, images, ids, scroll reveal
    └── index.css              « Musée de la Mémoire » design system and animations
```

## 7. Category management

On the **Catalogue** page, the **« Gérer les catégories »** button opens a panel that lists every category with its number of works.

- **Delete:** click the trash icon next to a category, then confirm in the dialog. The dialog shows how many works will be hidden.
- **Undo:** a message stays on screen for 6 seconds with an **Annuler** button.
- **Restore:** deleted categories appear at the bottom of the panel. Click one to restore it, or use **« Tout restaurer »**.

What deleting does:

- The category disappears from the catalogue filter and from the publish form.
- Its works are hidden from the catalogue, the timeline and the "related works" suggestions.
- **Nothing is erased.** Built-in exhibits and your own published works come back when the category is restored.
- The last remaining category cannot be deleted, because the publish form needs at least one.

The list of deleted categories is saved in `localStorage` under `h2046.deletedCategories`. It survives a page reload and stays in sync across open tabs. It is per browser and is not shared with other peers.

The logic lives in `src/data/categoryStore.ts`. Use `useDeletedCategories()` in a component to get a list that re-renders when categories change.

## 8. Animations & accessibility

The animations are pure CSS, plus one small hook (`src/utils/useScrollReveal.ts`):

- Page fade-in on every route change
- Sections that slide in on scroll (`.reveal` class) and lists that cascade in (`.stagger`)
- Key figures that count up on the landing page
- Floating painting wall with hover zoom, and a shimmering gold hero title
- Hover effects: gold underline on nav links, shine on primary buttons, glowing era doors, bouncing feature icons
- Header shadow on scroll and a spinning theme-toggle icon
- Category panel: smooth open and close, rows that slide out, dialog and undo-message entrances

**Reduced motion:** every animation turns off when the operating system asks for reduced motion or when the visitor enables it on the Accessibility page. Content that normally slides in is then shown immediately.

Other accessibility points: skip link, visible focus, keyboard-operable cards and dialogs, `aria-live` updates for results and messages, adjustable text size, and two themes with checked contrast.

## 9. Architecture

Full details are in [`docs/architecture.md`](docs/architecture.md), [`docs/protocol.md`](docs/protocol.md) and [`docs/recovery.md`](docs/recovery.md).

- **PeerJS mesh:** `PeerManager` wraps `Peer` and reliable `DataConnection`s. A lexicographic peer-id rule decides who dials, which avoids duplicate connections.
- **Framing:** JSON envelopes for messages and binary frames for Yjs updates.
- **Shared state:** `YjsPeerAdapter` exchanges `STATE_VECTOR`, `SYNC_RESPONSE` and `CRDT_UPDATE` over PeerJS.
- **Discovery:** announce, list and leave with TTL heartbeats. It maps the stable `sessionId` to volatile `peerId`s and rejects any body that contains collaborative data.
- **Persistence:** identity, session index and user posts in IndexedDB; Yjs updates through `y-indexeddb`; JSON export and import from the Archives page.
- **Recovery:** a visitor can go offline, keep working locally, and merge with peers when they come back.

| Piece | Why it exists |
|---|---|
| Static SPA | Serves the museum UI and assets |
| PeerServer (cloud or self-hosted) | WebRTC signaling only |
| Discovery service `:8787` | Maps a stable session to changing peer ids |
| IndexedDB | Each visitor owns their data |

There is no central database for chat, game state or exhibits. See [`docs/challenge-compliance.md`](docs/challenge-compliance.md) for how this meets the AXOPEN challenge.

## 10. Deployment

1. Build with `npm run build` and host `dist/` statically. `vercel.json` already rewrites every non-API route to `index.html`.
2. Run the discovery service on a small always-on process and set `VITE_DISCOVERY_URL`.
3. Optionally self-host PeerServer and set the `VITE_PEER_*` variables.
4. Set one TURN provider in the Vercel environment variables (see section 5).

Live demo URL: _pending deployment._

## 11. Testing

```bash
npm test
```

Automated tests cover protocol framing, message deduplication, deterministic shuffling and memory-game reducer validation.

The manual multi-device WebRTC jury scenario is **still to be run and recorded**. No results are claimed until it is.

## 12. Security & privacy limits

- WebRTC encrypts transport, but peers are not strongly authenticated.
- Display names and user ids are local and self-declared.
- A malicious peer can send junk data. It is validated and rejected at the protocol layer, but not cryptographically proven.
- Client-side rules do not prevent cheating in games.
- Invitation secrets are optional shared knowledge, not access control enforced by a server after joining.
- Published photos stay on the device unless the visitor chooses to share them in a session.

## 13. Cost comparison

| Architecture | Typical collaborative MVP |
|---|---|
| Classic socket server + database | Always-on VM and database, plus bandwidth for every message |
| HUMANITY 2046 | Static hosting (about €0 to a few €), a tiny discovery service, free or cheap signaling |

The savings are real for **collaboration traffic**. This is not a claim of zero carbon or unlimited scale. Performance figures (bundle size, discovery payloads, sync latency) will be recorded after multi-device tests rather than estimated.

## 14. Changelog

### December 2026

- **Removed** the embedded MEMORIA 3D game: the `games/memoria` source, the `public/memoria` build, the `/game` page and route, its nav and footer links, and the `build:game` script. `/game` now redirects to the home page.
- **Moved** the public-domain paintings to `public/masterpieces/` (still used by the landing page and the pairs game).
- **Changed** the landing-page call to action to point to the pairs game (`/memory`).
- **Added** category deletion with confirmation, undo and restore.
- **Added** page transitions, scroll reveals, count-up figures and hover animations, all disabled by reduced motion.

## 15. Licenses

- PeerJS — MIT
- Yjs, y-indexeddb — MIT
- React, Vite — MIT
- Paintings in `public/masterpieces/` — public domain
- Exhibit photos — credited on each exhibit page (Wikimedia Commons, various licenses)
- Challenge brief — AXOPEN / Nuit de l'Info 2026

See [`LICENSE`](LICENSE) for this project's license.
