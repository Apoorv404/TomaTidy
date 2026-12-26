import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
  type PointerEvent as ReactPointer,
} from 'react'
import {
  Archive,
  ArrowRightLeft,
  Bell,
  FileText,
  Flag,
  GripVertical,
  History,
  Eraser,
  ListChecks,
  Plus,
  Search,
  X,
} from 'lucide-react'
import {
  checklistProgress,
  column,
  day,
  dateLabel,
  lanes,
  makeTask,
  priorities,
  type Data,
  type Lane,
  type Priority,
  type Task,
} from './model'
import { Dialog, useDraftStatus } from './ui'
import { BoardHistory } from './BoardHistory'
import { LabelPills } from './Labels'
import { filterTasks, linkedTasks, noFilters } from './filters'
import { TaskFilters, filterChips } from './TaskFilters'
import type { HistoryStore } from './history'

interface BoardProps {
  dirty?: (changed: boolean) => void
  history?: HistoryStore
  blocked?: boolean
  notify?: (message: string) => void
  data: Data
  now: number
  change: (task: Task) => void
  move: (task: Task, lane: Lane, before?: string) => void
  open?: (task: Task) => void
  guest?: boolean
  practice?: 'move' | 'add' | 'explore'
  ref?: Ref<{ addTask: () => void }>
}
type Destination = { lane: Lane; before?: string; y: number }
type Drag = {
  task: Task
  x: number
  y: number
  dx: number
  dy: number
  width: number
  target?: Destination
}

function PriorityPicker({ task, change }: Pick<BoardProps, 'change'> & { task: Task }) {
  return (
    <label className={'flag ' + task.priority}>
      <Flag size={14} fill={task.priority === 'None' ? 'none' : 'currentColor'} />
      {task.priority}
      <select
        aria-label={'Priority for ' + task.title}
        value={task.priority}
        onChange={(e) => change({ ...task, priority: e.target.value as Priority })}
      >
        {priorities.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
    </label>
  )
}

export function Board({
  data,
  dirty,
  now,
  change,
  move,
  open,
  guest,
  practice,
  ref,
  history,
  blocked,
  notify,
}: BoardProps) {
  const { tasks, notes, reminders, labels } = data
  const links = useMemo(() => linkedTasks({ notes, reminders }), [notes, reminders])
  const [text, setText] = useState('')
  const [selectedFilters, setFilters] = useState(noFilters)
  // Ignore labels deleted on this or another device, even while the dialog is open.
  const filters = {
    ...selectedFilters,
    labels: selectedFilters.labels.filter((id) => labels.some((l) => l.id === id)),
  }
  const today = filters.due === 'Today'
  const chips = filterChips({ labels, filters, change: setFilters })
  const [selected, setSelected] = useState<Lane>('To Do')
  const [adding, setAdding] = useState<Lane>()
  const titleInput = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')
  useDraftStatus(!!draft.trim(), dirty)
  function cancelAdd() {
    if (!practice && draft.trim() && !confirm('Discard this new task?')) return
    setAdding(undefined)
    setDraft('')
  }
  const [archive, setArchive] = useState(false)
  const [historyView, setHistoryView] = useState<'history' | 'clear'>()
  const [archQuery, setArchQuery] = useState('')
  const [moving, setMoving] = useState<Task>()
  const [dest, setDest] = useState<Lane>('To Do')
  const [before, setBefore] = useState('')
  const [drag, setDrag] = useState<Drag>()
  const [dragMedia] = useState(() => window.matchMedia('(width > 720px) and (pointer: fine)'))
  const [canDrag, setCanDrag] = useState(dragMedia.matches)
  const cancelDrag = useRef<() => void>(() => {})
  const suppressClick = useRef(false)
  const visible = filterTasks(tasks, filters, text, now, links)
  const active = tasks.filter((t) => !t.archived)
  const hidden = active.length - visible.length
  function clear() {
    setText('')
    setFilters(noFilters)
  }
  function add(lane: Lane) {
    clear()
    setAdding(lane)
    setSelected(lane)
  }
  useImperativeHandle(ref, () => ({
    addTask() {
      add('To Do')
      requestAnimationFrame(() => {
        const input = titleInput.current
        input?.scrollIntoView({ block: 'center' })
        input?.focus()
      })
    },
  }))
  function showMove(task: Task) {
    setDest(task.lane)
    setMoving(task)
    const list = column(tasks, task.lane)
    setBefore(list[list.findIndex((t) => t.id === task.id) + 1]?.id || '')
  }
  useEffect(() => {
    function updateDragMode() {
      if (!dragMedia.matches) cancelDrag.current()
      setCanDrag(dragMedia.matches)
    }
    dragMedia.addEventListener('change', updateDragMode)
    return () => {
      dragMedia.removeEventListener('change', updateDragMode)
      cancelDrag.current()
    }
  }, [dragMedia])
  function startDrag(e: ReactPointer<HTMLElement>, task: Task) {
    if (e.pointerType === 'touch') return
    if (!e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest('label,select')) return
    cancelDrag.current()
    const startX = e.clientX,
      startY = e.clientY,
      box = e.currentTarget.getBoundingClientRect()
    let moved = false,
      target: Destination | undefined
    function update(ev: PointerEvent) {
      const x = ev.clientX,
        y = ev.clientY
      if (!moved && Math.hypot(x - startX, y - startY) < 5) return
      moved = true
      const slot = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-lane]')
      target = undefined
      if (slot) {
        const cards = Array.from(slot.querySelectorAll<HTMLElement>('[data-card]')).filter(
          (el) => el.dataset.card !== task.id,
        )
        const next = cards.find((el) => {
          const r = el.getBoundingClientRect()
          return y < r.top + r.height / 2
        })
        const marker = next
          ? next.getBoundingClientRect().top - 6
          : (cards.at(-1) ?? slot.querySelector('header')!).getBoundingClientRect().bottom + 5
        target = {
          lane: slot.dataset.lane as Lane,
          before: next?.dataset.card,
          y: marker - slot.getBoundingClientRect().top,
        }
      }
      setDrag({ task, x, y, dx: startX - box.left, dy: startY - box.top, width: box.width, target })
      if (y > window.innerHeight - 36 || y < 40) window.scrollBy(0, y < 40 ? -14 : 14)
    }
    function stop() {
      setDrag(undefined)
      if (moved) {
        suppressClick.current = true
        setTimeout(() => {
          suppressClick.current = false
        }, 0)
      }
      window.removeEventListener('pointermove', update)
      window.removeEventListener('pointerup', drop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', stop)
      cancelDrag.current = () => {}
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') stop()
    }
    function drop(ev: PointerEvent) {
      if (moved) update(ev)
      stop()
      if (moved && target) {
        const original = column(visible, task.lane)
        const next = original[original.findIndex((t) => t.id === task.id) + 1]
        if (target.lane !== task.lane || target.before !== next?.id)
          move(task, target.lane, target.before)
        setSelected(target.lane)
      }
    }
    cancelDrag.current = stop
    window.addEventListener('pointermove', update)
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('keydown', key)
    window.addEventListener('blur', stop)
  }
  function renderCard(task: Task) {
    const items = task.checklist ?? []
    const progress = items.length ? checklistProgress(items) : null
    const done = task.lane === 'Done'
    const overdue = !done && !!task.due && task.due < day(now)
    const due = done
      ? 'Completed ' + dateLabel(day(task.completed), now)
      : task.due
        ? (overdue ? 'Overdue · ' : 'Due ') + dateLabel(task.due, now)
        : ''
    return (
      <article
        key={task.id}
        className={'task ' + (drag?.task.id === task.id ? 'faded' : '')}
        data-card={task.id}
        onPointerDown={canDrag ? (e) => startDrag(e, task) : undefined}
        onClick={(e) => {
          if (!suppressClick.current && !(e.target as HTMLElement).closest('label,select,.grip'))
            (open ?? showMove)(task)
        }}
      >
        <div className="line">
          <button className="task-title">{task.title}</button>
          <button
            className="icon grip"
            aria-label={'Move ' + task.title}
            title={canDrag ? 'Drag or move' : 'Move task'}
            onClick={() => {
              if (suppressClick.current) return
              showMove(task)
            }}
          >
            {canDrag ? <GripVertical /> : <ArrowRightLeft />}
          </button>
        </div>
        <LabelPills labels={labels} ids={task.labelIds} />
        {progress && (
          <div className="card-checklist">
            <ListChecks size={16} aria-hidden="true" />
            {progress.label}
            <progress aria-hidden="true" max={items.length} value={progress.completed} />
          </div>
        )}
        <div className="line card-foot">
          <span className={'due ' + (done ? 'green' : overdue ? 'red' : '')}>
            {due}
            {links.notes.has(task.id) && <FileText size={15} aria-label="Linked notes" />}
            {links.reminders.has(task.id) && <Bell size={15} aria-label="Pending reminder" />}
          </span>
          <PriorityPicker task={task} change={change} />
        </div>
      </article>
    )
  }
  const archived = tasks.filter(
    (t) => t.archived && t.title.toLowerCase().includes(archQuery.trim().toLowerCase()),
  )
  return (
    <div className="panel board">
      <div className="toolbar" inert={!!practice && practice !== 'explore'}>
        <div className="board-heading">
          <h1>{practice ? 'Practice board' : guest ? 'Guest board' : 'My board'}</h1>
          {history && (
            <div className="board-actions">
              <button
                type="button"
                aria-label="Board history"
                aria-keyshortcuts="H"
                title="Board history"
                onClick={() => setHistoryView('history')}
              >
                <History size={17} aria-hidden="true" /> <span>History</span>
              </button>
              <button
                type="button"
                aria-label="Clear board"
                title="Clear board"
                disabled={!active.length || blocked || !!draft.trim()}
                onClick={() => setHistoryView('clear')}
              >
                <Eraser size={17} aria-hidden="true" /> <span>Clear board</span>
              </button>
            </div>
          )}
        </div>
        <div className="tools">
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search tasks"
              aria-keyshortcuts="/"
              placeholder="Search tasks"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button
            aria-pressed={today}
            aria-keyshortcuts="D"
            onClick={() => setFilters({ ...filters, due: today ? undefined : 'Today' })}
          >
            Due today
          </button>
          <TaskFilters
            guest={guest}
            labels={labels}
            filters={filters}
            change={setFilters}
            count={chips.length}
          />
          <button
            className="icon"
            title="Archive"
            aria-label="Task archive"
            onClick={() => {
              setArchQuery('')
              setArchive(true)
            }}
          >
            <Archive />
          </button>
        </div>
      </div>
      {(chips.length > 0 || text) && (
        <div className="filter-note">
          {chips}
          <span role="status">
            {!visible.length && active.length > 0 ? 'No matching tasks · ' : ''}
            {hidden} hidden
          </span>
          <button className="link" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
      <div className={practice ? 'tour-columns' : undefined}>
        <div className="mobile-switch" inert={practice === 'add'}>
          {lanes.map((lane) => (
            <button key={lane} aria-pressed={selected === lane} onClick={() => setSelected(lane)}>
              {lane} ({column(visible, lane).length})
            </button>
          ))}
        </div>
        <div className={canDrag ? 'lanes draggable' : 'lanes'}>
          {lanes.map((lane) => {
            const list = column(visible, lane)
            return (
              <section
                key={lane}
                data-lane={lane}
                aria-label={lane}
                className={
                  'lane ' +
                  (selected === lane ? 'current ' : '') +
                  (drag?.target?.lane === lane ? 'target' : '')
                }
              >
                <header>
                  <i />
                  <h2>{lane}</h2>
                  <span className="count">{list.length}</span>
                  <button
                    className="icon"
                    inert={practice && (practice !== 'add' || lane !== 'To Do')}
                    aria-label={'Add task to ' + lane}
                    aria-keyshortcuts={!adding && !practice ? 'N' : undefined}
                    onClick={() => add(lane)}
                  >
                    <Plus />
                  </button>
                </header>
                {list.map(renderCard)}
                {adding === lane ? (
                  <form
                    className="quick"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!draft.trim()) return
                      change(makeTask(tasks, lane, draft))
                      setDraft('')
                      setAdding(undefined)
                    }}
                  >
                    <input
                      ref={titleInput}
                      autoFocus
                      placeholder="Task title"
                      aria-label="Task title"
                      aria-keyshortcuts={practice ? undefined : 'N'}
                      maxLength={200}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') cancelAdd()
                      }}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <button className="primary" disabled={!draft.trim()}>
                      Add
                    </button>
                    <button type="button" className="icon" aria-label="Cancel" onClick={cancelAdd}>
                      <X />
                    </button>
                  </form>
                ) : (
                  <button className="add" inert={!!practice} onClick={() => add(lane)}>
                    <Plus size={16} />
                    {active.length === 0 && lane === 'To Do' ? 'Add your first task' : 'Add task'}
                  </button>
                )}
                {drag?.target?.lane === lane && (
                  <div className="marker" style={{ top: drag.target.y }} />
                )}
              </section>
            )
          })}
        </div>
      </div>
      {drag && (
        <div
          className="ghost task"
          style={{ top: drag.y - drag.dy, left: drag.x - drag.dx, width: drag.width }}
        >
          {drag.task.title}
          <span className={'flag ' + drag.task.priority}>
            <Flag size={14} />
            {drag.task.priority}
          </span>
        </div>
      )}
      {moving && (
        <Dialog title="Move task" close={() => setMoving(undefined)}>
          <p>{moving.title}</p>
          <label>
            Column
            <select
              value={dest}
              onChange={(e) => {
                setDest(e.target.value as Lane)
                setBefore('')
              }}
            >
              {lanes.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Position
            <select value={before} onChange={(e) => setBefore(e.target.value)}>
              <option value="">At the end</option>
              {column(tasks, dest)
                .filter((t) => t.id !== moving.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    Before {t.title}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="primary"
            onClick={() => {
              move(moving, dest, before)
              setMoving(undefined)
              setSelected(dest)
            }}
          >
            Move
          </button>
        </Dialog>
      )}
      {historyView && history && (
        <BoardHistory
          view={historyView}
          store={history}
          data={data}
          hidden={hidden}
          blocked={!!blocked}
          close={() => setHistoryView(undefined)}
          finished={(message, lane) => {
            setHistoryView(undefined)
            setSelected(lane)
            clear()
            notify?.(message)
          }}
        />
      )}
      {archive && (
        <Dialog title="Task archive" close={() => setArchive(false)}>
          <input
            aria-label="Search archived tasks"
            placeholder="Search archive"
            type="search"
            value={archQuery}
            onChange={(e) => setArchQuery(e.target.value)}
          />
          {!archived.length && <p>No archived tasks here.</p>}
          {archived.map((t) => (
            <div className="line" key={t.id}>
              <div className="grow">
                <button
                  className="link"
                  onClick={() => {
                    setArchive(false)
                    open?.(t)
                  }}
                >
                  {t.title}
                </button>
                <LabelPills labels={labels} ids={t.labelIds} />
              </div>
              <button
                onClick={() => {
                  change({ ...t, archived: false })
                  setSelected(t.lane)
                  clear()
                  setArchive(false)
                }}
              >
                Restore
              </button>
            </div>
          ))}
        </Dialog>
      )}
    </div>
  )
}
