import { useSyncExternalStore } from 'react'

const prefix = 'h2046.hiddenExhibit.'
const change = 'hidden-exhibits-changed'

export function setExhibitHidden(id: string, hidden: boolean) {
  if (hidden) localStorage.setItem(prefix + id, '1')
  else localStorage.removeItem(prefix + id)
  window.dispatchEvent(new Event(change))
}

function subscribe(refresh: () => void) {
  function onStorage(event: StorageEvent) {
    if (!event.key || event.key.startsWith(prefix)) refresh()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(change, refresh)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(change, refresh)
  }
}

function snapshot() {
  return Object.keys(localStorage).filter(key => key.startsWith(prefix)).sort().join('\n')
}

export function useHiddenExhibits() {
  const keys = useSyncExternalStore(subscribe, snapshot)
  return new Set(keys ? keys.split('\n').map(key => key.slice(prefix.length)) : [])
}
