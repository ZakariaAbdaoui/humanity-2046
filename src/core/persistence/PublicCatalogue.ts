import { Peer, type DataConnection } from 'peerjs'
import { z } from 'zod'
import { userCatalogue, type UserExhibit } from './UserCatalogue'
import { RoomBeacon } from '../p2p/RoomBeacon'
import { buildPeerOptions } from '../p2p/PeerManager'
import { loadIceServers } from '../p2p/iceServers'
import { idbGet } from './LocalDatabase'

const field = z.string().max(16000)
const postId = z.string().regex(/^post_[a-zA-Z0-9_-]{8,80}$/)
const publicPost = z.object({
  id: postId, title: field.min(1), year: z.number().int().min(2006).max(2046),
  category: field, shortDescription: field, detailedDescription: field,
  image: z.string().max(450000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
  imageAlt: field, classification: z.enum(['speculative', 'historical']),
  problemAddressed: field, innovation: field, impact: field, sources: z.array(z.object({label: field})).max(20),
  imageAttribution: field, tags: z.array(field).max(20), authorId: field, authorName: field,
  createdAt: z.number().finite(), source: z.literal('local-post'), shared: z.literal(true),
})
const links = new Map<string, DataConnection>()
const copies = new Map<string, Set<string>>()
const room = 'public-catalogue-v1-' + location.host.replace(/[^a-zA-Z0-9-]/g, '-')

export function receiptCount(id: string) {
  return copies.get(id)?.size ?? 0
}
export function announcePost(post: UserExhibit) {
  if (post.shared) for (const link of links.values()) {
    if (link.open) link.send({type: 'offer', id: post.id})
  }
}
export function validatePublicPost(post: UserExhibit) {
  if (!publicPost.safeParse(post).success) throw new Error('Vérifiez la longueur du texte et le format de la photo.')
}

async function exchange(link: DataConnection, raw: unknown) {
  if (!raw || typeof raw !== 'object' || !('type' in raw)) return
  if (raw.type === 'post' && 'post' in raw) {
    const parsed = publicPost.safeParse(raw.post)
    if (!parsed.success) return
    const existing = await idbGet<UserExhibit>('userExhibits', parsed.data.id)
    if (existing && !existing.shared) return
    if (!existing) {
      await userCatalogue.save(parsed.data)
      announcePost(parsed.data)
    }
    if (link.open) link.send({type: 'saved', id: parsed.data.id})
    return
  }
  if (!('id' in raw) || !postId.safeParse(raw.id).success) return
  const id = raw.id as string
  const local = await idbGet<UserExhibit>('userExhibits', id)
  if (!link.open) return
  if (raw.type === 'offer' && (!local || local.shared)) {
    link.send({type: local ? 'saved' : 'request', id})
  } else if (raw.type === 'request' && local?.shared) {
    link.send({type: 'post', post: local})
  } else if (raw.type === 'saved' && local?.shared) {
    const peers = copies.get(id) ?? new Set()
    peers.add(link.peer)
    copies.set(id, peers)
    window.dispatchEvent(new Event('catalogue-receipt'))
  }
}

export async function startPublicCatalogue() {
  await loadIceServers()
  const peer = new Peer(buildPeerOptions())
  const beacon = new RoomBeacon(buildPeerOptions, id => peer.connect(id, {reliable: true}))
  let roster: string[] = []
  function attach(link: DataConnection) {
    if (links.has(link.peer)) { link.close(); return }
    links.set(link.peer, link)
    const timeout = setTimeout(() => { if (!link.open) { clear(); link.close() } }, 20000)
    link.on('open', () => {
      clearTimeout(timeout)
      void userCatalogue.list().then(posts => {
        for (const post of posts) if (post.shared && link.open) link.send({type: 'offer', id: post.id})
      }).catch(console.warn)
    })
    link.on('data', raw => { void exchange(link, raw).catch(console.warn) })
    const clear = () => {
      clearTimeout(timeout)
      if (links.get(link.peer) !== link) return
      links.delete(link.peer)
      for (const peers of copies.values()) peers.delete(link.peer)
      window.dispatchEvent(new Event('catalogue-receipt'))
    }
    link.on('close', clear)
    link.on('error', clear)
  }
  function connect() {
    for (const id of roster) if (peer.open && peer.id < id && !links.has(id)) {
      attach(peer.connect(id, {reliable: true, label: 'public-catalogue'}))
    }
  }
  peer.on('connection', link => {
    if (link.label === 'public-catalogue') attach(link)
    else link.close()
  })
  peer.on('open', id => {
    void beacon.start(room, {peerId: id, presenceId: id, displayName: 'Catalogue'}, entries => {
      roster = entries.map(p => p.peerId)
      connect()
    }).catch(console.warn)
  })
  peer.on('error', err => console.warn('Catalogue P2P', err.type))
  const timer = setInterval(() => {
    if (peer.destroyed) {
      clearInterval(timer)
      beacon.stop()
      void startPublicCatalogue().catch(console.warn)
    } else if (peer.disconnected) peer.reconnect()
    else connect()
  }, 10000)
}
