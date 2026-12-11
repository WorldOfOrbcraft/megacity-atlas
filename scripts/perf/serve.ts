// Serves a build as the host would: text files Brotli-compressed at quality 11 when the client accepts Brotli (the
// files precompressAssets writes), .bin as stored (gzipped by the build), index.html for the site's routes, and the
// cache headers of vercel.json. For measurements only.
//   bun scripts/perf/serve.ts [dist] [port]
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'

const root = process.argv[2] ?? 'dist', port = Number(process.argv[3] ?? 4318)
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.svg': 'image/svg+xml' }
const compressed = new Map<string, Uint8Array>()
Bun.serve({
  port,
  fetch(request) {
    const url = new URL(request.url)
    let file = join(root, decodeURIComponent(url.pathname))
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html')
    const ext = extname(file)
    const headers: Record<string, string> = { 'content-type': types[ext] ?? 'application/octet-stream' }
    headers['cache-control'] = url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
    let body: Uint8Array = readFileSync(file)
    const key = `${file}:${statSync(file).mtimeMs}`
    if (/\.(js|css|json|html)$/.test(file) && /\bbr\b/.test(request.headers.get('accept-encoding') ?? '')) {
      if (!compressed.has(key)) compressed.set(key, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }))
      body = compressed.get(key)!
      headers['content-encoding'] = 'br'
      headers.vary = 'Accept-Encoding'
    }
    return new Response(body as Uint8Array<ArrayBuffer>, { headers })
  },
})
console.log(`serving ${root} at http://127.0.0.1:${port}`)
