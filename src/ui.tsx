import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Coffee, CupSoda, Heart, X } from 'lucide-react'
import { type Task } from './model'

export function Logo() {
  return (
    <a className="logo" href="#board" aria-label="TomaTidy home">
      {['light', 'dark', 'icon'].map((name) => (
        <img
          key={name}
          className={'logo-' + name}
          src={import.meta.env.BASE_URL + 'TomaTidy-' + name + '.svg'}
          alt="TomaTidy"
        />
      ))}
    </a>
  )
}
export function LocalClock({ now }: { now: number }) {
  const date = new Date(now)
  const minutes = date.getMinutes()
  const hours = (date.getHours() % 12) + minutes / 60
  return (
    <time className="local-clock" dateTime={date.toISOString()} aria-live="off">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="14" strokeWidth="1.6" />
        <path d="M16 4v1M28 16h-1M16 28v-1M4 16h1" strokeWidth="1.6" />
        <path d="M16 16V10" transform={`rotate(${hours * 30} 16 16)`} strokeWidth="2.4" />
        <path d="M16 16V7" transform={`rotate(${minutes * 6} 16 16)`} strokeWidth="1.8" />
        <circle cx="16" cy="16" r="1.8" fill="currentColor" stroke="none" />
      </svg>
      <strong>{date.toLocaleTimeString(undefined, { timeStyle: 'short' })}</strong>
      <span>{date.toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
    </time>
  )
}

export function Footer() {
  const [choosing, setChoosing] = useState(false)
  const close = () => setChoosing(false)
  return (
    <footer className="site-footer">
      <span className="copyright">
        <img src={import.meta.env.BASE_URL + 'TomaTidy-icon.svg'} alt="" width="24" height="24" />©{' '}
        {new Date().getFullYear()} TomaTidy
      </span>
      <span className="creator">
        by{' '}
        <a href="https://github.com/Apoorv404" target="_blank" rel="noopener noreferrer">
          Apoorv
        </a>
      </span>
      <button
        type="button"
        className="support-button"
        aria-haspopup="dialog"
        onClick={() => setChoosing(true)}
      >
        <Heart size={17} aria-hidden="true" />
        Support TomaTidy
      </button>
      {choosing && (
        <Dialog title="Support TomaTidy" className="support-chooser" close={close}>
          <p className="muted">Choose a platform to open in a new tab.</p>
          <a
            className="coffee"
            href="https://buymeacoffee.com/apoorvjadhav"
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
          >
            <CupSoda size={20} aria-hidden="true" />
            Buy Me a Coffee
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a
            className="chai"
            href="https://www.buymeachai.in/apoorv"
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
          >
            <Coffee size={20} aria-hidden="true" />
            Buy Me a Chai
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </Dialog>
      )}
      <div className="policy-links">
        <a href="./terms.html" target="_blank" rel="noopener noreferrer">
          Terms of Service
        </a>
        <span aria-hidden="true">·</span>
        <a href="./privacy.html" target="_blank" rel="noopener noreferrer">
          Privacy Policy
        </a>
      </div>
    </footer>
  )
}

export function useDraftStatus(changed: boolean, report?: (dirty: boolean) => void) {
  // Register the warning before a refresh immediately following the first edit.
  useLayoutEffect(() => {
    if (!changed || !report) return
    report(true)
    return () => report(false)
  }, [changed, report])
}

export function Dialog({
  title,
  close,
  children,
  className,
  busy,
}: {
  title: string
  close: () => void
  children: ReactNode
  className?: string
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Close before React removes the dialog so the browser can restore focus to its opener.
  useLayoutEffect(() => {
    const modal = ref.current!
    modal.showModal()
    modal.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (!busy && e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="line">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function TaskOptions({
  tasks,
  selected,
  includeArchived,
}: {
  tasks: Task[]
  selected?: string
  includeArchived?: boolean
}) {
  return (
    <>
      {tasks
        .filter((t) => includeArchived || !t.archived || t.id === selected)
        .map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
            {t.archived ? ' (archived)' : ''}
          </option>
        ))}
    </>
  )
}
let context: AudioContext | undefined
export function enableAudio() {
  try {
    context ??= new AudioContext()
    void context.resume().catch(() => {})
  } catch {
    /* Audio is optional. */
  }
}
export function chime() {
  if (!context || context.state !== 'running') return
  for (const [i, hz] of [659, 880].entries()) {
    const at = context.currentTime + i * 0.19
    const tone = context.createOscillator(),
      gain = context.createGain()
    tone.frequency.value = hz
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.09, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.65)
    tone.connect(gain).connect(context.destination)
    tone.start(at)
    tone.stop(at + 0.7)
  }
}
