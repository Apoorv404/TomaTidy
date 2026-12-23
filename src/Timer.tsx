import { useEffect, useState, useRef } from 'react'
import {
  defaults,
  initial,
  start,
  tick,
  pause,
  nextBreak,
  validCycleLength,
  type Phase,
  type Prefs,
  type Timer as Clock,
} from './model'
import { chime, enableAudio, Dialog } from './ui'

export const sessionKey = 'tomatidy.interval'
function restore(owner: string): Clock {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) || 'null')
    if (
      saved?.owner === owner &&
      ['running', 'idle', 'finished', 'paused'].includes(saved.timer.state) &&
      ['work', 'short', 'long'].includes(saved.timer.phase) &&
      [saved.timer.end, saved.timer.remaining, saved.timer.cycles].every(
        (n) => Number.isFinite(n) && n >= 0,
      )
    ) {
      const timer: Clock = saved.timer
      if (!Number.isInteger(timer.cycles)) return initial
      if (timer.cycleLength === undefined) {
        if (timer.state === 'idle' && !timer.cycles) return initial
        // Older tabs counted all completed sessions, including earlier four-session cycles.
        timer.cycleLength = defaults.cycleLength
        const focusing = timer.phase === 'work' && ['running', 'paused'].includes(timer.state)
        const completed = timer.cycles % timer.cycleLength
        timer.cycles = !focusing && timer.cycles && !completed ? timer.cycleLength : completed
      }
      if (validCycleLength(timer.cycleLength) && timer.cycles <= timer.cycleLength) return timer
    }
  } catch {
    /* Session storage may be disabled. */
  }
  return initial
}

export function Timer({
  compact,
  owner,
  prefs,
  settings,
}: {
  compact: boolean
  owner?: string
  prefs: Prefs
  settings?: () => void
}) {
  const [timer, setTimer] = useState(() => (owner ? restore(owner) : initial))
  const [now, setNow] = useState(Date.now)
  const [confirm, setConfirm] = useState(false)
  const sounded = useRef(0)
  const running = timer.state === 'running',
    finished = timer.state === 'finished',
    work = timer.phase === 'work'
  const label = timer.state === 'idle' ? 'Timer' : work ? 'Work' : 'Break'
  useEffect(() => {
    // The practice timer has no owner and never reads or writes the live interval.
    if (!owner) return
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify({ owner, timer }))
    } catch {
      /* Continue in memory. */
    }
  }, [timer, owner])
  useEffect(() => {
    if (!running) return
    function refresh() {
      const time = Date.now()
      setNow(time)
      if (timer.end <= time) {
        if (prefs.timerSound && sounded.current !== timer.end) chime()
        sounded.current = timer.end
        setTimer((prev) => tick(prev, time))
      }
    }
    refresh()
    const id = window.setInterval(refresh, 250)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [timer, running, prefs.timerSound])
  const remaining =
    timer.state === 'idle' ? prefs.work * 60000 : running ? timer.end - now : timer.remaining
  const seconds = Math.max(0, Math.ceil(remaining / 1000))
  const display = [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  function begin(mode: Phase) {
    enableAudio()
    const time = Date.now()
    setNow(time)
    setTimer(start(timer, mode, prefs, time))
  }
  function reset() {
    setTimer(
      timer.cycles ? { ...initial, cycles: timer.cycles, cycleLength: timer.cycleLength } : initial,
    )
    setConfirm(false)
  }
  const action = running ? 'Pause' : timer.state === 'paused' ? 'Resume' : 'Start'
  const mode = nextBreak(timer)
  const cycleLength = timer.cycleLength ?? prefs.cycleLength
  return (
    <section
      aria-label="Pomodoro timer"
      className={'clock ' + (compact ? 'compact ' : '') + (work ? 'work' : 'break')}
    >
      <div className="clock-inner">
        <button
          className="fruit"
          disabled={!settings}
          onClick={settings}
          aria-label={(settings ? 'Timer settings, ' : '') + label + ' ' + display}
          title={settings ? 'Timer settings' : undefined}
        >
          <span>{label}</span>
          <svg viewBox="-92 -113 184 197" aria-hidden="true">
            <path
              fill="#ee4938"
              d="M-2-70C52-76 88-41 90 4C92 50 50 82 0 82C-48 82-90 49-90 4C-90-41-54-74-2-70Z"
            />
            <path
              fill="#f65e47"
              d="M-2-70Q34-73 62-49C85 28 5 78-59 60C-78 45-90 27-90 4C-90-41-54-74-2-70Z"
            />
            <path
              d="M-70-6Q-68-40-38-52"
              fill="none"
              stroke="#ffae9d"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <ellipse cx="-68" cy="17" rx="6" ry="8" fill="#ffae9d" />
            <path
              fill="#339757"
              d="M-6-70Q-17-87-36-86Q-20-96 5-77Q17-100 37-112L48-106Q28-92 16-75Q39-88 61-75Q47-76 30-65Q20-69 12-70Q15-44 32-43Q4-33 2-64Q-16-39-32-58Q-19-57-6-70Z"
            />
          </svg>
          <strong role="timer" aria-live="off">
            {display}
          </strong>
        </button>
        {finished ? (
          <>
            <button
              className="primary"
              aria-keyshortcuts={owner ? 'Space' : undefined}
              onClick={() => begin(work ? mode : 'work')}
            >
              {work ? (mode === 'long' ? 'Long break' : 'Start break') : 'Start focus'}
            </button>
            <button onClick={() => (work ? begin('work') : reset())}>
              {work ? 'Focus again' : 'Reset'}
            </button>
          </>
        ) : (
          <>
            <button
              className={timer.state === 'idle' ? 'primary timer-start' : 'primary'}
              aria-keyshortcuts={owner ? 'Space' : undefined}
              onClick={() => (running ? setTimer(pause(timer, Date.now())) : begin(timer.phase))}
            >
              {action}
            </button>
            <button
              onClick={() => timer.state !== 'idle' && setConfirm(true)}
              disabled={timer.state === 'idle'}
            >
              {work ? 'Reset' : 'Skip break'}
            </button>
          </>
        )}
      </div>
      {owner && (
        <p className="cycle-progress">
          {timer.cycles} of {cycleLength} {cycleLength === 1 ? 'session' : 'sessions'} completed
        </p>
      )}
      {finished && (
        <div role="status" className="finished">
          {work ? 'Focus complete · ' + prefs[mode] + ' min break suggested' : 'Break complete'}{' '}
          <button className="link" onClick={reset}>
            Dismiss
          </button>
        </div>
      )}
      {confirm && (
        <Dialog
          title={work ? 'Reset this session?' : 'Skip this break?'}
          close={() => setConfirm(false)}
        >
          <p>
            {work
              ? 'This unfinished block won’t count toward a long break.'
              : 'Return to the focus timer.'}
          </p>
          <div className="actions">
            <button onClick={() => setConfirm(false)}>Cancel</button>
            <button className="primary" onClick={reset}>
              Confirm
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
