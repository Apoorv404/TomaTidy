import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tour = (page: Page) => page.locator('.quick-tour')
async function start(page: Page) {
  await page.goto('/')
  await expect(tour(page)).toHaveAccessibleName('Welcome to TomaTidy')
  await button(page, 'Start tour').click()
}

test('first visit, practice actions, finish and create the first real task', async ({ page }) => {
  await start(page)
  const session = () => page.evaluate(() => sessionStorage.getItem('tomatidy.interval'))
  const initial = await session()
  await tour(page).getByRole('button', { name: 'Start', exact: true }).click()
  await expect(tour(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  await button(page, 'Next').click()
  await expect(tour(page).getByText(/Drag a sample/)).toBeVisible()
  const progress = tour(page).getByRole('region', { name: 'In Progress' })
  await tour(page).getByText('Charge camera batteries').dragTo(progress.locator('header'))
  await expect(progress.locator('.task-title')).toHaveCount(2)
  await button(page, 'Next').click()
  await tour(page).getByRole('button', { name: 'Add task to To Do' }).click()
  const field = tour(page).getByPlaceholder('Task title')
  await field.fill('Temporary task')
  await field.press('Enter')
  await expect(tour(page)).toContainText('Step 4 of 6')
  await expect(page.locator('nav a[aria-current]')).toHaveText('Notes')
  await button(page, 'Back').click()
  await expect(tour(page)).toContainText('Step 3 of 6')
  await page.keyboard.press('ArrowRight')
  await button(page, 'Next').click()
  await expect(page.locator('nav a[aria-current]')).toHaveText('Reminders')
  await button(page, 'Next').click()
  await button(page, 'Finish').click()
  await expect(tour(page).locator('.tour-welcome')).toBeInViewport({ ratio: 1 })
  expect(await session()).toBe(initial)
  expect(await page.evaluate(() => localStorage.getItem('tomatidy.local.v1'))).toBeNull()
  await button(page, 'Create your first task').click()
  const title = page.getByPlaceholder('Task title')
  await expect(title).toBeFocused()
  await title.fill('A real task')
  await title.press('Enter')
  await page.reload()
  await expect(page.locator('.task-title')).toHaveText(['A real task'])
  await expect(tour(page)).toHaveCount(0)
})

test('skip persists and Settings can replay without changing the tab or active timer', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Skip for now').click()
  await page.reload()
  await button(page, 'Start').click()
  await page.getByRole('link', { name: 'Notes' }).click()
  await button(page, 'Account and settings').click()
  await button(page, 'Replay quick tour').click()
  await button(page, 'Start tour').click()
  await page.keyboard.press('Escape')
  await expect(tour(page)).toHaveCount(0)
  await expect(page.locator('nav a[aria-current]')).toHaveText('Notes')
  await expect(button(page, 'Pause')).toBeVisible()
})

test('existing workspace does not get the welcome screen', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'tomatidy.local.v1',
      JSON.stringify({
        notes: [],
        reminders: [],
        tasks: [{ id: '1', title: 'Existing', lane: 'To Do', priority: 'Low', description: '' }],
      }),
    ),
  )
  await page.goto('/')
  await expect(button(page, 'Existing')).toBeVisible()
  await expect(tour(page)).toHaveCount(0)
})

test.describe('phone tour', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, colorScheme: 'dark' })
  test('move by tapping, resize, and skip', async ({ page }) => {
    await start(page)
    await button(page, 'Next').tap()
    await expect(tour(page).getByText(/Tap the arrows/)).toBeVisible()
    await button(page, 'Move Charge camera batteries').tap()
    await page.getByLabel('Column').selectOption('Done')
    await button(page, 'Move').tap()
    await expect(tour(page).locator('.current .task-title')).toHaveCount(2)
    for (let i = 2; i <= 6; i++) {
      await expect(tour(page)).toContainText('Step ' + i + ' of 6')
      await expect(tour(page).locator('.tour-tip')).toBeInViewport({ ratio: 1 })
      await expect(tour(page).locator('.tour-ring')).toBeInViewport()
      if (i < 6) await button(page, 'Next').tap()
    }
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(tour(page).locator('.tour-tip')).toBeInViewport({ ratio: 1 })
    await button(page, 'Skip tour').tap()
    await expect(page.locator('main .task')).toHaveCount(0)
    await expect(tour(page)).toHaveCount(0)
  })
})
