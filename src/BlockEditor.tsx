import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { type Data, type TimeBlock } from './model'
import { Dialog, TaskOptions } from './ui'

function clock(minutes: number) {
  return [Math.floor(minutes / 60) % 24, minutes % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
function minutes(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}
export function timeLabel(value: number) {
  const date = new Date(2000, 0, 1, 0, value)
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function BlockEditor({
  original,
  data,
  editing,
  save,
  close,
}: {
  original: TimeBlock
  data: Data
  editing: boolean
  save: (value: TimeBlock | null) => void
  close: () => void
}) {
  const [block, setBlock] = useState(original)
  const [start, setStart] = useState(clock(original.start))
  const [end, setEnd] = useState(clock(original.end))
  const from = minutes(start)
  const to = end === '00:00' ? 1440 : minutes(end)
  const invalid = from >= to
  const missing = block.taskId && !data.tasks.some((task) => task.id === block.taskId)
  const live = data.blocks.find((b) => b.id === original.id)
  const changed =
    editing &&
    (!live ||
      Object.keys(original).some(
        (key) => live[key as keyof TimeBlock] !== original[key as keyof TimeBlock],
      ))
  const overlap = data.blocks.some(
    (b) => b.id !== block.id && b.date === block.date && from < b.end && to > b.start,
  )
  return (
    <Dialog title={editing ? 'Edit time block' : 'New time block'} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (changed || invalid || missing || (!block.taskId && !block.title.trim())) return
          save({ ...block, title: block.taskId ? '' : block.title.trim(), start: from, end: to })
        }}
      >
        <label>
          Board task
          <select
            value={block.taskId}
            onChange={(e) => setBlock({ ...block, taskId: e.target.value })}
          >
            <option value="">No linked task</option>
            {missing && <option value={block.taskId}>Deleted task</option>}
            <TaskOptions tasks={data.tasks} selected={block.taskId} />
          </select>
        </label>
        {!block.taskId && (
          <label>
            Block title
            <input
              data-focus
              required
              maxLength={200}
              placeholder="What will you work on?"
              value={block.title}
              onChange={(e) => setBlock({ ...block, title: e.target.value })}
            />
          </label>
        )}
        <label>
          Date
          <input
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            required
            value={block.date}
            onChange={(e) => setBlock({ ...block, date: e.target.value })}
          />
        </label>
        <div className="block-times">
          <label>
            Start time
            <input required type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            End time
            <input required type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        {changed ? (
          <p role="alert">This block changed elsewhere. Close and reopen it to edit.</p>
        ) : missing ? (
          <p role="alert">Choose another task or unlink the deleted task.</p>
        ) : invalid ? (
          <p role="alert">End time must be after start time.</p>
        ) : overlap ? (
          <p className="muted">This overlaps another block. You can still save both.</p>
        ) : end === '00:00' ? (
          <p className="muted">Ends at midnight at the end of this day.</p>
        ) : null}
        <div className="actions">
          {editing && (
            <button
              className="icon red"
              type="button"
              aria-label="Delete time block"
              disabled={changed}
              onClick={() => {
                if (confirm('Delete this time block? Linked tasks will stay on your board.'))
                  save(null)
              }}
            >
              <Trash2 />
            </button>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={changed || invalid || !!missing || (!block.taskId && !block.title.trim())}
          >
            Save block
          </button>
        </div>
      </form>
    </Dialog>
  )
}
