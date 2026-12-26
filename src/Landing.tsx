import { useEffect, useState } from 'react'
import { Bell, Columns3, LockKeyhole, StickyNote, Timer } from 'lucide-react'
import { Guest } from './Guest'
import { Footer, Logo } from './ui'
import { options, prefKey, ThemeButton, type Theme } from './preferences'
import '@fontsource-variable/outfit'
import './landing.css'

const features = [
  [Columns3, 'Kanban board', 'Move tasks from To Do to Done.'],
  [Timer, 'Pomodoro timer', 'Set your focus and break times.'],
  [StickyNote, 'Notes', 'Keep ideas with your tasks.'],
  [Bell, 'Reminders', 'Catch up on missed alerts.'],
] as const

interface LandingProps {
  busy: boolean
  error: boolean
  deleted?: boolean
  signIn: () => void
}

export function Landing(props: LandingProps) {
  const [guest, setGuest] = useState(false)
  if (guest) return <Guest leave={() => setGuest(false)} />
  return <Welcome {...props} enterGuest={() => setGuest(true)} />
}

function Welcome({
  enterGuest,
  busy,
  error,
  deleted,
  signIn,
}: LandingProps & { enterGuest: () => void }) {
  const [theme, setTheme] = useState(() => options().theme)
  useEffect(() => {
    document.title = 'TomaTidy · Your personal focus workspace'
  }, [])
  function changeTheme(next: Theme) {
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem(prefKey, JSON.stringify({ ...options(), theme: next }))
    } catch {
      // The current page can still change theme when storage is unavailable.
    }
  }
  return (
    <div className="landing">
      <header>
        <Logo />
        <ThemeButton theme={theme} change={changeTheme} />
      </header>
      <main>
        <div className="welcome">
          <h1>
            Plan your day.
            <br />
            Find your{' '}
            <span>
              focus.
              <svg viewBox="0 0 180 16" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M2 11Q77 -6 174 6Q183 8 175 10Q107 5 9 16Q-2 17 2 11Z"
                />
              </svg>
            </span>
          </h1>
          <p>
            Pick a task on your Kanban board and start a 25-minute Pomodoro timer. Try both for free
            as a guest.
          </p>
          <div className="signin">
            <button className="google" disabled={busy} aria-busy={busy} onClick={signIn}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.75-2.99-.75-4.59s.27-3.14.75-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19Z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                />
              </svg>
              {busy ? 'Signing in…' : 'Continue with Google'}
            </button>
            {error ? (
              <p role="alert">Sign-in didn’t finish. Allow pop-ups and try again.</p>
            ) : deleted ? (
              <p role="status">Your TomaTidy account and cloud workspace have been deleted.</p>
            ) : (
              <p>
                <LockKeyhole size={14} aria-hidden="true" /> Save and sync across devices.
              </p>
            )}
            <button
              className="guest"
              disabled={busy}
              onClick={enterGuest}
              aria-describedby="guest-info"
            >
              Continue as guest
            </button>
            <p id="guest-info">Board and timer only. Refreshing or leaving clears your work.</p>
          </div>
        </div>
        <img className="focus-art" src={import.meta.env.BASE_URL + 'focus.svg'} alt="" />
      </main>
      <section aria-label="Workspace features">
        <p className="workspace-intro">
          Sign in to schedule tasks in your daily planner, keep a journal and save bookmarks
          alongside your notes and reminders.
        </p>
        <ul>
          {features.map(([Icon, title, description]) => (
            <li key={title}>
              <Icon aria-hidden="true" />
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </div>
  )
}
