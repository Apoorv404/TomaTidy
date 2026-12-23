import { useEffect, useRef, useState, type RefObject } from 'react'
import { BookOpen, Check, ListPlus, Trash2 } from 'lucide-react'
import type { JournalEntry } from './model'
import { NoteConflict, type Workspace } from './workspace'

type Draft = {
  body: string
  base: number
  status: 'typing' | 'saving' | 'failed' | 'conflict'
}

type Props = {
  editor: RefObject<HTMLTextAreaElement | null>
  date: string
  entry?: JournalEntry
  store: Workspace
  dirty: (value: boolean) => void
  agenda: string
  unavailable: boolean
  switching: boolean
  cancelSwitch: () => void
}

// A transaction may resolve before the collection listener delivers its snapshot.
// Keep only the latest confirmed text and the revisions it superseded, scoped to
// this workspace even when the user switches days or leaves Planner.
type Receipt = { value: JournalEntry | null; superseded: Set<number> }
const receipts = new WeakMap<Workspace, Map<string, Receipt>>()

function rememberSave(store: Workspace, date: string, base: number, value: JournalEntry | null) {
  const days = receipts.get(store) ?? new Map<string, Receipt>()
  const superseded = days.get(date)?.superseded ?? new Set<number>()
  superseded.add(base)
  superseded.delete(value?.updated ?? 0)
  days.set(date, { value, superseded })
  receipts.set(store, days)
}

const limit = 150000
export function Journal({
  editor,
  date,
  entry: snapshot,
  store,
  dirty,
  agenda,
  unavailable,
  switching,
  cancelSwitch,
}: Props) {
  const [draft, setDraft] = useState<Draft>()
  const pending = useRef(false)
  const saved = receipts.get(store)?.get(date)
  const waiting = saved && saved.superseded.has(snapshot?.updated ?? 0)
  const entry = waiting ? saved.value : snapshot
  const body = draft?.body ?? entry?.body ?? ''
  const words = body.match(/\S+/g)?.length ?? 0

  function edit(text: string) {
    dirty(true)
    setDraft((current) => ({
      body: text,
      base: current?.base ?? entry?.updated ?? 0,
      status: current?.status === 'conflict' ? 'conflict' : 'typing',
    }))
  }

  async function save(change: Draft) {
    if (pending.current) return
    pending.current = true
    setDraft({ ...change, status: 'saving' })
    const value = change.body.trim()
      ? { id: date, body: change.body, updated: Math.max(Date.now(), change.base + 1) }
      : null
    try {
      await store.write([{ kind: 'journal', id: date, value }], change.base)
      rememberSave(store, date, change.base, value)
      setDraft((current) => {
        if (!current || current.body === change.body) return undefined
        return { ...current, base: value?.updated ?? 0, status: 'typing' }
      })
    } catch (error) {
      if (error instanceof NoteConflict) receipts.get(store)?.delete(date)
      cancelSwitch()
      setDraft(
        (current) =>
          current && { ...current, status: error instanceof NoteConflict ? 'conflict' : 'failed' },
      )
    } finally {
      pending.current = false
    }
  }

  useEffect(() => {
    const days = receipts.get(store)
    if (saved && !waiting && days?.get(date) === saved) days.delete(date)
    dirty(!!draft)
    if (draft?.status !== 'typing' || pending.current || unavailable) return
    const timer = setTimeout(() => void save(draft), switching ? 0 : 500)
    return () => clearTimeout(timer)
  }, [draft, switching, unavailable, dirty, saved, waiting, date, store])

  const conflict = draft?.status === 'conflict'
  const failed = draft?.status === 'failed'
  return (
    <section className="day-journal" aria-label="Journal">
      <div className="line">
        <h2>
          <BookOpen />
          Journal
        </h2>
        <small role="status">
          {draft ? (
            failed || conflict ? (
              'Unsaved'
            ) : (
              'Saving…'
            )
          ) : entry ? (
            <>
              <Check size={15} /> Saved
            </>
          ) : (
            'Autosaves'
          )}
        </small>
      </div>
      {conflict && (
        <div className="journal-warning" role="alert">
          <p>This entry changed elsewhere. Your draft is below.</p>
          <details>
            <summary>View saved entry</summary>
            <p>{entry?.body || 'Entry deleted'}</p>
          </details>
          <button onClick={() => setDraft(undefined)}>Use saved entry</button>
          <button
            onClick={() => {
              if (confirm('Replace the saved entry with your draft?'))
                void save({ ...draft, base: entry?.updated ?? 0 })
            }}
          >
            Keep my draft
          </button>
        </div>
      )}
      {failed && (
        <div className="journal-warning" role="alert">
          Couldn’t save this entry. <button onClick={() => void save(draft)}>Retry</button>
          <button
            onClick={() => {
              if (confirm('Discard this unsaved draft?')) setDraft(undefined)
            }}
          >
            Discard
          </button>
        </div>
      )}
      <textarea
        ref={editor}
        aria-label="Journal entry"
        aria-keyshortcuts="J"
        placeholder="What’s on your mind today?"
        value={body}
        readOnly={unavailable}
        maxLength={limit}
        onChange={(event) => edit(event.target.value)}
      />
      <div className="line journal-foot">
        <button
          className="link"
          disabled={unavailable || !agenda || body.length + agenda.length + 2 > limit}
          title="Copy the day’s agenda into this entry"
          onClick={() => {
            edit(body ? body + '\n\n' + agenda : agenda)
            requestAnimationFrame(() => {
              const area = editor.current
              if (area) {
                area.focus()
                area.setSelectionRange(area.value.length, area.value.length)
              }
            })
          }}
        >
          <ListPlus />
          Insert agenda
        </button>
        <small>
          {words} {words === 1 ? 'word' : 'words'}
        </small>
        {entry && (
          <button
            className="icon"
            aria-label="Delete journal entry"
            title="Delete journal entry"
            disabled={unavailable || !!draft}
            onClick={() => {
              if (confirm('Delete this journal entry? Your agenda will stay in place.')) {
                dirty(true)
                void save({ body: '', base: entry.updated, status: 'typing' })
              }
            }}
          >
            <Trash2 />
          </button>
        )}
      </div>
    </section>
  )
}
