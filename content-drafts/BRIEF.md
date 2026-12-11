# Writers' brief — Megacity Atlas (unofficial fan atlas of the city of the Cyberpunk setting)

You write bilingual (English + Simplified Chinese) encyclopedia entries for an unofficial, non-commercial fan atlas.

## Hard rules
- Write in your own words. Never copy or closely paraphrase text from the games, books or wikis. No quotations.
- Facts: use the editors' notes for each item and only what you are certain of from Cyberpunk 2077 (CD PROJEKT RED)
  and the tabletop Cyberpunk books (R. Talsorian Games). Do NOT invent names, numbers, dates, people or events.
  When unsure, leave it out, or write it generally. Put anything you included but are not fully sure of in the
  `uncertain` array (short English phrases), so the editors can check it.
- No game mechanics vocabulary (levels, XP, quests, quest markers, loot, skill trees, hit points, crafting).
  Describe the place/group as part of the world, not as gameplay.
- Positions and borders on this atlas's map are the editors' drawing; don't describe exact distances or sizes.
- Keep sexual and violent topics factual and brief.
- Chinese: natural Simplified Chinese, not a word-for-word translation. Use the Chinese names given in the queue.
  Common Chinese names: 夜之城 (Night City), 荒坂 (Arasaka), 军用科技 (Militech), 强尼·银手 (Johnny Silverhand),
  荒坂三郎 (Saburo Arasaka), 新美国 (New United States), 第四次公司战争 (Fourth Corporate War), 统一战争 (Unification War),
  黑墙 (Blackwall), 义体医生 (ripperdoc), 超梦 (braindance), 游牧民 (nomads), 佣兵 (mercenary).

## Output
Write ONE JSON file (UTF-8) at the path you are given: an object keyed by item id:
```json
{
  "<id>": {
    "summary": { "en": "one sentence, 15-35 words", "zh": "一句话" },
    "body": { "en": "80-220 words, 2-3 short paragraphs separated by \n\n", "zh": "对应中文正文，分段同英文" },
    "sources": ["cp2077"],
    "uncertain": []
  }
}
```
Valid source ids: cp2077 (Cyberpunk 2077 video game, 2020), cp2077-pl (Phantom Liberty expansion, 2023),
cp2013 (Cyberpunk tabletop 1988), cp2020 (Cyberpunk 2020 tabletop, 1990), nc-sourcebook (Night City sourcebook, 1991),
firestorm (Firestorm supplements), cp-red (Cyberpunk RED core rulebook, 2020). Cite only the ones your text rests on,
normally those named in the notes.
Validate the JSON (e.g. `bun -e "JSON.parse(require('fs').readFileSync('<path>','utf8'))"`) before finishing.
Reply with only: the path, the number of entries, and the ids you put anything in `uncertain` for.
