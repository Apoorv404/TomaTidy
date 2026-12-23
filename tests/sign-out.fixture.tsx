import { createRoot } from 'react-dom/client'
import { App } from '../src/App'
import { localWorkspace } from '../src/workspace'
import { Landing } from '../src/Landing'
import '../src/style.css'
import '../src/mobile.css'

// Exercise the signed-in UI without signing out a real Firebase user.
const root = createRoot(document.getElementById('root')!)
const account = {
  id: 'sample',
  name: 'Maya Shah',
  email: 'maya@example.com',
  firstSignIn: false,
  async verifyDeletion() {
    if (location.search === '?mismatch') throw { code: 'auth/user-mismatch' }
    if (location.search === '?cancel') throw { code: 'auth/popup-closed-by-user' }
    return async (progress: (n: number) => void) => {
      progress(50)
      if (location.search === '?interrupted') throw new Error('Interrupted')
      if (location.search === '?busy') await new Promise<void>(() => {})
      root.render(<Landing deleted busy={false} error={false} signIn={() => {}} />)
    }
  },
  async logout() {
    if (location.search === '?fail') throw Error('Simulated sign-out failure')
    root.render(<p>Signed out</p>)
  },
}
const store = localWorkspace()
if (location.search === '?unsaved') {
  store.write = async () => {
    throw Error('Simulated save failure')
  }
}
root.render(<App account={account} store={store} />)
