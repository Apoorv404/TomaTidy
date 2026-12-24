import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloudWorkspace, eraseWorkspace } from '../src/firestore.ts'
import { checklistLimit, labelLimit, ReminderConflict } from '../src/model.ts'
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

test('workspace records and board history are private and validated', async (t) => {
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
        taskId: '',
        updated: 2,
        archived: false,
        pinned: true,
      },
    ],
    [
      'reminders',
      { id: 'example', title: 'Reminder', time: 5040000, dismissed: false, taskId: '' },
    ],
    [
      'bookmarks',
      { id: 'example', title: '', url: 'https://example.org/path?q=1#top', created: 3 },
    ],
    ['labels', { id: 'example', title: 'Work', color: '#16805a' }],
    ['journal', { id: '2026-06-10', body: 'A good day', updated: 1 }],
    [
      'blocks',
      { id: 'example', date: '2026-06-10', title: 'Walk', taskId: '', start: 540, end: 600 },
    ],
  ]
  const fullLabels = Array.from({ length: labelLimit }, (_, i) => 'label-' + i)
  for (const [name, value] of rows) {
    const path = 'users/alice/' + name
    const ref = doc(a, path, value.id)
    await assertSucceeds(setDoc(ref, value))
    await assertSucceeds(getDoc(ref))
    await assertSucceeds(getDocs(collection(a, path)))
    const edit =
      name === 'journal'
        ? { body: 'Edited', updated: 2 }
        : name === 'notes'
          ? { title: 'Edited', updated: 3 }
          : { title: 'Edited' }
    await assertSucceeds(updateDoc(ref, edit))
    const bobRef = doc(b, 'users/bob/' + name, value.id)
    await assertSucceeds(
      setDoc(bobRef, { ...value, ...(name === 'journal' ? edit : { title: 'Bob only' }) }),
    )
    await assertFails(getDoc(doc(a, 'users/bob/' + name, value.id)))
    for (const other of [b, anon]) {
      const otherRef = doc(other, path, value.id)
      await assertFails(getDoc(otherRef))
      await assertFails(getDocs(collection(other, path)))
      await assertFails(setDoc(otherRef, value))
      await assertFails(updateDoc(otherRef, name === 'journal' ? { updated: 3 } : edit))
      await assertFails(setDoc(doc(other, path, 'injected'), { ...value, id: 'injected' }))
      await assertFails(deleteDoc(otherRef))
    }
    await assertFails(updateDoc(ref, { id: 'changed' }))
    await assertFails(updateDoc(ref, { timer: 123 }))
    await assertFails(updateDoc(ref, { title: 456 }))
    if (name === 'journal' || name === 'notes') {
      await assertFails(updateDoc(ref, { body: 'Stale' }))
      await assertFails(updateDoc(ref, { body: 'x'.repeat(150001), updated: 4 }))
      await assertFails(updateDoc(ref, { updated: Date.now() + 172800000 }))
    }
    if (name === 'journal') {
      await assertFails(updateDoc(ref, { body: '  \n ', updated: 3 }))
      await assertFails(setDoc(doc(a, path, 'invalid'), { ...value, id: 'invalid' }))
    }
    if (name === 'blocks') {
      for (const invalid of [
        { start: -1 },
        { start: 600 },
        { end: 1441 },
        { date: 'invalid' },
        { title: ' ' },
        { taskId: 'a/b', title: '' },
      ])
        await assertFails(updateDoc(ref, invalid))
      await assertSucceeds(updateDoc(ref, { start: 0, end: 1440 }))
    }
    if (name === 'boards/main/tasks' || name === 'bookmarks') {
      await assertFails(updateDoc(ref, { created: value.created + 1 }))
    }
    if (name === 'boards/main/tasks' || name === 'reminders') {
      await assertFails(updateDoc(ref, { title: '   ' }))
    }
    if (name === 'labels') {
      for (const title of ['', '   ', 'x'.repeat(33)]) await assertFails(updateDoc(ref, { title }))
      for (const color of ['red', '#abc', '#12345g', 123])
        await assertFails(updateDoc(ref, { color }))
    }
    if (name === 'bookmarks') {
      for (const url of [
        'javascript:alert(1)',
        'https://',
        'https://me:pass@test.org/',
        'bad url',
        'https://a b/',
        'https://a.org/' + 'x'.repeat(4096),
      ]) {
        await assertFails(updateDoc(ref, { url }))
      }
      await assertFails(updateDoc(ref, { title: 'a'.repeat(201) }))
      await assertFails(updateDoc(ref, { created: 0 }))
      await assertSucceeds(updateDoc(ref, { url: 'http://localhost:3000/' }))
    }
    if (name === 'boards/main/tasks') {
      const items = Array.from({ length: checklistLimit }, (_, i) => ({
        id: 'item-' + i,
        text: 'Step ' + i,
        done: i === 0,
      }))
      for (const labelIds of [
        'bad',
        [10],
        [''],
        ['a', 'a'],
        [...fullLabels, 'extra'],
        [...fullLabels.slice(1), 'a/b'],
      ])
        await assertFails(updateDoc(ref, { labelIds }))
      await assertSucceeds(updateDoc(ref, { labelIds: [] }))
      await assertSucceeds(updateDoc(ref, { checklist: items, labelIds: fullLabels }))
      await assertSucceeds(updateDoc(ref, { lane: 'Done', completed: 20, due: '2026-12-31' }))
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
  await t.test('local dates follow Gregorian month and leap-year boundaries', async () => {
    const journal = rows[5][1]
    const ref = (id) => doc(a, 'users/alice/journal', id)
    for (const id of [
      '0000-01-01',
      '1900-02-29',
      '2026-02-29',
      '2028-02-30',
      '2026-04-31',
      '2026-13-01',
    ]) {
      await assertFails(setDoc(ref(id), { ...journal, id }))
    }
    for (const id of ['2000-02-29', '2028-02-29', '2026-04-30', '2026-12-31']) {
      await assertSucceeds(setDoc(ref(id), { ...journal, id }))
      await deleteDoc(ref(id))
    }
  })
  await t.test(
    'new task links use the local board and remain removable after deletion',
    async () => {
      const task = rows[0][1]
      const taskRef = doc(a, 'users/alice/boards/main/tasks', task.id)
      for (const [name, value] of [rows[1], rows[2], rows[6]]) {
        const ref = doc(a, 'users/alice/' + name, value.id)
        const linked = { ...value, taskId: task.id, title: name === 'blocks' ? '' : value.title }
        await assertFails(setDoc(ref, linked))
        await setDoc(taskRef, task)
        await assertSucceeds(setDoc(ref, linked))
        await deleteDoc(taskRef)
        const revision = name === 'notes' ? { updated: 3 } : {}
        await assertFails(updateDoc(ref, { taskId: 'missing', ...revision }))
        await assertSucceeds(updateDoc(ref, { taskId: '', title: 'Detached', ...revision }))
        await deleteDoc(ref)
      }
    },
  )
  await t.test('account deletion clears nested history in batches and safely retries', async () => {
    const owner = cloudWorkspace('alice', a)
    const tasks = Array.from({ length: 53 }, (_, i) => ({ ...rows[0][1], id: 'item-' + i }))
    await owner.write(tasks.map((value) => ({ kind: 'tasks', id: value.id, value })))
    await owner.history.apply('clear', tasks)
    const [entry] = await owner.history.list()
    const copies = collection(a, 'users/alice/boards/main/history/' + entry.id + '/tasks')
    for (const [path, value] of rows) await setDoc(doc(a, 'users/alice/' + path, value.id), value)
    const noop = () => {}
    await assert.rejects(eraseWorkspace('alice', noop, noop, b))
    await assert.rejects(eraseWorkspace('alice', noop, noop, anon))
    await assert.rejects(
      eraseWorkspace(
        'alice',
        () => {
          throw new Error('Account changed')
        },
        noop,
        a,
      ),
      /Account changed/,
    )
    assert.equal((await getDocs(copies)).size, 53)
    let interrupted = false
    await assert.rejects(
      eraseWorkspace(
        'alice',
        () => {
          if (interrupted) throw new Error('Interrupted')
        },
        (removed) => {
          if (removed === tasks.length + rows.length + 50) interrupted = true
        },
        a,
      ),
      /Interrupted/,
    )
    assert.equal((await getDocs(copies)).size, 3)
    assert.deepEqual(await owner.history.list(), [entry])
    await eraseWorkspace('alice', noop, noop, a)
    assert.equal((await getDocs(copies)).size, 0)
    assert.deepEqual(await owner.history.list(), [])
    for (const [path] of rows) {
      assert.equal((await getDocs(collection(a, 'users/alice/' + path))).size, 0)
      assert.equal((await getDocs(collection(b, 'users/bob/' + path))).size, 1)
    }
    // Retrying after a failed Auth removal must handle an empty workspace.
    await eraseWorkspace('alice', noop, () => assert.fail('Unexpected writes'), a)
  })
  await t.test('a new record from another device prevents finalising deletion', async () => {
    const other = env.authenticatedContext('alice').firestore()
    const task = doc(other, 'users/alice/boards/main/tasks/late')
    await setDoc(doc(a, 'users/alice/bookmarks/example'), rows[3][1])
    await assert.rejects(
      eraseWorkspace(
        'alice',
        () => {},
        async () => {
          await setDoc(task, { ...rows[0][1], id: 'late' })
        },
        a,
      ),
      /Workspace changed/,
    )
    assert.equal((await getDoc(task)).exists(), true)
    await eraseWorkspace(
      'alice',
      () => {},
      () => {},
      a,
    )
  })
  await t.test('history is owner-only and clears and restores atomically', async () => {
    const owner = cloudWorkspace('alice', a)
    const another = cloudWorkspace('alice', env.authenticatedContext('alice').firestore())
    const checklist = Array.from({ length: checklistLimit }, (_, i) => ({
      id: 'item-' + i,
      text: 'Step ' + i,
      done: i === 0,
    }))
    const tasks = ['one', 'two'].map((id) => ({
      ...rows[0][1],
      id,
      checklist,
      labelIds: fullLabels,
      due: '2026-12-31',
      lane: 'Done',
      completed: 20,
    }))
    const base = 'users/alice/boards/main/'
    const path = base + 'history/'
    await owner.write(tasks.map((value) => ({ kind: 'tasks', id: value.id, value })))
    await assert.rejects(owner.history.apply('clear', [tasks[0], { ...tasks[1], title: 'stale' }]))
    assert.deepEqual(await owner.history.list(), [])
    assert.equal((await getDoc(doc(a, base + 'tasks/one'))).data().archived, false)
    await owner.history.apply('clear', tasks)
    const [entry] = await another.history.list()
    assert.equal(entry.count, 2)
    assert.deepEqual(await another.history.load(entry), tasks)
    assert.equal((await getDoc(doc(a, base + 'tasks/one'))).data().archived, true)
    const saved = path + entry.id
    for (const other of [b, anon]) {
      await assertFails(getDoc(doc(other, saved)))
      await assertFails(getDoc(doc(other, saved + '/tasks/one')))
      await assertFails(deleteDoc(doc(other, saved)))
      await assertFails(deleteDoc(doc(other, saved + '/tasks/one')))
      await assertFails(setDoc(doc(other, path + 'new'), { created: 1, count: 2 }))
      await assertFails(setDoc(doc(other, saved + '/tasks/three'), { ...tasks[0], id: 'three' }))
    }
    await assertFails(updateDoc(doc(a, saved), { count: 1 }))
    await assertFails(updateDoc(doc(a, saved + '/tasks/one'), { title: 'modified' }))
    await assertFails(setDoc(doc(a, saved + '/tasks/three'), { ...tasks[0], id: 'three' }))
    await assertFails(setDoc(doc(a, path + 'bad'), { created: 1, count: 0 }))
    await assertFails(setDoc(doc(a, saved + '/tasks/bad'), { id: 'bad', title: 'Invalid' }))
    await another.history.apply('restore', tasks)
    assert.deepEqual((await getDoc(doc(a, base + 'tasks/one'))).data(), tasks[0])
    await assert.rejects(owner.history.apply('restore', tasks))
    await owner.history.remove(entry, tasks)
    assert.deepEqual(await another.history.list(), [])
    assert.equal((await getDoc(doc(a, saved + '/tasks/one'))).exists(), false)
    assert.deepEqual((await getDoc(doc(a, base + 'tasks/one'))).data(), tasks[0])
    await owner.write(tasks.map(({ id }) => ({ kind: 'tasks', id, value: null })))
  })
  await t.test(
    'two devices sync in both directions, isolate accounts and preserve note edits',
    async (t) => {
      const first = cloudWorkspace('alice', a)
      const other = cloudWorkspace('alice', env.authenticatedContext('alice').firestore())
      const change = (kind, value) => ({ kind, id: value.id, value })
      const task = rows[0][1],
        note = { ...rows[1][1], taskId: task.id },
        reminder = rows[2][1]
      const onFirst = observe(t, first)
      const onOther = observe(t, other)
      const empty = {
        tasks: [],
        notes: [],
        reminders: [],
        bookmarks: [],
        labels: [],
        journal: [],
        blocks: [],
      }
      assert.deepEqual(await onFirst('first connected', () => true), empty)
      assert.deepEqual(await onOther('second connected', () => true), empty)
      const reminderWrite = (previous, value) => ({
        kind: 'reminders',
        id: reminder.id,
        previous,
        value,
      })
      await first.write([change('tasks', task), reminderWrite(null, reminder)])
      await first.write([change('notes', note)], 0)
      const synced = await onOther(
        'initial records',
        (d) => d.tasks.length && d.notes.length && d.reminders.length,
      )
      assert.deepEqual(synced, { ...empty, tasks: [task], notes: [note], reminders: [reminder] })
      const entry = rows[5][1],
        block = rows[6][1]
      await first.write([change('journal', entry)], 0)
      await first.write([change('blocks', block)])
      await onOther('planned day', (d) => d.journal[0]?.body === entry.body && d.blocks.length)
      await assert.rejects(
        other.write([change('journal', { ...entry, updated: 2 })], 0),
        NoteConflict,
      )
      await other.write([{ kind: 'journal', id: entry.id, value: null }], entry.updated)
      await other.write([{ kind: 'blocks', id: block.id, value: null }])
      await onFirst('removed day', (d) => !d.journal.length && !d.blocks.length)
      const link = rows[3][1]
      await first.write([change('bookmarks', link)])
      assert.deepEqual((await onOther('saved link', (d) => d.bookmarks.length)).bookmarks, [link])
      await other.write([change('bookmarks', { ...link, title: 'New title' })])
      await onFirst('renamed link', (d) => d.bookmarks[0]?.title === 'New title')
      await first.write([{ kind: 'bookmarks', id: link.id, value: null }])
      await onOther('removed link', (d) => !d.bookmarks.length)
      const checklist = [{ id: 'review', text: 'Review slides', done: true }]
      const label = rows[4][1]
      await first.write([change('labels', label)])
      await onOther('new label', (d) => d.labels[0]?.title === label.title)
      await other.write([change('labels', { ...label, title: 'Design' })])
      await onFirst('renamed label', (d) => d.labels[0]?.title === 'Design')
      const moved = {
        ...task,
        lane: 'In Progress',
        priority: 'Low',
        checklist,
        labelIds: [label.id],
      }
      const snoozed = { ...reminder, time: reminder.time + 600000 }
      await other.write([change('tasks', moved), reminderWrite(reminder, snoozed)])
      const back = await onFirst(
        'move and snooze',
        (d) => d.tasks[0]?.lane === moved.lane && d.reminders[0]?.time === snoozed.time,
      )
      assert.deepEqual(back.tasks, [moved])
      await first.write([{ kind: 'labels', id: label.id, value: null }])
      await onOther('removed label', (d) => !d.labels.length)
      assert.deepEqual(back.reminders, [snoozed])
      await assert.rejects(
        first.write([
          change('tasks', task),
          reminderWrite(reminder, { ...reminder, title: 'Stale' }),
        ]),
        ReminderConflict,
      )
      assert.equal(
        (await getDoc(doc(a, 'users/alice/boards/main/tasks/example'))).data().lane,
        moved.lane,
      )
      const dismissed = { ...snoozed, dismissed: true }
      await first.write([reminderWrite(snoozed, dismissed)])
      await onOther('dismissal', (d) => d.reminders[0]?.dismissed)
      await assert.rejects(other.write([reminderWrite(snoozed, reminder)]), ReminderConflict)
      await assert.rejects(other.write([reminderWrite(snoozed, null)]), ReminderConflict)
      assert.deepEqual((await getDoc(doc(a, 'users/alice/reminders/example'))).data(), dismissed)
      await first.write([change('notes', { ...note, body: 'New content', updated: 4 })], 2)
      await onOther('note edit', (d) => d.notes[0]?.body === 'New content')
      await assert.rejects(
        other.write([change('notes', { ...note, body: 'Stale', updated: 5 })], 2),
        NoteConflict,
      )
      assert.equal((await getDoc(doc(a, 'users/alice/notes/example'))).data().body, 'New content')
      await other.write([
        ...['tasks', 'notes'].map((kind) => ({ kind, id: 'example', value: null })),
        reminderWrite(dismissed, null),
      ])
      await assert.rejects(first.write([reminderWrite(dismissed, reminder)]), ReminderConflict)
      await onFirst('deletions', (d) => Object.values(d).every((rows) => !rows.length))
      for (const [path, value] of rows) {
        const bobDoc = await getDoc(doc(b, 'users/bob/' + path, value.id))
        assert.deepEqual(
          bobDoc.data(),
          path === 'journal'
            ? { ...value, body: 'Edited', updated: 2 }
            : { ...value, title: 'Bob only' },
        )
      }
    },
  )
})
