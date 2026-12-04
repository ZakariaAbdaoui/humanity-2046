import type { Exhibit } from '../../data/catalogue'
import { idbDelete, idbGetAll, idbPut } from './LocalDatabase'

export type UserExhibit = Exhibit & {
  shared?: boolean
  authorId: string
  authorName: string
  createdAt: number
  source: 'local-post'
}

/** Persist user-posted catalogue entries in IndexedDB (local-first). */
export class UserCatalogueRepository {
  async list(): Promise<UserExhibit[]> {
    const all = await idbGetAll<UserExhibit>('userExhibits')
    return all.sort((a, b) => b.createdAt - a.createdAt)
  }

  async save(exhibit: UserExhibit): Promise<void> {
    await idbPut('userExhibits', exhibit)
    window.dispatchEvent(new Event('catalogue-change'))
  }

  async remove(id: string): Promise<void> {
    await idbDelete('userExhibits', id)
  }
}

export const userCatalogue = new UserCatalogueRepository()
