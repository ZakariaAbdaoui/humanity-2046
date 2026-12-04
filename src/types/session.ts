export type SessionStatus =
  | 'idle'
  | 'connecting'
  | 'discovering'
  | 'connected'
  | 'synchronizing'
  | 'fully_synchronized'
  | 'reconnecting'
  | 'offline'
  | 'restoring_local'
  | 'waiting_for_peer'
  | 'sync_error'

export type ConnectionStatus = {
  peerId: string | null
  signalingOpen: boolean
  connectedPeerIds: string[]
  status: SessionStatus
  lastError?: string
}

export type LocalIdentity = {
  userId: string
  displayName: string
  avatarHue: number
  mode: 'guest' | 'profile' | 'visitor'
  handle?: string
}

export type SessionRecord = {
  sessionId: string
  roomName: string
  accessSecret?: string
  createdAt: number
  updatedAt: number
  lastPeerCount: number
}

export type DiscoveredPeer = {
  peerId: string
  userId: string
  displayName: string
  lastSeen: number
}

export type CreateSessionInput = {
  roomName: string
  accessSecret?: string
  displayName: string
}
