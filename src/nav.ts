import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
const notify = () => { for (const listener of listeners) listener() }
addEventListener('popstate', notify)
export function navigate(to: string) {
  if (to === location.pathname + location.search) return
  history.pushState(null, '', to)
  scrollTo(0, 0)
  notify()
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname)
export const useSearch = () => useSyncExternalStore(subscribe, () => location.search)
