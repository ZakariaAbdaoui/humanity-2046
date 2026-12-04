export type DebugLevel = 'info' | 'warn' | 'error' | 'ok'

export type DebugEvent = {
  id: string
  ts: number
  level: DebugLevel
  source: string
  message: string
  detail?: unknown
}

type Listener = (events: DebugEvent[]) => void

const MAX = 200
const events: DebugEvent[] = []
const listeners = new Set<Listener>()

export function p2pDebug(
  level: DebugLevel,
  source: string,
  message: string,
  detail?: unknown,
): void {
  const event: DebugEvent = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    ts: Date.now(),
    level,
    source,
    message,
    detail,
  }
  events.push(event)
  while (events.length > MAX) events.shift()
  listeners.forEach((l) => l([...events]))
  const tag = `[P2P:${source}]`
  if (level === 'error') console.error(tag, message, detail ?? '')
  else if (level === 'warn') console.warn(tag, message, detail ?? '')
  else console.log(tag, message, detail ?? '')
}

export function getP2pDebugEvents(): DebugEvent[] {
  return [...events]
}

export function clearP2pDebug(): void {
  events.length = 0
  listeners.forEach((l) => l([]))
}

export function subscribeP2pDebug(listener: Listener): () => void {
  listeners.add(listener)
  listener([...events])
  return () => listeners.delete(listener)
}
