// Run from the project root with node scripts/og-image.mjs.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const font = readFileSync('node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2')
const svg = name => readFileSync(`public/${name}.svg`, 'utf8')
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.setContent(`<!doctype html>
    <style>
      @font-face {
        font-family: Outfit;
        src: url(data:font/woff2;base64,${font.toString('base64')}) format('woff2');
        font-weight: 100 900;
      }
      body {
        margin: 0;
        height: 100vh;
        background: radial-gradient(ellipse at 76% 50%, #ffe7d1, transparent 53%), #fffcf5;
        font-family: Outfit, sans-serif;
        color: #202635;
      }
      header { position: absolute; top: 106px; left: 70px }
      header svg { width: 262px; height: auto }
      h1 {
        position: absolute;
        left: 72px;
        top: 226px;
        margin: 0;
        font-size: 74px;
        line-height: 1.08;
        font-weight: 745;
        letter-spacing: -0.035em;
      }
      span { color: #ed503b; position: relative }
      span svg { position: absolute; left: 0; width: 100%; bottom: -4px }
      p { position: absolute; top: 459px; left: 75px; margin: 0; font-size: 30px; font-weight: 500; color: #505363 }
      b { color: #ed503b; margin: 0 5px }
      aside { position: absolute; width: 560px; right: 53px; top: 99px }
    </style>
    <header>${svg('TomaTidy-light')}</header>
    <h1>Plan your day.<br>Find your <span>focus.<svg viewBox="0 0 180 16">
      <path fill="currentColor" d="M2 11Q77 -6 174 6Q183 8 175 10Q107 5 9 16Q-2 17 2 11Z"/>
    </svg></span></h1>
    <p>Kanban <b>+</b> Planner <b>+</b> Pomodoro</p>
    <aside>${svg('focus')}</aside>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'public/og-image.png' })
} finally {
  await browser.close()
}
