import { test, expect } from '@playwright/test'

test('guest board and timer are temporary and isolated from other features', async ({ page }) => {
  await page.route('**/src/main.tsx', (route) =>
    route.continue({ url: new URL('/tests/landing.fixture.tsx', route.request().url()).href }),
  )
  await page.goto('/#planner')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const enter = button('Continue as guest')
  await enter.click()
  await expect(page.locator('nav [aria-disabled="true"]')).toHaveCount(4)
  await expect(button('Board history')).toHaveCount(0)
  for (const width of [1080, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.setViewportSize({ width: 1080, height: 760 })
  await page.goto('/#notes')
  for (const key of ['2', '3', '4', '5', ',', 'h']) await page.keyboard.press(key)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button('Start').click()
  await button('Pause').click()
  await button('Add task to To Do').click()
  const field = page.getByPlaceholder('Task title')
  await field.fill('Transient task')
  await field.press('Enter')
  await button('Transient task').click()
  await expect(page.getByRole('dialog').getByText(/note|reminder/i)).toHaveCount(0)
  await button('Close').click()
  await expect(button('Transient task')).toBeVisible()
  expect(
    await page.evaluate(() => [
      localStorage.getItem('tomatidy.local.v1'),
      sessionStorage.getItem('tomatidy.interval'),
    ]),
  ).toEqual([null, null])
  await button('Leave guest mode').click()
  await button('Cancel').click()
  await expect(button('Transient task')).toBeVisible()
  await button('Leave guest mode').click()
  await button('Clear and leave').click()
  await expect(button('Continue with Google')).toBeVisible()
  await enter.click()
  await expect(button('Transient task')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 740 })
  await button('Add task to To Do').click()
  const longTitle = 'Long task title '.repeat(10).trim()
  await field.fill(longTitle)
  await field.press('Enter')
  await expect(button(longTitle)).toBeVisible()
  await button('Start').click()
  await expect(button('Pause')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('timer')).toBeInViewport({ ratio: 1 })
  await page.reload()
  await enter.click()
  await expect(button('Start')).toBeVisible()
  await expect(button(longTitle)).toHaveCount(0)
})
