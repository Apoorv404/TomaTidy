import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { useEffect, useMemo, useState, lazy } from 'react'
import { Gate } from './App'
import { Landing } from './Landing'
const SignedIn = lazy(() => import('./SignedIn'))
export default function Cloud({ config }: { config: FirebaseOptions }) {
  const auth = useMemo(() => getAuth(initializeApp(config)), [config])
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(
    () =>
      onAuthStateChanged(auth, setUser, () => {
        setError(true)
        setUser(null)
      }),
    [auth],
  )

  if (user === undefined) return <Gate>Opening your workspace…</Gate>
  if (!user)
    return (
      <Landing
        busy={busy}
        error={error}
        signIn={async () => {
          setBusy(true)
          setError(false)
          try {
            await signInWithPopup(auth, new GoogleAuthProvider())
          } catch {
            setError(true)
          } finally {
            setBusy(false)
          }
        }}
      />
    )
  return (
    <SignedIn
      key={user.uid}
      account={{
        id: user.uid,
        name: user.displayName || 'My profile',
        email: user.email || '',
        logout: () => signOut(auth),
      }}
    />
  )
}
