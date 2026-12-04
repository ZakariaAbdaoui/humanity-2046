import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { bootPreferences } from './utils/preferences'

// Applique thème / taille du texte / mouvement réduit avant le premier rendu.
bootPreferences()
void import('./core/persistence/PublicCatalogue').then(m => m.startPublicCatalogue()).catch(console.warn)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
