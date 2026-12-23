import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const prompt = (page: Page) => page.getByRole('dialog', { name: 'Delete TomaTidy account?' })
const confirmation = (page: Page) => page.getByLabel('Type DELETE to confirm')
async function open(page: Page, query = '') {
  await page.goto('/' + query)
  await button(page, 'Account and settings').click()
  await button(page, 'Delete account').click()
  await expect(prompt(page)).toContainText('maya@example.com')
}

test('local workspaces do not offer account deletion', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tomatidy.tour.v1.local', 'seen'))
  await page.goto('/')
  await button(page, 'Account and settings').click()
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await expect(button(page, 'Delete account')).toHaveCount(0)
})

test.describe('signed-in deletion with simulated Google verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/src/main.tsx', (route) =>
      route.continue({
        url: new URL('/tests/sign-out.fixture.tsx', route.request().url()).href,
      }),
    )
  })
  test('requires verification and a separate typed confirmation, keeping local data', async ({
    page,
  }) => {
    await open(page)
    await expect(prompt(page).getByRole('button', { name: 'Cancel' })).toBeFocused()
    await expect(button(page, 'Delete permanently')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(button(page, 'Save settings')).toBeVisible()
    await button(page, 'Delete account').click()
    await button(page, 'Verify with Google').click()
    await confirmation(page).fill('DELETE')
    await prompt(page).getByRole('button', { name: 'Cancel' }).click()
    await button(page, 'Delete account').click()
    await expect(button(page, 'Delete permanently')).toHaveCount(0)
    await button(page, 'Verify with Google').click()
    await confirmation(page).fill('delete')
    await expect(button(page, 'Delete permanently')).toBeDisabled()
    await page.evaluate(() => {
      localStorage.setItem('tomatidy.local.v1', 'separate workspace')
      localStorage.setItem('tomatidy.tour.v1.another', 'seen')
    })
    await confirmation(page).fill('DELETE')
    await button(page, 'Delete permanently').click()
    await expect(page.getByRole('status')).toContainText('have been deleted')
    expect(
      await page.evaluate(() => [
        localStorage.getItem('tomatidy.local.v1'),
        localStorage.getItem('tomatidy.tour.v1.another'),
        localStorage.getItem('tomatidy.tour.v1.sample'),
        localStorage.getItem('tomatidy.deleting.sample'),
        sessionStorage.getItem('tomatidy.interval'),
      ]),
    ).toEqual(['separate workspace', 'seen', null, null, null])
  })
  test('wrong Google account and cancelled popup never advance to deletion', async ({ page }) => {
    for (const query of ['?mismatch', '?cancel']) {
      await open(page, query)
      await button(page, 'Verify with Google').click()
      await expect(prompt(page).getByRole('alert')).toContainText('No deletion started')
      await expect(confirmation(page)).toHaveCount(0)
      expect(await page.evaluate(() => localStorage.getItem('tomatidy.deleting.sample'))).toBeNull()
    }
  })
  test('interruption on mobile requires fresh confirmation even after a reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await open(page, '?interrupted')
    await button(page, 'Verify with Google').click()
    await confirmation(page).fill('DELETE')
    expect(await prompt(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(button(page, 'Delete permanently')).toBeInViewport({ ratio: 1 })
    await button(page, 'Delete permanently').click()
    await expect(prompt(page).getByRole('alert')).toContainText('Couldn’t finish')
    await page.goto('/')
    await expect(prompt(page)).toContainText('earlier attempt')
    await expect(confirmation(page)).toHaveCount(0)
    await button(page, 'Verify with Google').click()
    await expect(confirmation(page)).toHaveValue('')
    await confirmation(page).fill('DELETE')
    await button(page, 'Delete permanently').click()
    await expect(page.getByText(/workspace have been deleted/)).toBeVisible()
  })
  test('expired verification requires another Google check before any deletion', async ({
    page,
  }) => {
    await page.clock.install()
    await open(page)
    await button(page, 'Verify with Google').click()
    await confirmation(page).fill('DELETE')
    await page.clock.fastForward(121000)
    await button(page, 'Delete permanently').click()
    await expect(prompt(page).getByRole('alert')).toContainText('Verification expired')
    await expect(button(page, 'Verify with Google')).toBeEnabled()
    expect(await page.evaluate(() => localStorage.getItem('tomatidy.deleting.sample'))).toBeNull()
  })
  test('pending deletion cannot be dismissed or submitted twice', async ({ page }) => {
    await open(page, '?busy')
    await button(page, 'Verify with Google').click()
    await confirmation(page).fill('DELETE')
    await button(page, 'Delete permanently').click()
    await page.keyboard.press('Escape')
    await expect(prompt(page).getByRole('status')).toContainText('50')
    await expect(prompt(page).getByRole('button', { name: 'Close' })).toBeDisabled()
    await expect(button(page, 'Delete permanently')).toHaveCount(0)
  })
  test('failed saves block deletion', async ({ page }) => {
    await page.goto('/?unsaved')
    await button(page, 'Add task to To Do').click()
    await page.getByPlaceholder('Task title').fill('Draft')
    await page.getByPlaceholder('Task title').press('Enter')
    await expect(button(page, 'Retry')).toBeVisible()
    await button(page, 'Account and settings').click()
    await button(page, 'Delete account').click()
    await expect(button(page, 'Verify with Google')).toBeDisabled()
  })
})
