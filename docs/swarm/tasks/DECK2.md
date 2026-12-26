# DECK2 (Theo Marsh), 26 Dec 2026: the review deck made pleasant

Page: https://claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA (slug 27d89129-72c2-40b4-9a41-ffb807b769f5). Sources: `scripts/dev/review/`.

## What was wrong
- It opened on card 1 of 398, a title track he had already decided, behind 17 tabs. He had judged two cards in two days.
- The buttons sat under the fold on a phone, a vote did not move on, nothing said how many were left, no swipe.
- Car pictures were an old test sheet with dashed boxes. The page weighed 43 MB.

## What it is now
- First screen: "New since you last looked", one big picture, Yes / Note / No, swipe or arrows, "56 left to judge" and a bar. A vote moves on by itself. Starts at the first card without an answer.
- Below: closed sections with picture grids for every older card, "Decided" (closed), "Your votes" (file or text).
- Sound of skits, ads, new writing and stations is on the radio review page only (same card ids; the words stay here with a link). That and WebP pictures, half-size viewer textures: under 14 MB.
- 3D viewer: fetched when first asked for (`viewer.js`, 3.9 MB; people 2.4 MB more). New kind `file`: an open-licence model from its own small file.

## Add a card: one line
`scripts/dev/review/new-cards.txt` (the format is at its top). A new "= name" line on top starts a new batch. Look at all crops: `python3 scripts/dev/review/cards.py /tmp/x.jpg`.
A closed question: one line in `decided.txt` (with the card's id, the card leaves its section; its vote and note stay in the database).

- LEAD, 26 Dec: the site refused the picture packs as `.bin` (it sniffs pictures); they are base64 in `.json` now, 14.2 MB in all.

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

## Publish (the lead)
Send every file of the out folder except `cars.json` (a tool file) with `mode: "replace"`, so the old packs go: served path = file name, no folders. 70 files, about 13.6 MB.
- Fixed: decided.json, index.html, items.json, open-canyon_taxi.glb, open-fairheaven80.glb, pack-buildings.bin, pack-loading-screens.bin, pack-locations.bin, pack-maps.bin, pack-objects.bin, pack-people.bin, pack-radio-voices.mp3, pack-story-voices.mp3, pack-street-voices.mp3, pack-vehicles.bin, viewer-people.bin, viewer.js.
- One a new card: new-opencar-ambulance.webp, new-opencar-boxtruck.webp, new-opencar-bus.webp, new-opencar-canyon_taxi.webp, new-opencar-conquer89.webp, new-opencar-dents.webp, new-opencar-fairheaven80.webp, new-opencar-fairheaven_cop.webp, new-opencar-kiri10.webp, new-opencar-street1.webp, new-opencar-street2.webp, new-opencar-urban10.webp, new-real-Business_Female_01.webp, new-real-Business_Female_02.webp, new-real-Business_Male_05.webp, new-real-Business_Male_07.webp, new-real-Chef_Female_01.webp, new-real-Construction_Male_03.webp, new-real-Construction_Male_08.webp, new-real-Delivery_Male_01.webp, new-real-Female_Adult_01.webp, new-real-Female_Adult_03.webp, new-real-Female_Adult_05.webp, new-real-Female_Adult_06.webp, new-real-Female_Adult_09.webp, new-real-Female_Adult_11.webp, new-real-Female_Child_01.webp, new-real-Female_Child_02.webp, new-real-Female_Party_02.webp, new-real-Male_Adult_03.webp, new-real-Male_Adult_04.webp, new-real-Male_Adult_05.webp, new-real-Male_Adult_08.webp, new-real-Male_Adult_10.webp, new-real-Male_Adult_12.webp, new-real-Male_Adult_14.webp, new-real-Male_Adult_15.webp, new-real-Male_Adult_17.webp, new-real-Male_Adult_18.webp, new-real-Male_Adult_20.webp, new-real-Male_Child_01.webp, new-real-Male_Child_02.webp, new-real-Medical_Female_01.webp, new-real-Sports_Female_02.webp, new-real-Sports_Male_03.webp, new-real-Wood_Male_01.webp, new-real-street1.webp, new-real-street2.webp, new-real-street3.webp, new-tutor2-drive.webp, new-tutor2-hint.webp, new-tutor2-phone.webp, new-tutor2-walk.webp.
- Must disappear (old page): pack-ads.mp3, pack-new-writing.mp3, pack-skits.mp3, pack-stations.mp3, pack-title-music.mp3 and every pack-*.json.

## Cards of 26 December
3 crowd cards and 34 people (`real:<avatar name>`), 12 found cars, 3 voice demos, 4 tutorial: 56. All 398 older cards keep their ids.
Two sheets can stand side by side in one card: `one.jpg & two.jpg` in the file field.
Dropped before anyone saw them: flat loading styles (decided), and faces, hair, folds and fitted clothes for the old bodies, which are being replaced.

## Checked, headless, desktop 1280 and phone 390 (26 Dec, about 02:00 UTC)
Vote moves on, note, swipe, a voice starts, map dot opens its place, end screen, no page errors, no button under 44 px high. 3D: found car, our sedan, Pedro, Pistachio Arms build and turn by keys and mouse drag.
Not checked: the published page itself (votes saved online), a real phone, a real finger, anything heard. The 3D people are still the old bodies.
