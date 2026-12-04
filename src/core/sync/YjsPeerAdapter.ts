import * as Y from 'yjs'
import type { PeerManager } from '../p2p/PeerManager'
import { createEnvelope } from '../../types/protocol'

/**
 * Lightweight transport adapter: Yjs <-> PeerJS DataConnections.
 * Does not use y-webrtc.
 */
export class YjsPeerAdapter {
  private doc: Y.Doc
  private peerManager: PeerManager
  private sessionId: string
  private userId: string
  private unsubs: Array<() => void> = []
  private syncing = new Set<string>()

  constructor(doc: Y.Doc, peerManager: PeerManager, sessionId: string, userId: string) {
    this.doc = doc
    this.peerManager = peerManager
    this.sessionId = sessionId
    this.userId = userId
  }

  start() {
    // Yjs emits updates only for newly integrated changes, including changes
    // received through another peer in a partially connected room.
    const onUpdate = (update: Uint8Array) => {
      const peerId = this.peerManager.getPeerId()
      if (!peerId) return
      const env = createEnvelope({
        sessionId: this.sessionId,
        senderId: this.userId,
        senderPeerId: peerId,
        type: 'CRDT_UPDATE',
        payload: null,
      })
      this.peerManager.broadcast(env, update)
    }
    this.doc.on('update', onUpdate)
    this.unsubs.push(() => this.doc.off('update', onUpdate))

    const offRouter = this.peerManager.getRouter().on('CRDT_UPDATE', (msg) => {
      if (!msg.binaryPayload) return
      Y.applyUpdate(this.doc, msg.binaryPayload, 'remote')
    })
    this.unsubs.push(offRouter)

    const offSv = this.peerManager.getRouter().on('STATE_VECTOR', (msg, from) => {
      const peerId = this.peerManager.getPeerId()
      if (!peerId || !msg.binaryPayload) return
      const update = Y.encodeStateAsUpdate(this.doc, msg.binaryPayload)
      const env = createEnvelope({
        sessionId: this.sessionId,
        senderId: this.userId,
        senderPeerId: peerId,
        type: 'SYNC_RESPONSE',
        payload: null,
      })
      this.peerManager.send(from, env, update)
    })
    this.unsubs.push(offSv)

    const offSyncResp = this.peerManager.getRouter().on('SYNC_RESPONSE', (msg) => {
      if (!msg.binaryPayload) return
      Y.applyUpdate(this.doc, msg.binaryPayload, 'remote')
      this.syncing.delete(msg.senderPeerId)
    })
    this.unsubs.push(offSyncResp)

    const offHello = this.peerManager.getRouter().on('HELLO', (_msg, from) => {
      this.synchronizePeer(from)
    })
    this.unsubs.push(offHello)
  }

  synchronizePeer(remotePeerId: string) {
    const peerId = this.peerManager.getPeerId()
    if (!peerId) return
    this.syncing.add(remotePeerId)
    const sv = Y.encodeStateVector(this.doc)
    const env = createEnvelope({
      sessionId: this.sessionId,
      senderId: this.userId,
      senderPeerId: peerId,
      type: 'STATE_VECTOR',
      payload: null,
    })
    this.peerManager.send(remotePeerId, env, sv)
  }

  stop() {
    this.unsubs.forEach((u) => u())
    this.unsubs = []
  }
}
