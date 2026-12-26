import { useRef, useState } from 'react'
import { Archive, Trash2, ArrowUpRight, Plus, X } from 'lucide-react'
import {
  checklistLimit,
  labelLimit,
  type TaskLabel,
  checklistProgress,
  uid,
  lanes,
  priorities,
  noteTitle,
  reminderLabel,
  type ChecklistItem,
  type Data,
  type Priority,
  type Lane,
  type Task,
  type Reminder,
} from './model'
import { Dialog, useDraftStatus } from './ui'
import { matchesCard } from './history'
import { LabelEditor, LabelPicker, type SaveLabel } from './Labels'
import { newReminder } from './Reminders'
import type { NoteRequest } from './Notes'

interface Props {
  task: Task
  guest?: boolean
  dirty?: (changed: boolean) => void
  saveLabel?: SaveLabel
  data: Data
  close: () => void
  save: (t: Task) => void
  archive: (t: Task) => void
  destroy: (t: Task, removePending: boolean) => void
  note?: (r: NoteRequest) => void
  remind?: (r: Reminder) => void
}
export function TaskEditor({
  task,
  guest,
  dirty,
  data,
  close,
  save,
  saveLabel,
  archive,
  destroy,
  note,
  remind,
}: Props) {
  const [t, set] = useState(task)
  const [editingLabel, setEditingLabel] = useState<TaskLabel | 'new'>()
  const labelIds = (t.labelIds ?? []).filter((id) => data.labels.some((l) => l.id === id))
  const [deleting, setDeleting] = useState(false)
  const [remove, setRemove] = useState(false)
  const [itemText, setItemText] = useState('')
  const itemInput = useRef<HTMLInputElement>(null)
  const items = t.checklist ?? []
  const hasBlank = items.some((item) => !item.text.trim())
  const canSave = !!t.title.trim() && !hasBlank
  const changed = !matchesCard(task, t, task.archived) || !!itemText.trim()
  useDraftStatus(changed, dirty)
  const notes = data.notes.filter((n) => n.taskId === t.id)
  const blocks = data.blocks.filter((b) => b.taskId === t.id)
  const reminders = data.reminders.filter((r) => r.taskId === t.id && !r.dismissed)
  function exit() {
    if (!changed || confirm('Discard changes to this task?')) close()
  }
  function updateItem(index: number, patch: Partial<Pick<ChecklistItem, 'text' | 'done'>>) {
    set({ ...t, checklist: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
  }
  function withPendingItem() {
    if (!itemText.trim() || items.length >= checklistLimit) return items
    return [...items, { id: uid(), text: itemText.trim(), done: false }]
  }
  function addItem() {
    if (!itemText.trim()) return
    set({ ...t, checklist: withPendingItem() })
    setItemText('')
    itemInput.current?.focus()
    requestAnimationFrame(() => itemInput.current?.scrollIntoView({ block: 'nearest' }))
  }
  function taskToSave(): Task {
    const next = { ...t, title: t.title.trim() }
    if (saveLabel) {
      if (labelIds.length) next.labelIds = labelIds
      else delete next.labelIds
    }
    const checklist = withPendingItem()
    if (checklist.length) {
      next.checklist = checklist.map((item) => ({ ...item, text: item.text.trim() }))
    } else {
      delete next.checklist
    }
    return next
  }
  if (deleting)
    return (
      <Dialog title="Delete task permanently?" close={() => setDeleting(false)}>
        <p>{t.title}</p>
        {!guest && <p>Any copies in board history will remain in their snapshots.</p>}
        {blocks.length > 0 && (
          <p>Linked time blocks ({blocks.length}) will remain in Planner without the task name.</p>
        )}
        {!guest && (
          <p>
            {notes.length} linked notes will be kept. {reminders.length} reminders are pending.
          </p>
        )}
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
    if (!canSave) return
    if (changed) save(taskToSave())
    close()
  }
  const editor = (
    <Dialog
      title={t.archived ? 'Archived task' : 'Task details'}
      close={exit}
      className="task-editor"
    >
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
        {saveLabel ? (
          <LabelPicker
            labels={data.labels}
            ids={labelIds}
            select={(ids) => set({ ...t, labelIds: ids })}
            edit={setEditingLabel}
          />
        ) : (
          <small>{guest ? 'Sign in to use task labels.' : 'Task labels are unavailable.'}</small>
        )}
        <section className="checklist" aria-label="Checklist">
          <div className="line">
            <strong>Checklist</strong>
            <small aria-live="polite">{items.length > 0 && checklistProgress(items).label}</small>
          </div>
          {items.map((item, index) => (
            <div className="checklist-row" key={item.id}>
              <label className="check">
                <input
                  type="checkbox"
                  aria-label={item.text || 'Item ' + (index + 1)}
                  checked={item.done}
                  onChange={(e) => updateItem(index, { done: e.target.checked })}
                />
              </label>
              <input
                aria-label={'Checklist item ' + (index + 1)}
                aria-invalid={!item.text.trim()}
                maxLength={200}
                value={item.text}
                onChange={(e) => updateItem(index, { text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    itemInput.current?.focus()
                  }
                }}
              />
              <button
                type="button"
                className="icon"
                aria-label={'Remove ' + (item.text || 'item ' + (index + 1))}
                onClick={() => set({ ...t, checklist: items.filter((_, i) => i !== index) })}
              >
                <X />
              </button>
            </div>
          ))}
          {hasBlank && (
            <small className="red" role="alert">
              Enter a name or remove the empty item.
            </small>
          )}
          {items.length < checklistLimit ? (
            <div className="checklist-add">
              <input
                ref={itemInput}
                aria-label="New checklist item"
                placeholder="Add a checklist item"
                maxLength={200}
                value={itemText}
                onChange={(e) => setItemText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    addItem()
                  }
                }}
              />
              <button type="button" onClick={addItem} disabled={!itemText.trim()}>
                <Plus size={16} aria-hidden="true" /> Add
              </button>
            </div>
          ) : (
            <small>Limit of {checklistLimit} items reached.</small>
          )}
        </section>
        {note && remind && (
          <>
            <div className="tools">
              <button
                disabled={!canSave}
                type="button"
                onClick={() => {
                  persist()
                  note({ taskId: t.id })
                }}
              >
                + New note
              </button>
              <button
                disabled={!canSave}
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
                disabled={!canSave}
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
                disabled={!canSave}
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
          </>
        )}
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
            disabled={!canSave}
            type="button"
            onClick={() => {
              if (
                reminders.length &&
                !t.archived &&
                !confirm('Pending reminders will stay active. Archive anyway?')
              )
                return
              archive({ ...taskToSave(), archived: !t.archived })
              close()
            }}
          >
            <Archive size={16} />
            {t.archived ? 'Restore' : 'Archive'}
          </button>
          <button className="primary" disabled={!canSave}>
            {guest ? 'Apply changes' : 'Save task'}
          </button>
        </div>
      </form>
    </Dialog>
  )
  return (
    <>
      {editor}
      {editingLabel && saveLabel && (
        <LabelEditor
          label={editingLabel}
          labels={data.labels}
          save={saveLabel}
          close={(created) => {
            setEditingLabel(undefined)
            if (created && labelIds.length < labelLimit)
              set({ ...t, labelIds: [...labelIds, created] })
          }}
        />
      )}
    </>
  )
}
