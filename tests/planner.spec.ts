import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const journal = (page: Page) => page.getByLabel('Journal entry', { exact: true })
const planner = (page: Page) => page.getByRole('link', { name: /^Planner/ })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2028-01-31T08:00:00'))
  await page.addInitScript(() => localStorage.setItem('tomatidy.tour.v1.local', 'seen'))
  await page.goto('/#planner')
})

async function delayedJournal(page: Page, hold = false) {
  await page.route('**/src/main.tsx*', (route) =>
    route.continue({ url: new URL('/tests/journal.fixture.tsx', route.request().url()).href }),
  )
  if (hold) await page.goto('/?hold#planner')
  else await page.reload()
  const status = page.locator('.day-journal [role=status]')
  const savedText = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('tomatidy.local.v1') || '{}').journal?.[0]?.body,
    )
  const deliver = () => page.evaluate(() => window.dispatchEvent(new Event('deliver-journal')))
  const acknowledge = () =>
    page.evaluate(() => window.dispatchEvent(new Event('acknowledge-journal')))
  return { status, savedText, deliver, acknowledge }
}

test('one tab can keep writing before journal snapshots catch up', async ({ page }) => {
  const { status, savedText, deliver } = await delayedJournal(page)

  await journal(page).fill('First sentence')
  await expect.poll(savedText).toBe('First sentence')
  await journal(page).fill('First sentence and more')
  await expect.poll(savedText).toBe('First sentence and more')
  await expect(status).toHaveText('Saved')
  await deliver()
  await expect(journal(page)).toHaveValue('First sentence and more')
  await journal(page).press('End')
  await journal(page).pressSequentially('!')
  await expect.poll(savedText).toBe('First sentence and more!')
  await deliver()
  await deliver()
  await expect(status).toHaveText('Saved')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(journal(page)).toHaveValue('First sentence and more!')
})

test('typing during a save survives delayed updates and returning to a date', async ({ page }) => {
  const { status, savedText, deliver, acknowledge } = await delayedJournal(page, true)
  await journal(page).fill('Draft')
  await expect.poll(savedText).toBe('Draft')
  await journal(page).fill('Draft extended')
  await acknowledge()
  await expect.poll(savedText).toBe('Draft extended')
  await acknowledge()
  await expect(status).toHaveText('Saved')
  await button(page, 'Next day').click()
  await expect(journal(page)).toHaveValue('')
  await deliver()
  await button(page, 'Previous day').click()
  await expect(journal(page)).toHaveValue('Draft extended')
  await deliver()
  await expect(journal(page)).toHaveValue('Draft extended')
  page.once('dialog', (dialog) => dialog.accept())
  await button(page, 'Delete journal entry').click()
  await expect.poll(savedText).toBeUndefined()
  await acknowledge()
  await expect(status).toHaveText('Autosaves')
  await expect(journal(page)).toHaveValue('')
  await journal(page).fill('A fresh start')
  await expect.poll(savedText).toBe('A fresh start')
  await acknowledge()
  await deliver()
  await expect(journal(page)).toHaveValue('A fresh start')
  await deliver()
  await expect(status).toHaveText('Saved')
})

test('journal saves the correct day on quick switches, reload and deletion', async ({ page }) => {
  await journal(page).fill('Monday reflection')
  await button(page, 'Next month').click()
  await expect(page.locator('.planner h1')).toContainText('February 29')
  await expect(journal(page)).toHaveValue('')
  await journal(page).fill('Leap day')
  await button(page, 'Next day').click()
  await expect(journal(page)).toHaveValue('')
  await button(page, 'Previous day').click()
  await expect(journal(page)).toHaveValue('Leap day')
  await page.reload()
  await expect(journal(page)).toHaveValue('Monday reflection')
  await button(page, 'Next month').click()
  await expect(button(page, 'February 29, 2028, journal entry')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  page.once('dialog', (dialog) => dialog.accept())
  await button(page, 'Delete journal entry').click()
  await expect(journal(page)).toHaveValue('')
  await button(page, 'Today').click()
  await expect(journal(page)).toHaveValue('Monday reflection')
})

test('plan from the board, mix in reminders, then copy a snapshot into the journal', async ({
  page,
}) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'tomatidy.local.v1',
      JSON.stringify({
        tasks: [
          {
            id: 't',
            title: 'Call supplier',
            description: '',
            due: '2028-01-31',
            position: 1,
            lane: 'To Do',
            archived: false,
            completed: 0,
            priority: 'None',
            created: 1,
          },
        ],
        notes: [],
        reminders: [
          {
            id: 'r',
            title: 'Send invoice',
            time: +new Date('2028-01-31T10:30:00'),
            taskId: '',
            dismissed: false,
          },
        ],
      }),
    )
  })
  await page.reload()
  await button(page, 'Schedule Call supplier').click()
  await expect(page.getByLabel('Board task')).toHaveValue('t')
  await button(page, 'Save block').click()
  await button(page, 'Add block').click()
  await page.getByLabel('Block title').fill('Breakfast')
  await page.getByLabel('End time').fill('08:30')
  await expect(button(page, 'Save block')).toBeDisabled()
  await page.getByLabel('Start time').fill('08:00')
  await button(page, 'Save block').click()
  await expect(page.locator('.agenda-item .bare')).toHaveText([
    'Breakfast',
    'Call supplier',
    'Send invoice',
  ])
  await button(page, 'Insert agenda').click()
  await expect(journal(page)).toHaveValue(/Breakfast[\s\S]+Call supplier[\s\S]+Send invoice/)
  await page.locator('.agenda-item').getByText('Call supplier').click()
  await page.getByRole('dialog').getByLabel('Title', { exact: true }).fill('Call Pat')
  await button(page, 'Save task').click()
  await button(page, 'Edit block: Call Pat').click()
  await page.getByLabel('Date', { exact: true }).fill('2028-02-01')
  await button(page, 'Save block').click()
  await expect(button(page, 'Edit block: Call Pat')).toBeVisible()
  await expect(journal(page)).toHaveValue('')
  await page.reload()
  await expect(button(page, 'Schedule Call Pat')).toBeVisible()
  const done = page.getByRole('checkbox', { name: 'Call Pat' })
  await done.check()
  await page.reload()
  await expect(done).toBeChecked()
  await done.uncheck()
  await expect(done).not.toBeChecked()
  await expect(journal(page)).toHaveValue(/Call supplier/)
  await button(page, 'Edit block: Breakfast').click()
  page.once('dialog', (dialog) => dialog.accept())
  await button(page, 'Delete time block').click()
  await expect(page.locator('.agenda-item .bare')).toHaveText(['Send invoice'])
})

test('failed saves retain the draft across tabs and detect a conflicting revision', async ({
  page,
  context,
}) => {
  await journal(page).fill('Original')
  await expect(page.locator('.day-journal [role=status]')).toHaveText('Saved')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'tomatidy.local.v1') {
        Storage.prototype.setItem = original
        throw Error('Disk full')
      }
      original.call(this, key, value)
    }
  })
  await journal(page).fill('Local draft')
  await expect(button(page, 'Retry')).toBeVisible()
  await page.getByRole('link', { name: 'Notes', exact: true }).click()
  const other = await context.newPage()
  await other.clock.setFixedTime(new Date('2028-01-31T09:00:00'))
  await other.goto('/#planner')
  await journal(other).fill('Remote revision')
  await expect(other.locator('.day-journal [role=status]')).toHaveText('Saved')
  await planner(page).click()
  await button(page, 'Retry').click()
  await expect(button(page, 'Use saved entry')).toBeVisible()
  await expect(journal(page)).toHaveValue('Local draft')
  await button(page, 'Use saved entry').click()
  await expect(journal(page)).toHaveValue('Remote revision')
})

test('phone calendar, block dialog and journal fit on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await button(page, 'Show calendar').click()
  await button(page, 'Next month').click()
  await button(page, 'February 14, 2028').click()
  await button(page, 'Add block').click()
  await page.getByLabel('Block title').fill('W'.repeat(200))
  await button(page, 'Save block').click()
  await button(page, 'Journal').click()
  await expect(journal(page)).toBeFocused()
  await journal(page).fill('Good day')
  await expect(page.locator('.day-journal [role=status]')).toHaveText('Saved')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
