import { createRoot } from 'react-dom/client'
import { Landing } from '../src/Landing'
import '../src/style.css'
import '../src/mobile.css'

// Exercise the signed-out page without starting Firebase or a real sign-in.
createRoot(document.getElementById('root')!).render(
  <Landing busy={false} error={false} signIn={() => {}} />,
)
