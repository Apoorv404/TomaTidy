import { useEffect, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { Board } from './Board'
import { Timer } from './Timer'
import { TaskEditor } from './TaskEditor'
import { applyChanges, defaults, empty, move, type Task } from './model'
import { Dialog, Footer, Logo, enableAudio } from './ui'

// No workspace adapter, router, or timer owner. All guest state belongs to this mount.
export function Guest({ leave }: { leave: () => void }) {
  const [data, setData] = useState(empty)
  const [editing, setEditing] = useState<Task>()
  const [confirmExit, setConfirmExit] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    document.title = 'Guest board · TomaTidy'
    const id = window.setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  function update(tasks: Task[]) {
    setData((current) =>
      applyChanges(
        current,
        tasks.map((value) => ({ kind: 'tasks', id: value.id, value })),
      ),
    )
  }
  return (
    <div className="guest-mode" onPointerDown={enableAudio}>
      <header className="top">
        <div className="top-inner">
          <Logo />
          <nav aria-label="Guest navigation">
            <a href="#board" aria-current="page">
              Board
            </a>
            {['Planner', 'Notes', 'Reminders', 'Bookmarks'].map((name) => (
              <a
                key={name}
                aria-disabled="true"
                title="Sign in to unlock"
                aria-label={
                  (name === 'Planner' ? 'Planner & Journal' : name) + ', sign in to unlock'
                }
              >
                <LockKeyhole size={12} aria-hidden="true" /> {name}
              </a>
            ))}
          </nav>
          <div className="account">
            <button onClick={() => setConfirmExit(true)}>Leave guest mode</button>
          </div>
        </div>
      </header>
      <main>
        <p className="guest-warning">
          Guest mode · Refreshing or leaving clears your board and timer. Sign in for saving and
          sync.
        </p>
        <Timer compact={false} prefs={defaults} />
        <Board
          guest
          data={data}
          now={now}
          change={(task) => update([task])}
          move={(task, lane, before) => update(move(data.tasks, task, lane, before))}
          open={setEditing}
        />
      </main>
      <Footer />
      {editing && (
        <TaskEditor
          guest
          task={editing}
          data={data}
          close={() => setEditing(undefined)}
          save={(task) =>
            update(task.lane === editing.lane ? [task] : move(data.tasks, task, task.lane))
          }
          archive={(task) => update([task])}
          destroy={(task) =>
            setData((current) =>
              applyChanges(current, [{ kind: 'tasks', id: task.id, value: null }]),
            )
          }
        />
      )}
      {confirmExit && (
        <Dialog title="Leave guest mode?" close={() => setConfirmExit(false)}>
          <p>
            Your board and timer will be cleared. Guest tasks cannot be transferred to an account.
          </p>
          <div className="actions">
            <button data-focus onClick={() => setConfirmExit(false)}>
              Cancel
            </button>
            <button className="primary danger" onClick={leave}>
              Clear and leave
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
