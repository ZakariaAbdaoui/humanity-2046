# Shared TypeScript Contracts

Feature modules must **not** open PeerJS connections directly. Use these services.

## PeerManager

```ts
initialize(options?: PeerOptions): Promise<string> // returns peerId
connect(remotePeerId: string): Promise<void>
disconnect(): Promise<void>
reconnect(): Promise<void>
send(peerId: string, message: Envelope | BinaryFrame): void
broadcast(message: Envelope | BinaryFrame): void
getConnectedPeers(): string[]
subscribeToMessages(handler: (from: string, msg: DecodedMessage) => void): () => void
subscribeToConnectionStatus(handler: (status: ConnectionStatus) => void): () => void
```

## SessionManager

```ts
createSession(input: CreateSessionInput): Promise<SessionHandle>
joinSession(sessionId: string, secret?: string): Promise<SessionHandle>
leaveSession(): Promise<void>
restoreSession(sessionId: string): Promise<SessionHandle>
discoverSessionPeers(sessionId: string): Promise<DiscoveredPeer[]>
getSessionStatus(): SessionStatus
```

## SyncEngine

```ts
initializeDocument(sessionId: string): Promise<Y.Doc>
applyLocalOperation(mutate: (doc: Y.Doc) => void): void
applyRemoteUpdate(update: Uint8Array, peerId: string): void
synchronizePeer(peerId: string): void
requestMissingUpdates(peerId: string, stateVector: Uint8Array): void
subscribeToState(observer: () => void): () => void
```

## PersistenceService

```ts
saveSession(record: SessionRecord): Promise<void>
loadSession(sessionId: string): Promise<SessionRecord | null>
listSessions(): Promise<SessionRecord[]>
deleteSession(sessionId: string): Promise<void>
exportSession(sessionId: string): Promise<Blob>
importSession(blob: Blob): Promise<SessionRecord>
```

## GameEngine

```ts
createGame(config: GameConfig): GameState
joinGame(gameId: string): void
dispatchAction(action: GameAction): GameState | GameError
validateAction(action: GameAction, state: GameState): boolean
restoreCheckpoint(checkpoint: GameCheckpoint): GameState
getGameState(gameId: string): GameState | null
```

## Parallel team assignments

| Team | Owns | Consumes |
|---|---|---|
| A — P2P | `core/p2p`, discovery | — |
| B — Sync/Persist | `core/sync`, `core/persistence` | PeerManager |
| C — Museum UI | catalogue, timeline, exhibits | SyncEngine |
| D — Games | `features/games` | PeerManager + SyncEngine |
| E — UX/a11y | layouts, theme, a11y | — |
| F — DevOps/docs | infra, tests, compliance docs | all |
