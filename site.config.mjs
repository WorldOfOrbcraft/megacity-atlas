// The site for Orbcraft's site kit (`orbcraft-site`): vercel.json, precompression, the checks, the local server and
// the smoke test, from one configuration.
//   orbcraft-site vercel [--check]   write vercel.json (or fail when it differs)
//   orbcraft-site precompress        Brotli 11 copies of /assets and /content, with the extensions vercel.json serves
//   orbcraft-site check              vercel.json against the build, .vercelignore, docs/licensing.md
//   orbcraft-site serve              the build as vercel.json serves it (measurements)
//   orbcraft-site smoke [--shots d]  every route at desktop and phone size, failing on any error
import { defineSite } from '@dajiaohuang/orbcraft/site'

const mapDrawn = { mark: 'map-drawn', canvas: true }

export default defineSite({
  routes: ['/', '/chronicle', '/entries', '/entries/afterlife', '/search', '/about'],
  vercel: {
    buildCommand: 'bun run build && orbcraft-site precompress',
    // Content files keep their names between builds: revalidated (no-cache), not immutable. The built .bin of the
    // atlas are compressed with the scripts (the default extensions include the data ones).
    precompressed: ['/assets', { path: '/content', hashed: false }],
    spa: ['/chronicle', '/entries', '/entries/:id', '/search', '/about'],
  },
  // The map page's first screen at Brotli as sent (orbcraft-site size): the shell and the map route's preloaded chunks,
  // with the atlas and the outline it fetches reported apart. Reported only: no size budget since orbcraft 0.25.0.
  firstScreen: { from: 'html', route: '/', data: [/\/assets\/.*\.bin$/, '/content/outline.json'] },
  // Measure each route; only the map receives canvas gestures.
  perf: {pages: ['/', '/chronicle', '/entries', '/entries/afterlife', '/entries/maelstrom', '/search?q=afterlife', '/about'], runs: 3, preset: 'mobile', mark: null,
    interactions: {'/': {map: 'canvas', steps: [{kind: 'drag', by: {dx: 160, dy: 90}}, {kind: 'wheel', deltaY: -240}], settleMs: 300}}},
  smoke: {
    context: { locale: 'zh-CN' },
    routes: [
      { path: '/?focus=kabuki-allen-south', name: 'local-detail', mark: 'map-drawn', canvas: true, selector: '.map-card h2',
        act: async page => {
          const card = page.locator('.map-card')
          const canvas = page.locator('canvas')
          const box = await canvas.boundingBox()
          const panel = await card.boundingBox()
          if (box.width <= 600 && panel.y < box.y + box.height - 1) throw Error('Mobile card overlaps the map')
          const heading = await card.locator('h2').textContent()
          await card.getByRole('button', { name: '关闭' }).click()
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
          await page.waitForFunction(expected => document.querySelector('.map-card h2')?.textContent === expected, heading)
          const before = await canvas.evaluate(node => node.toDataURL())
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
          await page.mouse.down()
          await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 15, { steps: 8 })
          await page.waitForTimeout(120)
          await page.mouse.up()
          await page.waitForFunction(previous => document.querySelector('canvas').toDataURL() !== previous, before)
        } },
      {
        path: '/', name: 'map', ...mapDrawn,
        // A click on the map opens a district's card; the projection switch draws again.
        act: async page => {
          const box = await page.locator('canvas').boundingBox()
          await page.mouse.click(box.x + box.width * 0.42, box.y + box.height * 0.45)
          await page.waitForSelector('.map-card h2', { timeout: 5000 })
          await page.selectOption('select', 'orthographic')
          await page.waitForTimeout(300)
        },
      },
      { path: '/?turf=1', name: 'turf', ...mapDrawn, selector: '.legend li' },
      { path: '/chronicle', name: 'chronicle', selector: ['.chronicle li', '.dating'] },
      { path: '/entries', name: 'entries', selector: '.list li' },
      { path: '/entries/afterlife', name: 'entry', selector: ['.prose p', '.claim'] },
      { path: '/entries/maelstrom', name: 'faction', selector: ['.prose p', '.tags li'] },
      { path: '/search?q=%E6%B2%83%E6%A3%AE', name: 'search-zh', selector: '.list li a' },
      { path: '/search?q=afterlife', name: 'search-en', selector: '.list li a' },
      { path: '/about', name: 'about', selector: 'h1' },
    ],
  },
})
