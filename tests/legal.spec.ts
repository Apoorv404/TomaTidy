import { test, expect } from '@playwright/test'

const policies = [
  ['Terms of Service', 'terms.html'],
  ['Privacy Policy', 'privacy.html'],
] as const

for (const signedOut of [true, false]) {
  test(
    'legal links open separately from the ' + (signedOut ? 'landing page' : 'workspace'),
    async ({ page }) => {
      if (signedOut) {
        await page.route('**/src/main.tsx', (route) =>
          route.continue({
            url: new URL('/tests/landing.fixture.tsx', route.request().url()).href,
          }),
        )
      }
      await page.addInitScript(() => {
        localStorage.setItem('tomatidy.tour.v1.local', 'seen')
        localStorage.setItem('tomatidy.preferences', JSON.stringify({ theme: 'Dark' }))
      })
      await page.goto('/')
      const source = page.getByRole('button', {
        name: signedOut ? 'Continue with Google' : 'Start',
        exact: true,
      })
      await expect(source).toBeVisible()
      if (!signedOut) await source.click()
      const footer = page.getByRole('contentinfo')
      await footer.getByRole('button', { name: 'Support TomaTidy' }).click()
      const chooser = page.getByRole('dialog', { name: 'Support TomaTidy' })
      await expect(chooser.getByRole('link')).toHaveCount(2)
      await chooser.getByRole('button', { name: 'Close' }).click()
      await expect(chooser).toHaveCount(0)
      for (const [name, file] of policies) {
        const link = footer.getByRole('link', { name, exact: true })
        await expect(link).toHaveAttribute('href', './' + file)
        const opening = page.waitForEvent('popup')
        await link.click()
        const policy = await opening
        await expect(policy.getByRole('heading', { level: 1 })).toHaveText(name)
        await expect(policy.locator('html')).toHaveCSS('color-scheme', 'dark')
        expect(await policy.evaluate(() => window.opener)).toBeNull()
        await policy.reload()
        await expect(policy).toHaveTitle(name + ' · TomaTidy')
        await policy.close()
      }
      await expect(
        signedOut ? source : page.getByRole('button', { name: 'Pause', exact: true }),
      ).toBeVisible()
      await page.setViewportSize({ width: 320, height: 650 })
      expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    },
  )
}

test.describe('public documents', () => {
  test.use({ javaScriptEnabled: false })
  test('work without app scripts or sign-in, including on narrow phones', async ({ page }) => {
    const external: string[] = []
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue()
      external.push(url.hostname)
      return route.abort()
    })
    await page.goto('/terms.html')
    for (const [name, file] of policies) {
      const nav = page.getByRole('navigation', { name: 'Legal pages' })
      if (file === 'privacy.html') await nav.getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
      await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
      const article = page.getByRole('article')
      await expect(article).toContainText('does not sell your data to third parties')
      await expect(article).toContainText('train AI models')
      await expect(article).toContainText('Settings → Delete account')
      await expect(article).toContainText('Delete permanently')
      await expect(article.locator('#changes')).toContainText(
        'notify you before changes take effect',
      )
      await expect(article.locator('#changes')).toContainText('obtain any required consent')
      const email = 'jadhavapoorv2244@gmail.com'
      await expect(page.getByRole('link', { name: email, exact: true })).toHaveAttribute(
        'href',
        'mailto:' + email,
      )
      const contents = page.getByRole('navigation', { name: 'On this page' })
      await expect(contents).toBeVisible()
      for (const link of await contents.getByRole('link').all()) {
        const target = await link.getAttribute('href')
        await expect(page.locator(target + ' h2')).toHaveText(await link.innerText())
      }
      await page.setViewportSize({ width: 320, height: 568 })
      await expect(nav).toBeVisible()
      await expect(page.getByRole('link', { name: 'Back to TomaTidy' })).toHaveAttribute(
        'href',
        './',
      )
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await page.setViewportSize({ width: 1080, height: 760 })
    }
    expect(external).toEqual([])
  })
})
