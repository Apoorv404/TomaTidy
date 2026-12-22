import { createRoot } from 'react-dom/client'
import { lazy, Suspense } from 'react'
import { App, Gate } from './App'
import { localWorkspace } from './workspace'
import { applyAccent, options } from './preferences'
import './style.css'
import './mobile.css'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
const Cloud = lazy(() => import('./cloud'))
const values = Object.values(config)
const prefs = options()
document.documentElement.dataset.theme = prefs.theme
applyAccent(prefs.accent)
const root = createRoot(document.getElementById('root')!)
root.render(
  values.every(Boolean) ? (
    <Suspense fallback={<Gate>Connecting…</Gate>}>
      <Cloud config={config} />
    </Suspense>
  ) : values.some(Boolean) ? (
    <Gate>Incomplete Firebase configuration. Check the four web settings in .env.local.</Gate>
  ) : (
    <App account={{ id: 'local', name: 'Local workspace' }} store={localWorkspace()} />
  ),
)
