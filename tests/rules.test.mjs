import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloudWorkspace } from '../src/firestore.ts'
import { checklistLimit } from '../src/model.ts'
import { NoteConflict } from '../src/workspace.ts'
import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'

// A subscriber must be ready before the other client writes. This distinguishes
// a live listener update from an initial fetch that already includes the change.
function observe(t, workspace) {
  let latest, pending, failure
  const stop = workspace.listen(
    (snapshot) => {
      latest = snapshot
      if (pending?.matches(snapshot)) pending.resolve(snapshot)
    },
    (error) => {
      failure = error
      pending?.reject(error)
    },
  )
  t.after(stop)
  return async (description, matches) => {
    if (failure) throw failure
    if (latest && matches(latest)) return latest
    let timeout
    try {
      return await new Promise((resolve, reject) => {
        pending = { resolve, reject, matches }
        timeout = setTimeout(() => reject(new Error('Sync timeout: ' + description)), 9000)
      })
    } finally {
      clearTimeout(timeout)
      pending = undefined
    }
  }
}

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
    const bobRef = doc(b, 'users/bob/' + name, value.id)
    await assertSucceeds(setDoc(bobRef, { ...value, title: 'Bob only' }))
    await assertFails(getDoc(doc(a, 'users/bob/' + name, value.id)))
    for (const other of [b, anon]) {
      const otherRef = doc(other, path, value.id)
      await assertFails(getDoc(otherRef))
      await assertFails(getDocs(collection(other, path)))
      await assertFails(setDoc(otherRef, value))
      await assertFails(updateDoc(otherRef, { title: 'Denied' }))
      await assertFails(setDoc(doc(other, path, 'injected'), { ...value, id: 'injected' }))
      await assertFails(deleteDoc(otherRef))
    }
    await assertFails(updateDoc(ref, { id: 'changed' }))
    await assertFails(updateDoc(ref, { timer: 123 }))
    await assertFails(updateDoc(ref, { title: 456 }))
    if (name === 'boards/main/tasks') {
      const items = Array.from({ length: checklistLimit }, (_, i) => ({
        id: 'item-' + i,
        text: 'Step ' + i,
        done: i === 0,
      }))
      await assertSucceeds(updateDoc(ref, { checklist: items }))
      await assertSucceeds(updateDoc(ref, { lane: 'Done', completed: 20 }))
      await assertSucceeds(setDoc(ref, { ...value, checklist: items }))
      await assertFails(updateDoc(ref, { checklist: [...items, items[0]] }))
      await assertFails(updateDoc(ref, { checklist: 'invalid' }))
      for (const invalid of [
        { text: '  ' },
        { text: 'x'.repeat(201) },
        { text: 7 },
        { done: 1 },
        { extra: true },
        { id: '' },
      ]) {
        const checklist = [...items.slice(0, -1), { ...items.at(-1), ...invalid }]
        await assertFails(updateDoc(ref, { checklist }))
      }
      await assertSucceeds(updateDoc(ref, { checklist: [] }))
    }
    await assertSucceeds(deleteDoc(ref))
  }
  await assertFails(setDoc(doc(a, 'users/alice/timers/t1'), { time: 123 }))
  await assertFails(setDoc(doc(a, 'users/alice/boards/other/tasks/example'), rows[0][1]))
  await t.test(
    'two devices sync in both directions, isolate accounts and preserve note edits',
    async (t) => {
      const first = cloudWorkspace('alice', a)
      const other = cloudWorkspace('alice', env.authenticatedContext('alice').firestore())
      const change = (kind, value) => ({ kind, id: value.id, value })
      const task = rows[0][1],
        note = rows[1][1],
        reminder = rows[2][1]
      const onFirst = observe(t, first)
      const onOther = observe(t, other)
      const empty = { tasks: [], notes: [], reminders: [] }
      assert.deepEqual(await onFirst('first connected', () => true), empty)
      assert.deepEqual(await onOther('second connected', () => true), empty)
      await first.write([change('tasks', task), change('reminders', reminder)])
      await first.write([change('notes', note)], 0)
      const synced = await onOther(
        'initial records',
        (d) => d.tasks.length && d.notes.length && d.reminders.length,
      )
      assert.deepEqual(synced, { tasks: [task], notes: [note], reminders: [reminder] })
      const checklist = [{ id: 'review', text: 'Review slides', done: true }]
      const moved = { ...task, lane: 'In Progress', priority: 'Low', checklist }
      const snoozed = { ...reminder, time: reminder.time + 600000 }
      await other.write([change('tasks', moved), change('reminders', snoozed)])
      const back = await onFirst(
        'move and snooze',
        (d) => d.tasks[0]?.lane === moved.lane && d.reminders[0]?.time === snoozed.time,
      )
      assert.deepEqual(back.tasks, [moved])
      assert.deepEqual(back.reminders, [snoozed])
      await first.write([change('reminders', { ...snoozed, dismissed: true })])
      await onOther('dismissal', (d) => d.reminders[0]?.dismissed)
      await first.write([change('notes', { ...note, body: 'New content', updated: 4 })], 2)
      await onOther('note edit', (d) => d.notes[0]?.body === 'New content')
      await assert.rejects(
        other.write([change('notes', { ...note, body: 'Stale', updated: 5 })], 2),
        NoteConflict,
      )
      assert.equal((await getDoc(doc(a, 'users/alice/notes/example'))).data().body, 'New content')
      await other.write(
        ['tasks', 'notes', 'reminders'].map((kind) => ({ kind, id: 'example', value: null })),
      )
      await onFirst('deletions', (d) => Object.values(d).every((rows) => !rows.length))
      for (const [path, value] of rows) {
        const bobDoc = await getDoc(doc(b, 'users/bob/' + path, value.id))
        assert.deepEqual(bobDoc.data(), { ...value, title: 'Bob only' })
      }
    },
  )
})
