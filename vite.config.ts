// splitModules builds d3-geo and d3-array per group of declarations, so the chunks loaded on demand carry only the
// d3 they use; copySharedChunks copies small chunks that only on-demand chunks share into each of them; and
// firstScreenGuard fails the build if a module that only import() reaches lands in the shell's chunks.
import { copySharedChunks, firstScreenGuard, splitModules } from '@dajiaohuang/orbcraft/bundler'
import { gzipSync } from 'node:zlib'
import { defineConfig, type Plugin, type Rollup } from 'vite'

// Hosts compress text types only: the built .bin assets are stored gzipped and src/map/atlas.ts inflates them with
// the browser's DecompressionStream (the dev server serves the plain files, which the loader takes as they are).
function gzipBinaryAssets(): Plugin {
  return {
    name: 'megacity-gzip-binary-assets', apply: 'build',
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) if (item.type === 'asset' && item.fileName.endsWith('.bin')) item.source = gzipSync(item.source, { level: 9 })
    },
  }
}

// Each page is its own chunk behind the shell. So that the first screen does not wait for the shell to run before
// it fetches its page, the built index.html starts the route's chunks from an inline script as module preloads, and
// the map route also its atlas and the content outline.
const ROUTES: [prefix: string, page: string, exact?: boolean][] = [
  ['/', 'MapPage', true], ['/chronicle', 'ChroniclePage'], ['/entries/', 'EntryPage'],
  ['/entries', 'IndexPage'], ['/search', 'IndexPage'], ['/about', 'AboutPage'],
]
function routePreload(): Plugin {
  return {
    name: 'megacity-route-preload', apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        const bundle = context.bundle as Rollup.OutputBundle | undefined
        if (!bundle) return
        const chunks = Object.values(bundle).filter((item): item is Rollup.OutputChunk => item.type === 'chunk')
        const entry = chunks.find(chunk => chunk.isEntry)!
        const byFile = new Map(chunks.map(chunk => [chunk.fileName, chunk]))
        const files = (page: string) => {
          const root = chunks.find(chunk => chunk.isDynamicEntry && chunk.name === page)
          if (!root) throw Error(`route-preload: no chunk for ${page}`)
          const seen = new Set<string>()
          const visit = (file: string) => {
            if (seen.has(file) || file === entry.fileName || entry.imports.includes(file)) return
            seen.add(file)
            byFile.get(file)?.imports.forEach(visit)
          }
          visit(root.fileName)
          return [...seen]
        }
        const assets = Object.values(bundle).filter(item => item.type === 'asset' && item.fileName.endsWith('.bin')).map(item => item.fileName)
        const table = ROUTES.map(([prefix, page, exact]) => [prefix, exact ? 1 : 0, files(page)])
        const script = `{const p=location.pathname,r=${JSON.stringify(table)}.find(([x,e])=>e?p===x:p.startsWith(x)),` +
          `a=(h,r,s)=>{const l=document.createElement('link');l.rel=r;l.href=h;if(s){l.as=s;l.crossOrigin='anonymous'}document.head.append(l)};` +
          `for(const f of r?r[2]:[])a('/'+f,'modulepreload');` +
          `if(p==='/'){for(const f of ${JSON.stringify(assets)})a('/'+f,'preload','fetch');a('/content/outline.json','preload','fetch')}}`
        return [{ tag: 'script', children: script, injectTo: 'head-prepend' }]
      },
    },
  }
}

export default defineConfig({
  plugins: [splitModules(), copySharedChunks(), firstScreenGuard(), routePreload(), gzipBinaryAssets()],
  build: { target: 'es2022', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
})
