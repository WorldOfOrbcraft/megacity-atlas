import { NOTICE, pick, useLang, useT } from '../i18n'

export default function AboutPage() {
  const lang = useLang(), t = useT()
  return (
    <article className="page">
      <h1>{t('About this atlas', '关于本图集')}</h1>
      <p className="lede">{pick(NOTICE, lang)}</p>
      <h2>{t('What is what', '各类内容的性质')}</h2>
      <ul>
        <li><strong>{t('Setting lore', '设定')}</strong> — {t('names, histories and events belong to R. Talsorian Games (the tabletop game, since 1988) and CD PROJEKT RED (the video game). Entries summarise them in the editors’ own words and cite the game or book each rests on. No text, art, map, logo or font of either is reproduced.', '名称、历史与事件归 R. Talsorian Games（桌游，1988 年起）与 CD PROJEKT RED（电子游戏）所有。条目由编者以自己的话概述，并注明所依据的游戏或书籍。不复制任何一方的文本、美术、地图、标志或字体。')}</li>
        <li><strong>{t('Two families of sources', '两家来源')}</strong> — {t('the tabletop books and the video game do not always cover the same years. The chronicle shows each family’s year for each event side by side and marks where they differ.', '桌游书籍与电子游戏覆盖的年代并不总是相同。编年把每个事件在两家来源中的年份并列，并标出分歧。')}</li>
        <li><strong>{t('The map (illustrative)', '地图（示意）')}</strong> — {t('the editors’ drawing from the relative positions the sources describe: which district lies north of which, which ones face the sea. Nothing is traced from an official map. Borders grow from editor-placed seed points and are refined deterministically. The Badlands’ parts are approximate. The layout is that of the 2077 era.', '由编者依据出处所述的相对方位绘制：哪个城区在哪个以北、哪些临海。未描摹任何官方地图。边界由编者放置的种子点生长而成，并经确定性细化。恶土各部分为近似。布局为 2077 年代。')}</li>
        <li><strong>{t('Gang turf (author setting)', '帮派地盘（作者设定）')}</strong> — {t('a separate layer: the setting shows where gangs are present, not where their turf ends. The overlay is drawn from the sub-districts each gang is shown in, so turfs overlap.', '单独的一层：设定只显示帮派在哪里活动，不给出地盘边界。叠加层按各帮派出现的街区绘制，因此彼此重叠。')}</li>
        <li><strong>{t('Editorial assumptions', '编者假定')}</strong> — {t('the city plane is in metres with its origin at Corpo Plaza and north up; its scale and its placement on Earth (on the central California coast, where the setting puts the city) are the editors’ choices, so that the map can be projected and measured. They are not canon, and nothing about the real places there is implied.', '城市平面以米为单位，原点在公司广场，北向朝上；比例尺与在地球上的落位（加州中部海岸，设定中城市所在之处）均为编者所定，以便地图能够投影与量算。这些都不是官方设定，也不涉及当地真实地点。')}</li>
        <li><strong>{t('Writing', '写作')}</strong> — {t('entries were drafted with the help of AI writing tools and checked by the editors, who rewrote those with errors; statements no one could stand behind were left out. Corrections with a source are welcome.', '条目在 AI 写作工具协助下起草，经编者核对，有误者已由编者改写；无人能确认的内容已删去。欢迎附出处指正。')}</li>
      </ul>
      <h2>{t('Not included', '未收录的内容')}</h2>
      <p>{t('No official art, screenshots, logos, fonts, music, maps or game text are hosted or linked here. The site is free, has no advertising, takes no donations and sells nothing.', '本站不托管、不引用任何官方美术、截图、标志、字体、音乐、地图或游戏文本。本站免费、无广告、不接受捐赠、不出售任何东西。')}</p>
      <h2>{t('Built with', '技术')}</h2>
      <p>{t('Orbcraft (regions, refinement, topology, encoding, records, drawing, projections, geodesy, search, time systems), React and Vite.', 'Orbcraft（分区、细化、拓扑、编码、记录编码、绘制、投影、大地测量、搜索、时间系统）、React 与 Vite。')}</p>
    </article>
  )
}
