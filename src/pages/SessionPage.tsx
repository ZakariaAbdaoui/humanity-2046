import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MemoryBoard } from '../components/MemoryBoard'
import { P2PDebugPanel } from '../components/P2PDebugPanel'
import { SessionStatusBar } from '../components/SessionStatusBar'
import { Alert, EmptyState, Field, FileDrop, PageHeader } from '../components/ui'
import {
  IconCheck,
  IconCopy,
  IconGamepad,
  IconLogout,
  IconPlus,
  IconRefresh,
  IconSend,
  IconUsers,
} from '../components/ui/Icons'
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
import { uuid } from '../utils/id'
import { compressImageFile } from '../utils/image'

/* ──────────────────────────────────────────────────────────────
 * Page « Collaborer ».
 * La logique (SessionManager, Yjs, moteur de jeu) est inchangée ;
 * seule la présentation est réorganisée en blocs lisibles :
 *   statut → salle → (chat | exposition partagée) → jeu → debug.
 * ────────────────────────────────────────────────────────────── */

type Contribution = {
  id: string
  title: string
  shortDescription?: string
  image?: string
  imageAlt?: string
}

export function SessionPage() {
  const [params] = useSearchParams()
  const [displayName, setDisplayName] = useState('')
  const [roomName, setRoomName] = useState('Souvenirs perdus de 2046')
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
  const chatLogRef = useRef<HTMLUListElement>(null)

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
      setGame((raw as MemoryGameState | undefined) ?? null)
    })
  }, [handle])

  // Lien d'invitation (?room=…&secret=…) : rejoindre automatiquement.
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
        const h = await sessionManager.joinSession(room, params.get('secret') || undefined, displayName || undefined)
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
      setError("Ajoutez une photographie pour l'invention partagée")
      return
    }
    sessionManager.addExhibitContribution({
      title: contribTitle.trim(),
      year: 2046,
      description: contribDesc.trim() || 'Un souvenir retrouvé pendant la visite collaborative.',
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

  const roster = [...new Set([...(conn.peerId ? [conn.peerId] : []), ...conn.connectedPeerIds])].sort()
  const canStart = roster.length >= 2 && roster[0] === conn.peerId
  const players = game?.players ?? []
  const activePlayer = game && players[game.turn % players.length]
  const missingPlayer = players.some(id => !roster.includes(id))
  function playerLabel(id: string) {
    return `Joueur ${players.indexOf(id) + 1}${id === conn.peerId ? ' (vous)' : ''}`
  }

  function startGame() {
    if (!canStart) return
    const seed = uuid()
    const state = createMemoryGame({
      gameId: `memory:${seed}`,
      seed,
      players: roster,
      pairs: buildMemoryPairs(),
      unlockedExhibitId: 'soil-memory-banks-2046',
    })
    syncEngine.applyLocalOperation((doc) => {
      doc.getMap('games').set('memory', state)
    })
    setGame(state)
  }

  function flipCard(cardId: string) {
    if (!game || !conn.peerId || missingPlayer) return
    const action: GameAction = {
      gameId: game.gameId,
      actionId: uuid(),
      playerId: conn.peerId,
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
      const current = doc.getMap('games').get('memory') as MemoryGameState | undefined
      if (current?.gameId !== game.gameId || current.revision !== game.revision) return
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

  // Fait défiler la messagerie vers le dernier message.
  useEffect(() => {
    const el = chatLogRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [sortedChat.length])

  return (
    <>
      <PageHeader
        kicker="Visite à plusieurs"
        title="Session collaborative"
        lead="L'identifiant de session reste stable, les identifiants PeerJS peuvent changer. Les données voyagent par canaux WebRTC ; le service de découverte indique seulement qui est joignable."
      />

      <div className="stack">
        <SessionStatusBar status={conn} sessionId={handle?.sessionId} />

        {error ? <Alert>{error}</Alert> : null}

        {!handle ? (
          /* ── Avant la session : créer ou rejoindre ── */
          <div className="grid-2 fade-up">
            <form className="card form" onSubmit={onCreate}>
              <div>
                <h2 className="card-title">Créer une salle</h2>
                <p className="muted small">Annoncez une nouvelle visite et invitez vos proches.</p>
              </div>
              <Field label="Nom affiché">
                <input
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </Field>
              <Field label="Nom de la salle">
                <input className="input" value={roomName} onChange={(e) => setRoomName(e.target.value)} required />
              </Field>
              <Field label="Secret d'accès" hint="Facultatif — partagé avec le lien d'invitation.">
                <input className="input" value={secret} onChange={(e) => setSecret(e.target.value)} />
              </Field>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                <IconPlus /> Créer et annoncer
              </button>
            </form>

            <form className="card form" onSubmit={onJoin}>
              <div>
                <h2 className="card-title">Rejoindre une salle</h2>
                <p className="muted small">Collez l&apos;identifiant reçu, ou ouvrez directement le lien d&apos;invitation.</p>
              </div>
              <Field label="Nom affiché">
                <input
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </Field>
              <Field label="Identifiant de session">
                <input className="input" value={joinId} onChange={(e) => setJoinId(e.target.value)} required />
              </Field>
              <Field label="Secret d'accès (si besoin)">
                <input className="input" value={secret} onChange={(e) => setSecret(e.target.value)} />
              </Field>
              <button className="btn btn-secondary btn-block" type="submit" disabled={busy}>
                <IconUsers /> Rejoindre et synchroniser
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* ── La salle ── */}
            <section className="card room-card fade-up" aria-label="Salle active">
              <div className="stack-sm" style={{ minWidth: 0 }}>
                <p className="kicker">Salle active</p>
                <h2>{handle.roomName}</h2>
                <div className="copy-field">
                  <span title={handle.sessionId}>ID · {handle.sessionId}</span>
                  <CopyButton value={handle.sessionId} label="Copier l'identifiant" />
                </div>
                {invite ? (
                  <div className="copy-field">
                    <a href={invite} title={invite}>
                      {invite}
                    </a>
                    <CopyButton value={invite} label="Copier le lien d'invitation" />
                  </div>
                ) : null}
              </div>
              <div className="cluster">
                <button type="button" className="btn btn-ghost" onClick={() => void sessionManager.refreshMesh()}>
                  <IconRefresh /> Actualiser les pairs
                </button>
                <button type="button" className="btn btn-danger" onClick={() => void onLeave()}>
                  <IconLogout /> Quitter
                </button>
              </div>
            </section>

            <div className="grid-2">
              {/* ── Messagerie P2P ── */}
              <section className="card" aria-labelledby="chat-heading">
                <div className="card-head">
                  <h2 id="chat-heading" className="card-title">
                    Messagerie P2P
                  </h2>
                  <span className="badge badge-neutral">{sortedChat.length} messages</span>
                </div>
                <ul ref={chatLogRef} className="chat-log" aria-live="polite">
                  {sortedChat.length === 0 ? (
                    <li className="muted small" style={{ textAlign: 'center', alignSelf: 'center' }}>
                      Aucun message pour l&apos;instant. Dites bonjour !
                    </li>
                  ) : (
                    sortedChat.map((m) => (
                      <li key={m.id} className={`chat-msg ${m.senderId === userId ? 'mine' : ''}`}>
                        <div className="chat-msg-head">
                          <strong>{m.senderName}</strong>
                          <time dateTime={new Date(m.ts).toISOString()}>
                            {new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </time>
                        </div>
                        <p>{m.text}</p>
                      </li>
                    ))
                  )}
                </ul>
                <form onSubmit={sendChat} className="chat-form">
                  <label htmlFor="chat-input" className="sr-only">
                    Message
                  </label>
                  <input
                    id="chat-input"
                    className="input"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    maxLength={500}
                    placeholder="Écrire un message…"
                    autoComplete="off"
                  />
                  <button className="btn btn-primary" type="submit" aria-label="Envoyer">
                    <IconSend />
                  </button>
                </form>
              </section>

              {/* ── Exposition partagée ── */}
              <section className="card" aria-labelledby="contrib-heading">
                <div className="card-head">
                  <h2 id="contrib-heading" className="card-title">
                    Invention du futur
                  </h2>
                  <Link to="/museum/post" className="small">
                    Œuvre complète →
                  </Link>
                </div>
                <form onSubmit={addContribution} className="form">
                  <Field label="Titre">
                    <input
                      className="input"
                      value={contribTitle}
                      onChange={(e) => setContribTitle(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Description">
                    <textarea
                      className="textarea"
                      value={contribDesc}
                      onChange={(e) => setContribDesc(e.target.value)}
                      rows={3}
                    />
                  </Field>
                  {contribImage ? (
                    <img src={contribImage} alt={contribImageAlt || 'Aperçu de la contribution'} className="preview-img" />
                  ) : null}
                  <FileDrop
                    label={contribImage ? 'Remplacer la photo' : 'Ajouter une photo'}
                    accept="image/*"
                    onFile={(f) => void onContribPhoto(f)}
                  />
                  <button className="btn btn-primary btn-block" type="submit">
                    Ajouter à l&apos;exposition partagée
                  </button>
                </form>
                {contribs.length > 0 ? (
                  <ul className="contrib-list">
                    {contribs.map((c) => {
                      const item = c as Contribution
                      return (
                        <li key={item.id} className="contrib-item">
                          {item.image ? (
                            <img src={item.image} alt={item.imageAlt || item.title} width={64} height={64} />
                          ) : (
                            <div className="contrib-thumb" />
                          )}
                          <div>
                            <strong>{item.title}</strong>
                            <span>{item.shortDescription}</span>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </section>
            </div>

            {/* ── Jeu de mémoire coopératif ── */}
            <section className="card" aria-labelledby="game-heading">
              <div className="card-head">
                <div className="stack-sm">
                  <h2 id="game-heading" className="card-title">
                    Mémoire des photographies
                  </h2>
                  <p className="muted small" style={{ maxWidth: '40rem' }}>
                    Retournez deux cartes pour trouver les paires. Le plateau utilise la même graine pour tous les
                    pairs. Le terminer débloque un souvenir perdu de 2046.
                  </p>
                </div>
              </div>

              {!game || !players.length ? (
                <EmptyState
                  icon={<IconGamepad />}
                  title="Une partie à plusieurs"
                  action={
                    <button type="button" className="btn btn-primary" onClick={startGame} disabled={!canStart}>
                      Lancer la partie
                    </button>
                  }
                >
                  Deux joueurs connectés au minimum. Le joueur 1 lance la partie. Chaque joueur retourne deux cartes par tour.
                </EmptyState>
              ) : (
                <div className="stack">
                  <div className="stack-sm">
                    <div className="cluster" style={{ justifyContent: 'space-between' }}>
                      <strong>
                        Paires {game.matchedPairs}/{game.totalPairs}
                      </strong>
                      {game.completed ? (
                        <span className="badge badge-historical">Souvenir débloqué !</span>
                      ) : null}
                    </div>
                    <div
                      className="progress"
                      role="progressbar"
                      aria-label="Progression de la partie"
                      aria-valuemin={0}
                      aria-valuemax={game.totalPairs}
                      aria-valuenow={game.matchedPairs}
                    >
                      <span style={{ width: `${(game.matchedPairs / game.totalPairs) * 100}%` }} />
                    </div>
                  </div>

                  <p aria-live="polite">{game.completed
                    ? 'Partie terminée. En tête : ' + players.filter(id => (game.scores[id] ?? 0) === Math.max(...players.map(p => game.scores[p] ?? 0))).map(playerLabel).join(', ')
                    : missingPlayer ? 'Partie en pause : un joueur est déconnecté.' : 'À jouer : ' + playerLabel(activePlayer!)}</p>
                  <ul>{players.map(id => <li key={id}>{playerLabel(id)} · {game.scores[id] ?? 0} point(s)</li>)}</ul>
                  <MemoryBoard key={game.gameId} game={game} onFlip={flipCard} disabled={missingPlayer || activePlayer !== conn.peerId} />
                  {(game.completed || missingPlayer) && canStart && <button type="button" className="btn" onClick={startGame}>Nouvelle partie</button>}
                </div>
              )}
            </section>
          </>
        )}

        <P2PDebugPanel sessionId={handle?.sessionId ?? (joinId || params.get('room'))} />
      </div>
    </>
  )
}

/** Bouton « copier » avec retour visuel temporaire. */
function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {
      /* presse-papiers refusé : l'utilisateur peut sélectionner le texte */
    }
  }
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copy()} aria-label={label}>
      {done ? <IconCheck /> : <IconCopy />}
      <span aria-live="polite">{done ? 'Copié' : 'Copier'}</span>
    </button>
  )
}
