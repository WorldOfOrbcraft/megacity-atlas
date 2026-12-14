import { createContext, useContext } from 'react'
import { localized, type LocalizedText } from '@dajiaohuang/orbcraft/content'

export type Lang = 'zh' | 'en'
export interface Text { en: string; zh: string }
export const LangContext = createContext<Lang>('zh')
export const useLang = () => useContext(LangContext)
/** Text in the reader's language, else English, else the first non-empty text (localized of orbcraft/content). */
export const pick = (text: Partial<Text> | undefined, lang: Lang): string => localized(text as LocalizedText | undefined, lang)
export const useT = () => {
  const lang = useLang()
  return (en: string, zh: string) => (lang === 'zh' ? zh : en)
}

export { NOTICE } from './world/notice'
