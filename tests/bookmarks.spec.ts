import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const addLink = (page: Page) => page.getByLabel('Add link', { exact: true })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tomatidy.tour.v1.local', 'seen'))
  await page.goto('/')
  await page.getByRole('link', { name: 'Bookmarks', exact: true }).click()
})

test('save a link in an older workspace, reopen it, search, edit and delete', async ({
  page,
  context,
}) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'tomatidy.local.v1',
      JSON.stringify({
        tasks: [],
        notes: [],
        reminders: [],
        history: [{ id: 'old', created: 1, count: 1, tasks: [{ title: 'Old' }] }],
      }),
    ),
  )
  await page.reload()
  await expect(page).toHaveTitle('Bookmarks · TomaTidy')
  await addLink(page).fill('example.org/demo?q=one#intro')
  await page.getByLabel('Bookmark title').fill('Demo outline')
  await button(page, 'Save link').click()
  await addLink(page).fill('https://example.com')
  await addLink(page).press('Enter')
  await page.reload()
  const links = page.locator('.bookmark a')
  await expect(links.locator('strong')).toHaveText(['example.com', 'Demo outline'])
  const demo = page.getByRole('link', { name: /Demo outline/ })
  const target = 'https://example.org/demo?q=one#intro'
  await expect(demo).toHaveAttribute('href', target)
  await expect(demo).toHaveAttribute('rel', 'noopener noreferrer')
  await context.route('https://example.org/**', (route) =>
    route.fulfill({ body: 'Test destination' }),
  )
  const opening = context.waitForEvent('page')
  await demo.click()
  const opened = await opening
  await expect(opened).toHaveURL(target)
  expect(await opened.evaluate(() => window.opener)).toBeNull()
  await opened.close()
  const search = page.getByLabel('Search bookmarks')
  await search.fill('EXAMPLE.ORG')
  await expect(links).toHaveCount(1)
  await search.fill('outline')
  await expect(demo).toBeVisible()
  await button(page, 'Edit bookmark: Demo outline').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Link', { exact: true }).fill('https://example.org/next')
  await dialog.getByLabel('Bookmark title').fill('Final')
  await button(page, 'Save changes').click()
  await expect(page.getByRole('link', { name: /Final/ })).toHaveAttribute(
    'href',
    'https://example.org/next',
  )
  page.once('dialog', (d) => d.dismiss())
  await button(page, 'Delete bookmark: Final').click()
  page.once('dialog', (d) => d.accept())
  await button(page, 'Delete bookmark: Final').click()
  await page.reload()
  await expect(links).toHaveCount(1)
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('tomatidy.local.v1')!).history[0].id),
  ).toBe('old')
})

test('validate pasted and stored links and avoid duplicates on a narrow phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await addLink(page).fill('javascript:alert(1)')
  await button(page, 'Save link').click()
  await expect(page.getByRole('alert')).toContainText('valid HTTP')
  await addLink(page).fill('example.com')
  await button(page, 'Save link').click()
  await addLink(page).fill('HTTPS://EXAMPLE.COM/')
  await button(page, 'Save link').click()
  await expect(page.getByRole('alert')).toContainText('already')
  await expect(page.locator('.bookmark')).toHaveCount(1)
  await addLink(page).fill('https://example.org/' + 'a'.repeat(300))
  await page.getByLabel('Bookmark title').fill('W'.repeat(200))
  await button(page, 'Save link').click()
  await expect(page.locator('.bookmark')).toHaveCount(2)
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('tomatidy.local.v1')!)
    data.bookmarks[0].url = 'javascript:alert(1)'
    data.reminders = [{ id: 'missed', title: 'Check', dismissed: false, time: 1, taskId: '' }]
    localStorage.setItem('tomatidy.local.v1', JSON.stringify(data))
  })
  await page.reload()
  await expect(page.locator('.bookmark a[href]')).toHaveCount(1)
  await expect(page.locator('.badge')).toHaveText('1')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a stale editor cannot replace a bookmark changed in another tab', async ({
  page,
  context,
}) => {
  await addLink(page).fill('example.org')
  await button(page, 'Save link').click()
  const other = await context.newPage()
  await other.goto('/#bookmarks')
  for (const tab of [page, other]) await button(tab, 'Edit bookmark: example.org').click()
  await other.getByRole('dialog').getByLabel('Bookmark title').fill('Revised')
  await button(other, 'Save changes').click()
  await expect(page.locator('.bookmark strong')).toHaveText('Revised')
  await button(page, 'Save changes').click()
  await expect(page.getByRole('alert')).toContainText('changed elsewhere')
  await button(page, 'Cancel').click()
  await expect(page.locator('.bookmark strong')).toHaveText('Revised')
})
