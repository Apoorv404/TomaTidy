import { useEffect, useMemo, useState } from 'react'
import {
  applyChanges,
  checkReminder,
  empty,
  ReminderConflict,
  type Data,
  type Change,
  type Task,
} from './model.ts'
import { checkBoard, newSnapshot, type Snapshot, type HistoryStore } from './history.ts'

export type Account = {
  id: string
  name: string
  email?: string
  firstSignIn?: boolean
  logout?: () => Promise<void>
  verifyDeletion?: () => Promise<DeleteAction>
}
export type DeleteAction = (progress: (removed: number) => void) => Promise<void>
type Listener = (data: Data) => void
export interface Workspace {
  history: HistoryStore
  listen: (
    publish: Listener,
    fail: (error?: unknown, kind?: 'bookmarks' | 'labels' | 'journal' | 'blocks') => void,
  ) => () => void
  write: (changes: Change[], expectedRevision?: number) => Promise<void>
}
export class NoteConflict extends Error {}
export function checkRevision(stored: { updated: number } | undefined, expected: number) {
  if ((stored?.updated ?? 0) !== expected) throw new NoteConflict()
}

const key = 'tomatidy.local.v1'
type LocalData = Data & { history?: (Snapshot & { tasks: Task[] })[] }
function read(): LocalData {
  const raw = localStorage.getItem(key)
  if (!raw) return empty
  const data = JSON.parse(raw)
  if (data.bookmarks === undefined) data.bookmarks = []
  if (data.labels === undefined) data.labels = []
  if (data.journal === undefined) data.journal = []
  if (data.blocks === undefined) data.blocks = []
  if (!Object.keys(empty).every((k) => Array.isArray(data[k])))
    throw new Error('Unreadable workspace')
  return data
}
export function localHistory(
  read: () => LocalData,
  publish: (data: LocalData) => void,
): HistoryStore {
  return {
    async list() {
      return (read().history ?? []).map(({ id, created, count }) => ({ id, created, count }))
    },
    async load(snapshot) {
      const entry = read().history?.find((h) => h.id === snapshot.id)
      if (!entry || entry.tasks.length !== snapshot.count) throw new Error('Missing history')
      return entry.tasks
    },
    async remove(snapshot) {
      const latest = read()
      publish({ ...latest, history: latest.history?.filter((h) => h.id !== snapshot.id) })
    },
    async apply(action, tasks) {
      const latest = read()
      checkBoard(action, tasks, latest.tasks)
      const ids = new Set(tasks.map((task) => task.id))
      const clearing = action === 'clear'
      const history = clearing
        ? [{ ...newSnapshot(tasks), tasks }, ...(latest.history ?? [])]
        : latest.history
      // One storage write keeps the original board intact if the snapshot exceeds quota.
      publish({
        ...latest,
        history,
        tasks: latest.tasks.map((t) => (ids.has(t.id) ? { ...t, archived: clearing } : t)),
      })
    },
  }
}

export function localWorkspace(): Workspace {
  let show: Listener = () => {}
  function publish(next: LocalData) {
    localStorage.setItem(key, JSON.stringify(next))
    show(next)
  }
  return {
    history: localHistory(read, publish),
    listen(publish, fail) {
      show = publish
      function refresh() {
        try {
          publish(read())
        } catch {
          fail()
        }
      }
      function sync(e: StorageEvent) {
        if (e.key === key || !e.key) refresh()
      }
      refresh()
      window.addEventListener('storage', sync)
      return () => {
        window.removeEventListener('storage', sync)
        show = () => {}
      }
    },
    async write(changes, expected) {
      const save = () => {
        const latest = read()
        for (const change of changes) {
          if (change.kind === 'reminders')
            checkReminder(
              change,
              latest.reminders.find((r) => r.id === change.id),
            )
        }
        if (expected !== undefined) {
          const { kind, id } = changes[0]
          if (kind !== 'notes' && kind !== 'journal') throw new Error('Invalid revision check')
          checkRevision(
            latest[kind].find((n) => n.id === id),
            expected,
          )
        }
        publish(applyChanges(latest, changes))
      }
      const guarded =
        expected !== undefined || changes.some((change) => change.kind === 'reminders')
      if (guarded && navigator.locks) await navigator.locks.request(key, save)
      else save()
    },
  }
}

export function useWorkspace(store: Workspace) {
  const [data, setData] = useState<Data>()
  const [loadError, setLoadError] = useState(false)
  const [bookmarksError, setBookmarksError] = useState(false)
  const [labelsError, setLabelsError] = useState(false)
  const [plannerError, setPlannerError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(0)
  const [failed, setFailed] = useState<Change[][]>([])
  const [reminderConflict, setReminderConflict] = useState(false)
  const history = useMemo<HistoryStore>(() => {
    async function track(write: () => Promise<void>) {
      setPending((p) => p + 1)
      try {
        await write()
      } finally {
        // Board operations require fresh confirmation, never replay them via Retry.
        setPending((p) => p - 1)
      }
    }
    return {
      ...store.history,
      apply: (action, tasks) => track(() => store.history.apply(action, tasks)),
      remove: (snapshot, tasks) => track(() => store.history.remove(snapshot, tasks)),
    }
  }, [store])
  useEffect(() => {
    setLoadError(false)
    return store.listen(setData, (_, kind) => {
      if (kind === 'bookmarks') setBookmarksError(true)
      else if (kind === 'labels') setLabelsError(true)
      else if (kind === 'journal' || kind === 'blocks') setPlannerError(true)
      else setLoadError(true)
    })
  }, [store, attempt])
  async function commit(changes: Change[]) {
    setPending((p) => p + 1)
    try {
      await store.write(changes)
      return true
    } catch (error) {
      if (error instanceof ReminderConflict) setReminderConflict(true)
      else setFailed((prev) => [...prev, changes])
      return false
    } finally {
      setPending((p) => p - 1)
    }
  }
  function retry() {
    if (loadError || bookmarksError || labelsError || plannerError) {
      setPlannerError(false)
      setLabelsError(false)
      setBookmarksError(false)
      setAttempt((x) => x + 1)
    }
    setFailed([])
    for (const batch of failed) void commit(batch)
  }
  return {
    data,
    history,
    commit,
    reminderConflict,
    clearConflict: () => setReminderConflict(false),
    loadError,
    bookmarksError,
    plannerError,
    labelsError,
    failed: failed.length > 0,
    pending,
    retry,
    discard: () => setFailed([]),
  }
}
