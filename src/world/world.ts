// The world definition: frames, the year count and the vocabulary of the atlas's content packs.
import { defineWorld, fictionalTimeSystem, type ContentProfile } from '@dajiaohuang/orbcraft/content'
import { frames } from './frames'
import { NOTICE } from './notice'

/**
 * The setting counts years as we do (its history parts from ours in the late twentieth century), but its dates
 * are fiction, so the atlas keeps them in a fictional time system. Axis value = EPOCH − year (larger is older).
 */
export const EPOCH = 2100
export const settingYears = fictionalTimeSystem('setting-years', { en: 'Setting years (AD, alternate history)', zh: '设定纪年（公元，架空历史）' }, {
  id: 'AD', label: { en: 'Years AD of the setting’s alternate history', zh: '设定架空历史中的公元年份' },
  era: { en: '', zh: '' }, epochOffset: EPOCH,
})
export const yearToAxis = (year: number) => EPOCH - year
export const axisToYear = (value: number) => EPOCH - value

const label = (en: string, zh: string) => ({ en, zh })
const mapped = {
  layer: { kind: 'enum', values: ['subdistricts', 'districts'], label: label('Map layer', '地图图层') },
  group: { kind: 'string', label: label('District', '城区') },
  region: { kind: 'ref', label: label('Sub-district', '街区') },
} as const
export const cityProfile: ContentProfile = {
  id: 'megacity-atlas', label: label('Megacity atlas', '巨型都市地图集'),
  entityTypes: [
    { id: 'district', label: label('District', '城区'), expects: ['body'], attributes: mapped },
    { id: 'subdistrict', label: label('Sub-district', '街区'), expects: ['body'], attributes: mapped },
    { id: 'water', label: label('Water', '水域'), expects: ['body'], attributes: mapped },
    { id: 'site', label: label('Site', '地点'), expects: ['places', 'body'], attributes: mapped },
    { id: 'landmark', label: label('Landmark', '地标'), extends: 'site' },
    { id: 'building', label: label('Building', '建筑'), extends: 'site' },
    { id: 'venue', label: label('Bar or club', '酒吧与夜店'), extends: 'site' },
    { id: 'faction', label: label('Faction', '势力'), expects: ['body'], attributes: { turf: { kind: 'string', label: label('Turf', '地盘') } } },
    { id: 'gang', label: label('Gang', '帮派'), extends: 'faction' },
    { id: 'nomads', label: label('Nomad clan', '游牧家族'), extends: 'faction' },
    { id: 'corporation', label: label('Corporation', '公司'), extends: 'faction' },
  ],
  eventKinds: [
    { id: 'founding', label: label('Founding', '建城') }, { id: 'war', label: label('War', '战争') },
    { id: 'attack', label: label('Attack or bombing', '袭击与爆炸') }, { id: 'assassination', label: label('Assassination', '刺杀') },
    { id: 'collapse', label: label('Collapse', '崩溃') }, { id: 'treaty', label: label('Treaty', '条约') },
    { id: 'politics', label: label('Politics', '政局') }, { id: 'heist', label: label('Heist or raid', '劫案与突袭') },
  ],
  relationTypes: [
    { id: 'part-of', label: label('part of', '属于'), inverse: { id: 'has-part', label: label('includes', '包括') } },
    { id: 'present-in', label: label('present in', '活动于'), inverse: { id: 'hosts', label: label('home to', '盘踞势力') } },
  ],
}

export const cityWorld = defineWorld({
  id: 'megacity', title: { en: 'The megacity of the Cyberpunk setting', zh: '《赛博朋克》设定中的巨型都市' }, nature: 'fictional', frames, primaryFrame: 'earth',
  time: settingYears, profiles: [cityProfile], notice: NOTICE,
})
