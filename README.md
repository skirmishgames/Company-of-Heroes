# Company of Heroes field manual

A fan-made reference for Company of Heroes, the board game, at https://coh.skirmishgames.app. Company of Heroes and its game material belong to their owners (the board game is published by Bad Crow Games) and are used here with permission.

It has a hands-on tutorial for new players, the rules by section, A to Z and search, an animated and narrated turn guide, faction guides, commander boards, maps and missions, the player aid to download, and a resources page with outside links.

## Sources

- Rulebook 2.07, faction booklet 2.049 and mission booklet 2.027 (Bryk Relink editions)
- Commander boards, unit boards, Lost Brigade sheets and aircraft cards

## Run it locally

    python3 -m http.server

Then open http://localhost:8000. Plain HTML, CSS and JavaScript with no build step. After changing CSS or JS, run `node tools/stamp.js`, then `python3 test/smoke.py` and `python3 test/learn.py` (they need Playwright). The second one plays every lesson in `js/learn.js` from start to finish.

The narration in `assets/voice/` uses the Kokoro voice am_michael. After changing the step text in `js/anim.js`, record it again with `python3 tools/narrate.py <model folder>`.

## Contact

Made by Ivan (https://boardgamegeek.com/profile/slyfoxbgg). Corrections and questions: skirmishgames.app@gmail.com

## Strategy guide

Stefan Sasse's guide, used with his permission. `guide/*.html` and `img/guide/` are generated from his Word file, one page per category. Captioned rulebook diagrams and building boards were added for this site. The source is on [BoardGameGeek](https://boardgamegeek.com/filepage/300115/coh2-strategy-guide).
