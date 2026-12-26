import { expect, test } from '@playwright/test'

const site = 'https://apoorvjadhav.is-a.dev/TomaTidy/'
const pages = ['', 'privacy.html', 'terms.html']

test.use({ javaScriptEnabled: false })

test('only public pages appear in the sitemap and each has a matching canonical', async ({
  page,
}) => {
  const sitemap = await page.request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const urls = await page.evaluate(
    (xml) => {
      const doc = new DOMParser().parseFromString(xml, 'application/xml')
      return Array.from(
        doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'),
        (loc) => loc.textContent,
      )
    },
    await sitemap.text(),
  )
  expect(urls).toEqual(pages.map((path) => site + path))
  for (const path of pages) {
    await page.goto('/' + path)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site + path)
    await expect(page.locator('h1')).toBeVisible()
  }
})

test('homepage describes TomaTidy and links its policies before JavaScript runs', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('TomaTidy')
  await expect(page.locator('main')).toContainText('Kanban board')
  await expect(page.locator('main')).toContainText('Pomodoro timer')
  for (const path of pages.slice(1)) {
    await expect(page.locator('a[href="./' + path + '"]')).toBeVisible()
  }
  const json = await page.locator('script[type="application/ld+json"]').textContent()
  expect(JSON.parse(json!)).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'TomaTidy',
    url: site,
    image: site + 'og-image.png',
  })
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', site)
})
