import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Monitor, Moon, Sun, X } from 'lucide-react'
import {
  defaults,
  group,
  move,
  type Change,
  type Lane,
  type Prefs,
  type Reminder,
  type Task,
} from './model'
import { type Account, type Workspace, useWorkspace } from './workspace'
import { Dialog, enableAudio, Logo } from './ui'
import { Board } from './Board'
import { Timer, sessionKey } from './Timer'
import { Notes, type NoteRequest } from './Notes'
import { Reminders, ReminderDialog, Alerts, type ReminderActions } from './Reminders'
import { TaskEditor } from './TaskEditor'
const pages = ['Board', 'Notes', 'Reminders'] as const
const themes = ['System', 'Light', 'Dark'] as const
type Theme = (typeof themes)[number]
const pageFromHash = () => pages.find((p) => location.hash === '#' + p.toLowerCase()) || 'Board'
const prefKey = 'tomatidy.preferences'
function options(): Prefs & { theme: Theme } {
  try {
    return { theme: 'System', ...defaults, ...JSON.parse(localStorage.getItem(prefKey) || '{}') }
  } catch {
    return { ...defaults, theme: 'System' }
  }
}
export function Gate({ children }: { children: ReactNode }) {
  return (
    <div className="gate">
      <Logo />
      {children}
    </div>
  )
}
export function App({ store, account }: { store: Workspace; account: Account }) {
  const workspace = useWorkspace(store)
  const [prefs, setPrefs] = useState(options)
  const [settings, setSettings] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState<{ text: string; undo?: () => void }>()
  const timeout = useRef<number>(0)
  const notify = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timeout.current)
    setMessage({ text, undo })
    timeout.current = window.setTimeout(() => setMessage(undefined), 5500)
  }, [])
  const [page, setPage] = useState(pageFromHash)
  const current = useRef(page)
  const scroll = useRef({ Board: 0, Notes: 0, Reminders: 0 })
  const [compact, setCompact] = useState(false)
  const [now, setNow] = useState(Date.now)
  const [task, setTask] = useState<Task>()
  const [request, setRequest] = useState<NoteRequest>()
  const [rem, setRem] = useState<{ item: Reminder; snoozing: boolean }>()
  const [tab, setTab] = useState<ReturnType<typeof group>>('Today')
  const { data, failed, loadError, pending, retry, commit, discard } = workspace
  const unsaved = dirty || pending > 0 || failed
  useEffect(() => {
    function check() {
      setNow(Date.now())
    }
    function resize() {
      // Collapse only when there is enough content to keep the page scrollable.
      setCompact(
        (s) =>
          scrollY > (s ? 8 : 90) &&
          (s || document.documentElement.scrollHeight - innerHeight > 140),
      )
    }
    function navigate() {
      const next = pageFromHash()
      if (next === current.current) return
      scroll.current[current.current] = window.scrollY
      setPage(next)
      current.current = next
      setTask(undefined)
      setRem(undefined)
      setSettings(false)
      requestAnimationFrame(() => window.scrollTo(0, scroll.current[next]))
    }
    const id = setInterval(check, 1000)
    history.scrollRestoration = 'manual'
    window.addEventListener('scroll', resize, { passive: true })
    window.addEventListener('hashchange', navigate)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pointerdown', enableAudio, { once: true })
    return () => {
      clearInterval(id)
      clearTimeout(timeout.current)
      window.removeEventListener('scroll', resize)
      window.removeEventListener('hashchange', navigate)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pointerdown', enableAudio)
      if (account.logout) sessionStorage.removeItem(sessionKey)
    }
  }, [account.id])
  useEffect(() => {
    if (!unsaved) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme
    try {
      localStorage.setItem(prefKey, JSON.stringify(prefs))
    } catch {
      notify('Device preferences couldn’t be saved.')
    }
  }, [prefs, notify])
  useEffect(() => {
    document.title = page + ' · TomaTidy'
  }, [page])
  function review() {
    setTab('Missed')
    location.hash = 'reminders'
  }
  function putTask(t: Task) {
    void commit([{ kind: 'tasks', id: t.id, value: t }])
  }
  function moveCard(t: Task, lane: Lane, before?: string) {
    if (!data) return
    const changes: Change[] = move(data.tasks, t, lane, before).map((value) => ({
      kind: 'tasks',
      id: value.id,
      value,
    }))
    const linked = data.reminders.filter((r) => r.taskId === t.id && !r.dismissed)
    if (
      lane === 'Done' &&
      !t.completed &&
      linked.length &&
      confirm('Also dismiss pending reminders for this completed task?')
    ) {
      for (const r of linked)
        changes.push({ kind: 'reminders', id: r.id, value: { ...r, dismissed: true } })
    }
    void commit(changes)
  }
  function saveTask(t: Task) {
    if (data?.tasks.find((row) => row.id === t.id)?.lane !== t.lane) moveCard(t, t.lane)
    else putTask(t)
  }
  function destroy(t: Task, remove: boolean) {
    if (!data) return
    const changes: Change[] = [{ kind: 'tasks', id: t.id, value: null }]
    for (const n of data.notes)
      if (n.taskId === t.id)
        changes.push({
          kind: 'notes',
          id: n.id,
          value: { ...n, taskId: '', updated: Math.max(Date.now(), n.updated + 1) },
        })
    for (const r of data.reminders)
      if (r.taskId === t.id)
        changes.push({
          kind: 'reminders',
          id: r.id,
          value: remove && !r.dismissed ? null : { ...r, taskId: '' },
        })
    void commit(changes)
  }
  const actions: ReminderActions = {
    edit: (item) => setRem({ item, snoozing: false }),
    snooze: (item) => setRem({ item, snoozing: true }),
    save: (r) => {
      void commit([{ kind: 'reminders', id: r.id, value: r }])
    },
  }
  const missed = data?.reminders.filter((r) => group(r, now) === 'Missed').length || 0
  useEffect(() => {
    if (!rem?.snoozing || !data) return
    const live = data.reminders.find((r) => r.id === rem.item.id)
    if (!live || live.dismissed || live.time !== rem.item.time) {
      setRem(undefined)
      notify('This reminder has already changed elsewhere.')
    }
  }, [data, rem, notify])
  async function logout() {
    if (unsaved && !confirm('Unsaved edits may be lost. Sign out anyway?')) return
    try {
      await account.logout?.()
      sessionStorage.removeItem(sessionKey)
      location.hash = 'board'
    } catch {
      notify('Sign out failed. Please retry.')
    }
  }
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <Logo />
          <nav>
            {pages.map((p) => (
              <a
                key={p}
                href={'#' + p.toLowerCase()}
                aria-current={page === p ? 'page' : undefined}
              >
                {p}
                {p === 'Reminders' && missed > 0 && <span className="badge">{missed}</span>}
              </a>
            ))}
          </nav>
          <div className="account">
            {!account.logout && <span className="local">Local mode</span>}
            <button
              className="icon theme"
              aria-label={'Theme: ' + prefs.theme}
              title={'Theme: ' + prefs.theme + ' · Click to change'}
              onClick={() => {
                const dark = getComputedStyle(document.documentElement).colorScheme === 'dark'
                setPrefs({ ...prefs, theme: dark ? 'Light' : 'Dark' })
              }}
            >
              {prefs.theme === 'System' ? (
                <Monitor />
              ) : prefs.theme === 'Light' ? (
                <Sun />
              ) : (
                <Moon />
              )}
            </button>
            <button
              className="avatar"
              aria-label="Account and settings"
              onClick={() => setSettings(true)}
            >
              {account.name[0].toUpperCase()}
            </button>
          </div>
        </div>
      </header>
      <main>
        <Timer
          owner={account.id}
          prefs={prefs}
          compact={page !== 'Board' || compact}
          settings={() => setSettings(true)}
        />
        {loadError || failed ? (
          <div className="notice" role="alert">
            {loadError ? 'Couldn’t load your workspace.' : 'Changes could not be saved.'}
            <button onClick={retry}>Retry</button>
            {failed && <button onClick={discard}>Discard failed edits</button>}
          </div>
        ) : pending > 0 ? (
          <div className="pending" role="status">
            Saving…
          </div>
        ) : null}
        {data ? (
          <>
            <div hidden={page !== 'Board'}>
              <Board data={data} now={now} change={putTask} move={moveCard} open={setTask} />
            </div>
            <div hidden={page !== 'Notes'}>
              <Notes
                data={data}
                store={store}
                open={setTask}
                request={request}
                dirty={setDirty}
                notify={notify}
              />
            </div>
            <div hidden={page !== 'Reminders'}>
              <Reminders
                now={now}
                data={data}
                actions={actions}
                open={setTask}
                tab={tab}
                setTab={setTab}
              />
            </div>
            <div className="toasts">
              <Alerts
                rows={data.reminders}
                now={now}
                sound={prefs.reminderSound}
                actions={actions}
                review={review}
              />
              {message && (
                <div className="toast" role="status">
                  <span>{message.text}</span>
                  {message.undo && (
                    <button
                      onClick={() => {
                        setMessage(undefined)
                        message.undo?.()
                      }}
                    >
                      Undo
                    </button>
                  )}
                  <button
                    aria-label="Close notification"
                    className="icon"
                    onClick={() => setMessage(undefined)}
                  >
                    <X />
                  </button>
                </div>
              )}
            </div>
            {task && (
              <TaskEditor
                task={task}
                data={data}
                close={() => setTask(undefined)}
                save={saveTask}
                destroy={destroy}
                archive={(t) => {
                  saveTask(t)
                  if (t.archived) notify('Task archived', () => putTask({ ...t, archived: false }))
                }}
                note={(r) => {
                  setRequest(r)
                  location.hash = 'notes'
                }}
                remind={actions.edit}
              />
            )}
            {rem && (
              <ReminderDialog
                original={rem.item}
                snoozing={rem.snoozing}
                tasks={data.tasks}
                exists={data.reminders.some((r) => r.id === rem.item.id)}
                close={() => setRem(undefined)}
                save={(r) => {
                  actions.save(r)
                  setTab(group(r, Date.now()))
                  if (page !== 'Reminders') notify('Reminder saved')
                }}
                remove={() => void commit([{ kind: 'reminders', id: rem.item.id, value: null }])}
              />
            )}
          </>
        ) : (
          !loadError && <p className="muted">Loading workspace…</p>
        )}
      </main>
      {settings && (
        <Dialog title="Settings" close={() => setSettings(false)}>
          <div>
            <strong>{account.name}</strong>
            <p className="muted">
              {account.email || 'Local mode · Data stays in this browser on this device.'}
            </p>
          </div>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              setPrefs({
                theme: form.get('theme') as Theme,
                work: Number(form.get('work')),
                short: Number(form.get('short')),
                long: Number(form.get('long')),
                timerSound: form.has('timerSound'),
                reminderSound: form.has('reminderSound'),
              })
              setSettings(false)
            }}
          >
            <label>
              Appearance
              <select name="theme" defaultValue={prefs.theme}>
                {themes.map((mode) => (
                  <option key={mode}>{mode}</option>
                ))}
              </select>
            </label>
            <div className="fields">
              {(['work', 'short', 'long'] as const).map((key, i) => (
                <label key={key}>
                  {['Focus', 'Short break', 'Long break'][i]}
                  <input
                    type="number"
                    name={key}
                    defaultValue={prefs[key]}
                    min="1"
                    max="99"
                    required
                  />
                </label>
              ))}
            </div>
            <small>Minutes per interval. Changes apply to the next interval.</small>
            <label className="check">
              <input type="checkbox" name="timerSound" defaultChecked={prefs.timerSound} /> Timer
              chime
            </label>
            <label className="check">
              <input type="checkbox" name="reminderSound" defaultChecked={prefs.reminderSound} />{' '}
              Reminder sound
            </label>
            <div className="actions">
              {account.logout && (
                <button type="button" onClick={logout}>
                  Sign out
                </button>
              )}
              <button className="primary">Save settings</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}
