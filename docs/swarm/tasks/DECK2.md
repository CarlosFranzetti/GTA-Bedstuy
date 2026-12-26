# DECK2 (Theo Marsh), 26 Dec 2026: the review deck made pleasant

Page: https://claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA (slug 27d89129-72c2-40b4-9a41-ffb807b769f5). Sources: `scripts/dev/review/`.

## What was wrong
- It opened on card 1 of 398, a title track he had already decided, behind 17 tabs. He had judged two cards in two days.
- The buttons sat under the fold on a phone, a vote did not move on, nothing said how many were left, no swipe.
- Car pictures were an old test sheet with dashed boxes. The page weighed 43 MB.

## What it is now
- First screen: "New since you last looked", one big picture, Yes / Note / No, swipe or arrows, "40 left to judge" and a bar. A vote moves on by itself. Starts at the first card without an answer.
- Below: closed sections with picture grids for every older card, "Decided" (closed), "Your votes" (file or text).
- Sound of skits, ads, new writing and stations is on the radio review page only (same card ids; the words stay here with a link). That and WebP pictures, half-size viewer textures: under 14 MB.
- 3D viewer: fetched when first asked for (`viewer.js`, 3.9 MB; people 2.4 MB more). New kind `file`: an open-licence model from its own small file.

## Add a card: one line
`scripts/dev/review/new-cards.txt` (the format is at its top). A new "= name" line on top starts a new batch. Look at all crops: `python3 scripts/dev/review/cards.py /tmp/x.jpg`.
A closed question: one line in `decided.txt` (with the card's id, the card leaves its section; its vote and note stay in the database).

## Rebuild
1. `node scripts/dev/review/plan.mjs plan.json`; make the out folder; put the open models in it:
   `node scripts/dev/review/viewer/open-models.mjs <hunt-cars/dl> <out> fairheaven80 canyon_taxi` (downloads: HUNTCARS.md; without them those cards have no 3D button).
2. `DECK_EXTRA=<folder with the voice demos> python3 scripts/dev/review/build.py plan.json <out>` (about a minute; fails over 14 MB; names any card it left out).
   A change to words or pictures only: add nothing else, the same command.
3. `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/review/check.mjs <out> [cards|viewer]`: drives it at two sizes, pictures in `<out>/../shots`.
4. New car types: `viewer/shoot-objects.mjs <out> cars` redraws `sheets/deck-cars.jpg`, then build again.
- The voice demos are ElevenLabs output: not in the repository, not in the game. Lost with the scratch folder; the published page keeps its copies.

## Votes
Collection `marks`, one document a card, id with every character outside A-Z a-z 0-9 _ - turned into _; fields id, kind, title, vote (up, down or empty), note, at. Unchanged: every old id is still a card.
