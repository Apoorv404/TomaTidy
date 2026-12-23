import { useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Bookmark as BookmarkIcon,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { bookmarkUrl, uid, type Bookmark, type Change } from './model'
import { Dialog } from './ui'

interface Props {
  bookmarks: Bookmark[]
  commit: (changes: Change[]) => Promise<boolean>
}

function BookmarkForm({
  bookmarks,
  original,
  save,
  cancel,
}: {
  bookmarks: Bookmark[]
  original?: Bookmark
  save: (bookmark: Bookmark) => void
  cancel?: () => void
}) {
  const [address, setAddress] = useState(original?.url ?? '')
  const [title, setTitle] = useState(original?.title ?? '')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const url = bookmarkUrl(address)
    if (!url) {
      setError('Enter a valid HTTP or HTTPS link without a username or password.')
      return
    }
    if (bookmarks.some((b) => b.id !== original?.id && b.url === url.href)) {
      setError('This link is already in your bookmarks.')
      return
    }
    if (original) {
      const current = bookmarks.find((b) => b.id === original.id)
      if (current?.url !== original.url || current.title !== original.title) {
        setError('This bookmark changed elsewhere. Close the editor and review the latest version.')
        return
      }
    }
    save({
      id: original?.id ?? uid(),
      created: original?.created ?? Date.now(),
      url: url.href,
      title: title.trim(),
    })
    setAddress('')
    setTitle('')
    setError('')
  }

  return (
    <form className="bookmark-form" onSubmit={submit}>
      <label className="bookmark-address">
        <Link2 size={18} aria-hidden="true" />
        <input
          data-focus
          aria-label={original ? 'Link' : 'Add link'}
          aria-keyshortcuts={original ? undefined : 'N'}
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder={original ? 'Link' : 'Add link'}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value)
            setError('')
          }}
        />
      </label>
      <input
        aria-label="Bookmark title"
        placeholder="Title (optional)"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
      />
      {error && (
        <p role="alert" className="red">
          {error}
        </p>
      )}
      <div className="actions">
        {cancel && (
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        )}
        <button className="primary" disabled={!address.trim()}>
          {!original && <Plus size={17} aria-hidden="true" />}
          {original ? 'Save changes' : 'Save link'}
        </button>
      </div>
    </form>
  )
}

export function Bookmarks({ bookmarks, commit }: Props) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Bookmark>()
  const search = query.trim().toLowerCase()
  const results = bookmarks
    .filter((b) => (b.title + ' ' + b.url).toLowerCase().includes(search))
    .sort((a, b) => b.created - a.created)

  function save(value: Bookmark) {
    void commit([{ kind: 'bookmarks', id: value.id, value }])
    setEditing(undefined)
    setQuery('')
  }

  return (
    <section className="panel bookmarks">
      <div className="toolbar">
        <h1>Bookmarks</h1>
        {bookmarks.length > 0 && (
          <label className="search">
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label="Search bookmarks"
              aria-keyshortcuts="/"
              placeholder="Search bookmarks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
      </div>
      <BookmarkForm bookmarks={bookmarks} save={save} />
      {!results.length && (
        <div className="empty">
          <BookmarkIcon aria-hidden="true" />
          <p>
            {bookmarks.length
              ? 'No matching bookmarks.'
              : 'Paste a link above to save your first bookmark.'}
          </p>
          {bookmarks.length > 0 && (
            <button className="link" onClick={() => setQuery('')}>
              Clear search
            </button>
          )}
        </div>
      )}
      <div className="bookmark-list">
        {results.map((item) => {
          const url = bookmarkUrl(item.url)
          const name = item.title || url?.hostname || 'Invalid link'
          return (
            <article className="bookmark" key={item.id}>
              <a href={url?.href} target="_blank" rel="noopener noreferrer" title={item.url}>
                <span className="bookmark-initial" aria-hidden="true">
                  {url?.hostname
                    .replace(/^www\./, '')
                    .charAt(0)
                    .toUpperCase() || '?'}
                </span>
                <span className="grow">
                  <strong>{name}</strong>
                  <small>{item.url.replace(/^https:\/\//, '')}</small>
                </span>
                {url && <ArrowUpRight size={18} aria-hidden="true" />}
              </a>
              <button
                className="icon"
                title="Edit bookmark"
                aria-label={'Edit bookmark: ' + name}
                onClick={() => setEditing(item)}
              >
                <Pencil />
              </button>
              <button
                className="icon"
                title="Delete bookmark"
                aria-label={'Delete bookmark: ' + name}
                onClick={() => {
                  if (confirm('Delete the bookmark “' + name + '”?'))
                    void commit([{ kind: 'bookmarks', id: item.id, value: null }])
                }}
              >
                <Trash2 />
              </button>
            </article>
          )
        })}
      </div>
      {editing && (
        <Dialog title="Edit bookmark" close={() => setEditing(undefined)}>
          <BookmarkForm
            bookmarks={bookmarks}
            original={editing}
            save={save}
            cancel={() => setEditing(undefined)}
          />
        </Dialog>
      )}
    </section>
  )
}
