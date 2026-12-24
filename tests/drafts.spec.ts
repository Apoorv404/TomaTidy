import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const warns = (page: Page) =>
  page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))

async function stayOnPage(page: Page, action: 'reload' | 'close') {
  let prompt: string | undefined
  page.once('dialog', async (dialog) => {
    prompt = dialog.type()
    await dialog.dismiss()
  })
  if (action === 'reload') await page.evaluate(() => window.location.reload())
  else await page.close({ runBeforeUnload: true })
  await expect.poll(() => prompt).toBe('beforeunload')
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tomatidy.tour.v1.local', 'seen'))
  await page.goto('/')
  await expect(page.getByText('My board')).toBeVisible()
})

test('archived tasks are filterable without offering them for new links', async ({ page }) => {
  await page.evaluate(() => {
    const task = {
      id: '1',
      title: 'Past project',
      archived: true,
      lane: 'To Do',
      description: '',
      priority: 'None',
      due: '',
      position: 1,
      created: 1,
      completed: 0,
    }
    const note = {
      id: 'a',
      taskId: task.id,
      title: 'Linked',
      body: '',
      updated: 2,
      archived: false,
      pinned: false,
    }
    localStorage.setItem(
      'tomatidy.local.v1',
      JSON.stringify({
        tasks: [task],
        notes: [note, { ...note, id: 'b', title: 'Independent', taskId: '', updated: 3 }],
        reminders: [],
      }),
    )
  })
  await page.reload()
  await page.getByRole('link', { name: 'Notes' }).click()
  const filter = page.getByLabel('Filter by task')
  const link = page.getByLabel('Link note to task')
  await expect(link.locator('option[value="1"]')).toHaveCount(0)
  await filter.selectOption({ label: 'Past project (archived)' })
  await expect(page.locator('.note-row strong')).toHaveText(['Linked'])
  await expect(link).toHaveValue('1')
  await filter.selectOption('')
  await expect(page.locator('.note-row')).toHaveCount(2)
})

test('quick add, task and reminder drafts warn until saved or discarded', async ({ page }) => {
  await button(page, 'Add task to To Do').click()
  const quick = page.getByLabel('Task title')
  await quick.fill('Prepare')
  await expect.poll(() => warns(page)).toBe(true)
  page.once('dialog', (d) => d.dismiss())
  await quick.press('Escape')
  await expect(quick).toHaveValue('Prepare')
  await quick.press('Enter')
  await button(page, 'Prepare').click()
  await expect.poll(() => warns(page)).toBe(false)
  await page.getByLabel('New checklist item').fill('Slides')
  await stayOnPage(page, 'reload')
  await expect(page.getByLabel('New checklist item')).toHaveValue('Slides')
  await button(page, 'Save task').click()
  await expect.poll(() => warns(page)).toBe(false)
  await button(page, 'Prepare').click()
  await button(page, 'Remind me').click()
  const title = page.getByPlaceholder('Remind me to…')
  await expect.poll(() => warns(page)).toBe(false)
  await title.fill('Bring slides')
  await stayOnPage(page, 'close')
  await expect(title).toHaveValue('Bring slides')
  page.once('dialog', (d) => d.dismiss())
  await button(page, 'Cancel').click()
  await expect(title).toHaveValue('Bring slides')
  await page.evaluate(() => (location.hash = 'reminders'))
  await expect(page.getByRole('heading', { name: 'Reminders' })).toBeVisible()
  await expect(title).toHaveValue('Bring slides')
  page.once('dialog', (d) => d.accept())
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => warns(page)).toBe(false)
})

test('a remote dismissal or deletion cannot be undone by a stale editor', async ({
  page,
  context,
}) => {
  await page.getByRole('link', { name: /^Reminders/ }).click()
  await button(page, 'New reminder').click()
  const title = page.getByPlaceholder('Remind me to…')
  await title.fill('Conference')
  await button(page, 'Tomorrow at 9 AM').click()
  await button(page, 'Save reminder').click()
  await button(page, 'Conference').click()
  await title.fill('My unsaved change')
  const other = await context.newPage()
  await other.goto('/#reminders')
  await button(other, 'Upcoming 1').click()
  await button(other, 'Dismiss').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('changed elsewhere')
  await expect(title).toHaveValue('My unsaved change')
  await expect(button(page, 'Save reminder')).toBeDisabled()
  await expect(button(page, 'Delete reminder')).toBeDisabled()
  await button(other, 'Dismissed 1').click()
  other.once('dialog', (d) => d.accept())
  await button(other, 'Delete reminder: Conference').click()
  await expect(button(page, 'Dismissed')).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Edit reminder' })).toBeVisible()
  await expect(button(page, 'Save reminder')).toBeDisabled()
  page.once('dialog', (d) => d.accept())
  await button(page, 'Cancel').click()
  await expect.poll(() => warns(page)).toBe(false)
})

test('snoozing in another tab blocks a stale edit and preserves the new time', async ({
  page,
  context,
}) => {
  await page.getByRole('link', { name: /^Reminders/ }).click()
  await button(page, 'New reminder').click()
  await page.getByPlaceholder('Remind me to…').fill('Check in')
  await button(page, 'Tomorrow at 9 AM').click()
  await button(page, 'Save reminder').click()
  await button(page, 'Check in').click()
  const other = await context.newPage()
  await other.goto('/#reminders')
  await button(other, 'Upcoming 1').click()
  await button(other, 'Snooze').click()
  await other.getByLabel('Or pick a time').fill('2099-10-10T09:30')
  await expect.poll(() => warns(other)).toBe(true)
  await other.getByRole('dialog').getByRole('button', { name: 'Snooze' }).click()
  await expect.poll(() => warns(other)).toBe(false)
  await expect(button(page, 'Save reminder')).toBeDisabled()
  await button(page, 'Cancel').click()
  await button(page, 'Check in').click()
  await expect(page.getByLabel('Date and time')).toHaveValue('2099-10-10T09:30')
})

test('a save checks local storage even before a change reaches the live view', async ({ page }) => {
  await page.getByRole('link', { name: /^Reminders/ }).click()
  await button(page, 'New reminder').click()
  const title = page.getByPlaceholder('Remind me to…')
  await title.fill('Talk')
  await button(page, 'Tomorrow at 9 AM').click()
  await button(page, 'Save reminder').click()
  await button(page, 'Talk').click()
  await title.fill('Older draft')
  await page.evaluate(() => {
    const key = 'tomatidy.local.v1'
    const data = JSON.parse(localStorage.getItem(key)!)
    data.reminders[0].title = 'Newer edit'
    localStorage.setItem(key, JSON.stringify(data))
  })
  await button(page, 'Save reminder').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('changed elsewhere')
  await expect(title).toHaveValue('Older draft')
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('tomatidy.local.v1')!).reminders[0].title,
    ),
  ).toBe('Newer edit')
})
