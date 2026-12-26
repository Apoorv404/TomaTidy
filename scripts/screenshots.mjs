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
    body: 'The flower market opens at seven on Saturday. If we meet at eight, we’ll catch the morning light on the river.\n\nAsk Mira to bring her reflector for portraits on the bridge.',
    updated: now,
  },
]
const labels = [
  { id: 'route', title: 'Route', color: '#19966b' },
  { id: 'gear', title: 'Gear', color: '#357ddd' },
  { id: 'group', title: 'Group', color: '#9054d7' },
]
const tasks = [
  ['send', 'Send the route to everyone', 'To Do', 'High', today],
  ['charge', 'Charge camera batteries', 'To Do', 'Medium', tomorrow],
  ['cafe', 'Pick a café for lunch', 'To Do', 'Low', '2026-06-10'],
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
  labelIds: { send: ['route', 'group'], charge: ['gear'], map: ['route'], meet: ['group'] }[id],
  description:
    id === 'map' ? 'Plan a two-hour walk from the flower market to the bookshop café.' : '',
  checklist:
    id === 'map'
      ? [
          { id: 'market', text: 'Confirm market hours', done: true },
          { id: 'bridge', text: 'Choose a spot for portraits', done: true },
          { id: 'cafe', text: 'Check the walk to the café', done: false },
        ]
      : undefined,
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
  ['light', 'Sunrise times', 'https://www.timeanddate.com/sun/'],
  ['ideas', 'Street photos', 'https://unsplash.com/s/photos/street-photography'],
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
        const account = { id: 'sample', name: 'Maya Shah', email: 'maya@example.com', logout: async () => {},
          verifyDeletion: async () => async () => { throw new Error('Preview only') } }
        createRoot(document.getElementById('root')).render(<App account={account} store={localWorkspace()} />)
      `
      },
    },
  ],
})

async function previewPage(browser, theme, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 870 },
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 1.5 : 1.25,
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    colorScheme: theme.toLowerCase(),
  })
  page.setDefaultTimeout(10000)
  await page.clock.setFixedTime(now)
  const shot = async (name, target) => {
    await page.mouse.move(0, 0)
    const path = 'docs/screenshots/' + (mobile ? 'mobile-' : '') + name + '.png'
    const options = { path, animations: 'disabled', caret: 'hide' }
    if (target) await target.screenshot(options)
    else await page.screenshot({ ...options, fullPage: true })
    console.log(path)
  }
  return { page, shot }
}

async function captureGuest(browser, mobile) {
  const { page, shot } = await previewPage(browser, 'Light', mobile)
  await page.route('**/src/main.tsx', (route) =>
    route.continue({ url: new URL('/tests/landing.fixture.tsx', route.request().url()).href }),
  )
  await page.goto(server.resolvedUrls.local[0])
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Continue as guest').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await shot('landing')
  await button('Continue as guest').click()
  for (const [lane, title] of [
    ['To Do', 'Charge the camera batteries'],
    ['To Do', 'Share the route with everyone'],
    ['In Progress', 'Map the photo walk'],
    ['Done', 'Pick a meeting point'],
  ]) {
    if (mobile && lane !== 'To Do') await button(lane + ' (0)').click()
    await button('Add task to ' + lane).click()
    const input = page.getByPlaceholder('Task title')
    await input.fill(title)
    await input.press('Enter')
    await button(title).waitFor()
  }
  if (mobile) await button('To Do (2)').click()
  await button('Start').click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.evaluate(() => document.fonts.ready)
  await shot('guest-board')
  await page.close()
}

async function capture(browser, theme, mobile = false) {
  const { page, shot } = await previewPage(browser, theme, mobile)
  await page.addInitScript(
    ({ tasks, labels, notes, reminders, bookmarks, blocks, journal, now, theme }) => {
      localStorage.setItem(
        'tomatidy.local.v1',
        JSON.stringify({ tasks, labels, notes, reminders, bookmarks, blocks, journal }),
      )
      localStorage.setItem(
        'tomatidy.preferences',
        JSON.stringify({ theme, accent: theme === 'Dark' ? '#8851d9' : '#e54c39' }),
      )
      const remaining = 1105 * 1000
      const timer = {
        state: 'running',
        phase: 'work',
        cycles: 2,
        cycleLength: 4,
        end: now + remaining,
        remaining,
      }
      sessionStorage.setItem('tomatidy.interval', JSON.stringify({ owner: 'sample', timer }))
    },
    { tasks, labels, notes, reminders, bookmarks, blocks, journal, now, theme },
  )
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tab = (name) => page.getByRole('link', { name, exact: true }).click()
  const dialog = page.locator('dialog:modal').last()
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('[data-card="map"]').waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  if (theme === 'Light') {
    await page.getByRole('link', { name: /^Planner/ }).click()
    await page.getByLabel('Journal entry', { exact: true }).waitFor()
    await shot('planner')
    await tab('Board')
  }
  if (process.argv.includes('--planner-only')) return page.close()
  if (mobile) await button('In Progress (2)').click()
  await shot(mobile ? 'board' : 'board-' + theme.toLowerCase())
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
  await tab('Board')

  // Give the full Settings form room, including the controls below the sound switches.
  const original = page.viewportSize()
  await page.setViewportSize({ width: original.width, height: mobile ? 904 : 1260 })
  await button('Account and settings').click()
  await shot(mobile ? 'settings' : 'settings-' + theme.toLowerCase(), dialog)
  if (theme === 'Light') {
    await button('Delete account').click()
    await button('Verify with Google').click()
    await button('Delete permanently').waitFor()
    await shot('delete-account', dialog)
    await dialog.getByRole('button', { name: 'Cancel' }).click()
  }
  await button('Cancel').click()
  await page.setViewportSize(original)

  if (theme === 'Light') {
    await button('Account and settings').click()
    await button('Replay quick tour').click()
    await button('Start tour').click()
    const tour = page.locator('.quick-tour')
    await button('Next').click()
    if (!mobile) {
      await button('Next').click()
      await button('Next').click()
    }
    await tour.locator('.tour-ring').waitFor()
    await shot('quick-tour', tour)
    await button('Skip tour').click()
  }

  if (!mobile && theme === 'Light') {
    await button('Keyboard shortcuts').click()
    await shot('shortcuts', dialog)
    await button('Close').click()
    await shot('checklist-card', page.locator('[data-card="map"]'))
    await page.setViewportSize({ width: original.width, height: 1320 })
    await button('Map the photo walk').click()
    await shot('checklist', dialog)
    await button('Edit label Route').click()
    await shot('task-labels', dialog)
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await button('Close').click()

    await button('Filters').click()
    await dialog.getByRole('button', { name: 'Route', exact: true }).click()
    await dialog.getByRole('button', { name: 'High', exact: true }).click()
    await shot('task-filters', dialog)
    await button('Apply filters').click()
    await shot('filtered-board', page.locator('.board'))
    await button('Clear board').click()
    await shot('clear-board', dialog)
    await button('Save and clear').click()
    await button('Board history').click()
    await dialog.getByText(tasks.length + ' cards', { exact: true }).click()
    await dialog.locator('summary').filter({ hasText: 'Map the photo walk' }).click()
    await shot('board-history', dialog)
  } else {
    await button('Support TomaTidy').click()
    await shot('support', dialog)
  }
  await page.close()
}

let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined })
  if (!process.argv.includes('--planner-only')) {
    await captureGuest(browser, false)
    await captureGuest(browser, true)
  }
  if (!process.argv.includes('--guest-only')) {
    await capture(browser, 'Light')
    await capture(browser, 'Dark')
    await capture(browser, 'Light', true)
  }
} finally {
  await browser?.close()
  await server.close()
}
