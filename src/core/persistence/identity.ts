import type { LocalIdentity } from '../../types/session'
import { randomId } from '../../utils/id'
import { idbDelete, idbGet, idbGetAll, idbPut } from './LocalDatabase'

const IDENTITY_KEY = 'local-user'
const LS_NAME = 'h2046.displayName'

export type UserProfile = {
  handle: string
  displayName: string
  pinHash: string | null
  userId: string
  avatarHue: number
  createdAt: number
}

/** Lightweight non-crypto hash for optional local PIN (LAN HTTP has no subtle crypto). */
export function hashPin(pin: string, salt: string): string {
  const input = `${salt}:${pin}`
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export async function loadOrCreateIdentity(displayName?: string): Promise<LocalIdentity> {
  const existing = await idbGet<{ key: string } & LocalIdentity>('identity', IDENTITY_KEY)
  if (existing) {
    if (displayName && displayName !== existing.displayName) {
      const updated: LocalIdentity = {
        userId: existing.userId,
        displayName,
        avatarHue: existing.avatarHue,
        mode: existing.mode ?? 'guest',
        handle: existing.handle,
      }
      await idbPut('identity', { key: IDENTITY_KEY, ...updated })
      localStorage.setItem(LS_NAME, displayName)
      return updated
    }
    return {
      userId: existing.userId,
      displayName: existing.displayName,
      avatarHue: existing.avatarHue,
      mode: existing.mode ?? 'guest',
      handle: existing.handle,
    }
  }

  const identity: LocalIdentity = {
    userId: `u_${randomId(12)}`,
    displayName: displayName || localStorage.getItem(LS_NAME) || `Visitor-${randomId(3).slice(0, 4)}`,
    avatarHue: Math.floor(Math.random() * 360),
    mode: 'guest',
  }
  await idbPut('identity', {
    key: IDENTITY_KEY,
    userId: identity.userId,
    displayName: identity.displayName,
    avatarHue: identity.avatarHue,
    mode: identity.mode,
  })
  localStorage.setItem(LS_NAME, identity.displayName)
  return identity
}

export async function saveVisitorIdentity(userId: string, displayName: string): Promise<LocalIdentity> {
  if (!/^v_[a-f0-9]{32}$/.test(userId)) throw new Error('Identité de visiteur invalide.')
  const identity: LocalIdentity = {
    userId, displayName: displayName.trim() || 'Visiteur-' + userId.slice(2, 8),
    mode: 'visitor', avatarHue: parseInt(userId.slice(2, 6), 16) % 360,
  }
  await idbPut('identity', { key: IDENTITY_KEY, ...identity })
  localStorage.setItem(LS_NAME, identity.displayName)
  return identity
}

export async function continueAsGuest(displayName?: string): Promise<LocalIdentity> {
  const name = displayName?.trim() || `Visitor-${randomId(3).slice(0, 4)}`
  const identity: LocalIdentity = {
    userId: `u_${randomId(12)}`,
    displayName: name,
    avatarHue: Math.floor(Math.random() * 360),
    mode: 'guest',
  }
  await idbPut('identity', { key: IDENTITY_KEY, ...identity })
  localStorage.setItem(LS_NAME, identity.displayName)
  return identity
}

export async function registerProfile(input: {
  handle: string
  displayName: string
  pin?: string
}): Promise<LocalIdentity> {
  const handle = input.handle.trim().toLowerCase()
  if (!/^[a-z0-9_-]{3,24}$/.test(handle)) {
    throw new Error('Handle must be 3–24 characters: letters, numbers, _ or -')
  }
  const existing = await idbGet<UserProfile>('profiles', handle)
  if (existing) throw new Error('That handle is already registered on this device')

  const userId = `u_${randomId(12)}`
  const avatarHue = Math.floor(Math.random() * 360)
  const pinHash = input.pin ? hashPin(input.pin, handle) : null
  const profile: UserProfile = {
    handle,
    displayName: input.displayName.trim() || handle,
    pinHash,
    userId,
    avatarHue,
    createdAt: Date.now(),
  }
  await idbPut('profiles', profile)

  const identity: LocalIdentity = {
    userId,
    displayName: profile.displayName,
    avatarHue,
    mode: 'profile',
    handle,
  }
  await idbPut('identity', { key: IDENTITY_KEY, ...identity })
  localStorage.setItem(LS_NAME, identity.displayName)
  return identity
}

export async function loginProfile(handleRaw: string, pin?: string): Promise<LocalIdentity> {
  const handle = handleRaw.trim().toLowerCase()
  const profile = await idbGet<UserProfile>('profiles', handle)
  if (!profile) throw new Error('No local profile with that handle')
  if (profile.pinHash) {
    if (!pin || hashPin(pin, handle) !== profile.pinHash) {
      throw new Error('Incorrect PIN')
    }
  }
  const identity: LocalIdentity = {
    userId: profile.userId,
    displayName: profile.displayName,
    avatarHue: profile.avatarHue,
    mode: 'profile',
    handle: profile.handle,
  }
  await idbPut('identity', { key: IDENTITY_KEY, ...identity })
  localStorage.setItem(LS_NAME, identity.displayName)
  return identity
}

export async function logoutToGuest(): Promise<LocalIdentity> {
  return continueAsGuest()
}

export async function listProfiles(): Promise<UserProfile[]> {
  return idbGetAll<UserProfile>('profiles')
}

export async function deleteProfile(handle: string): Promise<void> {
  await idbDelete('profiles', handle.trim().toLowerCase())
}
