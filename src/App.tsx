import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MuseumLayout } from './layouts/MuseumLayout'
import { AccessibilityPage } from './pages/AccessibilityPage'
import { ArchivesPage } from './pages/ArchivesPage'
import { CataloguePage } from './pages/CataloguePage'
import { EntrancePage } from './pages/EntrancePage'
import { ExhibitPage } from './pages/ExhibitPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { PostCataloguePage } from './pages/PostCataloguePage'
import { SessionPage } from './pages/SessionPage'
import { TimelinePage } from './pages/TimelinePage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MuseumLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="entrance" element={<EntrancePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="museum" element={<CataloguePage />} />
          <Route path="museum/post" element={<PostCataloguePage />} />
          <Route path="timeline" element={<TimelinePage />} />
          <Route path="exhibit/:id" element={<ExhibitPage />} />
          <Route path="session" element={<SessionPage />} />
          <Route path="session/join" element={<SessionPage />} />
          <Route path="archives" element={<ArchivesPage />} />
          <Route path="accessibility" element={<AccessibilityPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
