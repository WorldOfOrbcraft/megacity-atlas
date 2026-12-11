import { createContext, useContext } from 'react'

export type Lang = 'zh' | 'en'
export interface Text { en: string; zh: string }
export const LangContext = createContext<Lang>('zh')
export const useLang = () => useContext(LangContext)
/** Text in the reader's language, falling back to the other one. */
export const pick = (text: Partial<Text> | undefined, lang: Lang): string => (text?.[lang] ?? text?.[lang === 'zh' ? 'en' : 'zh'] ?? '')
export const useT = () => {
  const lang = useLang()
  return (en: string, zh: string) => (lang === 'zh' ? zh : en)
}

export { NOTICE } from './world/notice'
