import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bell,
  Check,
  Columns3,
  Plus,
  StickyNote,
  Timer as Stopwatch,
  UserRound,
  X,
} from 'lucide-react'
import { Board } from './Board'
import { Timer } from './Timer'
import { applyChanges, defaults, empty, makeTask, move, type Data, type Task } from './model'
import type { Account } from './workspace'
import './tour.css'

export function useQuickTour(account: Account, data: Data | undefined, blocked: boolean) {
  const [step, go] = useState<number>()
  const checked = useRef(false)
  const key = 'tomatidy.tour.v1.' + account.id
  useLayoutEffect(() => {
    if (checked.current || !data || blocked) return
    checked.current = true
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, 'seen')
      if (
        account.firstSignIn !== false &&
        !data.tasks.length &&
        !data.notes.length &&
        !data.reminders.length &&
        !data.bookmarks.length &&
        !data.journal.length &&
        !data.blocks.length &&
        !data.labels.length
      )
        go(0)
    } catch {
      // If preferences are unavailable the tour can still be opened in Settings.
    }
  }, [account.firstSignIn, data, key, blocked])
  return { step, go, close: () => go(undefined) }
}

const steps = [
  {
    target: '.clock-inner',
    icon: Stopwatch,
    title: 'Start a focus session',
    text: 'Press Start to try a 25-minute focus session. Your own timer stays separate.',
  },
  {
    target: '.tour-columns',
    icon: Columns3,
    title: 'See what’s in progress',
    text: 'Drag a sample card from To Do to In Progress, or use the six dots to move it.',
  },
  {
    target: '.lane.current header button',
    icon: Plus,
    title: 'Add a task',
    text: 'Try the + in To Do to add a practice task. On your board, open a card to set a due date or priority.',
  },
  {
    target: 'nav a[href="#notes"]',
    icon: StickyNote,
    title: 'Keep ideas with your tasks',
    text: 'Jot down an idea in Notes. Link it to a task or pin it so you can find it quickly.',
  },
  {
    target: 'nav a[href="#reminders"]',
    icon: Bell,
    title: 'Catch missed reminders',
    text: 'Set a reminder for a task or on its own. If you’re away when it’s due, find it under Missed when you return.',
  },
  {
    target: '.account .avatar',
    icon: UserRound,
    title: 'Make it yours',
    text: 'Open Settings from your profile to change the theme, focus intervals, and sounds. You can replay this tour here, too.',
  },
]

function practiceBoard(): Data {
  return {
    ...empty,
    tasks: [
      { ...makeTask([], 'To Do', 'Charge camera batteries'), priority: 'High' },
      { ...makeTask([], 'In Progress', 'Map the photo walk'), priority: 'Medium' },
      { ...makeTask([], 'Done', 'Choose a meeting place'), priority: 'Low' },
    ],
  }
}

type Props = {
  step: number
  go: (step: number) => void
  close: () => void
  create: () => void
  hasTasks: boolean
}

export function QuickTour({ step, go, close, create, hasTasks }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const [sample, setSample] = useState(practiceBoard)
  const item = steps[step - 1]
  const done = step > steps.length
  const above = step === 2 || step === 3
  function update(rows: Task[]) {
    setSample((data) =>
      applyChanges(
        data,
        rows.map((value) => ({ kind: 'tasks', id: value.id, value })),
      ),
    )
  }

  useLayoutEffect(() => {
    const modal = dialog.current!
    const y = window.scrollY
    modal.showModal()
    window.scrollTo(0, 0)
    return () => {
      modal.close()
      window.scrollTo(0, y)
    }
  }, [])
  useLayoutEffect(() => {
    const modal = dialog.current!
    const tip = card.current!
    modal.scrollTop = 0
    tip.querySelector<HTMLButtonElement>('button.primary')?.focus({ preventScroll: true })
    if (!item) {
      tip.removeAttribute('style')
      return
    }
    const frame = ring.current!
    const anchor = step <= 3 ? modal : document
    function place() {
      const target =
        (step === 3 && modal.querySelector('.quick')) || anchor.querySelector(item.target)
      if (!target) return
      const rect = target.getBoundingClientRect()
      const top = rect.top + (step <= 3 ? modal.scrollTop : 0)
      const pad = Math.min(6, rect.left - 3, modal.clientWidth - rect.right - 3)
      const center = rect.left + rect.width / 2
      const left = Math.max(
        12,
        Math.min(center - tip.offsetWidth / 2, modal.clientWidth - tip.offsetWidth - 12),
      )
      const y = above ? top - tip.offsetHeight - pad - 18 : top + rect.height + pad + 18
      Object.assign(frame.style, {
        left: rect.left - pad + 'px',
        top: top - pad + 'px',
        width: rect.width + 2 * pad + 'px',
        height: rect.height + 2 * pad + 'px',
      })
      tip.style.left = left + 'px'
      tip.style.top = Math.max(10, y) + 'px'
      tip.style.setProperty(
        '--arrow',
        Math.max(20, Math.min(tip.offsetWidth - 20, center - left)) + 'px',
      )
    }
    place()
    const size = new ResizeObserver(place)
    size.observe(modal)
    size.observe(tip)
    size.observe(document.querySelector('.top')!)
    const target = anchor.querySelector(item.target)
    if (target) size.observe(target)
    const changes = new MutationObserver(place)
    if (step === 3) changes.observe(modal, { childList: true, subtree: true })
    return () => {
      size.disconnect()
      changes.disconnect()
    }
  }, [step, item, above])

  return (
    <dialog
      className="quick-tour"
      ref={dialog}
      data-step={step}
      aria-labelledby="tour-heading"
      onCancel={(e) => {
        if (e.target !== dialog.current) return
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement ||
          (e.target as HTMLElement).closest('dialog') !== dialog.current
        )
          return
        if (e.key === 'ArrowLeft' && step > 0) go(step - 1)
        if (e.key === 'ArrowRight' && !done) go(step + 1)
      }}
    >
      {step >= 1 && step <= 3 && (
        <div className="tour-stage">
          <div className="tour-example">
            <div inert={step !== 1}>
              <Timer compact={step !== 1} prefs={{ ...defaults, timerSound: false }} />
            </div>
            <div inert={step === 1}>
              <Board
                key={step === 3 ? 'add' : 'move'}
                practice={step === 3 ? 'add' : 'move'}
                data={step === 3 ? empty : sample}
                now={Date.now()}
                change={(task) => (step === 3 ? go(4) : update([task]))}
                move={(task, lane, before) => update(move(sample.tasks, task, lane, before))}
              />
            </div>
          </div>
        </div>
      )}
      {item && <div className="tour-ring" ref={ring} aria-hidden="true" />}
      <div
        ref={card}
        className={item ? 'tour-card tour-tip' + (above ? ' above' : '') : 'tour-card tour-welcome'}
      >
        {item ? (
          <>
            <div className="line">
              <span className="tour-icon">
                <item.icon size={18} aria-hidden="true" />
              </span>
              <span className="tour-count">
                Step {step} of {steps.length}
              </span>
              <button className="bare" onClick={close}>
                Skip tour
              </button>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <h2 id="tour-heading">{item.title}</h2>
              {step === 2 ? (
                <p>
                  <span className="tour-drag">{item.text}</span>
                  <span className="tour-tap">
                    Tap the arrows on a sample card to choose its column and position. Try In
                    Progress.
                  </span>
                </p>
              ) : (
                <p>{item.text}</p>
              )}
            </div>
            <div className="tour-actions">
              <div className="tour-dots" aria-hidden="true">
                {steps.map((s, i) => (
                  <i
                    key={s.title}
                    className={i + 1 === step ? 'current' : i < step ? 'past' : ''}
                  />
                ))}
              </div>
              <button className="bare" onClick={() => go(step - 1)}>
                Back
              </button>
              <button className="primary" onClick={() => go(step + 1)}>
                {step === steps.length ? (
                  <>
                    Finish <Check size={17} />
                  </>
                ) : (
                  <>
                    Next <ArrowRight size={17} />
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <button className="icon tour-close" aria-label="Close quick tour" onClick={close}>
              <X />
            </button>
            <img src={import.meta.env.BASE_URL + 'focus.svg'} alt="" width="214" height="166" />
            <h2 id="tour-heading">{done ? 'You’re ready to go!' : 'Welcome to TomaTidy'}</h2>
            <p>
              {done
                ? 'What’s one thing you’d like to get done today? Add it to your board and start there.'
                : 'In 30 seconds, learn to plan your day and start your first focus session.'}
            </p>
            <div className={'tour-actions' + (done ? ' complete' : '')}>
              <button className="bare" onClick={close}>
                {done ? 'Explore workspace' : 'Skip for now'}
              </button>
              {done ? (
                <button className="primary" onClick={create}>
                  <Plus size={18} />
                  {hasTasks ? 'Create a task' : 'Create your first task'}
                </button>
              ) : (
                <button className="primary" onClick={() => go(1)}>
                  Start tour <ArrowRight size={17} />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
