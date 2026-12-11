// Opens each page of a built site in a real browser and checks that it renders without errors; saves screenshots.
//   bun scripts/smoke.ts [base URL] [screenshot dir]   (the site served by `vite preview`)
// Uses the installed Microsoft Edge or Chrome (set BROWSER to another executable).
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:4173'
const shots = process.argv[3]
const candidates = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium']
const executablePath = candidates.find(path => path && existsSync(path))
if (!executablePath) throw Error('smoke: no browser found; set BROWSER')
if (shots) mkdirSync(shots, { recursive: true })
const browser = await chromium.launch({ executablePath })
const failures: string[] = []
const pages: [string, string, (page: import('playwright-core').Page) => Promise<void>][] = [
  ['/', 'map', async page => {
    await page.waitForFunction(() => performance.getEntriesByName('map-drawn').length > 0, null, { timeout: 15000 })
    const box = await page.locator('canvas').boundingBox()
    await page.mouse.click(box!.x + box!.width * 0.42, box!.y + box!.height * 0.45)
    await page.waitForSelector('.map-card h2', { timeout: 5000 })
    await page.selectOption('select', 'orthographic')
    await page.waitForTimeout(300)
  }],
  ['/chronicle', 'chronicle', async page => { await page.waitForSelector('.chronicle li'); await page.waitForSelector('.dating') }],
  ['/entries', 'entries', async page => { await page.waitForSelector('.list li') }],
  ['/entries/afterlife', 'entry', async page => { await page.waitForSelector('.prose p'); await page.waitForSelector('.claim') }],
  ['/entries/maelstrom', 'faction', async page => { await page.waitForSelector('.prose p'); await page.waitForSelector('.tags li') }],
  ['/?turf=1', 'turf', async page => { await page.waitForFunction(() => performance.getEntriesByName('map-drawn').length > 0, null, { timeout: 15000 }); await page.waitForSelector('.legend li') }],
  ['/search?q=%E6%B2%83%E6%A3%AE', 'search-zh', async page => { await page.waitForSelector('.list li a') }],
  ['/search?q=afterlife', 'search-en', async page => { await page.waitForSelector('.list li a') }],
  ['/about', 'about', async page => { await page.waitForSelector('h1') }],
]
for (const viewport of [{ width: 1280, height: 860, tag: 'desktop' }, { width: 390, height: 844, tag: 'phone' }]) {
  const context = await browser.newContext({ viewport, locale: 'zh-CN' })
  for (const [path, name, act] of pages) {
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(String(error)))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    try {
      await page.goto(base + path, { waitUntil: 'load' })
      await act(page)
      if (shots) await page.screenshot({ path: `${shots}/${viewport.tag}-${name}.png` })
    } catch (error) { errors.push(String(error).split('\n')[0]) }
    if (errors.length) failures.push(`${viewport.tag} ${path}: ${errors.join(' | ')}`)
    await page.close()
  }
  await context.close()
}
await browser.close()
if (failures.length) { console.error(failures.join('\n')); process.exit(1) }
console.log(`smoke: ${pages.length * 2} page loads without errors`)
