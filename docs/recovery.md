# Session Recovery Scenarios

## Scenario A — Temporary disconnect

Peer B offline; A↔C continue. On B return: restore IndexedDB doc → announce → mesh → state-vector sync → merge offline ops.

## Scenario B — Creator leaves

Creator is not host. Remaining peers keep mesh via discovery + `PEER_LIST`.

## Scenario C — Last peer alone

Last peer keeps writing to local Yjs/IndexedDB. No central upload.

## Scenario D — Full revival

Anyone reopening the app loads local replica, re-announces same `sessionId`, waits for others. Sync on reconnect.

## Scenario E — Older replica returns first

UI shows **local restore / possibly incomplete**. Later peer with newer ops merges via Yjs — first returner is not authority.

## Scenario F — Partition

Mergeable museum/chat/CRDT ops continue in both partitions; merge on heal. Strict games pause or use checkpoint policy.

## Scenario G — Total local loss

If all devices wipe storage and no export exists, session is unrecoverable. Documented honestly.

## Algorithm (implementation)

```
restore(sessionId):
  identity = loadLocalUser()
  doc = openYDoc(sessionId)           # y-indexeddb
  status = RestoringLocalSession
  peerId = peerManager.initialize()
  discovery.announce(sessionId, peerId, identity)
  peers = discovery.getPeers(sessionId)
  mesh.connectAll(peers)              # deterministic initiator
  for each connected peer:
    syncEngine.synchronizePeer(peer)
  status = FullySynchronized | WaitingForPeer | PartiallySynced
```
