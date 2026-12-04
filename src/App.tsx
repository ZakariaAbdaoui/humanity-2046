import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MuseumLayout } from './layouts/MuseumLayout'
import { CataloguePage } from './pages/CataloguePage'
import { LandingPage } from './pages/LandingPage'

/*
 * Découpage du code par route : l'accueil et le catalogue sont chargés
 * immédiatement ; les pages qui embarquent PeerJS / Yjs (session, archives,
 * publication) ne sont téléchargées qu'à la première visite.
 */
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, key: K) =>
  lazy(() => load().then((m) => ({ default: m[key] })))

const EntrancePage = named(() => import('./pages/EntrancePage'), 'EntrancePage')
const LoginPage = named(() => import('./pages/LoginPage'), 'LoginPage')
const PostCataloguePage = named(() => import('./pages/PostCataloguePage'), 'PostCataloguePage')
const TimelinePage = named(() => import('./pages/TimelinePage'), 'TimelinePage')
const ExhibitPage = named(() => import('./pages/ExhibitPage'), 'ExhibitPage')
const SessionPage = named(() => import('./pages/SessionPage'), 'SessionPage')
const ArchivesPage = named(() => import('./pages/ArchivesPage'), 'ArchivesPage')
const AccessibilityPage = named(() => import('./pages/AccessibilityPage'), 'AccessibilityPage')
const GamePage = named(() => import('./pages/GamePage'), 'GamePage')
const MemoryGamePage = named(() => import('./pages/MemoryGamePage'), 'MemoryGamePage')

function Page({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p className="muted" role="status" style={{ padding: 'var(--space-7) 0' }}>
          Ouverture de la salle…
        </p>
      }
    >
      {children}
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MuseumLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="entrance" element={<Page><EntrancePage /></Page>} />
          <Route path="login" element={<Page><LoginPage /></Page>} />
          <Route path="museum" element={<CataloguePage />} />
          <Route path="museum/post" element={<Page><PostCataloguePage /></Page>} />
          <Route path="timeline" element={<Page><TimelinePage /></Page>} />
          <Route path="exhibit/:id" element={<Page><ExhibitPage /></Page>} />
          <Route path="session" element={<Page><SessionPage /></Page>} />
          <Route path="session/join" element={<Page><SessionPage /></Page>} />
          <Route path="archives" element={<Page><ArchivesPage /></Page>} />
          <Route path="accessibility" element={<Page><AccessibilityPage /></Page>} />
          <Route path="memory" element={<Page><MemoryGamePage /></Page>} />
          <Route path="game" element={<Page><GamePage /></Page>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
