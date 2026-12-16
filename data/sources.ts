// Works the atlas's statements rest on, in two families: the tabletop game (R. Talsorian Games) and the video game
// (CD PROJEKT RED). The atlas quotes none of them; entries are written in the editors' words.
import type { SourceRecord } from '@dajiaohuang/orbcraft/content'

export type Family = 'rtg' | 'cdpr'
export const SOURCES: (SourceRecord & { family?: Family })[] = [
  {"id": "kabuki-guide", "title": "Kabuki – Watson (Cyberpunk 2077 location guide)", "publisher": "Game-Maps.com", "url": "https://game-maps.com/C77/Kabuki-Map.asp"},
  { id: 'cdpr-fcg', title: 'Fan Content Guidelines', publisher: 'CD PROJEKT RED', url: 'https://www.cdprojektred.com/en/fan-content', accessed: '2026-12-11' },
  { id: 'rtg-hcp', title: 'Homebrew Content Policy', publisher: 'R. Talsorian Games', url: 'https://rtalsoriangames.com/homebrew-content-policy/', accessed: '2026-12-11' },
  { id: 'cp2013', title: 'Cyberpunk (tabletop role-playing game, later called Cyberpunk 2013)', publisher: 'R. Talsorian Games', year: 1988, family: 'rtg' },
  { id: 'cp2020', title: 'Cyberpunk 2020 (tabletop role-playing game)', publisher: 'R. Talsorian Games', year: 1990, family: 'rtg' },
  { id: 'nc-sourcebook', title: 'Night City (sourcebook for Cyberpunk 2020)', publisher: 'R. Talsorian Games', year: 1991, family: 'rtg' },
  { id: 'firestorm', title: 'Firestorm: Stormfront and Firestorm: Shockwave (Cyberpunk 2020 supplements)', publisher: 'R. Talsorian Games', family: 'rtg' },
  { id: 'cp-red', title: 'Cyberpunk RED (core rulebook)', publisher: 'R. Talsorian Games', year: 2020, family: 'rtg' },
  { id: 'cp2077', title: 'Cyberpunk 2077 (video game)', publisher: 'CD PROJEKT RED', year: 2020, family: 'cdpr' },
  { id: 'cp2077-pl', title: 'Cyberpunk 2077: Phantom Liberty (expansion)', publisher: 'CD PROJEKT RED', year: 2023, family: 'cdpr' },
]
export const SOURCE_IDS = new Set(SOURCES.map(source => source.id))
export const familyOf = (id: string) => SOURCES.find(source => source.id === id)?.family
