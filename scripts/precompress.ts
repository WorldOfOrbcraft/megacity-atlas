// After the build on the host (Vercel buildCommand): scripts, stylesheets and JSON at Brotli quality 11, moved to
// <dir>-br/ and <dir>-identity/ by Orbcraft's precompressAssets; vercel.json (scripts/vercel-json.ts) serves them.
//   bun scripts/precompress.ts [dist]
import { precompressAssets } from '@dajiaohuang/orbcraft/bundler'
import { PRECOMPRESSED } from './vercel-json'

const root = process.argv[2] ?? 'dist'
for (const dir of ['assets', 'content']) {
  const result = await precompressAssets({ dir: `${root}/${dir}`, include: PRECOMPRESSED })
  console.log(`precompress ${dir}: ${result.files.length} files, ${result.bytes} → ${result.brotli} B`)
}
