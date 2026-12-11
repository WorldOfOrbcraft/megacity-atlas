// Lighthouse-style mobile measurement in a local Chromium-family browser (not Lighthouse itself): 390×844 at DPR 3,
// 4× CPU slowdown, 150 ms RTT, 1.6 Mbps down / 750 kbps up, cold cache. Reports FCP, LCP, the map's first frame
// (performance mark 'map-drawn') and bytes transferred, median of RUNS runs per route.
//   bun scripts/perf/measure.ts [origin] [runs]   (serve the build with scripts/perf/serve.ts)
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2] ?? 'http://127.0.0.1:4318', runs = Number(process.argv[3] ?? 5)
const routes = ['/', '/entries/afterlife', '/chronicle']
const executablePath = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p))
const browser = await chromium.launch({ executablePath })
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const results: Record<string, unknown>[] = []
for (const route of routes) {
  const samples: { fcp: number; lcp: number; map: number; bytes: number; js: number }[] = []
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
    let bytes = 0, js = 0
    const urls = new Map<string, string>()
    cdp.on('Network.requestWillBeSent', e => urls.set(e.requestId, e.request.url))
    cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; if (urls.get(e.requestId)?.endsWith('.js')) js += e.encodedDataLength })
    await page.addInitScript(`window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})`)
    await page.goto(origin + route, { waitUntil: 'load' })
    if (route === '/') await page.waitForFunction(() => performance.getEntriesByName('map-drawn').length > 0, null, { timeout: 60000 })
    await page.waitForTimeout(1500)
    const m = await page.evaluate(() => ({
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
      lcp: (window as unknown as { __lcp: number }).__lcp,
      map: performance.getEntriesByName('map-drawn')[0]?.startTime ?? 0,
    }))
    samples.push({ ...m, bytes, js })
    await context.close()
  }
  const row = { route, fcp: Math.round(median(samples.map(s => s.fcp))), lcp: Math.round(median(samples.map(s => s.lcp))), mapDrawn: Math.round(median(samples.map(s => s.map))), kbTransferred: Math.round(median(samples.map(s => s.bytes)) / 1024), kbJs: Math.round(median(samples.map(s => s.js)) / 1024) }
  results.push(row)
  console.log(JSON.stringify(row))
}
await browser.close()
