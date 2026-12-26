import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { priorities, type TaskLabel } from './model'
import { dueOptions, progressOptions, noFilters, type Filters } from './filters'
import { labelStyle, toggle } from './Labels'
import { Dialog } from './ui'

type Props = {
  labels: TaskLabel[]
  filters: Filters
  change: (next: Filters) => void
}

export function filterChips({ labels, filters, change }: Props) {
  const { due, progress, notes, reminders } = filters
  function chip(key: string, title: string, patch: Partial<Filters>, color?: string) {
    return (
      <button
        key={key}
        className={color ? 'label-pill' : 'filter-chip'}
        style={color ? labelStyle(color) : undefined}
        aria-label={'Remove filter ' + title}
        onClick={() => change({ ...filters, ...patch })}
      >
        {title}
        <X size={14} aria-hidden="true" />
      </button>
    )
  }
  return [
    ...labels
      .filter((l) => filters.labels.includes(l.id))
      .map((l) =>
        chip('label-' + l.id, l.title, { labels: toggle(filters.labels, l.id) }, l.color),
      ),
    ...filters.priorities.map((p) =>
      chip(p, p === 'None' ? 'No priority' : p + ' priority', {
        priorities: toggle(filters.priorities, p),
      }),
    ),
    due &&
      chip('due', due === 'Today' ? 'Due today' : due === 'Tomorrow' ? 'Due tomorrow' : due, {
        due: undefined,
      }),
    progress && chip('progress', progress, { progress: undefined }),
    notes && chip('notes', 'Has notes', { notes: false }),
    reminders && chip('reminders', 'Has reminders', { reminders: false }),
  ].filter(Boolean)
}

export function TaskFilters({
  labels,
  filters,
  change,
  count,
  guest = false,
}: Props & { count: number; guest?: boolean }) {
  const [draft, setDraft] = useState<Filters>()
  function update(patch: Partial<Filters>) {
    setDraft((current) => current && { ...current, ...patch })
  }
  return (
    <>
      <button
        title="Filters"
        aria-label="Filters"
        aria-keyshortcuts="F"
        aria-haspopup="dialog"
        className="filters-trigger"
        aria-pressed={count > 0}
        onClick={() => setDraft(filters)}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
        <span>Filters</span>
        {count > 0 && count}
      </button>
      {draft && (
        <Dialog title="Filter tasks" className="task-filters" close={() => setDraft(undefined)}>
          <section>
            <strong>Labels</strong>
            {labels.length ? (
              <div className="filter-choices">
                {labels.map((l) => (
                  <button
                    key={l.id}
                    className="label-pill"
                    style={labelStyle(l.color)}
                    aria-pressed={draft.labels.includes(l.id)}
                    onClick={() => update({ labels: toggle(draft.labels, l.id) })}
                  >
                    {l.title}
                  </button>
                ))}
              </div>
            ) : (
              <small>
                {guest ? 'Sign in to use task labels.' : 'Create labels in Task details.'}
              </small>
            )}
          </section>
          <section>
            <strong>Priority</strong>
            <div className="filter-choices">
              {priorities.map((p) => (
                <button
                  key={p}
                  aria-pressed={draft.priorities.includes(p)}
                  onClick={() => update({ priorities: toggle(draft.priorities, p) })}
                >
                  {p}
                </button>
              ))}
            </div>
            <small>Match any selected label and any selected priority.</small>
          </section>
          <section>
            <strong>Due date</strong>
            <div className="filter-choices">
              {dueOptions.map((due) => (
                <button
                  key={due}
                  aria-pressed={draft.due === due}
                  onClick={() => update({ due: draft.due === due ? undefined : due })}
                >
                  {due}
                </button>
              ))}
            </div>
          </section>
          <section>
            <strong>Checklist</strong>
            <div className="filter-choices">
              {progressOptions.map((progress) => (
                <button
                  key={progress}
                  aria-pressed={draft.progress === progress}
                  onClick={() =>
                    update({ progress: draft.progress === progress ? undefined : progress })
                  }
                >
                  {progress}
                </button>
              ))}
            </div>
          </section>
          {!guest && (
            <section>
              <strong>Linked items</strong>
              <div className="filter-choices">
                <button
                  aria-pressed={!!draft.notes}
                  onClick={() => update({ notes: !draft.notes })}
                >
                  Has notes
                </button>
                <button
                  aria-pressed={!!draft.reminders}
                  onClick={() => update({ reminders: !draft.reminders })}
                >
                  Has reminders
                </button>
              </div>
            </section>
          )}
          <div className="actions">
            <button className="link" onClick={() => setDraft(noFilters)}>
              Reset
            </button>
            <button onClick={() => setDraft(undefined)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                change(draft)
                setDraft(undefined)
              }}
            >
              Apply filters
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
