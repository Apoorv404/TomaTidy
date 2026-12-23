// Run from the repository root. This preview uses an isolated browser and local data.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const now = Date.parse('2026-06-11T10:10:00Z')
const hour = 3600000
const today = '2026-06-11'
const tomorrow = '2026-06-12'
const blocks = [
  { id: 'route', date: today, start: 600, end: 660, taskId: 'map', title: '' },
  { id: 'lunch', date: today, start: 750, end: 810, taskId: '', title: 'Lunch with Mira' },
]
const journal = [
  { id: '2026-06-08', body: 'Picked up the prints from Sunday.', updated: now - 72 * hour },
  { id: '2026-06-10', body: 'Found a quiet path by the river.', updated: now - 24 * hour },
  {
    id: today,
    body: 'The flower market opens at seven on Saturday. If we meet at eight, we’ll catch the morning light on the river.\n\nI want to leave a little time for portraits on the bridge. Ask Mira if she’ll bring her reflector.',
    updated: now,
  },
]
const tasks = [
  ['send', 'Send the route to everyone', 'To Do', 'High', today],
  ['charge', 'Charge camera batteries', 'To Do', 'Medium', tomorrow],
  ['cafe', 'Pick a café for lunch', 'To Do', 'Low', '2026-06-13'],
  ['map', 'Map the photo walk', 'In Progress', 'High', today],
  ['list', 'Make a shot list', 'In Progress', 'Medium', tomorrow],
  ['meet', 'Choose a meeting place', 'Done', 'Medium', today],
  ['weather', 'Check the weather', 'Done', 'Low', today],
].map(([id, title, lane, priority, due], position) => ({
  id,
  title,
  lane,
  priority,
  due,
  position,
  description: '',
  archived: false,
  created: now - 24 * hour,
  completed: lane === 'Done' ? now - hour : 0,
}))
const notes = [
  [
    'map',
    'Saturday photo walk',
    'Meet at the clock tower at 8 am.\n\nRoute\n1. Start at the flower market.\n2. Follow the river to the old bridge.\n3. Finish at the bookshop café.\n\nLeave 15 minutes for portraits on the bridge.',
  ],
  ['list', 'Shots to try', 'Reflections in the river, market stalls and close-ups of flowers.'],
  ['charge', 'Camera bag', 'Two spare batteries, a lens cloth and a memory card.'],
  ['cafe', 'Lunch ideas', 'Check the courtyard tables at the bookshop café.'],
].map(([taskId, title, body], i) => ({
  id: 'note-' + taskId,
  taskId,
  title,
  body,
  archived: false,
  pinned: i === 0,
  updated: now - i * hour,
}))
const bookmarks = [
  ['map', 'Photo walk route', 'https://www.openstreetmap.org/'],
  ['weather', 'Weekend forecast', 'https://www.windy.com/'],
  ['light', 'Sunrise and sunset times', 'https://www.timeanddate.com/sun/'],
  ['ideas', 'Street photography ideas', 'https://unsplash.com/s/photos/street-photography'],
].map(([id, title, url], i) => ({ id, title, url, created: now - i * hour }))
const reminders = [
  ['map', 'Check the bridge opening hours', '11T11:30'],
  ['send', 'Share the walking route', '11T16:00'],
  ['charge', 'Plug in the charger', '12T18:00'],
  ['cafe', 'Confirm the table', '12T12:30'],
  ['weather', 'Check Saturday’s forecast', '11T08:15', true],
  ['meet', 'Confirm the meeting point', '11T09:00', true],
].map(([taskId, title, when, dismissed = false]) => ({
  id: 'reminder-' + taskId,
  taskId,
  title,
  dismissed,
  time: Date.parse('2026-06-' + when + ':00Z'),
}))

const server = await createServer({
  envFile: false,
  server: { host: '127.0.0.1', port: 5189, strictPort: true },
  plugins: [
    {
      name: 'sample-workspace',
      enforce: 'pre',
      load(id) {
        if (!id.endsWith('/src/main.tsx')) return
        // Use the real workspace components with a fictional profile, without loading Firebase.
        return `
        import { createRoot } from 'react-dom/client'
        import { App } from './App'
        import { localWorkspace } from './workspace'
        import './style.css'
        import './mobile.css'
        const account = { id: 'sample', name: 'Maya Shah', email: 'maya@example.com', logout: async () => {} }
        createRoot(document.getElementById('root')).render(<App account={account} store={localWorkspace()} />)
      `
      },
    },
  ],
})

async function capture(browser, theme, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 806 },
    deviceScaleFactor: 1.5,
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    colorScheme: theme.toLowerCase(),
  })
  await page.clock.setFixedTime(now)
  await page.addInitScript(
    ({ tasks, notes, reminders, bookmarks, blocks, journal, now, theme }) => {
      localStorage.setItem(
        'tomatidy.local.v1',
        JSON.stringify({ tasks, notes, reminders, bookmarks, blocks, journal }),
      )
      localStorage.setItem('tomatidy.preferences', JSON.stringify({ theme }))
      const remaining = 1105 * 1000
      const timer = { state: 'running', phase: 'work', cycles: 0, end: now + remaining, remaining }
      sessionStorage.setItem('tomatidy.interval', JSON.stringify({ owner: 'sample', timer }))
    },
    { tasks, notes, reminders, bookmarks, blocks, journal, now, theme },
  )
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tab = (name) => page.getByRole('link', { name, exact: true }).click()
  const shot = async (name, dialog = false) => {
    await page.mouse.move(0, 0)
    const path = 'docs/screenshots/' + (mobile ? 'mobile-' : '') + name + '.png'
    if (dialog) await page.getByRole('dialog').screenshot({ path })
    else await page.screenshot({ path, fullPage: true })
  }
  await page.goto(server.resolvedUrls.local[0])
  await button('Account and settings').waitFor()
  if (theme === 'Light') {
    await page.getByRole('link', { name: /^Planner/ }).click()
    await page.getByLabel('Journal entry', { exact: true }).waitFor()
    await shot('planner')
    await tab('Board')
  }
  if (process.argv.includes('--planner-only')) return page.close()
  if (mobile) await button('In Progress (2)').click()
  await shot(mobile ? 'board' : 'board-' + theme.toLowerCase())
  await button('Account and settings').click()
  await shot(mobile ? 'settings' : 'settings-' + theme.toLowerCase(), true)
  await button('Cancel').click()
  if (theme === 'Light') {
    await tab('Notes')
    await page.locator('.note-row').filter({ hasText: 'Saturday photo walk' }).click()
    await page.getByLabel('Note text').waitFor()
    await shot('notes')
    await tab('Reminders')
    await button('Today 2').waitFor()
    await shot('reminders')
    await tab('Bookmarks')
    await page.getByLabel('Add link').waitFor()
    await shot('bookmarks')
  } else {
    await tab('Reminders')
    await button('Dismissed 2').click()
    await button('Reschedule').first().waitFor()
    await shot('dismissed')
  }
  await page.close()
}

let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined })
  await capture(browser, 'Light')
  await capture(browser, 'Dark')
  await capture(browser, 'Light', true)
} finally {
  await browser?.close()
  await server.close()
}
