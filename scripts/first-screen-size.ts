// The JavaScript and CSS the home page (the map) loads before its first screen, at Brotli quality 11: the entry
// script, its static imports and the route's preloaded chunks (from the built index.html). Fails above the budget.
//   bun scripts/first-screen-size.ts [dist]
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'

const BUDGET = 160 * 1024
const root = process.argv[2] ?? 'dist'
const html = readFileSync(join(root, 'index.html'), 'utf8')
const files = new Set<string>()
for (const m of html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)) files.add(m[1])
const table = JSON.parse(html.match(/r=(\[\[.*?\]\]\]?)\.find/)![1]) as [string, number, string[]][]
for (const file of table.find(([prefix]) => prefix === '/')![2]) files.add(file)
let total = 0, raw = 0
const rows = [...files].map(file => {
  // After `orbcraft-site precompress` the file is in assets-identity/.
  const bytes = readFileSync(existsSync(join(root, file)) ? join(root, file) : join(root, file.replace(/^assets\//, 'assets-identity/')))
  const br = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
  total += br; raw += bytes.length
  return `${file.padEnd(44)} ${String(bytes.length).padStart(8)} ${String(br).padStart(8)}`
})
console.log(rows.join('\n'))
console.log(`first screen: ${files.size} files, ${raw} B raw, ${total} B Brotli 11 (budget ${BUDGET} B)`)
if (total > BUDGET) process.exit(1)
