# Licensing — Megacity Atlas

Checked 2026-12-11 before any content was written. The setting has two rights holders, and both policies were read
in full: CD PROJEKT RED (the video game Cyberpunk 2077) and R. Talsorian Games (the tabletop Cyberpunk games, from
which the setting comes).

## 1. CD PROJEKT RED — Fan Content Guidelines

<https://www.cdprojektred.com/en/fan-content> (accessed 2026-12-11; the page says "Last updated on December 10, 2020").

| Topic | Short quote |
| --- | --- |
| Scope | Allowed examples include "creating a community website, fan page or news group for our games". |
| Commerce | "No commercial usage." Donations may be accepted, "but you're not allowed to make people pay for it". |
| Notice | "This is an unofficial fan work and is not approved/endorsed by CD PROJEKT RED", "(or similar) wording in a sensible and obvious location". |
| Names | "any domains do not include any of our game or company names, trade marks or anything similar" (their example: "Cyberpunk2078.com would not be cool"). |
| Apps and games | "Please do not make a video game or any mobile app that uses, is related to, or is based on our games." |
| Ownership | "You own the new, original fan content you create"; fan content is licensed back to CDPR ("non-exclusive, permanent, irrevocable, worldwide, sub-licensable, royalty-free licence"). |
| Conduct | "Don't create, do or say anything regarding our games that is racist, xenophobic, sexist, defamatory…" |
| AI | The page says nothing about AI, machine learning or generative content. |

## 2. R. Talsorian Games — Homebrew Content Policy

<https://rtalsoriangames.com/homebrew-content-policy/> (accessed 2026-12-11; the page says "Updated 3.22.2021").

| Topic | Short quote |
| --- | --- |
| Scope | Covers "creating and posting homebrew content on the Internet that relates to R. Talsorian Games". |
| Free | "Homebrew content must be entirely free." No paywall or subscription; not via retail markets "such as DriveThruRPG or itch.io". |
| Titles | "You may not use the titles of our games, books, or trademarks in your own titles." |
| Text | "You may not reproduce text from our games, books, or products." |
| Art, logos | "You may not use our logos or art from our books or products for other projects without prior written permission." No "colors, stylized fonts, or trade dress". |
| Notice | "[Title of your Content] is unofficial content provided under the Homebrew Content Policy of R. Talsorian Games and is not approved or endorsed by RTG. This content references materials that are the property of R. Talsorian Games and its licensees." (required beyond a forum-style post) |
| Others' IP | "Please do not use anyone's text, art, or trademarks without permission and proper attribution." |
| Conduct | No content that is "racist, homophobic, transphobic, anti-semetic, sexist, ableist, or discriminatory" (spelling as on the page). |
| Removal | RTG "reserves the right to request the removal of your homebrew content from any platform for any reason unless specifically approved in writing." |
| AI | The page says nothing about AI, machine learning or generative content. |
| Websites, maps | Not named; the policy covers content posted "on the Internet". It does not mention maps. |

## Verdict

Allowed, **public** repository. CDPR names a free community website as permitted fan content; RTG's policy covers
free homebrew content on the Internet. Neither policy prohibits this kind of site, and neither says anything about
AI-assisted writing. The site is a website, not a game or a mobile app.

## How the site complies

- **Name.** "Night City" is the title of an RTG sourcebook (1991) and, with "Cyberpunk", a name both rights holders
  use. The repository and the site are therefore called *megacity-atlas* / *Megacity Atlas* (巨型都市地图集): no
  game, book or company name or trade mark of either rights holder appears in the repository name, the site's
  title or any domain it will use. The setting's names appear only in descriptive text and in the notices.
- **Notices.** Every page carries, in its footer, both required notices verbatim (CDPR's sentence; RTG's three
  sentences with the site's title), with Chinese equivalents, a statement that the setting belongs to its owners,
  and that the site is non-commercial.
- **Non-commercial and free.** No advertising, paywall, donations, accounts, tracking, merchandise, affiliate
  links or retail storefronts.
- **No official assets.** No game or book art, screenshots, logos, fonts, colours or trade dress, music or map
  images are hosted or hot-linked. The map's coast, borders and positions are the editors' own geometry from
  relative positions the sources describe; nothing was traced or digitised from an official map.
- **No reproduced text.** Entries are written in the editors' own words (drafted with AI writing tools and checked
  by the editors). Nothing is copied from the games, the books or fan wikis; quotations of the works are not used.
  No game statistics or rules are reproduced.
- **Distinct natures.** Setting lore (RTG, CDPR), the editors' map geometry (illustrative), the gang-turf overlay
  (author setting, illustrative), and the frame's assumptions (editorial: origin at Corpo Plaza, north up, metres,
  placement on Earth) are labelled separately on each entry and on the About page.

## Fetching the policies (robots.txt)

Both policy pages were read once each on 2026-12-11 with an AI fetching tool. Their robots.txt files, checked the
same day after the fetch:

- `https://www.cdprojektred.com/robots.txt` disallows only `GPTBot` (`User-agent: GPTBot` / `Disallow: /`). It does
  not name ClaudeBot or any other agent, sets no rule for `*`, and the page sends no `X-Robots-Tag` or
  content-signal (`ai-train`) header. Whether a GPTBot-only block counts as refusing AI agents in general is for the
  project lead to decide; nothing from the page is cached in this repository beyond the short quotes above.
- `https://rtalsoriangames.com/robots.txt` disallows only `/wp-admin/` for all agents; no AI-agent rule.

No fan wiki or other site was fetched for the content.

## Not covered

- The anime *Cyberpunk: Edgerunners* (a separate production) is not used.
- Fan wikis are not used as sources.
