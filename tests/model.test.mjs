import test from 'node:test'
import assert from 'node:assert/strict'
import { BoardChanged, checkBoard, matchesCard } from '../src/history.ts'
import {
  initial,
  start,
  tick,
  pause,
  nextBreak,
  defaults,
  checklistProgress,
  bookmarkUrl,
  makeTask,
  column,
  move,
  applyChanges,
  empty,
  day,
  tomorrow9,
  group,
  noteTitle,
} from '../src/model.ts'

test('bookmark URLs default to HTTPS and preserve paths, queries and fragments', () => {
  assert.equal(
    bookmarkUrl(' Example.ORG/one two?x=1#part ')?.href,
    'https://example.org/one%20two?x=1#part',
  )
  assert.equal(bookmarkUrl('http://localhost:8080')?.href, 'http://localhost:8080/')
  for (const bad of [
    '',
    'not a link',
    'javascript:alert(1)',
    'data:text/plain,example.org',
    'ftp://example.org',
    '//example.org',
    'https://user:pass@example.org',
    'https://',
    'example.org/' + 'x'.repeat(4096),
  ]) {
    assert.equal(bookmarkUrl(bad), undefined)
  }
})

test('history restores only unchanged archived cards, including checklist order and progress', () => {
  const first = { id: 'one', text: 'Outline', done: true }
  const second = { id: 'two', text: 'Review', done: false }
  const saved = { ...makeTask([], 'In Progress', 'Draft'), checklist: [first, second] }
  const archived = { ...saved, archived: true }
  const reorderedFields = { done: true, text: 'Outline', id: 'one' }
  checkBoard('restore', [saved], [{ ...archived, checklist: [reorderedFields, second] }])
  assert.equal(matchesCard(saved, saved, true), false)
  assert.equal(matchesCard(saved, undefined, true), false)
  for (const checklist of [[second, first], [first, { ...second, done: true }], [first]]) {
    const edited = { ...archived, checklist }
    assert.equal(matchesCard(saved, edited, true), false)
    assert.throws(() => checkBoard('restore', [saved], [edited]), BoardChanged)
  }
})

test('focus survives refresh, ignores paused minutes, finishes only once, and offers a long break after four', () => {
  let t = initial
  for (let i = 1; i <= 4; i++) {
    t = start(t, 'work', defaults, 0)
    assert.equal(t.end, 1500000)
    t = pause(t, 60000)
    t = start(JSON.parse(JSON.stringify(t)), 'work', { ...defaults, work: 3 }, 120000)
    assert.equal(t.end, 1560000)
    assert.equal(tick(t, t.end - 1).state, 'running')
    t = tick(t, t.end)
    assert.equal(tick(t, 9999999).cycles, i)
    assert.equal(nextBreak(t), i === 4 ? 'long' : 'short')
    t = tick(start(t, nextBreak(t), defaults, 0), 9999999)
    assert.equal(t.cycles, i)
  }
})
test('changing the goal while paused takes effect when the next cycle starts', () => {
  const one = { ...defaults, cycleLength: 1 }
  let t = pause(start(initial, 'work', one, 0), 100)
  assert.equal(t.cycles, 0)
  t = tick(start(t, 'work', defaults, 200), 2000000)
  assert.equal(t.cycles, 1)
  assert.equal(nextBreak(t), 'long')
  // Focus again without taking the suggested long break.
  t = start(t, 'work', defaults, 0)
  assert.equal(t.cycles, 0)
  assert.equal(t.cycleLength, 4)
  assert.equal(nextBreak(tick(t, t.end)), 'short')
})
test('moving a task to Done and reopening it preserve partial checklist progress', () => {
  const checklist = [
    { id: 'first', text: 'Draft', done: true },
    { id: 'second', text: 'Send', done: false },
  ]
  const task = { ...makeTask([], 'To Do', 'Report'), checklist }
  const [done] = move([task], task, 'Done')
  const [reopened] = move([done], done, 'In Progress')
  assert.deepEqual(reopened.checklist, checklist)
  assert.deepEqual(checklistProgress(reopened.checklist), {
    completed: 1,
    label: '1 of 2 completed',
  })
})
test('dragging and reordering preserve priority, status and ordering even after repeated midpoint insertion', () => {
  let data = empty
  function put(tasks) {
    data = applyChanges(
      data,
      tasks.map((value) => ({ kind: 'tasks', id: value.id, value })),
    )
  }
  const a = { ...makeTask([], 'To Do', 'A'), priority: 'High' }
  put([a])
  const b = makeTask(data.tasks, 'To Do', 'B')
  put([b])
  put(move(data.tasks, a, 'Done', undefined, 200))
  assert.equal(column(data.tasks, 'Done')[0].completed, 200)
  put(move(data.tasks, column(data.tasks, 'Done')[0], 'To Do', b.id))
  for (let i = 0; i < 90; i++)
    put(move(data.tasks, makeTask([], 'To Do', String(i)), 'To Do', b.id))
  const list = column(data.tasks, 'To Do')
  assert.equal(list[0].completed, 0)
  assert.equal(list[0].priority, 'High')
  assert.deepEqual(
    list.map((t) => t.title),
    ['A', ...Array.from({ length: 90 }, (_, i) => String(i)), 'B'],
  )
})
test('reminders use local days and distinguish missed, dismissed and future items', () => {
  const now = +new Date(2026, 11, 31, 15)
  assert.equal(day(tomorrow9(now)), '2027-01-01')
  assert.equal(group({ time: now }, now), 'Missed')
  assert.equal(group({ time: now + 1 }, now), 'Today')
  assert.equal(group({ time: tomorrow9(now) }, now), 'Upcoming')
  assert.equal(group({ dismissed: true, time: now - 1 }, now), 'Dismissed')
  assert.equal(noteTitle({ title: '', body: '  \n\n first line\n second' }), 'first line')
})
