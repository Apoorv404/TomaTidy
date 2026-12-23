import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import {
  getAuth,
  deleteUser,
  reauthenticateWithPopup,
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

const checkedApps = new WeakSet()
function initializeAuth(config: FirebaseOptions) {
  const app = initializeApp(config)
  const key = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim()
  if (key && !checkedApps.has(app)) {
    if (import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname)) {
      const debug = self as typeof self & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }
      debug.FIREBASE_APPCHECK_DEBUG_TOKEN = true
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(key),
      isTokenAutoRefreshEnabled: true,
    })
    checkedApps.add(app)
  }
  return getAuth(app)
}

export default function Cloud({ config }: { config: FirebaseOptions }) {
  const auth = useMemo(() => initializeAuth(config), [config])
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [deleted, setDeleted] = useState(false)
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
        deleted={deleted}
        signIn={async () => {
          setDeleted(false)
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
        firstSignIn: user.metadata.creationTime === user.metadata.lastSignInTime,
        name: user.displayName || 'My profile',
        email: user.email || '',
        logout: () => signOut(auth),
        verifyDeletion: async () => {
          const provider = new GoogleAuthProvider()
          provider.setCustomParameters({ prompt: 'select_account' })
          const result = await reauthenticateWithPopup(user, provider)
          const checkAccount = () => {
            if (result.user.uid !== user.uid || auth.currentUser !== user)
              throw new Error('Account changed')
          }
          checkAccount()
          const { eraseWorkspace } = await import('./firestore')
          return async (progress) => {
            await eraseWorkspace(user.uid, checkAccount, progress)
            checkAccount()
            await deleteUser(user)
            setDeleted(true)
            location.hash = 'board'
          }
        },
      }}
    />
  )
}
