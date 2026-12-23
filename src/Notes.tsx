import { useEffect, useRef, useState } from 'react'
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { noteTitle, uid, type Data, type Note, type Task } from './model'
import { NoteConflict, type Workspace } from './workspace'
import { TaskOptions } from './ui'

export interface NoteRequest {
  id?: string
  taskId?: string
}
type Props = {
  data: Data
  store: Workspace
  request?: NoteRequest
  open: (t: Task) => void
  dirty: (flag: boolean) => void
  notify: (text: string, undo?: () => void) => void
}
type Draft = { note: Note; base: number; state: 'typing' | 'saving' | 'failed' | 'conflict' }
export function Notes({ data, store, request, open, dirty, notify }: Props) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('')
  const [selected, setSelected] = useState(''),
    [editing, setEditing] = useState(false)
  const [archived, setArchived] = useState(false)
  const [fresh, setFresh] = useState<Note>()
  const [draft, setDraft] = useState<Draft>()
  const saving = useRef(false)
  const title = useRef<HTMLInputElement>(null)
  const handled = useRef<NoteRequest>(undefined)
  const rows = data.notes
    .filter(
      (n) =>
        n.archived === archived &&
        (!filter || n.taskId === filter) &&
        (n.title + ' ' + n.body).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.updated - a.updated)
  const note = draft?.note ?? fresh ?? rows.find((n) => n.id === selected) ?? rows[0]
  const linked = data.tasks.find((t) => t.id === note?.taskId)
  const canLeave = () => {
    if (!draft) return true
    notify('Save or resolve this note before switching notes.')
    return false
  }
  function create(taskId = '') {
    const n = { id: uid(), title: '', body: '', pinned: false, taskId, archived: false, updated: 0 }
    setQuery('')
    setFilter('')
    setArchived(false)
    setSelected(n.id)
    setFresh(n)
    setEditing(true)
    requestAnimationFrame(() => title.current?.focus())
  }
  useEffect(() => {
    if (!request || request === handled.current) return
    if (draft) return
    handled.current = request
    if (!request.id) {
      create(request.taskId)
      return
    }
    const match = data.notes.find((n) => n.id === request.id)
    if (match) {
      setFresh(undefined)
      setArchived(match.archived)
      setSelected(match.id)
      setEditing(true)
      setQuery('')
      setFilter('')
    }
  }, [request, data.notes, draft])
  function edit(changes: Partial<Note>) {
    if (!note) return
    const next = { ...note, ...changes }
    setSelected(note.id)
    setDraft({
      note: next,
      base: draft?.base ?? note.updated,
      state: draft?.state === 'conflict' ? 'conflict' : 'typing',
    })
    dirty(true)
  }
  function removeDraft() {
    setDraft(undefined)
    setFresh(undefined)
    dirty(false)
  }
  async function save(d: Draft) {
    if (saving.current) return
    saving.current = true
    const value = { ...d.note, updated: Math.max(Date.now(), d.base + 1) }
    setDraft({ ...d, state: 'saving' })
    try {
      await store.write([{ kind: 'notes', id: value.id, value }], d.base)
      setFresh(undefined)
      setDraft((current) => {
        if (!current || current.note === d.note) return undefined
        return { ...current, state: 'typing', base: value.updated }
      })
    } catch (err) {
      setDraft(
        (current) =>
          current && { ...current, state: err instanceof NoteConflict ? 'conflict' : 'failed' },
      )
    } finally {
      saving.current = false
    }
  }
  useEffect(() => {
    dirty(!!draft)
    if (!draft || draft.state !== 'typing' || saving.current) return
    const id = setTimeout(() => void save(draft), 450)
    return () => clearTimeout(id)
  }, [draft, dirty])
  async function setArchive(value: Note, flag: boolean) {
    const updated = { ...value, archived: flag, updated: Math.max(Date.now(), value.updated + 1) }
    try {
      await store.write([{ kind: 'notes', id: value.id, value: updated }], value.updated)
      if (flag) notify('Note archived', () => void setArchive(updated, false))
      else notify('Note restored')
    } catch {
      notify('Note changed or unavailable. Try again.')
    }
  }
  function list(pinned: boolean) {
    const section = rows.filter((n) => n.pinned === pinned)
    if (!section.length) return null
    return (
      <>
        <h3>{pinned ? 'Pinned' : archived ? 'Archived' : 'All notes'}</h3>
        {section.map((n) => (
          <button
            key={n.id}
            className="note-row"
            aria-pressed={note?.id === n.id}
            onClick={() => {
              if (n.id !== note?.id && !canLeave()) return
              setFresh(undefined)
              setSelected(n.id)
              setEditing(true)
            }}
          >
            <strong>{noteTitle(n)}</strong>
            <span>{n.body.trim().split('\n')[0] || 'Empty note'}</span>
          </button>
        ))}
      </>
    )
  }
  return (
    <div className={'panel notes ' + (editing ? 'editing' : '')}>
      <aside>
        <div className="line">
          <h1>Notes</h1>
          <button
            className="primary"
            aria-keyshortcuts="N"
            onClick={() => {
              if (canLeave()) create()
            }}
          >
            <Plus size={16} /> New note
          </button>
        </div>
        <div className="tools">
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search notes"
              aria-label="Search notes"
              aria-keyshortcuts="/"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (!draft) setFresh(undefined)
              }}
            />
          </label>
          <button
            className="icon"
            aria-label="Note archive"
            title="Note archive"
            aria-pressed={archived}
            onClick={() => {
              if (canLeave()) {
                setFresh(undefined)
                setArchived(!archived)
                setFilter('')
                setQuery('')
              }
            }}
          >
            <Archive />
          </button>
        </div>
        {data.notes.some((n) => n.taskId) || filter ? (
          <select
            aria-label="Filter by task"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value)
              if (!draft) setFresh(undefined)
            }}
          >
            <option value="">All tasks</option>
            <TaskOptions tasks={data.tasks} selected={filter} />
          </select>
        ) : null}
        {list(true)}
        {list(false)}
        {!rows.length && (
          <p className="muted">
            {archived
              ? 'No archived notes'
              : filter || query
                ? 'No matching notes'
                : 'Your notes will appear here.'}
          </p>
        )}
      </aside>
      {note ? (
        <div className="editor">
          <div className="line">
            <button
              className="icon mobile"
              aria-label="Back to notes"
              onClick={() => {
                if (canLeave()) setEditing(false)
              }}
            >
              <ArrowLeft />
            </button>
            <span className="save-state" role="status">
              {draft ? (
                draft.state === 'failed' ? (
                  'Not saved'
                ) : draft.state === 'conflict' ? (
                  'Changed elsewhere'
                ) : (
                  'Saving…'
                )
              ) : fresh ? (
                'New note'
              ) : (
                <>
                  <Check size={16} /> Saved
                </>
              )}
            </span>
            <button
              className="icon"
              aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
              title={note.pinned ? 'Unpin note' : 'Pin note'}
              onClick={() => edit({ pinned: !note.pinned })}
            >
              {note.pinned ? <PinOff /> : <Pin />}
            </button>
            <button
              disabled={!!draft || !!fresh}
              className="icon"
              aria-label={note.archived ? 'Restore note' : 'Archive note'}
              title={note.archived ? 'Restore note' : 'Archive note'}
              onClick={() => {
                void setArchive(note, !note.archived)
                setEditing(false)
              }}
            >
              {note.archived ? <ArrowUpRight /> : <Archive />}
            </button>
            {note.archived && (
              <button
                disabled={!!draft}
                className="icon red"
                aria-label="Delete note"
                onClick={async () => {
                  if (!confirm('Permanently delete this note?')) return
                  try {
                    await store.write([{ kind: 'notes', id: note.id, value: null }], note.updated)
                    setEditing(false)
                  } catch {
                    notify('Could not delete this note. Please retry.')
                  }
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
          {draft?.state === 'failed' && (
            <div className="notice">
              Your draft is still here. <button onClick={() => void save(draft)}>Retry</button>
            </div>
          )}
          {draft?.state === 'conflict' && (
            <div className="notice">
              This note changed on another device.
              <button
                onClick={() => {
                  const id = uid()
                  setSelected(id)
                  setQuery('')
                  setFilter('')
                  setArchived(false)
                  setDraft({
                    note: {
                      ...note,
                      id,
                      title: noteTitle(note).slice(0, 190) + ' (copy)',
                      archived: false,
                    },
                    state: 'typing',
                    base: 0,
                  })
                }}
              >
                Save a copy
              </button>
              <button
                onClick={() => {
                  if (confirm('Discard your draft and load the other version?')) removeDraft()
                }}
              >
                Discard draft
              </button>
            </div>
          )}
          <input
            ref={title}
            className="note-title"
            aria-label="Note title"
            placeholder="Untitled note"
            maxLength={200}
            value={note.title}
            onChange={(e) => edit({ title: e.target.value })}
          />
          {note.updated > 0 && <small>Edited {new Date(note.updated).toLocaleString()}</small>}
          <textarea
            aria-label="Note text"
            placeholder="Start writing…"
            maxLength={150000}
            value={note.body}
            onChange={(e) => edit({ body: e.target.value })}
          />
          <div className="tools">
            <select
              aria-label="Link note to task"
              value={note.taskId}
              onChange={(e) => edit({ taskId: e.target.value })}
            >
              <option value="">No linked task</option>
              <TaskOptions tasks={data.tasks} selected={note.taskId} />
            </select>
            {linked && (
              <button onClick={() => open(linked)}>
                Open task <ArrowUpRight size={16} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="empty editor">
          <h2>
            {query || filter ? 'No matching notes' : archived ? 'Archive' : 'Capture an idea'}
          </h2>
          {editing && (
            <button className="mobile" onClick={() => setEditing(false)}>
              Back to notes
            </button>
          )}
        </div>
      )}
    </div>
  )
}
