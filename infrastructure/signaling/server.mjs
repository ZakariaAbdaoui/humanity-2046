/**
 * Local PeerJS signaling server for LAN demos.
 * Does NOT relay application data — only WebRTC signaling.
 */
import { PeerServer } from 'peer'

const PORT = Number(process.env.PEER_PORT || 9000)
const PATH = process.env.PEER_PATH || '/peerjs'

const server = PeerServer({
  port: PORT,
  path: PATH,
  allow_discovery: false,
  corsOptions: { origin: true },
})

server.on('connection', (client) => {
  console.log(`[signaling] peer connected: ${client.id}`)
})

server.on('disconnect', (client) => {
  console.log(`[signaling] peer disconnected: ${client.id}`)
})

console.log(`[signaling] PeerServer on 0.0.0.0:${PORT}${PATH}`)
console.log('[signaling] WebRTC signaling only — no collaborative payloads')
