import * as Y from 'yjs'
import type { PeerManager } from '../p2p/PeerManager'
import { destroySharedDocument, openSharedDocument, type SharedDocumentHandle } from './SharedDocument'
import { YjsPeerAdapter } from './YjsPeerAdapter'

export class SyncEngine {
  private handle: SharedDocumentHandle | null = null
  private adapter: YjsPeerAdapter | null = null
  private observers = new Set<() => void>()
  private updateHandler: (() => void) | null = null

  async initializeDocument(sessionId: string, peerManager: PeerManager, userId: string): Promise<Y.Doc> {
    if (this.handle) {
      await this.destroy()
    }
    this.handle = await openSharedDocument(sessionId)
    this.adapter = new YjsPeerAdapter(this.handle.doc, peerManager, sessionId, userId)
    this.adapter.start()

    this.updateHandler = () => {
      this.observers.forEach((o) => o())
    }
    this.handle.doc.on('update', this.updateHandler)

    this.updateHandler()
    return this.handle.doc
  }

  getDoc(): Y.Doc | null {
    return this.handle?.doc ?? null
  }

  applyLocalOperation(mutate: (doc: Y.Doc) => void): void {
    const doc = this.handle?.doc
    if (!doc) throw new Error('Document not initialized')
    doc.transact(() => mutate(doc))
  }

  applyRemoteUpdate(update: Uint8Array): void {
    const doc = this.handle?.doc
    if (!doc) return
    Y.applyUpdate(doc, update, 'remote')
  }

  synchronizePeer(peerId: string): void {
    this.adapter?.synchronizePeer(peerId)
  }

  requestMissingUpdates(peerId: string): void {
    this.adapter?.synchronizePeer(peerId)
  }

  subscribeToState(observer: () => void): () => void {
    this.observers.add(observer)
    observer()
    return () => this.observers.delete(observer)
  }

  async destroy(): Promise<void> {
    if (this.handle && this.updateHandler) {
      this.handle.doc.off('update', this.updateHandler)
    }
    this.updateHandler = null
    this.adapter?.stop()
    this.adapter = null
    if (this.handle) {
      await destroySharedDocument(this.handle)
      this.handle = null
    }
  }
}

export const syncEngine = new SyncEngine()
