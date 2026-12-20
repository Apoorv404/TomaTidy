import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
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
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    modal.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="line">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function TaskOptions({ tasks, selected }: { tasks: Task[]; selected?: string }) {
  return (
    <>
      {tasks
        .filter((t) => !t.archived || t.id === selected)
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
