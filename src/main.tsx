// The shell: Orbcraft's SiteShell (skip link, header, navigation, search, language, the notice every page carries) and
// its router; each page is its own chunk. The brand, the words and the notice are the site's own.
import '@dajiaohuang/orbcraft/styles/tokens.css'
import '@dajiaohuang/orbcraft/styles/base.css'
import '@dajiaohuang/orbcraft/styles/components.css'
import '@dajiaohuang/orbcraft/styles/ui.css'
import '@dajiaohuang/orbcraft/styles/kit.css'
import '@dajiaohuang/orbcraft/styles/themes/parchment.css'
import { localized } from '@dajiaohuang/orbcraft/content'
import { LanguageToggle, SearchBox, SiteShell, usePath, useLanguage, type LanguageOption, type NavItem } from '@dajiaohuang/orbcraft/react/shell'
import { StrictMode, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { LangContext, NOTICE, type Lang } from './i18n'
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

const LANGUAGES: LanguageOption<Lang>[] = [{ id: 'zh', label: '中文', name: '中文', lang: 'zh-Hans' }, { id: 'en', label: 'EN', name: 'English' }]
function route(path: string) {
  if (path === '/' || path === '') return <MapPage />
  if (path.startsWith('/chronicle')) return <ChroniclePage />
  if (path.startsWith('/entries/')) return <EntryPage id={decodeURIComponent(path.slice(9))} />
  if (path.startsWith('/entries') || path.startsWith('/search')) return <IndexPage />
  if (path.startsWith('/about')) return <AboutPage />
  return <IndexPage />
}

function App() {
  const [lang, setLang] = useLanguage<Lang>({ languages: LANGUAGES, storageKey: 'megacity-lang', initial: 'zh' })
  const path = usePath()
  const t = (en: string, zh: string) => (lang === 'zh' ? zh : en)
  const nav: NavItem[] = LINKS.map(([to, en, zh]) => ({ to, label: t(en, zh), match: to === '/entries' ? p => p.startsWith(to) || p.startsWith('/search') : undefined }))
  return (
    <LangContext.Provider value={lang}>
      <SiteShell className="site" layout="wide"
        brand={t('Megacity Atlas', '巨型都市地图集')}
        nav={nav}
        search={<SearchBox action="/search" placeholder={t('Search districts, places, gangs, events…', '搜索城区、地标、帮派、事件…')}
          labels={{ search: t('Search', '搜索'), submit: t('Search', '搜索') }} />}
        language={<LanguageToggle languages={LANGUAGES} value={lang} onChange={setLang} labels={{ switchTo: l => `Switch language / 切换语言: ${l.name}` }} />}
        notice={localized(NOTICE, lang)}
        labels={{ skip: t('Skip to content', '跳到正文'), navigation: t('Main', '主导航'), loading: t('Loading…', '载入中…') }}>
        {route(path)}
      </SiteShell>
    </LangContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
