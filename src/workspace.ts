import { useEffect, useState } from 'react'
import { applyChanges, empty, type Data, type Change, type Note } from './model.ts'

export type Account = {
  id: string
  name: string
  email?: string
  firstSignIn?: boolean
  logout?: () => Promise<void>
}
type Listener = (data: Data) => void
export interface Workspace {
  listen: (publish: Listener, fail: () => void) => () => void
  write: (changes: Change[], expectedNote?: number) => Promise<void>
}
export class NoteConflict extends Error {}
export function checkRevision(stored: Note | undefined, expected: number) {
  if ((stored?.updated ?? 0) !== expected) throw new NoteConflict()
}

const key = 'tomatidy.local.v1'
function read(): Data {
  const raw = localStorage.getItem(key)
  if (!raw) return empty
  const data = JSON.parse(raw)
  if (!Object.keys(empty).every((k) => Array.isArray(data[k])))
    throw new Error('Unreadable workspace')
  return data
}
export function localWorkspace(): Workspace {
  let show: Listener = () => {}
  return {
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
        if (expected !== undefined)
          checkRevision(
            latest.notes.find((n) => n.id === changes[0].id),
            expected,
          )
        const next = applyChanges(latest, changes)
        localStorage.setItem(key, JSON.stringify(next))
        show(next)
      }
      // Board actions must reach storage before an immediate reload. Note
      // drafts already show a pending state while waiting for a revision lock.
      if (expected !== undefined && navigator.locks) await navigator.locks.request(key, save)
      else save()
    },
  }
}

export function useWorkspace(store: Workspace) {
  const [data, setData] = useState<Data>()
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(0)
  const [failed, setFailed] = useState<Change[][]>([])
  useEffect(() => {
    setLoadError(false)
    return store.listen(setData, () => setLoadError(true))
  }, [store, attempt])
  async function commit(changes: Change[]) {
    setPending((p) => p + 1)
    try {
      await store.write(changes)
      return true
    } catch {
      setFailed((prev) => [...prev, changes])
      return false
    } finally {
      setPending((p) => p - 1)
    }
  }
  function retry() {
    if (loadError) setAttempt((x) => x + 1)
    setFailed([])
    for (const batch of failed) void commit(batch)
  }
  return {
    data,
    commit,
    loadError,
    failed: failed.length > 0,
    pending,
    retry,
    discard: () => setFailed([]),
  }
}
