// The shell: header, language switch, routes and the notice every page carries. Each page is its own chunk.
import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LangContext, NOTICE, pick, type Lang } from './i18n'
import { Link } from './link'
import { navigate, usePath } from './nav'
import './style.css'

const MapPage = lazy(() => import('./pages/MapPage'))
const ChroniclePage = lazy(() => import('./pages/ChroniclePage'))
const EntryPage = lazy(() => import('./pages/EntryPage'))
const IndexPage = lazy(() => import('./pages/IndexPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))

const LINKS: [string, string, string][] = [
  ['/', 'Map', '地图'], ['/chronicle', 'Chronicle', '编年'],
  ['/entries', 'Entries', '条目'], ['/about', 'About', '关于'],
]

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('megacity-lang')
    if (saved === 'en' || saved === 'zh') return saved
  } catch { /* storage unavailable */ }
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : navigator.language ? 'en' : 'zh'
}

function route(path: string) {
  if (path === '/' || path === '') return <MapPage />
  if (path.startsWith('/chronicle')) return <ChroniclePage />
  if (path.startsWith('/entries/')) return <EntryPage id={decodeURIComponent(path.slice(9))} />
  if (path.startsWith('/entries') || path.startsWith('/search')) return <IndexPage />
  if (path.startsWith('/about')) return <AboutPage />
  return <IndexPage />
}

function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const path = usePath()
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'
    try { localStorage.setItem('megacity-lang', lang) } catch { /* storage unavailable */ }
  }, [lang])
  const [query, setQuery] = useState('')
  const isMap = path === '/' || path === ''
  return (
    <LangContext.Provider value={lang}>
      <header className="bar">
        <Link to="/" className="brand">{lang === 'zh' ? '巨型都市地图集' : 'Megacity Atlas'}</Link>
        <nav>{LINKS.map(([to, en, zh]) => (
          <Link key={to} to={to} className={(to === '/' ? isMap : path.startsWith(to)) ? 'active' : undefined}>{lang === 'zh' ? zh : en}</Link>
        ))}</nav>
        <form className="search" role="search" onSubmit={event => { event.preventDefault(); navigate(`/search?q=${encodeURIComponent(query)}`) }}>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={lang === 'zh' ? '搜索城区、地标、帮派、事件…' : 'Search districts, places, gangs, events…'} aria-label={lang === 'zh' ? '搜索' : 'Search'} />
        </form>
        <button className="lang" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} aria-label="Switch language / 切换语言">{lang === 'zh' ? 'EN' : '中文'}</button>
      </header>
      <main className={isMap ? 'main map-main' : 'main'}>
        <Suspense fallback={<p className="loading">{lang === 'zh' ? '载入中…' : 'Loading…'}</p>}>{route(path)}</Suspense>
      </main>
      <footer className="notice">{pick(NOTICE, lang)}</footer>
    </LangContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
