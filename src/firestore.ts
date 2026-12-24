import {
  collection,
  doc,
  getFirestore,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  runTransaction,
  waitForPendingWrites,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type Firestore,
  type DocumentData,
} from 'firebase/firestore'
import { checkReminder, empty, type Kind, type Task, type Reminder } from './model.ts'
import { checkBoard, newSnapshot } from './history.ts'
import { checkRevision, type Workspace } from './workspace.ts'
function workspaceCollections(userId: string, db: Firestore) {
  const history = collection(db, 'users', userId, 'boards', 'main', 'history')
  const refs = {
    tasks: collection(db, 'users', userId, 'boards', 'main', 'tasks'),
    notes: collection(db, 'users', userId, 'notes'),
    reminders: collection(db, 'users', userId, 'reminders'),
    bookmarks: collection(db, 'users', userId, 'bookmarks'),
    labels: collection(db, 'users', userId, 'labels'),
    journal: collection(db, 'users', userId, 'journal'),
    blocks: collection(db, 'users', userId, 'blocks'),
  }
  return { history, refs }
}

// Snapshot cards are a subcollection. Keep the parent as a discovery point
// until all its cards are gone, even across an interruption and a retry.
export async function eraseWorkspace(
  userId: string,
  checkAccount: () => void,
  progress: (removed: number) => void | Promise<void>,
  db = getFirestore(),
) {
  const { history, refs } = workspaceCollections(userId, db)
  const collections = [...Object.values(refs), history]
  const pageSize = 50
  let removed = 0
  async function readPage(ref: CollectionReference, size = pageSize) {
    checkAccount()
    const page = await getDocsFromServer(query(ref, limit(size)))
    if (page.metadata.hasPendingWrites) throw new Error('Pending changes')
    return page.docs.map((row) => row.ref)
  }
  async function remove(batch: DocumentReference[]) {
    // Transactions fail offline instead of leaving destructive writes queued.
    await runTransaction(db, async (tx) => {
      checkAccount()
      for (const ref of batch) tx.delete(ref)
    })
    removed += batch.length
    await progress(removed)
  }
  async function drain(ref: CollectionReference) {
    for (;;) {
      const page = await readPage(ref)
      if (!page.length) return
      if (ref === history) {
        for (const entry of page) await drain(collection(entry, 'tasks'))
      }
      await remove(page)
      if (page.length < pageSize) return
    }
  }
  // Detect missing permissions before committing the first batch.
  checkAccount()
  await waitForPendingWrites(db)
  await Promise.all(collections.map((ref) => readPage(ref, 1)))
  for (const ref of collections) await drain(ref)
  const remaining = await Promise.all(collections.map((ref) => readPage(ref, 1)))
  if (remaining.some((page) => page.length)) throw new Error('Workspace changed during deletion')
  checkAccount()
}

export function cloudWorkspace(userId: string, db = getFirestore()): Workspace {
  const { history, refs } = workspaceCollections(userId, db)
  return {
    history: {
      async list() {
        const rows = await getDocsFromServer(history)
        return rows.docs.map((row) => ({
          id: row.id,
          created: row.get('created'),
          count: row.get('count'),
        }))
      },
      async load(snapshot) {
        const rows = await getDocsFromServer(collection(history, snapshot.id, 'tasks'))
        if (rows.size !== snapshot.count) throw new Error('Incomplete history')
        return rows.docs.map((row) => row.data() as Task)
      },
      async remove(snapshot, tasks) {
        const entry = doc(history, snapshot.id)
        const batch = writeBatch(db)
        for (const task of tasks) batch.delete(doc(entry, 'tasks', task.id))
        batch.delete(entry)
        await batch.commit()
      },
      async apply(action, tasks) {
        const snapshot = action === 'clear' ? newSnapshot(tasks) : undefined
        const cards = tasks.map((task) => doc(refs.tasks, task.id))
        await runTransaction(db, async (tx) => {
          const current = await Promise.all(cards.map((ref) => tx.get(ref)))
          checkBoard(
            action,
            tasks,
            current.filter((row) => row.exists()).map((row) => row.data() as Task),
          )
          if (snapshot) {
            const entry = doc(history, snapshot.id)
            tx.set(entry, { created: snapshot.created, count: snapshot.count })
            for (const task of tasks) tx.set(doc(entry, 'tasks', task.id), task)
          }
          for (const ref of cards) tx.update(ref, { archived: action === 'clear' })
        })
      },
    },
    listen(publish, fail) {
      let data = empty
      const loaded = new Set<Kind>()
      const kinds = Object.keys(refs) as Kind[]
      function ready(kind: Kind) {
        loaded.add(kind)
        if (loaded.size === kinds.length) publish(data)
      }
      const stops = kinds.map((kind) =>
        onSnapshot(
          refs[kind],
          (snapshot) => {
            data = { ...data, [kind]: snapshot.docs.map((row) => ({ ...row.data(), id: row.id })) }
            ready(kind)
          },
          (error) => {
            // Keep the rest of the workspace usable during a rules rollout.
            if (
              kind !== 'bookmarks' &&
              kind !== 'labels' &&
              kind !== 'journal' &&
              kind !== 'blocks'
            )
              return fail(error)
            fail(error, kind)
            ready(kind)
          },
        ),
      )
      return () => stops.forEach((stop) => stop())
    },
    async write(changes, expected) {
      if (expected !== undefined) {
        const { kind, id, value } = changes[0]
        if (kind !== 'notes' && kind !== 'journal') throw new Error('Invalid revision check')
        const ref = doc(refs[kind], id)
        await runTransaction(db, async (tx) => {
          const snapshot = await tx.get(ref)
          checkRevision(
            snapshot.exists() ? { updated: snapshot.get('updated') } : undefined,
            expected,
          )
          if (value) tx.set(ref, value)
          else tx.delete(ref)
        })
        return
      }
      function apply(batch: {
        set(ref: DocumentReference, value: DocumentData): void
        update(ref: DocumentReference, fields: DocumentData): void
        delete(ref: DocumentReference): void
      }) {
        for (const change of changes) {
          const { kind, id, value } = change
          const ref = doc(refs[kind], id)
          if (!value) batch.delete(ref)
          else if (kind === 'notes')
            batch.update(ref, { taskId: value.taskId, updated: value.updated })
          else batch.set(ref, value)
        }
      }
      const reminders = changes.filter((change) => change.kind === 'reminders')
      if (reminders.length) {
        // Check every original before writing anything, including linked task changes.
        await runTransaction(db, async (tx) => {
          const rows = await Promise.all(
            reminders.map((change) => tx.get(doc(refs.reminders, change.id))),
          )
          reminders.forEach((change, i) =>
            checkReminder(change, rows[i].data() as Reminder | undefined),
          )
          apply(tx)
        })
        return
      }
      const batch = writeBatch(db)
      apply(batch)
      await batch.commit()
    },
  }
}
