// What the site loads from public/content (scripts/build-content.ts): the outline once, chunks and the search index
// on demand. Each file is fetched once per page load.
import type { ContentEntity, ContentEvent, ContentPack, PackManifest, SearchIndex } from '@dajiaohuang/orbcraft/content'

const cache = new Map<string, Promise<unknown>>()
function load<T>(file: string): Promise<T> {
  let found = cache.get(file)
  if (!found) {
    found = fetch(`/content/${file}`).then(response => {
      if (!response.ok) throw Error(`${file}: ${response.status}`)
      return response.json()
    })
    found.catch(() => cache.delete(file))
    cache.set(file, found)
  }
  return found as Promise<T>
}

export interface Outline { pack: ContentPack; byId: Map<string, ContentEntity>; events: ContentEvent[] }
let outline: Promise<Outline> | undefined
export function loadOutline(): Promise<Outline> {
  return outline ??= load<ContentPack>('outline.json').then(pack => ({
    pack, byId: new Map((pack.entities ?? []).map(entity => [entity.id, entity])), events: pack.events ?? [],
  }))
}
export const loadSearch = () => load<SearchIndex>('search.json')
export const loadManifest = () => load<PackManifest>('manifest.json')
export async function loadChunkOf(ref: string): Promise<ContentPack | null> {
  const manifest = await loadManifest()
  const chunk = manifest.index?.[ref]
  return chunk ? load<ContentPack>(`chunks/${chunk}.json`) : null
}
