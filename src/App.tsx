import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { LogOut, X } from 'lucide-react'
import { day, group, move, type Change, type Lane, type Reminder, type Task } from './model'
import { type Account, type Workspace, useWorkspace } from './workspace'
import { Dialog, enableAudio, Footer, LocalClock, Logo } from './ui'
import { Board } from './Board'
import { Bookmarks } from './Bookmarks'
import { Timer, sessionKey } from './Timer'
import { Notes, type NoteRequest } from './Notes'
import { Planner } from './Planner'
import { Reminders, ReminderDialog, Alerts, type ReminderActions } from './Reminders'
import { TaskEditor } from './TaskEditor'
import { applyAccent, options, prefKey, ThemeButton } from './preferences'
import { Settings } from './Settings'
import { Shortcuts } from './Shortcuts'
import { DeleteAccount, deletionInterrupted } from './DeleteAccount'
import { QuickTour, useQuickTour } from './QuickTour'
const pages = ['Board', 'Planner', 'Notes', 'Reminders', 'Bookmarks'] as const
const pageFromHash = () => pages.find((p) => location.hash === '#' + p.toLowerCase()) || 'Board'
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
  const [deletion, setDeletion] = useState(
    () => !!account.verifyDeletion && deletionInterrupted(account.id),
  )
  const [signOut, setSignOut] = useState<'confirm' | 'pending' | 'failed'>()
  const [dirty, setDirty] = useState(false)
  const [journalDirty, setJournalDirty] = useState(false)
  const [editorDirty, setEditorDirty] = useState(false)
  const [quickDirty, setQuickDirty] = useState(false)
  const [message, setMessage] = useState<{ text: string; undo?: () => void }>()
  const timeout = useRef<number>(0)
  const notify = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timeout.current)
    setMessage({ text, undo })
    timeout.current = window.setTimeout(() => setMessage(undefined), 5500)
  }, [])
  const [page, setPage] = useState(pageFromHash)
  const current = useRef(page)
  const scroll = useRef({ Board: 0, Planner: 0, Notes: 0, Reminders: 0, Bookmarks: 0 })
  const [compact, setCompact] = useState(false)
  const [now, setNow] = useState(Date.now)
  const [task, setTask] = useState<Task>()
  const [request, setRequest] = useState<NoteRequest>()
  const [rem, setRem] = useState<{ item: Reminder; snoozing: boolean; existing: boolean }>()
  const [tab, setTab] = useState<ReturnType<typeof group>>('Today')
  const { data, failed, loadError, pending, retry, commit, discard } = workspace
  const board = useRef<{ addTask: () => void }>(null)
  const [createAfterTour, setCreateAfterTour] = useState(false)
  const tour = useQuickTour(account, data, settings || deletion || loadError)
  const visiblePage =
    tour.step === 4 ? 'Notes' : tour.step === 5 ? 'Reminders' : tour.step ? 'Board' : page
  useEffect(() => {
    if (!createAfterTour || page !== 'Board') return
    board.current?.addTask()
    setCreateAfterTour(false)
  }, [createAfterTour, page])
  const unsaved = dirty || journalDirty || editorDirty || quickDirty || pending > 0 || failed
  const closeCleanEditors = useEffectEvent(() => {
    // Back/forward can change the underlying tab while a form is open.
    if (editorDirty) return
    setTask(undefined)
    setRem(undefined)
  })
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
      closeCleanEditors()
      setSettings(false)
      setSignOut(undefined)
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
  useLayoutEffect(() => {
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
    applyAccent(prefs.accent)
    try {
      localStorage.setItem(prefKey, JSON.stringify(prefs))
    } catch {
      notify('Device preferences couldn’t be saved.')
    }
  }, [prefs, notify])
  useEffect(() => {
    document.title = (page === 'Planner' ? 'Planner & Journal' : page) + ' · TomaTidy'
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
        changes.push({ kind: 'reminders', id: r.id, previous: r, value: { ...r, dismissed: true } })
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
          previous: r,
          value: remove && !r.dismissed ? null : { ...r, taskId: '' },
        })
    void commit(changes)
  }
  const actions: ReminderActions = {
    edit: (item) =>
      setRem({ item, snoozing: false, existing: !!data?.reminders.some((r) => r.id === item.id) }),
    snooze: (item) => setRem({ item, snoozing: true, existing: true }),
    dismiss: (r) => {
      void commit([{ kind: 'reminders', id: r.id, previous: r, value: { ...r, dismissed: true } }])
    },
    remove: (r) => {
      if (!confirm(`Delete the reminder “${r.title}”?`)) return false
      void commit([{ kind: 'reminders', id: r.id, previous: r, value: null }])
      return true
    },
  }
  const missed = data?.reminders.filter((r) => group(r, now) === 'Missed').length || 0
  async function logout() {
    if (!account.logout || signOut === 'pending') return
    setSignOut('pending')
    try {
      await account.logout()
      sessionStorage.removeItem(sessionKey)
      location.hash = 'board'
    } catch {
      setSignOut('failed')
    }
  }
  function cancelSignOut() {
    if (signOut !== 'pending') setSignOut(undefined)
  }
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <Logo />
          <nav>
            {pages.map((p, index) => (
              <a
                key={p}
                href={'#' + p.toLowerCase()}
                aria-keyshortcuts={String(index + 1)}
                aria-current={visiblePage === p ? 'page' : undefined}
              >
                {p === 'Planner' ? (
                  <span>
                    Planner<span className="journal-nav"> &amp; Journal</span>
                  </span>
                ) : (
                  p
                )}
                {p === 'Reminders' && missed > 0 && <span className="badge">{missed}</span>}
              </a>
            ))}
          </nav>
          <div className="account">
            {!account.logout && <span className="local">Local mode</span>}
            <LocalClock now={now} />
            <Shortcuts pages={pages} />
            <ThemeButton theme={prefs.theme} change={(theme) => setPrefs({ ...prefs, theme })} />
            <button
              className="avatar"
              aria-label="Account and settings"
              aria-keyshortcuts=","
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
          compact={visiblePage !== 'Board' || compact}
          settings={() => setSettings(true)}
        />
        {workspace.reminderConflict && (
          <div className="notice" role="alert">
            A reminder changed elsewhere. Your action wasn’t applied. Review the latest reminder
            before trying again.
            <button onClick={workspace.clearConflict}>Got it</button>
          </div>
        )}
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
            <div hidden={visiblePage !== 'Board'}>
              {workspace.labelsError && (
                <div className="notice" role="alert">
                  Couldn’t load task labels. <button onClick={retry}>Retry</button>
                </div>
              )}
              <Board
                ref={board}
                dirty={setQuickDirty}
                data={data}
                now={now}
                history={workspace.history}
                blocked={pending > 0 || failed || loadError}
                notify={notify}
                change={putTask}
                move={moveCard}
                open={setTask}
              />
            </div>
            <div hidden={visiblePage !== 'Planner'}>
              {workspace.plannerError && (
                <div className="notice" role="alert">
                  Couldn’t load the planner and journal. Check your connection or Firestore rules.
                  <button onClick={retry}>Retry</button>
                </div>
              )}
              <Planner
                active={visiblePage === 'Planner'}
                today={day(now)}
                data={data}
                store={store}
                unavailable={workspace.plannerError || loadError}
                dirty={setJournalDirty}
                journalDirty={journalDirty}
                commit={commit}
                move={moveCard}
                open={setTask}
                remind={actions.edit}
              />
            </div>
            <div hidden={visiblePage !== 'Notes'}>
              <Notes
                data={data}
                store={store}
                open={setTask}
                request={request}
                dirty={setDirty}
                notify={notify}
              />
            </div>
            <div hidden={visiblePage !== 'Reminders'}>
              <Reminders
                now={now}
                data={data}
                actions={actions}
                open={setTask}
                tab={tab}
                setTab={setTab}
              />
            </div>
            <div hidden={visiblePage !== 'Bookmarks'}>
              {workspace.bookmarksError ? (
                <div className="notice" role="alert">
                  Couldn’t load bookmarks. Check your connection or Firestore rules.
                  <button onClick={retry}>Retry</button>
                </div>
              ) : (
                <Bookmarks bookmarks={data.bookmarks} commit={commit} />
              )}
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
                dirty={setEditorDirty}
                saveLabel={
                  workspace.labelsError
                    ? undefined
                    : (label, remove) =>
                        commit([{ kind: 'labels', id: label.id, value: remove ? null : label }])
                }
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
                exists={rem.existing}
                current={data.reminders.find((r) => r.id === rem.item.id)}
                dirty={setEditorDirty}
                close={() => setRem(undefined)}
                save={async (r) => {
                  await store.write([
                    {
                      kind: 'reminders',
                      id: rem.item.id,
                      previous: rem.existing ? rem.item : null,
                      value: r,
                    },
                  ])
                  if (!r) return
                  setTab(group(r, Date.now()))
                  if (page !== 'Reminders') notify('Reminder saved')
                }}
              />
            )}
          </>
        ) : (
          !loadError && <p className="muted">Loading workspace…</p>
        )}
      </main>
      <Footer />
      {tour.step !== undefined && data && (
        <QuickTour
          step={tour.step}
          go={tour.go}
          close={tour.close}
          hasTasks={data.tasks.length > 0}
          create={() => {
            tour.close()
            if (page !== 'Board') location.hash = 'board'
            setCreateAfterTour(true)
          }}
        />
      )}
      {settings && (
        <Settings
          account={account}
          prefs={prefs}
          save={setPrefs}
          close={() => setSettings(false)}
          logout={() => setSignOut('confirm')}
          deleteAccount={account.verifyDeletion ? () => setDeletion(true) : undefined}
          replay={
            data
              ? () => {
                  setSettings(false)
                  tour.go(0)
                }
              : undefined
          }
        />
      )}
      {deletion && account.verifyDeletion && (
        <DeleteAccount
          uid={account.id}
          identity={account.email || account.name}
          verify={account.verifyDeletion}
          blocked={unsaved}
          close={() => setDeletion(false)}
        />
      )}
      {signOut && (
        <Dialog title="Sign out of TomaTidy?" className="sign-out" close={cancelSignOut}>
          <span className="sign-out-symbol" aria-hidden="true">
            <LogOut size={24} />
          </span>
          <p>Sign in again anytime to return to your workspace.</p>
          {unsaved && (
            <p className="red" role="alert">
              Unsaved changes may be lost if you sign out now.
            </p>
          )}
          {signOut === 'failed' && (
            <p className="red" role="alert">
              Sign out failed. Please try again.
            </p>
          )}
          <div className="actions">
            <button data-focus disabled={signOut === 'pending'} onClick={cancelSignOut}>
              Cancel
            </button>
            <button className="primary danger" disabled={signOut === 'pending'} onClick={logout}>
              {signOut === 'pending' ? 'Signing out…' : 'Confirm sign out'}
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
