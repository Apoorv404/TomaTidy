import { useLayoutEffect, useState } from 'react'
import {
  Bell,
  Check,
  LogOut,
  Monitor,
  Moon,
  Pipette,
  RotateCcw,
  Sun,
  Timer,
  Trash2,
} from 'lucide-react'
import { accents, applyAccent, themes, type Preferences, type Theme } from './preferences'
import { Dialog } from './ui'
import type { Account } from './workspace'
import './settings.css'

const themeIcons = { System: Monitor, Light: Sun, Dark: Moon }
const durations = [
  ['work', 'Focus'],
  ['short', 'Short break'],
  ['long', 'Long break'],
] as const

export function Settings({
  account,
  prefs,
  save,
  close,
  logout,
  deleteAccount,
  replay,
}: {
  account: Account
  prefs: Preferences
  save: (prefs: Preferences) => void
  close: () => void
  logout: () => void
  deleteAccount?: () => void
  replay?: () => void
}) {
  const [accent, setAccent] = useState(prefs.accent)
  const preset = Object.entries(accents).find(([, colour]) => colour === accent)?.[0]
  useLayoutEffect(() => {
    applyAccent(accent)
    return () => applyAccent(prefs.accent)
  }, [accent, prefs.accent])
  return (
    <Dialog title="Settings" className="settings" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          save({
            theme: form.get('theme') as Theme,
            accent,
            work: Number(form.get('work')),
            short: Number(form.get('short')),
            long: Number(form.get('long')),
            cycleLength: Number(form.get('cycleLength')),
            timerSound: form.has('timerSound'),
            reminderSound: form.has('reminderSound'),
          })
          close()
        }}
      >
        <div className="settings-content">
          <div className="settings-profile">
            <span className="avatar" aria-hidden="true">
              {account.name[0].toUpperCase()}
            </span>
            <div className="grow">
              <strong>{account.name}</strong>
              <p className="muted">
                {account.logout ? account.email : 'Data stays in this browser on this device.'}
              </p>
            </div>
            {account.logout && (
              <button type="button" onClick={logout}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            )}
          </div>
          <fieldset>
            <legend>Appearance</legend>
            <div className="theme-options">
              {themes.map((mode) => {
                const Icon = themeIcons[mode]
                return (
                  <label key={mode}>
                    <input
                      type="radio"
                      name="theme"
                      value={mode}
                      defaultChecked={prefs.theme === mode}
                    />
                    <span>
                      <Icon size={17} aria-hidden="true" />
                      {mode}
                    </span>
                  </label>
                )
              })}
            </div>
            <div className="accent-options" role="group" aria-label="Accent colour">
              <div className="grow" aria-live="polite">
                Accent
                <small>{preset ?? accent.toUpperCase()}</small>
              </div>
              {Object.entries(accents).map(([name, colour]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  title={name}
                  aria-pressed={accent === colour}
                  onClick={() => setAccent(colour)}
                >
                  <span style={{ background: colour }}>
                    {accent === colour && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                  </span>
                </button>
              ))}
              <div
                className={preset ? 'custom-accent' : 'custom-accent selected'}
                title="Custom accent colour"
              >
                <input
                  type="color"
                  aria-label="Custom accent colour"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                />
                <span style={{ background: preset ? undefined : accent }}>
                  <Pipette size={15} aria-hidden="true" />
                </span>
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>Pomodoro timer</legend>
            <div className="durations">
              {durations.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <span>
                    <input
                      type="number"
                      name={key}
                      defaultValue={prefs[key]}
                      min="1"
                      max="99"
                      required
                      aria-describedby="interval-hint"
                    />
                    <span aria-hidden="true">min</span>
                  </span>
                </label>
              ))}
            </div>
            <label className="cycle-setting">
              Focus sessions before a long break
              <input
                type="number"
                name="cycleLength"
                defaultValue={prefs.cycleLength}
                min="1"
                max="99"
                required
                aria-describedby="interval-hint"
              />
            </label>
            <p id="interval-hint">
              New durations apply to the next interval. The session count changes with the next
              cycle.
            </p>
          </fieldset>
          <fieldset>
            <legend>Sounds</legend>
            <label className="check sound-setting">
              <Timer aria-hidden="true" size={18} /> Timer chime
              <input
                type="checkbox"
                role="switch"
                name="timerSound"
                defaultChecked={prefs.timerSound}
              />
            </label>
            <label className="check sound-setting">
              <Bell aria-hidden="true" size={18} /> Reminder sound
              <input
                type="checkbox"
                role="switch"
                name="reminderSound"
                defaultChecked={prefs.reminderSound}
              />
            </label>
          </fieldset>
          {replay && (
            <button type="button" className="replay-tour" onClick={replay}>
              <RotateCcw size={16} aria-hidden="true" /> Replay quick tour
            </button>
          )}
          {deleteAccount && (
            <div className="account-removal">
              <button type="button" className="red" onClick={deleteAccount}>
                <Trash2 size={16} aria-hidden="true" /> Delete account
              </button>
            </div>
          )}
        </div>
        <div className="actions">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save settings</button>
        </div>
      </form>
    </Dialog>
  )
}
