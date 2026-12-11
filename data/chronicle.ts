// Events of the city's history in the setting's own years (AD, alternate history). The two families of sources,
// the tabletop game (R. Talsorian Games) and the video game (CD PROJEKT RED), are dated side by side: `datings` has
// one row per family that dates the event, with the works it rests on. Where the rows disagree the chronicle shows
// both and the event spans them; where only one family speaks, only its row is shown.
//
// Confidence is the editors' confidence in the year: high where the year is stated in a core book or plainly in
// the game, medium where it is the commonly given year the editors could not pin to one page, low where it is
// approximate. Events the editors could not date with a source are left out (docs/remaining.md lists them).
import type { Confidence } from '@dajiaohuang/orbcraft/content'
import type { Family } from './sources'

export interface Dating { family: Family; start: number; end?: number; sources: string[]; note?: { en: string; zh: string } }
export interface ChronicleEvent {
  id: string; kind: string; confidence: Confidence; approximate?: boolean
  title: { en: string; zh: string }; summary: { en: string; zh: string }; places?: string[]
  datings: Dating[]
}

export const CHRONICLE: ChronicleEvent[] = [
  { id: 'founding', kind: 'founding', confidence: 'medium', places: ['city-center'],
    title: { en: 'Richard Night begins building his city', zh: '理查德·奈特开始建城' },
    summary: { en: 'The developer Richard Night starts to build a planned city on the bay of a small coastal town in Northern California, meant as a clean, safe corporate city. The city later takes his name.', zh: '开发商理查德·奈特在北加州一座海滨小镇的海湾上开始兴建一座规划城市，设想它是一座洁净、安全的公司之城。城市后来以他的名字命名。' },
    datings: [{ family: 'rtg', start: 1994, sources: ['nc-sourcebook', 'cp-red'], note: { en: 'the year commonly given from the tabletop timeline', zh: '桌游年表中通行的年份' } }] },
  { id: 'night-assassinated', kind: 'assassination', confidence: 'medium', places: ['city-center'],
    title: { en: 'Richard Night is murdered', zh: '理查德·奈特遇害' },
    summary: { en: 'Richard Night is killed before his city is finished. The murder is never officially solved; the corporations and the organised crime that had moved in take the city over in all but name.', zh: '理查德·奈特在城市竣工前遇害。凶案从未正式告破；早已进驻的公司与有组织犯罪实际上接管了这座城市。' },
    datings: [
      { family: 'rtg', start: 1998, sources: ['nc-sourcebook', 'cp-red'] },
      { family: 'cdpr', start: 1998, sources: ['cp2077'], note: { en: 'referred to in the game’s background', zh: '见于游戏背景资料' } },
    ] },
  { id: 'fourth-corporate-war', kind: 'war', confidence: 'medium', approximate: true,
    title: { en: 'The Fourth Corporate War', zh: '第四次公司战争' },
    summary: { en: 'A war between Arasaka and Militech that begins as a fight over a takeover and spreads across the world, wrecking cities, the Net and the old order. It ends the age of the tabletop game’s 2020 and opens the “Time of the Red”.', zh: '荒坂与军用科技之间的战争，起于一场收购之争，后蔓延全球，摧毁城市、网络与旧秩序。它结束了桌游的 2020 年代，开启了“赤红时代”。' },
    datings: [
      { family: 'rtg', start: 2021, end: 2025, sources: ['firestorm', 'cp-red'] },
      { family: 'cdpr', start: 2021, end: 2025, sources: ['cp2077'], note: { en: 'the game’s background follows the tabletop dates', zh: '游戏背景沿用桌游年份' } },
    ] },
  { id: 'datakrash', kind: 'collapse', confidence: 'medium',
    title: { en: 'The DataKrash', zh: '数据大崩溃' },
    summary: { en: 'The release of a set of rogue programs, attributed to the netrunner Rache Bartmoss, ruins the old Net. Networks shrink to local, walled systems, and the Blackwall later keeps what is left apart from what lives beyond it.', zh: '一组失控程序被释放，据称出自网络行者拉奇·巴特莫斯之手，旧网络就此毁坏。网络退缩为本地的封闭系统，后来的黑墙则把残存网络与其外的存在隔开。' },
    datings: [{ family: 'rtg', start: 2022, sources: ['cp-red'] }] },
  { id: 'tower-bombing', kind: 'attack', confidence: 'high', places: ['corpo-plaza', 'arasaka-tower'],
    title: { en: 'The Arasaka Tower is destroyed by a nuclear blast', zh: '荒坂塔毁于核爆' },
    summary: { en: 'During the war a strike team raids the Arasaka Tower in the city centre, and a small nuclear device destroys it and much of the surrounding blocks. The game makes the rockerboy Johnny Silverhand a central figure of the raid. The ruined centre becomes the irradiated “Hot Zone” of the tabletop game’s 2045 and is rebuilt by the game’s 2077.', zh: '战争期间，一支突击队袭击市中心的荒坂塔，一枚小型核装置将其连同周边大片街区一并摧毁。游戏把摇滚小子强尼·银手塑造为此次突袭的核心人物。被毁的市中心在桌游的 2045 年成为受辐射的“热区”，到游戏的 2077 年已重建。' },
    datings: [
      { family: 'rtg', start: 2023, sources: ['firestorm', 'cp-red'] },
      { family: 'cdpr', start: 2023, sources: ['cp2077'] },
    ] },
  { id: 'time-of-the-red', kind: 'politics', confidence: 'low', approximate: true,
    title: { en: 'The Time of the Red', zh: '赤红时代' },
    summary: { en: 'The years after the war, named for the red skies left by the fallout and the burning. Night City is rebuilt slowly, with reclaimed zones, combat zones and a weakened government; the tabletop game’s Cyberpunk RED is set in 2045, near the end of this period.', zh: '战后的年代，得名于核尘与大火留下的血红天空。夜之城缓慢重建，既有收复区，也有战区，政府衰弱；桌游《赛博朋克 RED》设定于 2045 年，接近这一时期的尾声。' },
    datings: [{ family: 'rtg', start: 2025, end: 2045, sources: ['cp-red'], note: { en: 'the span is approximate; the book sets its present in 2045', zh: '跨度为约数；该书把“现在”设在 2045 年' } }] },
  { id: 'unification-war', kind: 'war', confidence: 'medium', approximate: true,
    title: { en: 'The Unification War', zh: '统一战争' },
    summary: { en: 'The New United States tries to bring the Free States, and Night City with them, back under federal control. The war ends in a settlement that leaves Night City a free city outside both sides, with Arasaka back in its centre.', zh: '新美国试图把各自由州连同夜之城重新纳入联邦管辖。战争以一项协议收场，夜之城成为不属于任何一方的自由城市，荒坂也重回市中心。' },
    datings: [{ family: 'cdpr', start: 2069, end: 2070, sources: ['cp2077'], note: { en: 'dated in the game’s background; the tabletop books end earlier', zh: '年份见于游戏背景；桌游书籍的时间线到此前为止' } }] },
  { id: 'konpeki-heist', kind: 'heist', confidence: 'high', places: ['konpeki-plaza', 'corpo-plaza'],
    title: { en: 'The Konpeki Plaza heist and the death of Saburo Arasaka', zh: '紺碧广场劫案与荒坂三郎之死' },
    summary: { en: 'A theft of an experimental biochip from Arasaka at Konpeki Plaza goes wrong on the night the corporation’s patriarch Saburo Arasaka is killed in the same building. The events set off the video game’s story.', zh: '一次在紺碧广场窃取荒坂实验性生物芯片的行动出了岔子：就在同一夜、同一栋楼里，荒坂家族的大家长荒坂三郎遇害。这些事件拉开了电子游戏故事的序幕。' },
    datings: [{ family: 'cdpr', start: 2077, sources: ['cp2077'] }] },
  { id: 'dogtown-crisis', kind: 'politics', confidence: 'medium', places: ['dogtown'],
    title: { en: 'The crash in Dogtown', zh: '狗镇坠机事件' },
    summary: { en: 'The aircraft of the President of the New United States comes down in Dogtown, the walled enclave of Pacifica held by Kurt Hansen’s Barghest, setting off the events of the expansion.', zh: '新美国总统的座机坠落在狗镇——由库尔特·汉森的巴盖斯特控制的太平洲围墙飞地——由此展开资料片的故事。' },
    datings: [{ family: 'cdpr', start: 2077, sources: ['cp2077-pl'] }] },
]
