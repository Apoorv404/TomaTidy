import { useEffect, useState } from 'react'
import { Dialog } from './ui'
import type { Account, DeleteAction } from './workspace'

const retryKey = (uid: string) => 'tomatidy.deleting.' + uid

export function deletionInterrupted(uid: string) {
  try {
    return localStorage.getItem(retryKey(uid)) === 'pending'
  } catch {
    return false
  }
}

type Props = {
  uid: string
  identity: string
  verify: NonNullable<Account['verifyDeletion']>
  blocked: boolean
  close: () => void
}

function verificationError(e: unknown) {
  const code = e && typeof e === 'object' && 'code' in e ? e.code : ''
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request')
    return 'Verification cancelled. No deletion started.'
  if (code === 'auth/popup-blocked') return 'Allow pop-ups for TomaTidy and try again.'
  if (code === 'auth/user-mismatch')
    return 'Choose the Google account shown above. No deletion started.'
  return 'Couldn’t verify your Google account. Check your connection and try again.'
}

export function DeleteAccount({ uid, identity, verify, blocked, close }: Props) {
  const [busy, setBusy] = useState<'verifying' | 'deleting'>()
  const [verified, setVerified] = useState<{ remove: DeleteAction; expires: number }>()
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [interrupted, setInterrupted] = useState(() => deletionInterrupted(uid))
  const [removed, setRemoved] = useState(0)
  function cancel() {
    if (interrupted) {
      try {
        localStorage.removeItem(retryKey(uid))
      } catch {
        // Dismissing the recovery prompt should still work without storage.
      }
    }
    close()
  }
  useEffect(() => {
    if (busy !== 'deleting') return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  async function verifyIdentity() {
    if (busy || blocked) return
    setError('')
    setBusy('verifying')
    try {
      const remove = await verify()
      setVerified({ remove, expires: Date.now() + 120000 })
    } catch (e) {
      setError(verificationError(e))
    } finally {
      setBusy(undefined)
    }
  }

  async function erase() {
    if (busy || blocked || !verified || confirmation !== 'DELETE') return
    setVerified(undefined)
    setConfirmation('')
    if (Date.now() >= verified.expires) {
      setError('Verification expired. Verify with Google again to continue.')
      return
    }
    setBusy('deleting')
    setRemoved(0)
    setError('')
    try {
      localStorage.setItem(retryKey(uid), 'pending')
    } catch {
      // Storage can be disabled. Retry remains available from Settings.
    }
    try {
      await verified.remove(setRemoved)
    } catch {
      setInterrupted(true)
      setError(
        'Couldn’t finish deletion. Close other sessions, check your connection and verify again to retry.',
      )
      setBusy(undefined)
      return
    }
    // Firebase signs the user out on success. Never erase device-wide
    // preferences or the independent local-mode workspace.
    try {
      localStorage.removeItem(retryKey(uid))
      localStorage.removeItem('tomatidy.tour.v1.' + uid)
    } catch {
      // Storage restrictions must not turn a successful deletion into a retry.
    }
  }

  return (
    <Dialog
      title="Delete TomaTidy account?"
      className="delete-account"
      close={cancel}
      busy={!!busy}
    >
      <p className="delete-identity">{identity}</p>
      {busy === 'deleting' ? (
        <div role="status" className="stack">
          <strong>Deleting your TomaTidy account…</strong>
          <p>Keep this tab open until deletion finishes.</p>
          {removed > 0 && (
            <p className="muted">Cloud records removed in this attempt — {removed}</p>
          )}
        </div>
      ) : (
        <>
          {interrupted && (
            <p className="delete-warning">
              An earlier attempt may have removed some records. Retrying deletes everything still in
              this workspace, including any new work.
            </p>
          )}
          <p>
            This permanently deletes your TomaTidy sign-in and all cloud data, including tasks,
            labels, archives, board history, notes, journal entries, time blocks, reminders and
            bookmarks. <strong>This can’t be undone.</strong>
          </p>
          <p>Your Google account and any local workspace will stay intact.</p>
          <p className="muted">
            Close TomaTidy everywhere else. Keep this tab open until deletion finishes. If
            interrupted, some records may already be gone.
          </p>
          {blocked ? (
            <p role="alert" className="delete-warning">
              Finish or resolve pending saves before deleting your account.
            </p>
          ) : (
            error && (
              <p role="alert" className="delete-warning">
                {error}
              </p>
            )
          )}
          {verified && (
            <label>
              <span>
                Type <strong>DELETE</strong> to confirm
              </span>
              <input
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
          )}
          <div className="actions">
            <button data-focus disabled={!!busy} onClick={cancel}>
              Cancel
            </button>
            {verified ? (
              <button
                className="primary danger"
                onClick={erase}
                disabled={blocked || confirmation !== 'DELETE'}
              >
                Delete permanently
              </button>
            ) : (
              <button className="primary" onClick={verifyIdentity} disabled={blocked || !!busy}>
                {busy ? 'Verifying…' : 'Verify with Google'}
              </button>
            )}
          </div>
        </>
      )}
    </Dialog>
  )
}
