import { Moon, Sun, SunMoon } from 'lucide-react'
import { defaults, validCycleLength, type Prefs } from './model'

export const themes = ['System', 'Light', 'Dark'] as const
export type Theme = (typeof themes)[number]
export const prefKey = 'tomatidy.preferences'

export function options(): Prefs & { theme: Theme } {
  try {
    const prefs = {
      theme: 'System',
      ...defaults,
      ...JSON.parse(localStorage.getItem(prefKey) || '{}'),
    }
    if (!validCycleLength(prefs.cycleLength)) prefs.cycleLength = defaults.cycleLength
    return prefs
  } catch {
    return { ...defaults, theme: 'System' }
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
