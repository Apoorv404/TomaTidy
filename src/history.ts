import { uid, type Task } from './model.ts'

export type Snapshot = { id: string; created: number; count: number }
export type BoardAction = 'clear' | 'restore'
export interface HistoryStore {
  list(): Promise<Snapshot[]>
  load(snapshot: Snapshot): Promise<Task[]>
  remove(snapshot: Snapshot, tasks: Task[]): Promise<void>
  apply(action: BoardAction, tasks: Task[]): Promise<void>
}

export class BoardChanged extends Error {}

export function newSnapshot(tasks: Task[]): Snapshot {
  return { id: uid(), created: Date.now(), count: tasks.length }
}

// Firestore can return fields in a different order. Ignore only the archive flag.
export function matchesCard(saved: Task, current: Task | undefined, archived: boolean) {
  if (!current || current.archived !== archived) return false
  const { checklist = [], labelIds = [], archived: _, ...fields } = saved
  const ids = current.labelIds ?? []
  const items = current.checklist ?? []
  return (
    Object.entries(fields).every(([key, value]) => current[key as keyof Task] === value) &&
    labelIds.length === ids.length &&
    labelIds.every((id, i) => id === ids[i]) &&
    checklist.length === items.length &&
    checklist.every(
      (item, i) =>
        item.id === items[i].id && item.done === items[i].done && item.text === items[i].text,
    )
  )
}

export function checkBoard(action: BoardAction, tasks: Task[], current: Task[]) {
  const live = new Map(current.map((task) => [task.id, task]))
  if (
    !tasks.length ||
    tasks.some(
      (task) => task.archived || !matchesCard(task, live.get(task.id), action === 'restore'),
    )
  ) {
    throw new BoardChanged()
  }
}
