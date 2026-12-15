// splitModules builds d3-geo and d3-array per group of declarations, so the chunks loaded on demand carry only the
// d3 they use; copySharedChunks copies small chunks that only on-demand chunks share into each of them; and
// firstScreenGuard fails the build if a module that only import() reaches lands in the shell's chunks.
import { copySharedChunks, firstScreenGuard, routePreload, splitModules } from '@dajiaohuang/orbcraft/bundler'
import { defineConfig } from 'vite'

// Each page is its own chunk behind the shell. So that the first screen does not wait for the shell to run before
// it fetches its page, the built index.html starts the route's chunks from an inline script as module preloads, and
// the map route also its atlas (.bin assets) and the content outline (public/). Orbcraft's routePreload (0.24.0:
// public files as data, checked at build time) writes the script and .vite/route-preload.json for the size report.
const preload = routePreload({
  checkData: 'error',
  routes: [
    { path: '/', chunks: ['MapPage'], data: [/\.bin$/, { public: 'content/outline.json' }] },
    { path: '/chronicle', chunks: ['ChroniclePage'] },
    { path: /^\/entries\//, chunks: ['EntryPage'] },
    { path: '/entries', exact: true, chunks: ['IndexPage'] },
    { path: '/search', chunks: ['IndexPage'] },
    { path: '/about', chunks: ['AboutPage'] },
  ],
})

export default defineConfig({
  plugins: [splitModules(), copySharedChunks(), firstScreenGuard(), preload],
  build: { target: 'es2022', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
})
