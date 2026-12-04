import { useSyncExternalStore } from 'react'
import { CATEGORIES } from './catalogue'

/**
 * Catégories supprimées par le visiteur (local-first, localStorage).
 *
 * Supprimer une catégorie la retire des filtres et du formulaire de
 * publication, et masque ses œuvres du catalogue et de la chronologie.
 * Rien n'est détruit : les œuvres réapparaissent si la catégorie est restaurée.
 */
const KEY = 'h2046.deletedCategories'
const EVENT = 'h2046:categories'

function readDeleted(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((c): c is string => typeof c === 'string') : []
  } catch {
    return []
  }
}

let deleted: string[] = readDeleted()

function commit(next: string[]) {
  deleted = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* stockage indisponible : la suppression reste valable pour cette visite */
  }
  window.dispatchEvent(new Event(EVENT))
}

export const getDeletedCategories = (): string[] => deleted
export const isCategoryDeleted = (c: string) => deleted.includes(c)

export function getActiveCategories(): string[] {
  return CATEGORIES.filter((c) => !deleted.includes(c))
}

/** Supprime une catégorie. Refuse de supprimer la dernière (la publication en a besoin). */
export function deleteCategory(c: string): boolean {
  if (deleted.includes(c) || getActiveCategories().length <= 1) return false
  commit([...deleted, c])
  return true
}

export function restoreCategory(c: string) {
  commit(deleted.filter((d) => d !== c))
}

export function restoreAllCategories() {
  commit([])
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    deleted = readDeleted()
    cb()
  }
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', onStorage) // synchro entre onglets
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** Liste réactive des catégories supprimées. */
export function useDeletedCategories(): string[] {
  return useSyncExternalStore(subscribe, getDeletedCategories, getDeletedCategories)
}
