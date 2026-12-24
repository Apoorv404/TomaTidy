export const lanes = ['To Do', 'In Progress', 'Done'] as const
export const priorities = ['High', 'Medium', 'Low', 'None'] as const
export type Priority = (typeof priorities)[number]
export type Lane = (typeof lanes)[number]
export const checklistLimit = 15
export const labelLimit = 5
export interface TaskLabel {
  id: string
  title: string
  color: string
}
export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}
export function checklistProgress(items: ChecklistItem[]) {
  const completed = items.filter((item) => item.done).length
  return { completed, label: `${completed} of ${items.length} completed` }
}
export interface Task {
  id: string
  title: string
  description: string
  checklist?: ChecklistItem[]
  labelIds?: string[]
  priority: Priority
  due: string
  lane: Lane
  position: number
  created: number
  completed: number
  archived: boolean
}
export interface Note {
  id: string
  title: string
  body: string
  taskId: string
  pinned: boolean
  archived: boolean
  updated: number
}
export interface Reminder {
  id: string
  title: string
  taskId: string
  time: number
  dismissed: boolean
}
export class ReminderConflict extends Error {}
export function sameReminder(current: Reminder | undefined, original: Reminder) {
  return (
    current?.id === original.id &&
    current.title === original.title &&
    current.taskId === original.taskId &&
    current.time === original.time &&
    current.dismissed === original.dismissed
  )
}
export interface Bookmark {
  id: string
  title: string
  url: string
  created: number
}
export const bookmarkUrlLimit = 4096
// Apply the same checks when rendering a stored link as when saving it.
export function bookmarkUrl(input: string) {
  const value = input.trim()
  if (!value || /[\x00-\x1f\\]/.test(value)) return
  const explicit = /^https?:\/\/[^/]/i.test(value)
  if (!explicit && !/^[^:/?#\s@]+\.[^:/?#\s@]+(:\d+)?([/?#]|$)/.test(value)) return
  try {
    const url = new URL(explicit ? value : 'https://' + value)
    if (url.username || url.password || url.href.length > bookmarkUrlLimit) return
    return url
  } catch {
    return
  }
}
export interface JournalEntry {
  id: string // Local calendar date, shared with task due dates
  body: string
  updated: number
}
export interface TimeBlock {
  id: string
  date: string
  start: number // Minutes from local midnight
  end: number
  taskId: string
  title: string
}
export interface Data {
  journal: JournalEntry[]
  blocks: TimeBlock[]
  tasks: Task[]
  notes: Note[]
  reminders: Reminder[]
  bookmarks: Bookmark[]
  labels: TaskLabel[]
}
export type Kind = keyof Data
export type ReminderChange = {
  kind: 'reminders'
  id: string
  value: Reminder | null
  // Only new reminders have no previous value. This never goes into the document.
  previous: Reminder | null
}
type OtherKind = Exclude<Kind, 'reminders'>
export type Change =
  | ReminderChange
  | { [K in OtherKind]: { kind: K; id: string; value: Data[K][number] | null } }[OtherKind]
export function checkReminder(change: ReminderChange, current: Reminder | undefined) {
  if (change.previous ? !sameReminder(current, change.previous) : current !== undefined)
    throw new ReminderConflict()
}
export const empty: Data = {
  tasks: [],
  notes: [],
  reminders: [],
  bookmarks: [],
  labels: [],
  journal: [],
  blocks: [],
}
export const uid = () => crypto.randomUUID() as string
export function noteTitle(n: Note) {
  return n.title.trim() || n.body.trim().split('\n')[0].slice(0, 100) || 'Untitled note'
}
export function day(t = Date.now()) {
  const d = new Date(t)
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function localTime(t: number) {
  const d = new Date(t)
  return new Date(t - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function tomorrow9(t = Date.now()) {
  const d = new Date(t)
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return +d
}
export function dateLabel(date: string, now = Date.now()) {
  if (date === day(now)) return 'today'
  if (date === day(tomorrow9(now))) return 'tomorrow'
  return new Date(date + 'T12:00').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.slice(0, 4) !== day(now).slice(0, 4) ? { year: 'numeric' } : {}),
  })
}
export function reminderLabel(t: number) {
  const label = dateLabel(day(t))
  return (
    label[0].toUpperCase() +
    label.slice(1) +
    ', ' +
    new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  )
}
export const groups = ['Missed', 'Today', 'Upcoming', 'Dismissed'] as const
export function group(r: Reminder, now: number): (typeof groups)[number] {
  return r.dismissed
    ? 'Dismissed'
    : r.time <= now
      ? 'Missed'
      : day(r.time) === day(now)
        ? 'Today'
        : 'Upcoming'
}
export function column(tasks: Task[], lane: Lane) {
  return tasks
    .filter((t) => !t.archived && t.lane === lane)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
}
export function makeTask(tasks: Task[], lane: Lane, title: string, now = Date.now()): Task {
  return {
    id: uid(),
    title: title.trim(),
    lane,
    priority: 'None',
    description: '',
    due: '',
    created: now,
    completed: lane === 'Done' ? now : 0,
    position: (column(tasks, lane).at(-1)?.position ?? 0) + 1024,
    archived: false,
  }
}
export function move(
  tasks: Task[],
  task: Task,
  lane: Lane,
  before?: string,
  now = Date.now(),
): Task[] {
  const list = column(tasks, lane).filter((t) => t.id !== task.id)
  let idx = list.findIndex((t) => t.id === before)
  if (idx < 0) idx = list.length
  const left = list[idx - 1]?.position,
    right = list[idx]?.position
  const position =
    left === undefined
      ? (right ?? 2048) - 1024
      : right === undefined
        ? left + 1024
        : (left + right) / 2
  const moved = { ...task, lane, position, completed: lane === 'Done' ? task.completed || now : 0 }
  if (position !== left && position !== right) return [moved]
  // Rebalance only when repeated inserts have exhausted the gap.
  list.splice(idx, 0, moved)
  return list.map((t, i) => ({ ...t, position: (i + 1) * 1024 }))
}
export function applyChanges(data: Data, changes: Change[]): Data {
  const next = { ...data }
  for (const change of changes) {
    const rows = next[change.kind].filter((row) => row.id !== change.id)
    if (change.value) rows.push(change.value)
    Object.assign(next, { [change.kind]: rows })
  }
  return next
}
export const defaults = {
  work: 25,
  short: 5,
  long: 15,
  cycleLength: 4,
  timerSound: true,
  reminderSound: true,
}
export function validCycleLength(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 99
}
export type Prefs = typeof defaults
export type Phase = 'work' | 'short' | 'long'
export type Timer = {
  phase: Phase
  state: 'idle' | 'running' | 'paused' | 'finished'
  remaining: number
  end: number
  cycles: number
  cycleLength?: number
}
export const initial: Timer = { phase: 'work', state: 'idle', remaining: 0, end: 0, cycles: 0 }
export function start(timer: Timer, phase: Phase, prefs: Prefs, now: number): Timer {
  const resuming = timer.state === 'paused' && timer.phase === phase
  const duration = resuming ? timer.remaining : prefs[phase] * 60000
  // Keep the completed cycle visible through the break, even if it is skipped.
  const newCycle = phase === 'work' && !resuming && nextBreak(timer) === 'long'
  return {
    phase,
    state: 'running',
    remaining: duration,
    end: now + duration,
    cycles: newCycle ? 0 : timer.cycles,
    cycleLength: newCycle ? prefs.cycleLength : (timer.cycleLength ?? prefs.cycleLength),
  }
}
export function tick(timer: Timer, now: number): Timer {
  if (timer.state !== 'running' || now < timer.end) return timer
  return {
    ...timer,
    state: 'finished',
    end: 0,
    remaining: 0,
    cycles: timer.cycles + (timer.phase === 'work' ? 1 : 0),
  }
}
export function pause(timer: Timer, now: number): Timer {
  if (timer.state !== 'running' || now >= timer.end) return tick(timer, now)
  return { ...timer, state: 'paused', remaining: timer.end - now, end: 0 }
}
export const nextBreak = (timer: Timer) => (timer.cycles === timer.cycleLength ? 'long' : 'short')
