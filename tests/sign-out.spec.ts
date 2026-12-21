import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.route('**/src/main.tsx', (route) =>
    route.continue({ url: new URL('/tests/sign-out.fixture.tsx', route.request().url()).href }),
  )
})

test('sign-out stays centered and fits its contents on desktop and phones', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Account and settings').click()
  await button(page, 'Sign out').click()
  const prompt = page.getByRole('dialog', { name: 'Sign out of TomaTidy?' })
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(prompt).toBeInViewport({ ratio: 1 })
    const layout = await prompt.evaluate((dialog) => {
      const box = dialog.getBoundingClientRect()
      return {
        offset: Math.abs(box.top + box.height / 2 - innerHeight / 2),
        extraSpace: dialog.clientHeight - dialog.querySelector('.dialog-body')!.clientHeight,
        overflow: dialog.scrollWidth - dialog.clientWidth,
      }
    })
    expect(layout.offset).toBeLessThan(1)
    expect(Math.abs(layout.extraSpace)).toBeLessThan(2)
    expect(layout.overflow).toBe(0)
  }
})

test('sign-out requires confirmation and cancelling preserves settings edits', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Account and settings').click()
  const minutes = page.getByRole('spinbutton', { name: 'Focus', exact: true })
  await minutes.fill('32')
  await button(page, 'Sign out').click()
  const prompt = page.getByRole('dialog', { name: 'Sign out of TomaTidy?' })
  const cancel = prompt.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeFocused()
  await cancel.click()
  await expect(minutes).toHaveValue('32')
  await button(page, 'Sign out').click()
  await page.keyboard.press('Escape')
  await expect(minutes).toHaveValue('32')
  await button(page, 'Sign out').click()
  await button(page, 'Confirm sign out').click()
  await expect(page.getByText('Signed out', { exact: true })).toBeVisible()
})

test('warn about unsaved work and keep the confirmation accessible on phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/?unsaved')
  await button(page, 'Add task to To Do').click()
  await page.getByPlaceholder('Task title').fill('Test draft')
  await page.getByPlaceholder('Task title').press('Enter')
  await expect(button(page, 'Retry')).toBeVisible()
  await button(page, 'Account and settings').click()
  await button(page, 'Sign out').click()
  await expect(page.getByText(/Unsaved changes may be lost/)).toBeVisible()
  await expect(button(page, 'Confirm sign out')).toBeInViewport({ ratio: 1 })
})

test('sign-out failure allows retry or cancel', async ({ page }) => {
  await page.goto('/?fail')
  await button(page, 'Account and settings').click()
  await button(page, 'Sign out').click()
  await button(page, 'Confirm sign out').click()
  await expect(page.getByText(/Sign out failed/)).toBeVisible()
  await expect(button(page, 'Confirm sign out')).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Sign out')).toBeVisible()
})
