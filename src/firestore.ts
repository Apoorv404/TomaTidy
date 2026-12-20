import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  writeBatch,
} from 'firebase/firestore'
import { empty, type Kind, type Note } from './model.ts'
import { checkRevision, type Workspace } from './workspace.ts'
export function cloudWorkspace(userId: string, db = getFirestore()): Workspace {
  const refs = {
    tasks: collection(db, 'users', userId, 'boards', 'main', 'tasks'),
    notes: collection(db, 'users', userId, 'notes'),
    reminders: collection(db, 'users', userId, 'reminders'),
  }
  return {
    listen(publish, fail) {
      let data = empty
      const loaded = new Set<Kind>()
      const stops = (Object.keys(refs) as Kind[]).map((kind) =>
        onSnapshot(
          refs[kind],
          (snapshot) => {
            data = { ...data, [kind]: snapshot.docs.map((row) => ({ ...row.data(), id: row.id })) }
            loaded.add(kind)
            if (loaded.size === 3) publish(data)
          },
          fail,
        ),
      )
      return () => stops.forEach((stop) => stop())
    },
    async write(changes, expected) {
      if (expected !== undefined) {
        const { id, value } = changes[0]
        const ref = doc(refs.notes, id)
        await runTransaction(db, async (tx) => {
          const snapshot = await tx.get(ref)
          checkRevision(snapshot.data() as Note | undefined, expected)
          if (value) tx.set(ref, value)
          else tx.delete(ref)
        })
        return
      }
      const batch = writeBatch(db)
      for (const change of changes) {
        const { kind, id, value } = change
        const ref = doc(refs[kind], id)
        if (!value) batch.delete(ref)
        else if (kind === 'notes')
          batch.update(ref, { taskId: value.taskId, updated: value.updated })
        else batch.set(ref, value)
      }
      await batch.commit()
    },
  }
}
