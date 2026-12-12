import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './index.css'
import App from './App.tsx'
import NotFound from './components/NotFound'
import { isInvitePath } from './lib/router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isInvitePath(window.location.pathname) ? <App /> : <NotFound />}</StrictMode>,
)
