import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  Check,
  Columns3,
  History,
  Keyboard,
  ListChecks,
  ListFilter,
  Plus,
  StickyNote,
  Timer as Stopwatch,
  UserRound,
  X,
} from 'lucide-react'
import { Board } from './Board'
import { TaskEditor } from './TaskEditor'
import { Timer } from './Timer'
import { applyChanges, day, defaults, empty, makeTask, move, type Data, type Task } from './model'
import { localHistory, type Account } from './workspace'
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
  return { step, page: step ? steps[step - 1]?.page : undefined, go, close: () => go(undefined) }
}

const steps = [
  {
    id: 'timer',
    page: 'Board',
    target: '.clock',
    icon: Stopwatch,
    title: 'Start a focus session',
    text: (
      <>
        Press <strong>Start</strong> to try a 25-minute session. Take short breaks between sessions
        and a long break after four.
      </>
    ),
  },
  {
    id: 'move',
    page: 'Board',
    target: '.tour-columns',
    icon: Columns3,
    title: 'See what’s in progress',
    text: 'Drag a sample card from To Do to In Progress, or use the six dots to move it.',
  },
  {
    id: 'add',
    page: 'Board',
    target: '.lane.current header button',
    icon: Plus,
    title: 'Add a task',
    text: (
      <>
        Choose <strong>+</strong> in To Do and enter a practice task. Press Enter or choose{' '}
        <strong>Add</strong> to see it on the next step.
      </>
    ),
  },
  {
    id: 'details',
    page: 'Board',
    target: '.tour-columns',
    icon: ListChecks,
    title: 'Break a task into steps',
    text: (
      <>
        Open a card to set a due date, priority and labels. Tick a checklist item and choose{' '}
        <strong>Save task</strong> to see your progress.
      </>
    ),
  },
  {
    id: 'filters',
    page: 'Board',
    target: '.toolbar .tools',
    icon: ListFilter,
    title: 'Find the right tasks',
    text: (
      <>
        Try <strong>Due today</strong> or search by keyword. Use <strong>Filters</strong> to combine
        labels, priority, dates, checklist progress and links to notes or reminders.
      </>
    ),
  },
  {
    id: 'history',
    page: 'Board',
    target: '.board-actions',
    icon: History,
    title: 'Save a board for later',
    text: (
      <>
        Try <strong>Clear board</strong> (eraser), then <strong>Save and clear</strong>. Even hidden
        cards are archived. Open <strong>History</strong> to restore unchanged cards.
      </>
    ),
  },
  {
    id: 'planner',
    page: 'Planner',
    target: 'nav a[href="#planner"]',
    icon: CalendarDays,
    title: 'Plan your day and reflect',
    text: (
      <>
        Pick a day to see due tasks and reminders. Use <strong>Add block</strong> to reserve time
        for a task. <strong>Insert agenda</strong> copies the plan into your autosaved journal.
      </>
    ),
  },
  {
    id: 'notes',
    page: 'Notes',
    target: 'nav a[href="#notes"]',
    icon: StickyNote,
    title: 'Keep ideas with your tasks',
    text: 'Notes save as you type. Pin a favourite or link it to a task. Search the text or filter by task, even after you archive the task.',
  },
  {
    id: 'reminders',
    page: 'Reminders',
    target: 'nav a[href="#reminders"]',
    icon: Bell,
    title: 'Catch missed reminders',
    text: (
      <>
        Set an alert on its own or link it to a task. Check <strong>Missed</strong> when you return,
        snooze an alert or reschedule it from <strong>Dismissed</strong>.
      </>
    ),
  },
  {
    id: 'bookmarks',
    page: 'Bookmarks',
    target: 'nav a[href="#bookmarks"]',
    icon: Bookmark,
    title: 'Keep useful links handy',
    text: (
      <>
        Paste a URL into <strong>Add link</strong>, optionally enter a title and choose{' '}
        <strong>Save link</strong>. Search by title or URL to find it again.
      </>
    ),
  },
  {
    id: 'shortcuts',
    page: 'Bookmarks',
    target: '.account .shortcut-help',
    icon: Keyboard,
    title: 'Use keyboard shortcuts',
    text: (
      <>
        After the tour, press <kbd>?</kbd> or use the keyboard icon beside the local clock to view
        or disable shortcuts. Try <kbd>1–5</kbd> to switch tabs, <kbd>N</kbd> to create and{' '}
        <kbd>Space</kbd> for the timer.
      </>
    ),
  },
  {
    id: 'settings',
    page: 'Bookmarks',
    target: '.account .avatar',
    icon: UserRound,
    title: 'Make it yours',
    text: (
      <>
        In <strong>Settings</strong>, choose a theme and custom accent colour. Adjust focus and
        break lengths, sessions per cycle and sounds. You can replay this tour here.
      </>
    ),
  },
] as const

function practiceBoard(): Data {
  return {
    ...empty,
    labels: [{ id: 'photo', title: 'Photography', color: '#357ddd' }],
    tasks: [
      practiceTask('Pack the camera bag'),
      { ...makeTask([], 'To Do', 'Charge camera batteries'), priority: 'High' },
      {
        ...makeTask([], 'In Progress', 'Map the photo walk'),
        priority: 'Medium',
        labelIds: ['photo'],
      },
      { ...makeTask([], 'Done', 'Choose a meeting place'), priority: 'Low' },
    ],
  }
}

function practiceTask(title: string): Task {
  return {
    ...makeTask([], 'To Do', title),
    id: 'practice',
    position: 0,
    due: day(),
    priority: 'High',
    labelIds: ['photo'],
    checklist: [
      { id: 'one', text: 'Gather supplies', done: true },
      { id: 'two', text: 'Double-check the list', done: false },
    ],
  }
}

type Props = {
  step: number
  go: (step: number) => void
  close: () => void
  create: () => void
  hasTasks: boolean
  canDeleteAccount: boolean
}

export function QuickTour({ step, go, close, create, hasTasks, canDeleteAccount }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const [sample, setSample] = useState(practiceBoard)
  const item = steps[step - 1]
  const done = step > steps.length
  const id = item?.id
  const practice = item?.page === 'Board'
  const mode = id === 'timer' || id === 'move' ? 'move' : id === 'add' ? 'add' : 'explore'
  // The checklist example stands in for the task added in the third step.
  const board =
    mode === 'add'
      ? empty
      : mode === 'move'
        ? { ...sample, tasks: sample.tasks.filter((task) => task.id !== 'practice') }
        : sample
  const above = practice && id !== 'timer'
  const [editing, setEditing] = useState<Task>()
  const history = useMemo(() => localHistory(() => sample, setSample), [sample])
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
    const anchor = practice ? modal : document
    function place() {
      const target =
        (id === 'add' && modal.querySelector('.quick')) || anchor.querySelector(item.target)
      if (!target) return
      const rect = target.getBoundingClientRect()
      const top = rect.top + (practice ? modal.scrollTop : 0)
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
    if (id === 'add') changes.observe(modal, { childList: true, subtree: true })
    return () => {
      size.disconnect()
      changes.disconnect()
    }
  }, [item, id, practice, above])

  return (
    <dialog
      className="quick-tour"
      ref={dialog}
      data-step={id}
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
      {practice && (
        <div className="tour-stage">
          <div className="tour-example">
            <div inert={id !== 'timer'}>
              <Timer compact={id !== 'timer'} prefs={{ ...defaults, timerSound: false }} />
            </div>
            <div inert={id === 'timer'}>
              <Board
                key={mode}
                practice={mode}
                data={board}
                now={Date.now()}
                history={mode === 'explore' ? history : undefined}
                open={mode === 'explore' ? setEditing : undefined}
                change={(task) => {
                  if (mode === 'add') {
                    update([practiceTask(task.title)])
                    go(step + 1)
                  } else update([task])
                }}
                move={(task, lane, before) => update(move(board.tasks, task, lane, before))}
              />
              {editing && (
                <TaskEditor
                  task={editing}
                  data={sample}
                  close={() => setEditing(undefined)}
                  save={(task) =>
                    update(
                      task.lane === editing.lane ? [task] : move(sample.tasks, task, task.lane),
                    )
                  }
                  saveLabel={async (label, remove) => {
                    setSample((data) =>
                      applyChanges(data, [
                        { kind: 'labels', id: label.id, value: remove ? null : label },
                      ]),
                    )
                    return true
                  }}
                  archive={(task) => update([task])}
                  destroy={(task) =>
                    setSample((data) =>
                      applyChanges(data, [{ kind: 'tasks', id: task.id, value: null }]),
                    )
                  }
                />
              )}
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
              {id === 'move' ? (
                <p>
                  <span className="tour-drag">{item.text}</span>
                  <span className="tour-tap">
                    Tap the arrows on a sample card to choose its column and position. Try In
                    Progress.
                  </span>
                </p>
              ) : (
                <p>
                  {item.text}
                  {id === 'settings' &&
                    canDeleteAccount &&
                    ' You’ll also find Delete account here.'}
                </p>
              )}
            </div>
            <div className="tour-actions">
              <progress aria-hidden="true" max={steps.length} value={step} />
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
                : 'Try a focus session, organise sample tasks and explore all five tabs. Practice changes disappear when you leave the tour.'}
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
