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
  await page.goto('/')
  await expect(page.getByText('My board')).toBeVisible()
})
test('a missing nested page returns 404 and links back to the board', async ({ page }) => {
  const response = await page.goto('missing/nested/page')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to TomaTidy' }).click()
  await expect(page.getByText('My board')).toBeVisible()
})
test('footer links open the creator profiles separately from the workspace', async ({ page }) => {
  const footer = page.getByRole('contentinfo')
  for (const [name, url] of [
    ['GitHub', 'https://github.com/Apoorv404'],
    ['Buy Me a Coffee', 'https://buymeacoffee.com/apoorvjadhav'],
    ['Buy Me a Chai', 'https://www.buymeachai.in/apoorv'],
  ]) {
    const link = footer.getByRole('link', { name, exact: true })
    await expect(link).toHaveAttribute('href', url)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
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
  expect(Object.keys(result).sort()).toEqual(['notes', 'reminders', 'tasks'])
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
test('independent timer durations, reset confirmation and theme persist', async ({ page }) => {
  await button(page, 'Account and settings').click()
  await page.getByLabel('Appearance').selectOption('Dark')
  await page.getByLabel('Focus', { exact: true }).fill('15')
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
