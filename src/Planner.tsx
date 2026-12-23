import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  ListChecks,
  Pencil,
  Plus,
} from 'lucide-react'
import { day, uid, type Change, type Data, type Reminder, type Task, type TimeBlock } from './model'
import type { Workspace } from './workspace'
import { BlockEditor, timeLabel } from './BlockEditor'
import { Journal } from './Journal'
import './planner.css'

type Props = {
  active: boolean
  today: string
  data: Data
  store: Workspace
  unavailable: boolean
  dirty: (value: boolean) => void
  journalDirty: boolean
  commit: (changes: Change[]) => Promise<boolean>
  move: (task: Task, lane: Task['lane']) => void
  open: (task: Task) => void
  remind: (reminder: Reminder) => void
}

const localDate = (date: string) => new Date(date + 'T12:00')
function shift(date: string, days: number, months = 0) {
  const next = localDate(date)
  if (months) {
    const number = next.getDate()
    next.setMonth(next.getMonth() + months + 1, 0)
    next.setDate(Math.min(number, next.getDate()))
  }
  next.setDate(next.getDate() + days)
  return next.getFullYear() < 1 || next.getFullYear() > 9999 ? date : day(+next)
}

const Calendar = memo(function Calendar({
  date,
  today,
  data,
  select,
}: {
  date: string
  today: string
  data: Data
  select: (date: string, keepOpen?: boolean) => void
}) {
  const month = localDate(date)
  month.setDate(1)
  const offset = (month.getDay() + 6) % 7
  const label = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  month.setMonth(month.getMonth() + 1, 0)
  const planned = new Set([
    ...data.blocks.map((b) => b.date),
    ...data.tasks.filter((t) => !t.archived && t.due).map((t) => t.due),
    ...data.reminders.filter((r) => !r.dismissed).map((r) => day(r.time)),
  ])
  const entries = new Set(data.journal.map((j) => j.id))
  return (
    <aside className="day-calendar" aria-label="Calendar">
      <div className="line">
        <h2>{label}</h2>
        <div>
          <button
            className="icon"
            aria-label="Previous month"
            onClick={() => select(shift(date, 0, -1), true)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next month"
            onClick={() => select(shift(date, 0, 1), true)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="month-grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from({ length: month.getDate() }, (_, i) => {
          const id = date.slice(0, 8) + String(i + 1).padStart(2, '0')
          const plan = planned.has(id)
          const journal = entries.has(id)
          return (
            <button
              key={id}
              aria-label={
                localDate(id).toLocaleDateString(undefined, { dateStyle: 'long' }) +
                (plan ? ', agenda' : '') +
                (journal ? ', journal entry' : '')
              }
              aria-pressed={id === date}
              aria-current={id === today ? 'date' : undefined}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              onClick={() => select(id)}
            >
              {i + 1}
              <span>
                {plan && <i />}
                {journal && <i className="entry-dot" />}
              </span>
            </button>
          )
        })}
      </div>
      <div className="month-key">
        <i />
        Agenda <i className="entry-dot" />
        Journal
      </div>
    </aside>
  )
})

function agendaFor(data: Data, date: string) {
  const items = data.blocks
    .filter((b) => b.date === date)
    .map((block) => {
      const task = data.tasks.find((t) => t.id === block.taskId)
      const title = task?.title || block.title || 'Deleted task'
      return {
        start: block.start,
        title,
        block,
        task,
        time: timeLabel(block.start) + ' – ' + timeLabel(block.end),
      }
    })
  const reminders = data.reminders
    .filter((r) => !r.dismissed && day(r.time) === date)
    .map((reminder) => {
      const time = new Date(reminder.time)
      const start = time.getHours() * 60 + time.getMinutes()
      return { start, title: reminder.title, reminder, time: timeLabel(start) }
    })
  return [...items, ...reminders].sort((a, b) => a.start - b.start)
}

export function Planner({
  active,
  today,
  data,
  store,
  unavailable,
  dirty,
  journalDirty,
  commit,
  move,
  open,
  remind,
}: Props) {
  const [date, setDate] = useState(today)
  const journal = useRef<HTMLTextAreaElement>(null)
  const lastToday = useRef(today)
  const [queued, setQueued] = useState('')
  const [calendar, setCalendar] = useState(false)
  const [editor, setEditor] = useState<{ block: TimeBlock; editing: boolean }>()
  useEffect(() => {
    if (queued && !journalDirty) {
      setDate(queued)
      setQueued('')
    }
  }, [queued, journalDirty])
  useEffect(() => {
    if (!active) setEditor(undefined)
  }, [active])
  useEffect(() => {
    // Keep an open journal on its original date across midnight.
    if (!active && !journalDirty && date === lastToday.current) setDate(today)
    lastToday.current = today
  }, [today])
  const select = useCallback(
    (next: string, keepOpen = false) => {
      if (!keepOpen) setCalendar(false)
      if (journalDirty) setQueued(next)
      else setDate(next)
    },
    [journalDirty],
  )
  if (!active && !journalDirty && !queued) return null
  const tasks = data.tasks.filter((t) => t.due === date && !t.archived)
  const agenda = agendaFor(data, date)
  const summary = [
    ...agenda.map((item) => item.time + '  ' + item.title),
    ...tasks.map((t) => 'Due today · ' + t.title),
  ].join('\n')
  function add(taskId = '') {
    const ends = data.blocks.filter((b) => b.date === date).map((b) => b.end)
    const start = Math.min(1380, Math.max(540, ...ends))
    setEditor({
      editing: false,
      block: { id: uid(), date, title: '', taskId, start, end: start + 60 },
    })
  }
  const entry = data.journal.find((j) => j.id === date)
  const selected = localDate(date)
  return (
    <div className="panel planner">
      <div className="day-heading">
        <button
          className="icon calendar-toggle"
          aria-expanded={calendar}
          aria-label="Show calendar"
          onClick={() => setCalendar(!calendar)}
        >
          <CalendarDays />
        </button>
        <h1>
          <span>
            {selected.toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </span>
          <span>
            {selected.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </span>
          {date.slice(0, 4) !== today.slice(0, 4) && ', ' + date.slice(0, 4)}
        </h1>
        <div className="day-arrows">
          <button
            className="icon"
            aria-label="Previous day"
            aria-keyshortcuts="ArrowLeft"
            onClick={() => select(shift(date, -1))}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next day"
            aria-keyshortcuts="ArrowRight"
            onClick={() => select(shift(date, 1))}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="day-actions">
          <button aria-keyshortcuts="D" onClick={() => select(today)}>
            Today
          </button>
          <button
            className="link journal-jump"
            onClick={() => {
              journal.current?.focus({ preventScroll: true })
              journal.current?.scrollIntoView({ block: 'center' })
            }}
          >
            <BookOpen /> Journal
          </button>
          <button
            className="primary"
            aria-keyshortcuts="N"
            disabled={unavailable}
            onClick={() => add()}
          >
            <Plus size={17} />
            Add block
          </button>
        </div>
      </div>
      <div className={'day-grid' + (calendar ? ' calendar-open' : '')}>
        <Calendar data={data} date={date} today={today} select={select} />
        <section className="day-agenda" aria-label="Agenda">
          <h2>
            <Clock3 />
            Agenda
          </h2>
          {agenda.length === 0 && (
            <button className="agenda-empty" disabled={unavailable} onClick={() => add()}>
              <CalendarPlus size={25} /> Add your first time block
            </button>
          )}
          {agenda.map((item) => {
            const isBlock = 'block' in item
            const task = isBlock && item.task
            const edit = () =>
              isBlock ? setEditor({ block: item.block, editing: true }) : remind(item.reminder)
            return (
              <div
                key={isBlock ? item.block.id : item.reminder.id}
                className={'agenda-item' + (isBlock ? '' : ' reminder-item')}
              >
                <div className="grow">
                  <small>
                    {!isBlock && <Bell size={14} />}
                    {item.time}
                    {!isBlock && ' · Reminder'}
                  </small>
                  <button className="bare" onClick={task ? () => open(task) : edit}>
                    {item.title}
                  </button>
                  {task && <small>{task.archived ? 'Archived' : task.lane}</small>}
                </div>
                <button
                  className="icon"
                  onClick={edit}
                  aria-label={(isBlock ? 'Edit block: ' : 'Edit reminder: ') + item.title}
                >
                  <Pencil />
                </button>
              </div>
            )
          })}
          <div className="day-due">
            <h2>
              <ListChecks />
              Tasks due
            </h2>
            {!tasks.length && <p className="muted">No board tasks due this day.</p>}
            {tasks.map((task) => (
              <div className="line" key={task.id}>
                <button
                  className="icon"
                  role="checkbox"
                  aria-checked={!!task.completed}
                  aria-label={task.title}
                  title={task.completed ? 'Move back to To Do' : 'Mark as done'}
                  onClick={() => move(task, task.completed ? 'To Do' : 'Done')}
                >
                  {task.completed ? <CheckCircle2 className="green" /> : <Circle />}
                </button>
                <button className="bare grow" onClick={() => open(task)}>
                  {task.title}
                </button>
                <button
                  className="icon"
                  disabled={unavailable}
                  aria-label={'Schedule ' + task.title}
                  title="Schedule task"
                  onClick={() => add(task.id)}
                >
                  <CalendarPlus />
                </button>
              </div>
            ))}
          </div>
        </section>
        <Journal
          key={date}
          editor={journal}
          date={date}
          entry={entry}
          dirty={dirty}
          store={store}
          agenda={summary}
          unavailable={unavailable}
          switching={!!queued}
          cancelSwitch={() => setQueued('')}
        />
      </div>
      {active && editor && !unavailable && (
        <BlockEditor
          original={editor.block}
          editing={editor.editing}
          data={data}
          close={() => setEditor(undefined)}
          save={(value) => {
            void commit([{ kind: 'blocks', id: editor.block.id, value }])
            setEditor(undefined)
            if (value && value.date !== date) select(value.date)
          }}
        />
      )}
    </div>
  )
}
