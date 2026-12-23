import { createRoot } from 'react-dom/client'
import { App } from '../src/App'
import { localWorkspace, type Workspace } from '../src/workspace'
import '../src/style.css'
import '../src/mobile.css'

// Reproduce a transaction completing before its listener delivers the saved entry.
// Each event releases just one snapshot so the test can deliver older saves first.
const local = localWorkspace()
const store: Workspace = {
  ...local,
  async write(changes, revision) {
    await local.write(changes, revision)
    if (location.search === '?hold') {
      await new Promise<void>((resolve) =>
        window.addEventListener('acknowledge-journal', () => resolve(), { once: true }),
      )
    }
  },
  listen(publish, fail) {
    const queue: (() => void)[] = []
    const release = () => queue.shift()?.()
    window.addEventListener('deliver-journal', release)
    let initial = true
    const stop = local.listen((data) => {
      if (initial) publish(data)
      else queue.push(() => publish(data))
      initial = false
    }, fail)
    return () => {
      window.removeEventListener('deliver-journal', release)
      stop()
    }
  },
}

createRoot(document.getElementById('root')!).render(
  <App account={{ id: 'local', name: 'Sample' }} store={store} />,
)
