import { test, expect, type Page } from '@playwright/test'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tab = (page: Page, name: string) =>
  page.getByRole('link', { name: new RegExp('^' + name) }).click()
async function add(page: Page, title: string, lane = 'To Do') {
  await button(page, 'Add task to ' + lane).click()
  const input = page.getByPlaceholder('Task title')
  await input.fill(title)
  await input.press('Enter')
  await expect(button(page, title)).toBeVisible()
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tomatidy.tour.v1.local', 'seen'))
  await page.goto('/')
  await expect(page.getByText('My board')).toBeVisible()
})
test('local clock follows midnight independently of the Pomodoro across tabs', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T23:59:50') })
  await page.reload()
  const clock = page.locator('header time')
  await expect(clock.locator('strong')).toHaveText('11:59 PM')
  await expect(clock.locator('span')).toHaveText('Dec 31, 2026')
  await button(page, 'Start').click()
  await button(page, 'Pause').click()
  const paused = await page.getByRole('timer').textContent()
  await tab(page, 'Notes')
  await page.clock.fastForward(15000)
  await expect(clock.locator('strong')).toHaveText('12:00 AM')
  await expect(clock.locator('span')).toHaveText('Jan 1, 2027')
  await tab(page, 'Reminders')
  await expect(page.getByRole('timer')).toHaveText(paused!)
  for (const width of [1024, 951, 801, 721, 390, 320]) {
    await page.setViewportSize({ width, height: 740 })
    await expect(clock).toBeInViewport({ ratio: 1 })
    await expect(button(page, 'Account and settings')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
test('a missing nested page returns 404 and links back to the board', async ({ page }) => {
  const response = await page.goto('missing/nested/page')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to TomaTidy' }).click()
  await expect(page.getByText('My board')).toBeVisible()
})
test('footer shows the current year and opens creator links separately', async ({ page }) => {
  const footer = page.getByRole('contentinfo')
  const year = await page.evaluate(() => new Date().getFullYear())
  const creator = footer.locator('.creator')
  await expect(creator).toHaveText('by Apoorv')
  await expect(creator.locator('svg')).toHaveCount(0)
  await expect(footer.getByText('GitHub', { exact: true })).toHaveCount(0)
  const copyright = footer.getByText(`© ${year} TomaTidy`)
  await expect(copyright.locator('img')).toBeVisible()
  const left = await copyright.evaluate((el) => {
    return el.getBoundingClientRect().left - el.closest('footer')!.getBoundingClientRect().left
  })
  expect(Math.abs(left)).toBeLessThan(1)
  const offset = await creator.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const footer = el.closest('footer')!.getBoundingClientRect()
    return rect.left + rect.width / 2 - (footer.left + footer.width / 2)
  })
  expect(Math.abs(offset)).toBeLessThan(1)
  const author = creator.getByRole('link', { name: 'Apoorv' })
  await expect(author).toHaveAttribute('href', 'https://github.com/Apoorv404')
  await expect(author).toHaveAttribute('target', '_blank')
  await expect(author).toHaveAttribute('rel', /noopener/)
  const support = footer.getByRole('button', { name: 'Support TomaTidy' })
  await expect(footer.getByRole('link', { name: /Buy Me/ })).toHaveCount(0)
  await support.click()
  const dialog = page.getByRole('dialog', { name: 'Support TomaTidy' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(support).toBeFocused()
  await support.click()
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)
  await expect(support).toBeFocused()
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(footer).toBeVisible()
  expect((await copyright.boundingBox())!.y).toBeLessThan((await creator.boundingBox())!.y)
  expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  for (const [name, url] of [
    ['Buy Me a Coffee', 'https://buymeacoffee.com/apoorvjadhav'],
    ['Buy Me a Chai', 'https://www.buymeachai.in/apoorv'],
  ]) {
    await support.click()
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expect(dialog.getByRole('link')).toHaveCount(2)
    const link = dialog.getByRole('link', { name })
    await expect(link).toHaveAttribute('href', url)
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await page
      .context()
      .route(url, (route) => route.fulfill({ contentType: 'text/html', body: name }))
    const opening = page.waitForEvent('popup')
    await link.click()
    const popup = await opening
    await expect(popup).toHaveURL(url)
    expect(await popup.evaluate(() => window.opener)).toBeNull()
    await popup.close()
    await expect(dialog).toHaveCount(0)
  }
})
test('create, change priority, drag between and within columns, keyboard move, archive and undo', async ({
  page,
}) => {
  await add(page, 'Write report')
  await add(page, 'Plan demo', 'In Progress')
  await page.getByLabel('Priority for Write report').selectOption('High')
  const progress = page.getByRole('region', { name: 'In Progress' })
  await button(page, 'Write report').dragTo(progress.locator('header'))
  await expect(progress.locator('.task-title')).toHaveText(['Write report', 'Plan demo'])
  await button(page, 'Move Write report').dragTo(button(page, 'Plan demo').locator('../..'), {
    targetPosition: { x: 20, y: 90 },
  })
  await expect(progress.locator('.task-title')).toHaveText(['Plan demo', 'Write report'])
  await button(page, 'Move Write report').press('Enter')
  await page.getByLabel('Column').selectOption('Done')
  await button(page, 'Move').press('Enter')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Done' }).getByText('Write report')).toBeVisible()
  await expect(page.getByLabel('Priority for Write report')).toHaveValue('High')
  await button(page, 'Write report').click()
  await page.getByLabel('Description').fill('Quarterly review')
  await button(page, 'Archive').click()
  await expect(button(page, 'Write report')).toHaveCount(0)
  await button(page, 'Undo').click()
  await page.getByLabel('Search tasks').fill('Quarterly')
  await expect(button(page, 'Write report')).toBeVisible()
  await expect(button(page, 'Plan demo')).toHaveCount(0)
  await button(page, 'Clear filters').click()
  await expect(button(page, 'Plan demo')).toBeVisible()
})
test('task checklists save, sync and survive moves and archiving', async ({ page, context }) => {
  await add(page, 'Ship demo')
  const card = button(page, 'Ship demo')
  const progress = page.locator('.card-checklist')
  await expect(progress).toHaveCount(0)
  await card.click()
  const input = page.getByLabel('New checklist item')
  await input.fill('   ')
  await expect(button(page, 'Add')).toBeDisabled()
  await input.press('Enter')
  await input.fill('  Draft script  ')
  await input.press('Enter')
  await input.fill('Record')
  await button(page, 'Add').click()
  await expect(input).toBeFocused()
  await page.getByRole('checkbox', { name: 'Draft script' }).check()
  await expect(page.getByText('1 of 2 completed')).toBeVisible()
  await button(page, 'Save task').click()
  await page.reload()
  await expect(progress).toHaveText('1 of 2 completed')
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.getByText('1 of 2 completed')).toBeVisible()
  await card.click()
  await expect(page.getByRole('checkbox', { name: 'Draft script' })).toBeChecked()
  const second = page.getByLabel('Checklist item 2')
  await second.fill(' ')
  await expect(button(page, 'Save task')).toBeDisabled()
  await second.fill('Record demo')
  await page.getByRole('checkbox', { name: 'Record demo' }).check()
  await button(page, 'Save task').click()
  await expect(other.getByText('2 of 2 completed')).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'To Do' }).getByText('2 of 2 completed'),
  ).toBeVisible()
  await button(page, 'Move Ship demo').click()
  await page.getByLabel('Column').selectOption('In Progress')
  await button(page, 'Move').click()
  await card.click()
  await button(page, 'Remove Draft script').click()
  await button(page, 'Archive').click()
  await button(page, 'Task archive').click()
  await button(page, 'Restore').click()
  await expect(progress).toHaveText('1 of 1 completed')
  await card.click()
  await button(page, 'Remove Record demo').click()
  await button(page, 'Save task').click()
  await page.reload()
  await expect(card).toBeVisible()
  await expect(progress).toHaveCount(0)
})
test('phone checklist saves a pending item and discards cancelled changes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await add(page, 'Pack')
  await button(page, 'Pack').click()
  await page.getByLabel('New checklist item').fill('Camera')
  await button(page, 'Save task').click()
  await expect(page.getByText('0 of 1 completed')).toBeVisible()
  await button(page, 'Pack').click()
  await page.getByRole('checkbox', { name: 'Camera' }).check()
  await page.getByLabel('New checklist item').fill('x'.repeat(200))
  await button(page, 'Add').click()
  const input = page.getByLabel('New checklist item')
  for (let i = 3; i <= 15; i++) {
    await input.fill('Step ' + i)
    await input.press('Enter')
  }
  await expect(page.getByText('Limit of 15 items reached.')).toBeVisible()
  await expect(input).toHaveCount(0)
  const dialog = page.getByRole('dialog')
  await expect(button(page, 'Save task')).toBeInViewport({ ratio: 1 })
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  page.once('dialog', (prompt) => prompt.accept())
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('0 of 1 completed')).toBeVisible()
})
test('open cards show Overdue after local midnight and clear it when completed', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 4, 2, 23, 59) })
  await page.reload()
  await add(page, 'Review draft')
  await button(page, 'Review draft').click()
  await page.getByLabel('Due date').fill('2026-05-02')
  await button(page, 'Save task').click()
  const date = page.getByRole('article').locator('.due')
  await expect(date).toHaveText('Due today')
  await page.clock.fastForward(61000)
  await expect(date).toHaveText('Overdue · May 2')
  const overdueColour = await date.evaluate((el) => getComputedStyle(el).color)
  await button(page, 'Account and settings').click()
  await button(page, 'Forest').click()
  await button(page, 'Save settings').click()
  await expect(date).toHaveCSS('color', overdueColour)
  await button(page, 'Move Review draft').click()
  await page.getByLabel('Column').selectOption('Done')
  await button(page, 'Move').click()
  await expect(date).toHaveText('Completed today')
})
test('notes autosave, pin, search, archive and keep contents when the task is deleted', async ({
  page,
}) => {
  await add(page, 'Rehearse')
  await button(page, 'Rehearse').click()
  await page.getByRole('dialog').getByText('New note').click()
  await page.getByLabel('Note text').fill('First line\nAgenda for the demo')
  await button(page, 'Pin note').click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Link note to task').locator('option:checked')).toHaveText(
    'Rehearse',
  )
  await page.getByLabel('Search notes').fill('agenda')
  await expect(page.getByText('Pinned', { exact: true })).toBeVisible()
  await button(page, 'Open task').click()
  await button(page, 'Delete task').click()
  await button(page, 'Delete permanently').click()
  await expect(page.getByLabel('Link note to task')).toHaveValue('')
  await expect(page.getByLabel('Note text')).toHaveValue(/Agenda/)
  await button(page, 'Archive note').click()
  await button(page, 'Undo').click()
  await expect(page.getByLabel('Note text')).toHaveValue(/Agenda/)
})
test('tab-local timer survives refresh independently of board changes, prompts only once', async ({
  page,
  context,
}) => {
  await page.clock.install()
  await button(page, 'Start').click()
  await page.clock.fastForward(35000)
  await button(page, 'Pause').click()
  const paused = await page.getByRole('timer').textContent()
  await add(page, 'Create slides')
  await tab(page, 'Notes')
  await page.reload()
  await expect(page.getByRole('timer')).toHaveText(paused!)
  const other = await context.newPage()
  await other.goto('/')
  await expect(button(other, 'Create slides')).toBeVisible()
  await expect(button(other, 'Start')).toBeVisible()
  await button(page, 'Resume').click()
  await page.clock.fastForward(25 * 60000)
  await expect(button(page, 'Start break')).toBeVisible()
  await button(page, 'Start break').click()
  await expect(button(page, 'Skip break')).toBeVisible()
  const result = await page.evaluate(() => JSON.parse(localStorage.getItem('tomatidy.local.v1')!))
  expect(Object.keys(result).sort()).toEqual([
    'blocks',
    'bookmarks',
    'journal',
    'labels',
    'notes',
    'reminders',
    'tasks',
  ])
})
test('older tabs restore progress within the current four-session cycle', async ({ page }) => {
  await page.evaluate(() => {
    const key = 'tomatidy.interval'
    const saved = JSON.parse(sessionStorage.getItem(key)!)
    saved.timer = { state: 'finished', phase: 'work', cycles: 8, remaining: 0, end: 0 }
    sessionStorage.setItem(key, JSON.stringify(saved))
  })
  await page.reload()
  await expect(page.getByText('4 of 4 sessions completed')).toBeVisible()
  await button(page, 'Focus again').click()
  await expect(page.getByText('0 of 4 sessions completed')).toBeVisible()
})
test('custom focus cycles survive refresh and reset only on the next focus', async ({ page }) => {
  await page.clock.install()
  const progress = page.locator('.cycle-progress')
  await expect(progress).toHaveText('0 of 4 sessions completed')
  await button(page, 'Account and settings').click()
  const goal = page.getByRole('spinbutton', { name: 'Focus sessions before a long break' })
  await expect(goal).toHaveValue('4')
  await goal.fill('0')
  await button(page, 'Save settings').click()
  await expect(goal).toBeFocused()
  await goal.fill('2')
  await button(page, 'Save settings').click()
  await page.reload()
  await expect(progress).toHaveText('0 of 2 sessions completed')
  await button(page, 'Start').click()
  await page.clock.fastForward(25 * 60000)
  await expect(progress).toHaveText('1 of 2 sessions completed')
  await button(page, 'Start break').click()
  await page.clock.fastForward(5 * 60000)
  await button(page, 'Start focus').click()
  await button(page, 'Reset').click()
  await button(page, 'Confirm').click()
  await expect(progress).toHaveText('1 of 2 sessions completed')
  await button(page, 'Start').click()
  await page.clock.fastForward(25 * 60000)
  await expect(button(page, 'Long break')).toBeVisible()
  await page.reload()
  await expect(progress).toHaveText('2 of 2 sessions completed')
  await button(page, 'Long break').click()
  await expect(page.getByRole('timer')).toHaveText('15:00')
  await expect(progress).toHaveText('2 of 2 sessions completed')
  await button(page, 'Skip break').click()
  await button(page, 'Confirm').click()
  await button(page, 'Start').click()
  await expect(progress).toHaveText('0 of 2 sessions completed')
})
test('due reminder alerts, snooze, dismissal, missed summary and linked task', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 4, 2, 10, 0, 5) })
  await add(page, 'Send demo')
  await button(page, 'Send demo').click()
  await button(page, 'Remind me').click()
  await page.locator('input[type=datetime-local]').fill('2026-05-02T10:01')
  await button(page, 'Save reminder').click()
  await page.clock.fastForward(56000)
  await button(page, 'Snooze').click()
  await button(page, '10 minutes').click()
  await page.clock.fastForward(610000)
  await page.reload()
  await button(page, 'Review').click()
  await expect(page.getByText('Missed 1')).toBeVisible()
  await button(page, 'Dismiss').click()
  await page.getByRole('button', { name: 'Dismissed 1' }).click()
  await expect(button(page, 'Reschedule')).toBeVisible()
})
test('delete a dismissed reminder without removing its task or other reminders', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 4, 2, 10) })
  await add(page, 'Send invoice')
  await button(page, 'Send invoice').click()
  await button(page, 'Remind me').click()
  await button(page, 'Save reminder').click()
  await tab(page, 'Reminders')
  await button(page, 'Dismiss').click()
  await button(page, 'New reminder').click()
  await page.getByPlaceholder('Remind me to…').fill('Follow up')
  await button(page, 'Save reminder').click()
  await button(page, 'Dismissed 1').click()
  const remove = button(page, 'Delete reminder: Send invoice')
  page.once('dialog', (dialog) => dialog.dismiss())
  await remove.click()
  await expect(remove).toBeVisible()
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(button(page, 'Reschedule')).toBeInViewport({ ratio: 1 })
  await expect(remove).toBeInViewport({ ratio: 1 })
  page.once('dialog', (dialog) => dialog.accept())
  await remove.click()
  await expect(page.getByText('No dismissed reminders.')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Follow up')).toBeVisible()
  await button(page, 'Dismissed').click()
  await expect(page.getByText('No dismissed reminders.')).toBeVisible()
  await tab(page, 'Board')
  await expect(button(page, 'Send invoice')).toBeVisible()
})
test('narrow boards disable dragging and restore it on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await add(page, 'First')
  await add(page, 'Second')
  const handle = button(page, 'Move Second')
  await expect(handle).toHaveAttribute('title', 'Move task')
  await handle.dragTo(button(page, 'First'))
  await expect(page.locator('.task-title')).toHaveText(['First', 'Second'])
  await page.setViewportSize({ width: 1080, height: 760 })
  await expect(handle).toHaveAttribute('title', 'Drag or move')
  await handle.dragTo(page.getByRole('region', { name: 'Done' }).locator('header'))
  await expect(page.locator('[data-lane="Done"] .task-title')).toHaveText('Second')
})
test.describe('touch boards', () => {
  test.use({ hasTouch: true })
  test('allow scrolling over the move button and moving by tap in landscape', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await add(page, 'Review photos')
    const handle = button(page, 'Move Review photos')
    await expect(handle).toHaveAttribute('title', 'Move task')
    await expect(handle).toHaveCSS('touch-action', 'auto')
    await handle.tap()
    await page.getByLabel('Column').selectOption('In Progress')
    await button(page, 'Move').tap()
    await expect(page.locator('[data-lane="In Progress"] .task-title')).toHaveText('Review photos')
  })
})
test('phone navigation, theme, move and notes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await button(page, 'Theme: System').click()
  await add(page, 'A long task title '.repeat(6).trim())
  await page.locator('.grip').click()
  await page.getByLabel('Column').selectOption('Done')
  await button(page, 'Move').click()
  await expect(page.locator('.current .task')).toHaveCount(1)
  await tab(page, 'Notes')
  await button(page, 'New note').first().click()
  await page.getByLabel('Note title').fill('Phone notes')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await button(page, 'Start').click()
  await expect(button(page, 'Pause')).toBeVisible()
  await button(page, 'Back to notes').click()
  await expect(page.getByText('Phone notes')).toBeVisible()
  for (const name of ['Board', 'Reminders', 'Notes']) {
    await tab(page, name)
    await expect(page.getByRole('timer')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
test('failed save keeps draft and offers retry', async ({ page }) => {
  await tab(page, 'Notes')
  await button(page, 'New note').first().click()
  await page.evaluate(() => {
    const orig = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'tomatidy.local.v1') {
        Storage.prototype.setItem = orig
        throw Error('Disk full')
      }
      orig.call(this, key, value)
    }
  })
  await page.getByLabel('Note text').fill('Keep this idea')
  await button(page, 'Retry').click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Note text')).toHaveValue('Keep this idea')
})

test('a conflicting draft can be copied while preserving the other version', async ({ page }) => {
  await tab(page, 'Notes')
  await button(page, 'New note').click()
  await page.getByLabel('Note text').fill('Original note')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.getByLabel('Note text').fill('Latest local draft')
  await page.evaluate(() => {
    const key = 'tomatidy.local.v1'
    const next = JSON.parse(localStorage.getItem(key)!)
    next.notes[0].updated += 500
    next.notes[0].body = 'External edit'
    localStorage.setItem(key, JSON.stringify(next))
    dispatchEvent(new StorageEvent('storage', { key }))
  })
  await button(page, 'Save a copy').click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await expect(page.locator('.note-row')).toHaveCount(2)
  await expect(page.getByLabel('Note text')).toHaveValue('Latest local draft')
  await page.locator('.note-row').filter({ hasText: 'External edit' }).click()
  await expect(page.getByLabel('Note text')).toHaveValue('External edit')
})
test('accent previews are reversible and only saved choices survive a reload', async ({ page }) => {
  const open = button(page, 'Account and settings')
  const active = page.locator('nav [aria-current]')
  const colour = () => active.evaluate((el) => getComputedStyle(el).color)
  const original = await colour()
  await open.click()
  await expect(button(page, 'Tomato')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Ocean').press('Enter')
  await expect.poll(colour).not.toBe(original)
  await page.keyboard.press('Escape')
  await expect.poll(colour).toBe(original)
  await open.click()
  await button(page, 'Violet').click()
  await button(page, 'Save settings').click()
  await page.reload()
  await open.click()
  await expect(button(page, 'Violet')).toHaveAttribute('aria-pressed', 'true')
  const picker = page.getByLabel('Custom accent colour')
  await picker.fill('#36c8bf')
  await button(page, 'Save settings').click()
  await button(page, 'Theme: System').click()
  await page.reload()
  await open.click()
  await expect(picker).toHaveValue('#36c8bf')
  await button(page, 'Tomato').click()
  await button(page, 'Cancel').click()
  await open.click()
  await expect(picker).toHaveValue('#36c8bf')
  await button(page, 'Tomato').click()
  await button(page, 'Save settings').click()
  await expect(page.locator('html')).not.toHaveAttribute('data-custom-accent')
})
test('selected notes follow accent changes while footer colours stay fixed', async ({ page }) => {
  await page.addStyleTag({ content: '* { transition: none !important }' })
  await tab(page, 'Notes')
  await button(page, 'New note').click()
  await page.getByLabel('Note text').fill('Pinned example')
  await button(page, 'Pin note').click()
  const selected = page.locator('.note-row[aria-pressed="true"]')
  await expect(selected).toBeVisible()
  const footerColours = () =>
    page.locator('footer a, footer .support-button').evaluateAll((links) =>
      links.map((link) => {
        const style = getComputedStyle(link)
        return [style.color, style.backgroundColor]
      }),
    )
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const original = await footerColours()
    for (const choice of ['Ocean', 'Tomato']) {
      await button(page, 'Account and settings').click()
      await button(page, choice).click()
      expect(await footerColours()).toEqual(original)
      await button(page, 'Save settings').click()
      const active = await page.locator('nav [aria-current]').evaluate((el) => {
        const style = getComputedStyle(el)
        return { text: style.color, background: style.backgroundColor }
      })
      await expect(selected).toHaveCSS('color', active.text)
      await expect(selected).toHaveCSS('background-color', active.background)
      expect(await footerColours()).toEqual(original)
    }
  }
})
test('settings controls use the active accent with readable text in both themes', async ({
  page,
}) => {
  await page.addStyleTag({ content: '* { transition: none !important }' })
  const start = button(page, 'Start')
  await start.hover()
  await expect(start).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await button(page, 'Account and settings').click()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const choice of [
      'Tomato',
      'Amber',
      'Forest',
      'Ocean',
      'Violet',
      '#ffffff',
      '#000000',
      '#00ff00',
    ]) {
      if (choice.startsWith('#')) await page.getByLabel('Custom accent colour').fill(choice)
      else await button(page, choice).click()
      const accent = await page
        .locator('nav [aria-current]')
        .evaluate((el) => getComputedStyle(el).color)
      await expect(button(page, 'Save settings')).toHaveCSS('background-color', accent)
      await expect(page.locator('.clock-inner .primary')).toHaveCSS(
        'background-color',
        'rgb(255, 255, 255)',
      )
      for (const name of ['Timer chime', 'Reminder sound']) {
        await expect(page.getByRole('switch', { name })).toHaveCSS('background-color', accent)
      }
      await expect(page.locator('.theme-options :checked + span svg')).toHaveCSS('color', accent)
      // Resolve theme-relative CSS colours to sRGB before measuring the rendered contrast.
      const ratios = await page
        .locator('nav [aria-current], .settings .primary')
        .evaluateAll((nodes) => {
          const ctx = document.createElement('canvas').getContext('2d')!
          function luminance(colour: string) {
            ctx.fillStyle = colour
            ctx.fillRect(0, 0, 1, 1)
            const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (byte) => {
              const c = byte / 255
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          return nodes.map((el) => {
            const style = getComputedStyle(el)
            const a = luminance(style.color)
            const b = luminance(style.backgroundColor)
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          })
        })
      expect(ratios).toHaveLength(2)
      expect(Math.min(...ratios), choice + ' in ' + colorScheme).toBeGreaterThanOrEqual(4.5)
    }
  }
})
test('settings fit a small phone and save sound choices only on confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const open = button(page, 'Account and settings')
  const chime = page.getByRole('switch', { name: 'Timer chime' })
  const reminder = page.getByRole('switch', { name: 'Reminder sound' })
  await open.click()
  await expect(button(page, 'Save settings')).toBeInViewport({ ratio: 1 })
  await expect(page.getByLabel('Custom accent colour')).toBeInViewport({ ratio: 1 })
  await expect(reminder).toBeInViewport({ ratio: 1 })
  await page.getByRole('radio', { name: 'Light' }).check()
  await chime.uncheck()
  await button(page, 'Cancel').click()
  await open.click()
  await expect(page.getByRole('radio', { name: 'System' })).toBeChecked()
  await expect(chime).toBeChecked()
  await reminder.uncheck()
  await button(page, 'Save settings').click()
  await page.reload()
  await open.click()
  await expect(chime).toBeChecked()
  await expect(reminder).not.toBeChecked()
  expect(await page.getByRole('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  )
})
test('independent timer durations, reset confirmation and theme persist', async ({ page }) => {
  await button(page, 'Account and settings').click()
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.getByRole('spinbutton', { name: 'Focus', exact: true }).fill('15')
  await button(page, 'Save settings').click()
  await page.reload()
  await expect(page.getByRole('timer')).toHaveText('15:00')
  await expect(button(page, 'Theme: Dark')).toBeVisible()
  await button(page, 'Start').click()
  await button(page, 'Reset').click()
  await button(page, 'Cancel').click()
  await expect(button(page, 'Pause')).toBeVisible()
  await button(page, 'Reset').click()
  await button(page, 'Confirm').click()
  await expect(button(page, 'Start')).toBeVisible()
})
