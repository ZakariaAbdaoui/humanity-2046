import type { DecodedMessage, Envelope, MessageType } from '../../types/protocol'

type Handler = (msg: DecodedMessage, fromPeerId: string) => void

const SEEN_LIMIT = 2000

export class MessageRouter {
  private handlers = new Map<MessageType | '*', Set<Handler>>()
  private seen = new Set<string>()
  private seenOrder: string[] = []

  on(type: MessageType | '*', handler: Handler): () => void {
    let set = this.handlers.get(type)
    if (!set) {
      set = new Set()
      this.handlers.set(type, set)
    }
    set.add(handler)
    return () => set?.delete(handler)
  }

  route(msg: DecodedMessage, fromPeerId: string): boolean {
    if (this.seen.has(msg.id)) return false
    this.remember(msg.id)

    const specific = this.handlers.get(msg.type)
    specific?.forEach((h) => h(msg, fromPeerId))
    const all = this.handlers.get('*')
    all?.forEach((h) => h(msg, fromPeerId))
    return true
  }

  private remember(id: string) {
    this.seen.add(id)
    this.seenOrder.push(id)
    while (this.seenOrder.length > SEEN_LIMIT) {
      const old = this.seenOrder.shift()
      if (old) this.seen.delete(old)
    }
  }
}

export function isSameSession(msg: Envelope, sessionId: string): boolean {
  return msg.sessionId === sessionId
}
