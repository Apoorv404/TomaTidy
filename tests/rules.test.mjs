import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloudWorkspace } from '../src/firestore.ts'
import { NoteConflict } from '../src/workspace.ts'
import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'

test('workspace records are private, validated and limited to the three allowed paths', async (t) => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-tomatidy',
    firestore: {
      host: '127.0.0.1',
      port: Number(process.env.RULES_TEST_PORT ?? 8087),
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  })
  t.after(() => env.cleanup())
  await env.clearFirestore()
  const a = env.authenticatedContext('alice').firestore()
  const b = env.authenticatedContext('bob').firestore()
  const anon = env.unauthenticatedContext().firestore()
  const rows = [
    [
      'boards/main/tasks',
      {
        id: 'example',
        title: 'Present demo',
        description: '',
        lane: 'To Do',
        position: 1,
        archived: false,
        due: '2026-06-10',
        priority: 'High',
        created: 1,
        completed: 0,
      },
    ],
    [
      'notes',
      {
        id: 'example',
        title: 'Notes',
        body: 'Draft',
        taskId: 'example',
        updated: 2,
        archived: false,
        pinned: true,
      },
    ],
    [
      'reminders',
      { id: 'example', title: 'Reminder', time: 5040000, dismissed: false, taskId: '' },
    ],
  ]
  for (const [name, value] of rows) {
    const path = 'users/alice/' + name
    const ref = doc(a, path, value.id)
    await assertSucceeds(setDoc(ref, value))
    await assertSucceeds(getDoc(ref))
    await assertSucceeds(getDocs(collection(a, path)))
    await assertSucceeds(updateDoc(ref, { title: 'Edited' }))
    await assertSucceeds(setDoc(doc(b, 'users/bob/' + name, value.id), value))
    for (const other of [b, anon]) {
      const otherRef = doc(other, path, value.id)
      await assertFails(getDoc(otherRef))
      await assertFails(getDocs(collection(other, path)))
      await assertFails(setDoc(otherRef, value))
      await assertFails(deleteDoc(otherRef))
    }
    await assertFails(updateDoc(ref, { id: 'changed' }))
    await assertFails(updateDoc(ref, { timer: 123 }))
    await assertFails(updateDoc(ref, { title: 456 }))
    await assertSucceeds(deleteDoc(ref))
  }
  await assertFails(setDoc(doc(a, 'users/alice/timers/t1'), { time: 123 }))
  await assertFails(setDoc(doc(a, 'users/alice/boards/other/tasks/example'), rows[0][1]))
  await t.test('two signed-in devices sync a board and detect conflicting note edits', async () => {
    const first = cloudWorkspace('alice', a)
    const other = cloudWorkspace('alice', env.authenticatedContext('alice').firestore())
    const change = (kind, value) => ({ kind, id: value.id, value })
    const task = rows[0][1],
      note = rows[1][1],
      reminder = rows[2][1]
    const synced = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        unsubscribe()
        reject(new Error('Sync timeout'))
      }, 9000)
      const unsubscribe = other.listen((data) => {
        if (data.tasks.length && data.notes.length && data.reminders.length) {
          clearTimeout(timeout)
          unsubscribe()
          resolve(data)
        }
      }, reject)
    })
    await first.write([change('tasks', task), change('reminders', reminder)])
    await first.write([change('notes', note)], 0)
    assert.deepEqual(await synced, { tasks: [task], notes: [note], reminders: [reminder] })
    await first.write([change('notes', { ...note, body: 'New content', updated: 4 })], 2)
    await assert.rejects(
      other.write([change('notes', { ...note, body: 'Stale', updated: 5 })], 2),
      NoteConflict,
    )
    assert.equal((await getDoc(doc(a, 'users/alice/notes/example'))).data().body, 'New content')
  })
})
