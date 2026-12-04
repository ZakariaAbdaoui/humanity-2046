import type { SessionRecord } from '../../types/session'
import { base64ToBytes, bytesToBase64 } from '../../utils/base64'
import { idbDelete, idbGet, idbGetAll, idbPut } from './LocalDatabase'
import * as Y from 'yjs'
import { IndexeddbPersistence } from 'y-indexeddb'

export class SessionRepository {
  async saveSession(record: SessionRecord): Promise<void> {
    await idbPut('sessions', { ...record, updatedAt: Date.now() })
  }

  async loadSession(sessionId: string): Promise<SessionRecord | null> {
    return (await idbGet<SessionRecord>('sessions', sessionId)) ?? null
  }

  async listSessions(): Promise<SessionRecord[]> {
    const all = await idbGetAll<SessionRecord>('sessions')
    return all.sort((a, b) => b.updatedAt - a.updatedAt)
  }

  async deleteSession(sessionId: string): Promise<void> {
    await idbDelete('sessions', sessionId)
    // Best-effort cleanup of y-indexeddb database
    try {
      indexedDB.deleteDatabase(`h2046:${sessionId}`)
    } catch {
      /* ignore */
    }
  }

  async exportSession(sessionId: string): Promise<Blob> {
    const record = await this.loadSession(sessionId)
    if (!record) throw new Error('Session not found')

    const doc = new Y.Doc()
    const persistence = new IndexeddbPersistence(`h2046:${sessionId}`, doc)
    await new Promise<void>((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      persistence.on('synced', done)
      setTimeout(done, 2000)
    })
    const update = Y.encodeStateAsUpdate(doc)
    await persistence.destroy()
    doc.destroy()

    const payload = {
      version: 1,
      exportedAt: Date.now(),
      record,
      yjsUpdateBase64: bytesToBase64(update),
    }
    return new Blob([JSON.stringify(payload)], { type: 'application/json' })
  }

  async importSession(blob: Blob): Promise<SessionRecord> {
    const text = await blob.text()
    const data = JSON.parse(text) as {
      version: number
      record: SessionRecord
      yjsUpdateBase64: string
    }
    if (data.version !== 1 || !data.record?.sessionId) {
      throw new Error('Invalid session export')
    }

    const binary = base64ToBytes(data.yjsUpdateBase64)
    const doc = new Y.Doc()
    Y.applyUpdate(doc, binary)
    const persistence = new IndexeddbPersistence(`h2046:${data.record.sessionId}`, doc)
    await new Promise<void>((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      persistence.on('synced', done)
      setTimeout(done, 2000)
    })
    await persistence.destroy()
    doc.destroy()

    await this.saveSession(data.record)
    return data.record
  }
}

export const sessionRepository = new SessionRepository()
