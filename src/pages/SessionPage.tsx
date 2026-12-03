import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { P2PDebugPanel } from '../components/P2PDebugPanel'
import { SessionStatusBar } from '../components/SessionStatusBar'
import { loadOrCreateIdentity } from '../core/persistence/identity'
import { syncEngine } from '../core/sync/SyncEngine'
import {
  createMemoryGame,
  reduceMemoryAction,
  type GameAction,
  type MemoryGameState,
} from '../features/games/engine/GameEngine'
import { buildMemoryPairs } from '../features/games/memory-cards/pairs'
import { sessionManager } from '../features/sessions/SessionManager'
import type { ConnectionStatus } from '../types/session'
import { compressImageFile } from '../utils/image'
import { uuid } from '../utils/id'

export function SessionPage() {
  const [params] = useSearchParams()
  const [displayName, setDisplayName] = useState('')
  const [roomName, setRoomName] = useState('Lost Memories of 2046')
  const [joinId, setJoinId] = useState(params.get('room') ?? '')
  const [secret, setSecret] = useState(params.get('secret') ?? '')
  const [handle, setHandle] = useState(sessionManager.getCurrent())
  const [conn, setConn] = useState<ConnectionStatus>({
    peerId: null,
    signalingOpen: false,
    connectedPeerIds: [],
    status: 'idle',
  })
  const [chatText, setChatText] = useState('')
  const [chat, setChat] = useState(sessionManager.getChat())
  const [contribTitle, setContribTitle] = useState('')
  const [contribDesc, setContribDesc] = useState('')
  const [contribImage, setContribImage] = useState<string | null>(null)
  const [contribImageAlt, setContribImageAlt] = useState('')
  const [contribs, setContribs] = useState<unknown[]>([])
  const [game, setGame] = useState<MemoryGameState | null>(null)
  const [userId, setUserId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void loadOrCreateIdentity().then((id) => {
      setDisplayName(id.displayName)
      setUserId(id.userId)
    })
    return sessionManager.subscribeConnection(setConn)
  }, [])

  useEffect(() => {
    return sessionManager.observeDoc(() => {
      setChat(sessionManager.getChat())
      setContribs(sessionManager.getContribExhibits())
      const doc = syncEngine.getDoc()
      const raw = doc?.getMap('games').get('memory')
      if (raw) setGame(raw as MemoryGameState)
    })
  }, [handle])

  useEffect(() => {
    const room = params.get('room')
    if (!room || !userId) return
    if (sessionManager.getCurrent()?.sessionId === room) {
      setHandle(sessionManager.getCurrent())
      return
    }
    let cancelled = false
    void (async () => {
      setBusy(true)
      try {
        const h = await sessionManager.joinSession(
          room,
          params.get('secret') || undefined,
          displayName || undefined,
        )
        if (!cancelled) setHandle(h)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [params, userId, displayName])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const h = await sessionManager.createSession({
        roomName,
        displayName,
        accessSecret: secret || undefined,
      })
      setHandle(h)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function onJoin(e?: FormEvent) {
    e?.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const h = await sessionManager.joinSession(joinId.trim(), secret || undefined, displayName)
      setHandle(h)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function onLeave() {
    await sessionManager.leaveSession()
    setHandle(null)
    setGame(null)
  }

  function sendChat(e: FormEvent) {
    e.preventDefault()
    if (!chatText.trim() || !userId) return
    sessionManager.appendChat(chatText.trim(), displayName, userId)
    setChatText('')
  }

  async function onContribPhoto(file: File | null) {
    if (!file) return
    try {
      const { dataUrl } = await compressImageFile(file)
      setContribImage(dataUrl)
      if (!contribImageAlt) setContribImageAlt(file.name.replace(/\.[^.]+$/, ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  function addContribution(e: FormEvent) {
    e.preventDefault()
    if (!contribTitle.trim() || !userId) return
    if (!contribImage) {
      setError('Add a photograph for the shared invention')
      return
    }
    sessionManager.addExhibitContribution({
      title: contribTitle.trim(),
      year: 2046,
      description: contribDesc.trim() || 'A recovered memory from the collaborative visit.',
      authorId: userId,
      authorName: displayName,
      image: contribImage,
      imageAlt: contribImageAlt || contribTitle.trim(),
    })
    setContribTitle('')
    setContribDesc('')
    setContribImage(null)
    setContribImageAlt('')
  }

  function startGame() {
    const seed = handle?.sessionId ?? uuid()
    const state = createMemoryGame({
      gameId: `memory:${seed}`,
      seed,
      pairs: buildMemoryPairs(),
      unlockedExhibitId: 'soil-memory-banks-2046',
    })
    syncEngine.applyLocalOperation((doc) => {
      doc.getMap('games').set('memory', state)
    })
    setGame(state)
  }

  function flipCard(cardId: string) {
    if (!game || !userId) return
    const action: GameAction = {
      gameId: game.gameId,
      actionId: uuid(),
      playerId: userId,
      type: 'flip',
      cardId,
      roundId: game.roundId,
      turn: game.turn,
      expectedRevision: game.revision,
      ts: Date.now(),
    }
    const result = reduceMemoryAction(game, action)
    if (!result.ok) return
    syncEngine.applyLocalOperation((doc) => {
      doc.getMap('games').set('memory', result.state)
      if (result.state.completed && result.state.unlockedExhibitId) {
        doc.getArray('discoveries').push([
          {
            exhibitId: result.state.unlockedExhibitId,
            by: userId,
            ts: Date.now(),
            via: 'memory-game',
          },
        ])
      }
    })
  }

  const invite = handle?.inviteUrl
  const sortedChat = useMemo(() => [...chat].sort((a, b) => a.ts - b.ts), [chat])

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem' }}>
      <header>
        <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 5vw, 3rem)' }}>
          Collaborative session
        </h1>
        <p style={{ color: 'var(--muted)' }}>
          Session IDs stay stable. PeerJS IDs may change. Application data moves over WebRTC data
          channels — discovery only shares who is reachable.
        </p>
      </header>

      <SessionStatusBar status={conn} sessionId={handle?.sessionId} />
      <P2PDebugPanel sessionId={handle?.sessionId ?? (joinId || params.get('room'))} />

      {error ? (
        <p role="alert" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      ) : null}

      {!handle ? (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <form className="panel" onSubmit={onCreate} style={{ display: 'grid', gap: '0.75rem' }}>
            <h2 style={{ margin: 0 }}>Create session</h2>
            <label>
              Display name
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required style={field} />
            </label>
            <label>
              Room name
              <input value={roomName} onChange={(e) => setRoomName(e.target.value)} required style={field} />
            </label>
            <label>
              Optional access secret
              <input value={secret} onChange={(e) => setSecret(e.target.value)} style={field} />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Create & announce
            </button>
          </form>

          <form className="panel" onSubmit={onJoin} style={{ display: 'grid', gap: '0.75rem' }}>
            <h2 style={{ margin: 0 }}>Join session</h2>
            <label>
              Display name
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required style={field} />
            </label>
            <label>
              Session ID
              <input value={joinId} onChange={(e) => setJoinId(e.target.value)} required style={field} />
            </label>
            <label>
              Access secret (if any)
              <input value={secret} onChange={(e) => setSecret(e.target.value)} style={field} />
            </label>
            <button className="btn btn-secondary" type="submit" disabled={busy}>
              Join & sync
            </button>
          </form>
        </div>
      ) : (
        <>
          <div className="panel" style={{ display: 'grid', gap: '0.5rem' }}>
            <div>
              <strong>{handle.roomName}</strong>
            </div>
            <div style={{ wordBreak: 'break-all' }}>
              Session ID: <code>{handle.sessionId}</code>
            </div>
            {invite ? (
              <div style={{ wordBreak: 'break-all' }}>
                Invite: <a href={invite}>{invite}</a>
              </div>
            ) : null}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost" onClick={() => void sessionManager.refreshMesh()}>
                Refresh peers
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void onLeave()}>
                Leave session
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            <section className="panel" aria-labelledby="chat-heading">
              <h2 id="chat-heading" style={{ marginTop: 0 }}>
                P2P chat
              </h2>
              <ul
                aria-live="polite"
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  maxHeight: 240,
                  overflow: 'auto',
                  display: 'grid',
                  gap: '0.5rem',
                }}
              >
                {sortedChat.map((m) => (
                  <li key={m.id}>
                    <strong>{m.senderName}</strong>{' '}
                    <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                      {new Date(m.ts).toLocaleTimeString()}
                    </span>
                    <div>{m.text}</div>
                  </li>
                ))}
              </ul>
              <form onSubmit={sendChat} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                <label htmlFor="chat-input" style={visuallyHidden}>
                  Message
                </label>
                <input
                  id="chat-input"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  style={{ ...field, flex: 1 }}
                  maxLength={500}
                />
                <button className="btn btn-primary" type="submit">
                  Send
                </button>
              </form>
            </section>

            <section className="panel" aria-labelledby="contrib-heading">
              <h2 id="contrib-heading" style={{ marginTop: 0 }}>
                Shared future invention
              </h2>
              <p style={{ color: 'var(--muted)', marginTop: 0 }}>
                Or <Link to="/museum/post">post a full catalogue exhibit with photo</Link>.
              </p>
              <form onSubmit={addContribution} style={{ display: 'grid', gap: '0.5rem' }}>
                <label>
                  Title
                  <input value={contribTitle} onChange={(e) => setContribTitle(e.target.value)} style={field} required />
                </label>
                <label>
                  Description
                  <textarea value={contribDesc} onChange={(e) => setContribDesc(e.target.value)} style={field} rows={3} />
                </label>
                <label>
                  Photograph
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void onContribPhoto(e.target.files?.[0] ?? null)}
                    style={{ ...field, padding: '0.35rem' }}
                  />
                </label>
                {contribImage ? (
                  <img
                    src={contribImage}
                    alt={contribImageAlt || 'Contribution preview'}
                    style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: '0.35rem' }}
                  />
                ) : null}
                <button className="btn btn-primary" type="submit">
                  Add to shared exhibition
                </button>
              </form>
              <ul style={{ marginTop: '0.75rem', listStyle: 'none', padding: 0, display: 'grid', gap: '0.75rem' }}>
                {contribs.map((c) => {
                  const item = c as {
                    id: string
                    title: string
                    shortDescription?: string
                    image?: string
                    imageAlt?: string
                  }
                  return (
                    <li key={item.id} style={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: '0.65rem' }}>
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.imageAlt || item.title}
                          width={72}
                          height={72}
                          style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: '0.25rem' }}
                        />
                      ) : (
                        <div />
                      )}
                      <div>
                        <strong>{item.title}</strong>
                        <div style={{ color: 'var(--muted)' }}>{item.shortDescription}</div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>

          <section className="panel" aria-labelledby="game-heading">
            <h2 id="game-heading" style={{ marginTop: 0 }}>
              Photo memory cards
            </h2>
            <p style={{ color: 'var(--muted)' }}>
              Flip cards and choose two matching photographs. The board uses the same seed for every
              peer. Completing it unlocks a Lost Memory of 2046.
            </p>
            {!game ? (
              <button type="button" className="btn btn-primary" onClick={startGame}>
                Start photo memory game
              </button>
            ) : (
              <>
                <p>
                  Pairs {game.matchedPairs}/{game.totalPairs}
                  {game.completed ? ' · Memory unlocked!' : ''}
                </p>
                <div
                  role="grid"
                  aria-label="Photo memory card board"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {game.cards.map((card, index) => {
                    const revealed = card.faceUp || card.matched
                    return (
                      <button
                        key={card.id}
                        type="button"
                        role="gridcell"
                        className="btn btn-ghost"
                        disabled={revealed || game.completed}
                        onClick={() => flipCard(card.id)}
                        aria-label={
                          revealed
                            ? `Card ${index + 1}: photo of ${card.label}`
                            : `Card ${index + 1}, face down photo`
                        }
                        style={{
                          minHeight: 120,
                          padding: 0,
                          overflow: 'hidden',
                          opacity: card.matched ? 0.72 : 1,
                        }}
                      >
                        {revealed ? (
                          <img
                            src={card.imageSrc}
                            alt={card.label}
                            draggable={false}
                            style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <span
                            style={{
                              display: 'grid',
                              placeItems: 'center',
                              height: 120,
                              color: 'var(--muted)',
                              fontWeight: 600,
                            }}
                          >
                            ?
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </section>
  )
}

const field: CSSProperties = {
  display: 'block',
  width: '100%',
  marginTop: '0.25rem',
  padding: '0.55rem 0.65rem',
  borderRadius: '0.35rem',
  border: '1px solid color-mix(in oklab, var(--ink) 18%, transparent)',
  background: 'var(--bg)',
  color: 'var(--ink)',
  font: 'inherit',
}

const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
}
