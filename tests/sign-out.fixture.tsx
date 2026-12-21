import { createRoot } from 'react-dom/client'
import { App } from '../src/App'
import { localWorkspace } from '../src/workspace'
import '../src/style.css'
import '../src/mobile.css'

// Exercise the signed-in UI without signing out a real Firebase user.
const root = createRoot(document.getElementById('root')!)
const account = {
  id: 'sample',
  name: 'Maya Shah',
  email: 'maya@example.com',
  firstSignIn: false,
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
