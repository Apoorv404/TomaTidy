import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, History, Trash2 } from 'lucide-react'
import { BoardChanged, matchesCard, type HistoryStore, type Snapshot } from './history'
import { column, lanes, type Data, type Lane, type Task } from './model'
import { Dialog } from './ui'
import { LabelPills } from './Labels'

interface Props {
  view: 'history' | 'clear'
  store: HistoryStore
  data: Data
  hidden: number
  blocked: boolean
  close: () => void
  finished: (message: string, lane: Lane) => void
}

const countLabel = (n: number) => n + (n === 1 ? ' card' : ' cards')
const timestamp = (entry: Snapshot) => new Date(entry.created).toLocaleString()

function failure(error: unknown) {
  if (error instanceof BoardChanged)
    return 'The board changed. Close this window and review the cards before trying again.'
  if (error instanceof DOMException && error.name === 'QuotaExceededError')
    return 'This browser is out of storage. The board was left intact.'
  if (error && typeof error === 'object' && 'code' in error && error.code === 'permission-denied')
    return 'Firestore denied access to board history. Check the project’s history rules.'
  return 'Couldn’t access board history. Check your connection and try again.'
}

export function BoardHistory({ view, store, data, hidden, blocked, close, finished }: Props) {
  const clearing = view === 'clear'
  const [entries, setEntries] = useState<Snapshot[]>()
  const [selected, setSelected] = useState<Snapshot>()
  const [cards, setCards] = useState<Task[] | undefined>(() =>
    clearing ? data.tasks.filter((task) => !task.archived) : undefined,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (clearing) return
    let active = true
    setError('')
    if (selected) {
      store.load(selected).then(
        (tasks) => {
          if (active) setCards(tasks)
        },
        (e) => {
          if (active) setError(failure(e))
        },
      )
    } else {
      store.list().then(
        (rows) => {
          if (active) setEntries(rows.sort((a, b) => b.created - a.created))
        },
        (e) => {
          if (active) setError(failure(e))
        },
      )
    }
    return () => {
      active = false
    }
  }, [store, clearing, selected, attempt])

  const live = new Map(data.tasks.map((t) => [t.id, t]))
  const eligible = cards?.filter((card) => matchesCard(card, live.get(card.id), !clearing)) ?? []
  const stale =
    clearing &&
    (eligible.length !== cards?.length ||
      eligible.length !== data.tasks.filter((task) => !task.archived).length)
  const ids = new Set(eligible.map((t) => t.id))
  const pending = data.reminders.filter((r) => !r.dismissed && ids.has(r.taskId)).length
  async function remove() {
    if (!selected || !cards || busy || blocked) return
    if (
      !confirm('Permanently delete this snapshot? Your board and archived cards will stay intact.')
    )
      return
    setBusy(true)
    setError('')
    try {
      await store.remove(selected, cards)
      setSelected(undefined)
      setCards(undefined)
    } catch (e) {
      setError(failure(e))
    } finally {
      setBusy(false)
    }
  }
  async function apply() {
    if (busy || stale || blocked || !eligible.length) return
    setBusy(true)
    setError('')
    try {
      await store.apply(clearing ? 'clear' : 'restore', eligible)
      finished(
        clearing
          ? 'Board cleared. Snapshot saved in History.'
          : countLabel(eligible.length) + ' restored.',
        clearing ? 'To Do' : lanes.find((lane) => eligible.some((t) => t.lane === lane))!,
      )
    } catch (e) {
      setError(failure(e))
      setBusy(false)
    }
  }

  return (
    <Dialog
      title={clearing ? 'Clear board?' : 'Board history'}
      className="board-history"
      close={() => {
        if (!busy) close()
      }}
    >
      {clearing && cards && (
        <>
          <p>
            Save a dated snapshot in History and archive all{' '}
            <strong>{countLabel(cards.length)}</strong> across the three columns.
            {hidden > 0 && ' This includes ' + countLabel(hidden) + ' hidden by filters.'}
          </p>
          <div className="history-counts">
            {lanes.map((lane) => (
              <span key={lane}>
                {lane} <strong>{column(cards, lane).length}</strong>
              </span>
            ))}
          </div>
          <p className="muted">
            Existing archives, notes and reminders stay intact. You can restore unchanged cards from
            History.
          </p>
          {pending > 0 && (
            <p>
              {pending} linked {pending === 1 ? 'reminder will' : 'reminders will'} still alert you.
            </p>
          )}
        </>
      )}
      {!clearing &&
        !selected &&
        entries &&
        (entries.length ? (
          <div className="history-list">
            {entries.map((entry) => (
              <button
                key={entry.id}
                onClick={() => {
                  setEntries(undefined)
                  setSelected(entry)
                }}
              >
                <History size={18} aria-hidden="true" />
                <span className="grow">{timestamp(entry)}</span>
                <small>{countLabel(entry.count)}</small>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">No snapshots yet. Clearing the board saves a dated copy here.</p>
        ))}
      {selected && (
        <>
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              setSelected(undefined)
              setCards(undefined)
            }}
          >
            <ArrowLeft aria-hidden="true" /> All snapshots
          </button>
          <strong>
            {timestamp(selected)} · {countLabel(selected.count)}
          </strong>
          {cards && (
            <>
              <p className="muted">
                Restore unchanged archived cards alongside your current cards. Active, edited and
                deleted cards are skipped.
              </p>
              <div className="history-preview">
                {lanes.map((lane) => {
                  const tasks = column(cards, lane)
                  return (
                    tasks.length > 0 && (
                      <section key={lane}>
                        <h3>
                          {lane} · {tasks.length}
                        </h3>
                        {tasks.map((task) => (
                          <details key={task.id}>
                            <summary>
                              {task.title}
                              {!ids.has(task.id) && <small> · Skipped</small>}
                            </summary>
                            <LabelPills labels={data.labels} ids={task.labelIds} />
                            <small>
                              Priority {task.priority}
                              {task.due && ' · Due ' + task.due}
                            </small>
                            {task.description && <p>{task.description}</p>}
                            {task.checklist?.map((item) => (
                              <p key={item.id}>
                                {item.done ? '☑' : '☐'} {item.text}
                              </p>
                            ))}
                          </details>
                        ))}
                      </section>
                    )
                  )
                })}
              </div>
            </>
          )}
        </>
      )}
      {!cards && !entries && !error && <p role="status">Loading history…</p>}
      {error && (
        <p role="alert" className="red">
          {error}
        </p>
      )}
      {error && !cards && <button onClick={() => setAttempt((n) => n + 1)}>Retry</button>}
      {cards && (
        <>
          {!busy && stale && (
            <p role="alert">The board changed. Reopen Clear board to review it.</p>
          )}
          {!busy && blocked && <p role="alert">Resolve pending saves before changing the board.</p>}
          <div className="actions">
            {selected && (
              <button
                className="icon red"
                aria-label="Delete snapshot"
                title="Delete snapshot"
                disabled={busy || blocked}
                onClick={remove}
              >
                <Trash2 />
              </button>
            )}
            <button data-focus disabled={busy} onClick={close}>
              Cancel
            </button>
            <button
              className={clearing ? 'primary danger' : 'primary'}
              disabled={busy || blocked || stale || !eligible.length}
              onClick={apply}
            >
              {busy
                ? 'Saving…'
                : clearing
                  ? 'Save and clear'
                  : 'Restore ' + countLabel(eligible.length)}
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
