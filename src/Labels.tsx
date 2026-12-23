import { useState, type CSSProperties } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { labelLimit, uid, type TaskLabel } from './model'
import { Dialog } from './ui'

const palette = {
  Tomato: '#ed5942',
  Amber: '#df9116',
  Green: '#19966b',
  Blue: '#357ddd',
  Violet: '#9054d7',
  Pink: '#d04e89',
}
export type SaveLabel = (label: TaskLabel, remove?: boolean) => Promise<boolean>

export function labelStyle(color: string) {
  return { '--label-color': color } as CSSProperties
}

export function LabelPills({ labels, ids }: { labels: TaskLabel[]; ids?: string[] }) {
  if (!ids?.length) return null
  const selected = labels.filter((l) => ids.includes(l.id))
  if (!selected.length) return null
  return (
    <div className="label-pills">
      {selected.map((label) => (
        <span className="label-pill" key={label.id} style={labelStyle(label.color)}>
          {label.title}
        </span>
      ))}
    </div>
  )
}

export function LabelPicker({
  labels,
  ids,
  select,
  edit,
}: {
  labels: TaskLabel[]
  ids: string[]
  select: (ids: string[]) => void
  edit: (label: TaskLabel | 'new') => void
}) {
  const full = ids.length >= labelLimit
  return (
    <section className="label-picker" aria-label="Task labels">
      <div className="line">
        <strong>Labels</strong>
        <button type="button" className="link" onClick={() => edit('new')}>
          <Plus size={16} aria-hidden="true" /> New label
        </button>
      </div>
      {labels.length > 0 && (
        <div className="label-options">
          {labels.map((label) => {
            const selected = ids.includes(label.id)
            return (
              <div key={label.id} className="label-option">
                <button
                  type="button"
                  className="label-pill"
                  style={labelStyle(label.color)}
                  aria-pressed={selected}
                  disabled={!selected && full}
                  onClick={() => select(toggle(ids, label.id))}
                >
                  {label.title}
                  {selected && <Check size={15} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label={'Edit label ' + label.title}
                  onClick={() => edit(label)}
                >
                  <Pencil size={14} />
                </button>
              </div>
            )
          })}
        </div>
      )}
      {full && <small>Up to {labelLimit} labels per task. Deselect one to add another.</small>}
    </section>
  )
}

export function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item]
}

export function LabelEditor({
  label,
  labels,
  save,
  close,
}: {
  label: TaskLabel | 'new'
  labels: TaskLabel[]
  save: SaveLabel
  close: (created?: string) => void
}) {
  const creating = label === 'new'
  const [name, setName] = useState(creating ? '' : label.title)
  const [color, setColor] = useState(creating ? palette.Blue : label.color)
  const title = name.trim()
  const duplicate = labels.some(
    (l) => (creating || l.id !== label.id) && l.title.toLowerCase() === title.toLowerCase(),
  )
  const current = !creating && labels.find((l) => l.id === label.id)
  const stale =
    !creating && (!current || current.title !== label.title || current.color !== label.color)
  function submit(remove = false) {
    if (stale || (!remove && (!title || duplicate))) return
    if (
      remove &&
      !confirm('Delete this label from all tasks, including archived tasks and board history?')
    )
      return
    const id = creating ? uid() : label.id
    // Like task edits, pending writes and retries stay with the workspace.
    void save({ id, title, color }, remove)
    close(creating ? id : undefined)
  }
  return (
    <Dialog
      title={creating ? 'New label' : 'Edit label'}
      close={() => close()}
      className="label-editor"
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label>
          Label name
          <input
            data-focus
            required
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Work, personal, errands…"
          />
        </label>
        {duplicate && (
          <small role="alert" className="red">
            A label with this name already exists.
          </small>
        )}
        <div className="label-palette" role="group" aria-label="Label colour">
          {Object.entries(palette).map(([name, hex]) => (
            <button
              type="button"
              key={hex}
              aria-label={name}
              aria-pressed={color === hex}
              style={labelStyle(hex)}
              onClick={() => setColor(hex)}
            >
              {color === hex && <Check size={16} />}
            </button>
          ))}
          <input
            type="color"
            aria-label="Custom label colour"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </div>
        <small>
          {creating
            ? 'New labels are saved immediately. Save the task to keep your selection.'
            : 'Changes apply immediately to every task with this label.'}
        </small>
        {stale && (
          <small role="alert">
            This label changed elsewhere. Close the editor to see the latest labels.
          </small>
        )}
        <div className="actions">
          {!creating && (
            <button
              className="icon red"
              type="button"
              aria-label="Delete label"
              disabled={stale}
              onClick={() => submit(true)}
            >
              <Trash2 />
            </button>
          )}
          <button type="button" onClick={() => close()}>
            Cancel
          </button>
          <button className="primary" disabled={!title || duplicate || stale}>
            {creating ? 'Create label' : 'Save label'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
