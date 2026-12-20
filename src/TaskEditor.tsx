import { useState } from 'react'
import { Archive, Trash2, ArrowUpRight } from 'lucide-react'
import {
  lanes,
  priorities,
  noteTitle,
  reminderLabel,
  type Data,
  type Priority,
  type Lane,
  type Task,
  type Reminder,
} from './model'
import { Dialog } from './ui'
import { newReminder } from './Reminders'
import type { NoteRequest } from './Notes'

interface Props {
  task: Task
  data: Data
  close: () => void
  save: (t: Task) => void
  archive: (t: Task) => void
  destroy: (t: Task, removePending: boolean) => void
  note: (r: NoteRequest) => void
  remind: (r: Reminder) => void
}
export function TaskEditor({ task, data, close, save, archive, destroy, note, remind }: Props) {
  const [t, set] = useState(task)
  const [deleting, setDeleting] = useState(false)
  const [remove, setRemove] = useState(false)
  const notes = data.notes.filter((n) => n.taskId === t.id)
  const reminders = data.reminders.filter((r) => r.taskId === t.id && !r.dismissed)
  function exit() {
    if (t === task || confirm('Discard changes to this task?')) close()
  }
  if (deleting)
    return (
      <Dialog title="Delete task permanently?" close={() => setDeleting(false)}>
        <p>{t.title}</p>
        <p>
          {notes.length} linked notes will be kept. {reminders.length} reminders are pending.
        </p>
        {reminders.length > 0 && (
          <label className="check">
            <input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} />
            Also delete pending reminders
          </label>
        )}
        <div className="actions">
          <button onClick={() => setDeleting(false)}>Cancel</button>
          <button
            className="primary danger"
            onClick={() => {
              destroy(task, remove)
              close()
            }}
          >
            Delete permanently
          </button>
        </div>
      </Dialog>
    )
  function persist() {
    if (!t.title.trim()) return
    if (t !== task) save({ ...t, title: t.title.trim() })
    close()
  }
  return (
    <Dialog title={t.archived ? 'Archived task' : 'Task details'} close={exit}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          persist()
        }}
      >
        <label>
          Title
          <input
            required
            data-focus
            maxLength={200}
            value={t.title}
            onChange={(e) => set({ ...t, title: e.target.value })}
          />
        </label>
        <label>
          Description
          <textarea
            rows={3}
            maxLength={20000}
            placeholder="Add details…"
            value={t.description}
            onChange={(e) => set({ ...t, description: e.target.value })}
          />
        </label>
        <div className="fields">
          <label>
            Status
            <select value={t.lane} onChange={(e) => set({ ...t, lane: e.target.value as Lane })}>
              {lanes.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={t.priority}
              onChange={(e) => set({ ...t, priority: e.target.value as Priority })}
            >
              {priorities.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input type="date" value={t.due} onChange={(e) => set({ ...t, due: e.target.value })} />
          </label>
        </div>
        <div className="tools">
          <button
            disabled={!t.title.trim()}
            type="button"
            onClick={() => {
              persist()
              note({ taskId: t.id })
            }}
          >
            + New note
          </button>
          <button
            disabled={!t.title.trim()}
            type="button"
            onClick={() => {
              persist()
              remind(newReminder(t))
            }}
          >
            Remind me
          </button>
        </div>
        {notes.map((n) => (
          <button
            disabled={!t.title.trim()}
            type="button"
            className="link"
            key={n.id}
            onClick={() => {
              persist()
              note({ id: n.id })
            }}
          >
            <ArrowUpRight />
            {noteTitle(n)} {n.archived ? ' (archived)' : ''}
          </button>
        ))}
        {reminders.map((r) => (
          <button
            disabled={!t.title.trim()}
            type="button"
            className="link"
            key={r.id}
            onClick={() => {
              persist()
              remind(r)
            }}
          >
            {r.title} · {reminderLabel(r.time)}
          </button>
        ))}
        <div className="actions">
          <button
            type="button"
            className="icon red"
            aria-label="Delete task"
            onClick={() => setDeleting(true)}
          >
            <Trash2 />
          </button>
          <button
            disabled={!t.title.trim()}
            type="button"
            onClick={() => {
              if (
                reminders.length &&
                !t.archived &&
                !confirm('Pending reminders will stay active. Archive anyway?')
              )
                return
              archive({ ...t, archived: !t.archived, title: t.title.trim() })
              close()
            }}
          >
            <Archive size={16} />
            {t.archived ? 'Restore' : 'Archive'}
          </button>
          <button className="primary" disabled={!t.title.trim()}>
            Save task
          </button>
        </div>
      </form>
    </Dialog>
  )
}
