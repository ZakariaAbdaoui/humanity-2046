import * as Y from 'yjs'
import { IndexeddbPersistence } from 'y-indexeddb'

export type SharedDocumentHandle = {
  doc: Y.Doc
  persistence: IndexeddbPersistence
  sessionId: string
}

export async function openSharedDocument(sessionId: string): Promise<SharedDocumentHandle> {
  const doc = new Y.Doc()
  const persistence = new IndexeddbPersistence(`h2046:${sessionId}`, doc)

  await new Promise<void>((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve()
    }
    // IndexeddbPersistence emits 'synced' when local load completes
    persistence.on('synced', done)
    // Safety timeout so UI never hangs forever
    setTimeout(done, 2000)
  })

  // Ensure core shared collections exist
  doc.getMap('meta')
  doc.getArray('chat')
  doc.getMap('exhibits')
  doc.getArray('discoveries')
  doc.getMap('games')
  doc.getMap('votes')

  return { doc, persistence, sessionId }
}

export async function destroySharedDocument(handle: SharedDocumentHandle): Promise<void> {
  await handle.persistence.destroy()
  handle.doc.destroy()
}
