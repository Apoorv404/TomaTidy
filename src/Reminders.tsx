import { Bell, Plus, Trash2, Check, ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  group,
  groups,
  localTime,
  reminderLabel,
  tomorrow9,
  uid,
  type Data,
  type Task,
  type Reminder,
} from './model'
import { chime, Dialog, TaskOptions } from './ui'

export const newReminder = (task?: Task): Reminder => ({
  id: uid(),
  title: task?.title || '',
  time: Date.now() + 3600000,
  taskId: task?.id || '',
  dismissed: false,
})
export type ReminderActions = {
  edit: (r: Reminder) => void
  save: (r: Reminder) => void
  snooze: (r: Reminder) => void
  remove: (r: Reminder) => boolean
}

export function ReminderDialog({
  original,
  tasks,
  exists,
  snoozing,
  save,
  close,
  remove,
}: {
  original: Reminder
  tasks: Task[]
  exists: boolean
  snoozing: boolean
  save: (r: Reminder) => void
  close: () => void
  remove: ReminderActions['remove']
}) {
  const [r, set] = useState(original)
  const [time, setTime] = useState(snoozing ? '' : localTime(original.time))
  const [error, setError] = useState('')
  function submit(date: number) {
    if (!r.title.trim()) return setError('Enter a title.')
    if (!Number.isFinite(date) || date <= Date.now())
      return setError('Choose a future date and time.')
    save({ ...r, title: r.title.trim(), time: date, dismissed: false })
    close()
  }
  return (
    <Dialog
      title={snoozing ? 'Snooze reminder' : exists ? 'Edit reminder' : 'New reminder'}
      close={close}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          submit(+new Date(time))
        }}
      >
        {snoozing ? (
          <p>{r.title}</p>
        ) : (
          <>
            <label>
              Title
              <input
                data-focus
                required
                maxLength={200}
                placeholder="Remind me to…"
                value={r.title}
                onChange={(e) => set({ ...r, title: e.target.value })}
              />
            </label>
            <label>
              Linked task
              <select value={r.taskId} onChange={(e) => set({ ...r, taskId: e.target.value })}>
                <option value="">No linked task</option>
                <TaskOptions tasks={tasks} selected={r.taskId} />
              </select>
            </label>
          </>
        )}
        <div className="tools">
          {snoozing ? (
            <>
              <button type="button" onClick={() => submit(Date.now() + 600000)}>
                10 minutes
              </button>
              <button type="button" onClick={() => submit(Date.now() + 3600000)}>
                1 hour
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setTime(localTime(Date.now() + 3600000))}>
                In 1 hour
              </button>
              <button type="button" onClick={() => setTime(localTime(tomorrow9()))}>
                Tomorrow at 9 AM
              </button>
            </>
          )}
        </div>
        <label>
          {snoozing ? 'Or pick a time' : 'Date and time'}
          <input
            type="datetime-local"
            required
            value={time}
            onChange={(e) => {
              setTime(e.target.value)
              setError('')
            }}
          />
        </label>
        {time && (
          <small>
            {new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </small>
        )}
        {error && (
          <p className="red" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          {exists && !snoozing && (
            <button
              type="button"
              className="icon red"
              aria-label="Delete reminder"
              onClick={() => {
                if (remove(original)) close()
              }}
            >
              <Trash2 />
            </button>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">
            {snoozing ? 'Snooze' : original.dismissed ? 'Reschedule' : 'Save reminder'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

type Group = (typeof groups)[number]
export function Reminders({
  data,
  now,
  actions,
  open,
  tab,
  setTab,
}: {
  data: Data
  now: number
  actions: ReminderActions
  open: (task: Task) => void
  tab: Group
  setTab: (g: Group) => void
}) {
  const list = data.reminders.filter((r) => group(r, now) === tab).sort((a, b) => a.time - b.time)
  return (
    <div className="panel reminders">
      <div className="toolbar">
        <h1>Reminders</h1>
        <button
          className="primary"
          aria-keyshortcuts="N"
          onClick={() => actions.edit(newReminder())}
        >
          <Plus size={17} /> New reminder
        </button>
      </div>
      <div className="tabs">
        {groups.map((g) => (
          <button key={g} aria-pressed={g === tab} onClick={() => setTab(g)}>
            {g} {data.reminders.filter((r) => group(r, now) === g).length || ''}
          </button>
        ))}
      </div>
      {!list.length && (
        <div className="empty">
          <Bell />
          <p>
            {tab === 'Today'
              ? 'No more reminders today.'
              : 'No ' + tab.toLowerCase() + ' reminders.'}
          </p>
        </div>
      )}
      {list.map((r) => {
        const t = data.tasks.find((t) => t.id === r.taskId)
        return (
          <div key={r.id} className="reminder">
            <span className="bell">{r.dismissed ? <Check /> : <Bell />}</span>
            <div className="grow">
              <button className="bare strong" onClick={() => actions.edit(r)}>
                {r.title}
              </button>
              <div className="rem-time">
                {reminderLabel(r.time)}{' '}
                {t && (
                  <button className="link" onClick={() => open(t)}>
                    <ArrowUpRight size={15} />
                    {t.title}
                  </button>
                )}
              </div>
            </div>
            <div className="tools">
              {r.dismissed ? (
                <>
                  <button onClick={() => actions.edit(r)}>Reschedule</button>
                  <button
                    className="red"
                    aria-label={`Delete reminder: ${r.title}`}
                    onClick={() => actions.remove(r)}
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => actions.snooze(r)}>Snooze</button>
                  <button onClick={() => actions.save({ ...r, dismissed: true })}>Dismiss</button>
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function Alerts({
  rows,
  now,
  sound,
  review,
  actions,
}: {
  rows: Reminder[]
  now: number
  sound: boolean
  review: () => void
  actions: ReminderActions
}) {
  const seen = useRef(new Set<string>())
  const first = useRef(true)
  const [summary, setSummary] = useState(false)
  const [active, setActive] = useState<string[]>([])
  const key = (r: Reminder) => r.id + ':' + r.time
  const missed = rows.filter((r) => group(r, now) === 'Missed')
  useEffect(() => {
    function scan() {
      if (document.hidden) return
      const due = rows.filter(
        (r) => !r.dismissed && r.time <= Date.now() && !seen.current.has(key(r)),
      )
      for (const r of due) seen.current.add(key(r))
      if (!rows.some((r) => !r.dismissed && r.time <= Date.now())) setSummary(false)
      if (due.length) {
        if (first.current || due.length > 1 || Date.now() - due[0].time > 15000) setSummary(true)
        else {
          setActive((prev) => [...prev, key(due[0])])
          if (sound) chime()
        }
      }
      first.current = false
    }
    scan()
    document.addEventListener('visibilitychange', scan)
    return () => document.removeEventListener('visibilitychange', scan)
  }, [rows, now, sound])
  if (!missed.length) return null
  if (summary)
    return (
      <div className="toast" role="status">
        <span>
          {missed.length} missed reminder{missed.length === 1 ? '' : 's'}
        </span>
        <button
          onClick={() => {
            setSummary(false)
            setActive([])
            review()
          }}
        >
          Review
        </button>
        <button onClick={() => setSummary(false)}>Later</button>
      </div>
    )
  const alert = missed.find((r) => active.includes(key(r)))
  if (!alert) return null
  return (
    <div className="toast" role="alert">
      <Bell size={17} />
      <span>{alert.title}</span>
      <button onClick={() => actions.snooze(alert)}>Snooze</button>
      <button onClick={() => actions.save({ ...alert, dismissed: true })}>Dismiss</button>
    </div>
  )
}
