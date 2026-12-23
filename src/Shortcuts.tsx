import { useEffect, useState } from 'react'
import { Keyboard } from 'lucide-react'
import { Dialog } from './ui'
import './shortcuts.css'

const preference = 'tomatidy.shortcuts'
function readPreference() {
  try {
    return localStorage.getItem(preference) !== 'off'
  } catch {
    return true
  }
}

const groups = [
  [
    'Workspace',
    [
      ['New item in the current tab', 'N'],
      ['Search tasks, notes or bookmarks', '/'],
      ['Start, pause or resume the timer', 'Space'],
      ['Open settings', ','],
      ['Show keyboard shortcuts', '?'],
    ],
  ],
  [
    'Board',
    [
      ['Open filters', 'F'],
      ['Toggle Due today', 'D'],
      ['Open board history', 'H'],
    ],
  ],
  [
    'Planner & Journal',
    [
      ['Previous or next day', '←', '→'],
      ['Go to today', 'D'],
      ['Write in the journal', 'J'],
    ],
  ],
] as const

// Use the live controls so shortcuts follow the same validation and draft
// protections as a click. Only the current tab's controls can be activated.
function handleKey(event: KeyboardEvent) {
  const space = event.key === ' '
  if (
    event.defaultPrevented ||
    (event.repeat && !space) ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    (event.shiftKey && event.key !== '?') ||
    document.querySelector('dialog[open], .board .ghost')
  )
    return

  const target = event.target
  if (target instanceof HTMLElement) {
    // Space already activates focused buttons and disclosure controls.
    if (space && target.closest('button, summary, [role="button"]')) return
    if (target.isContentEditable || target.closest('select, [role="textbox"], [role="combobox"]'))
      return
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      // Let Escape clear native search fields and cancel quick-add first.
      if (
        event.key === 'Escape' &&
        !target.closest('.quick') &&
        !(target.type === 'search' && target.value)
      )
        target.blur()
      return
    }
  }

  if (event.key.length !== 1 && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  const key = space ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key
  const controls = document.querySelectorAll<HTMLElement>(
    `[aria-keyshortcuts="${CSS.escape(key)}"]`,
  )
  const control = Array.from(controls).find(
    (el) =>
      !el.closest('[inert]') && !el.matches(':disabled, [readonly]') && el.getClientRects().length,
  )
  if (!control) return
  event.preventDefault()
  // Holding Space should neither scroll the page nor keep toggling the timer.
  if (event.repeat) return
  if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) {
    control.focus({ preventScroll: true })
    control.scrollIntoView({ block: 'center' })
  } else {
    if (control instanceof HTMLAnchorElement) control.focus({ preventScroll: true })
    control.click()
  }
}

export function Shortcuts({ pages }: { pages: readonly string[] }) {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(readPreference)
  const [temporary, setTemporary] = useState(false)
  useEffect(() => {
    if (!enabled) return
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [enabled])

  function change(value: boolean) {
    setEnabled(value)
    try {
      localStorage.setItem(preference, value ? 'on' : 'off')
      setTemporary(false)
    } catch {
      setTemporary(true)
    }
  }
  return (
    <>
      <button
        type="button"
        className="icon shortcut-help"
        aria-label="Keyboard shortcuts"
        aria-keyshortcuts={enabled ? '?' : undefined}
        aria-haspopup="dialog"
        title={enabled ? 'Keyboard shortcuts (?)' : 'Keyboard shortcuts'}
        onClick={() => setOpen(true)}
      >
        <Keyboard aria-hidden="true" />
      </button>
      {open && (
        <Dialog title="Keyboard shortcuts" className="shortcuts" close={() => setOpen(false)}>
          <label className="check">
            <input type="checkbox" checked={enabled} onChange={(e) => change(e.target.checked)} />
            Enable shortcuts on this device
          </label>
          {temporary && <small role="status">This setting will last until you reload.</small>}
          <section>
            <h3>Switch tabs</h3>
            <div className="shortcut-tabs">
              {pages.map((page, index) => (
                <span key={page}>
                  <kbd>{index + 1}</kbd>
                  {page}
                </span>
              ))}
            </div>
          </section>
          <div className="shortcut-groups">
            {groups.map(([title, rows]) => (
              <section key={title}>
                <h3>{title}</h3>
                {rows.map(([label, ...keys]) => (
                  <div className="shortcut-row" key={label}>
                    <span className="grow">{label}</span>
                    {keys.map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>
          <p className="muted">
            Shortcuts pause while typing or using a dialog. Press <kbd>Esc</kbd> to leave a text
            field or close this guide.
          </p>
        </Dialog>
      )}
    </>
  )
}
