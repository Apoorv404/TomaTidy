import { Moon, Sun, SunMoon } from 'lucide-react'
import { defaults, validCycleLength, type Prefs } from './model'

export const themes = ['System', 'Light', 'Dark'] as const
export type Theme = (typeof themes)[number]
export const accents = {
  Tomato: '#e54c39',
  Amber: '#e99318',
  Forest: '#199567',
  Ocean: '#2976dc',
  Violet: '#8851d9',
}
export type Preferences = Prefs & { theme: Theme; accent: string }
export const prefKey = 'tomatidy.preferences'

export function applyAccent(colour: string) {
  const root = document.documentElement
  root.toggleAttribute('data-custom-accent', colour !== accents.Tomato)
  root.style.setProperty('--accent-seed', colour)
}

export function options(): Preferences {
  try {
    const prefs = {
      theme: 'System',
      accent: accents.Tomato,
      ...defaults,
      ...JSON.parse(localStorage.getItem(prefKey) || '{}'),
    }
    if (!validCycleLength(prefs.cycleLength)) prefs.cycleLength = defaults.cycleLength
    if (typeof prefs.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(prefs.accent)) {
      prefs.accent = accents.Tomato
    }
    prefs.accent = prefs.accent.toLowerCase()
    return prefs
  } catch {
    return { ...defaults, theme: 'System', accent: accents.Tomato }
  }
}

export function ThemeButton({ theme, change }: { theme: Theme; change: (theme: Theme) => void }) {
  return (
    <button
      className="icon theme"
      aria-label={'Theme: ' + theme}
      title={'Theme: ' + theme + ' · Click to change'}
      onClick={() => {
        const dark = getComputedStyle(document.documentElement).colorScheme === 'dark'
        change(dark ? 'Light' : 'Dark')
      }}
    >
      {theme === 'System' ? <SunMoon /> : theme === 'Light' ? <Sun /> : <Moon />}
    </button>
  )
}
