// Writes vercel.json from Orbcraft's vercelBrotliRoutes, so the rewrites match what scripts/precompress.ts moves.
//   bun scripts/vercel-json.ts           write it
//   bun scripts/vercel-json.ts --check   fail if the committed file differs
import { readFileSync, writeFileSync } from 'node:fs'
import { vercelBrotliRoutes } from '@dajiaohuang/orbcraft/bundler'

/** Only scripts, stylesheets and JSON are precompressed; the rewrites name the same extensions. */
export const PRECOMPRESSED = /\.(?:js|css|json)$/
const extensions = ['js', 'css', 'json']
const assets = vercelBrotliRoutes({ path: '/assets', extensions })
// Content files keep their names between builds: revalidate them.
const content = vercelBrotliRoutes({ path: '/content', extensions, cacheControl: 'no-cache' })
const pages = ['/chronicle', '/entries', '/entries/:id', '/search', '/about']
const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: 'vite',
  installCommand: 'bun install --frozen-lockfile',
  buildCommand: 'bun run build && bun scripts/precompress.ts dist',
  rewrites: [...assets.rewrites, ...content.rewrites, ...pages.map(source => ({ source, destination: '/index.html' }))],
  headers: [
    ...assets.headers, ...content.headers,
    // Everything without a hash in its name: the HTML of every route.
    { source: '/((?!assets|content).*)', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
}
const text = JSON.stringify(config, null, 2) + '\n'
if (import.meta.main) {
  if (process.argv.includes('--check')) {
    if (readFileSync('vercel.json', 'utf8') !== text) { console.error('vercel.json is stale: run bun scripts/vercel-json.ts'); process.exit(1) }
    console.log('vercel.json: up to date')
  } else writeFileSync('vercel.json', text)
}
