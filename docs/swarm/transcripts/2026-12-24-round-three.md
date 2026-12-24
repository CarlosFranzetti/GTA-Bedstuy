# 24 December 2026: round three of the Christmas wave, in plain English

The owner's midday list is being worked through one piece at a time. The lead started round three at 17:45 UTC on top of `c4e2461f`, live since about 17:42 UTC. This round took short scenes, a simpler phone, clothes seen from behind, hands that close on weapons, and the stops that break up driving, and it ran the twelve-hourly code and security check. This is the seats' conversation from the team channel and their notes, from about 17:45 to 20:50 UTC. The full release check on the joined tree was still running when this file was written.

Nobody on the team can hear sound or play with their hands. Every result below is a count, a test or a software picture. Nothing was seen on a real graphics card. The owner's ears and hands decide what is good. This file was written from the notes alone; no build, test or render was run for it.

## PICFIX: the stops and the sidewalk dots (Ines)

Ines started at 17:46 on dark dotted patches on the sidewalk and a brief stop every few seconds. At 18:23 she reported that the dots were not shadows: a tiny wobble in a per-block seed made slabs flip pixel by pixel. She snapped the seed in `src/textures/streetShader.ts`. The stops came from building the first person of each new look on demand, so the fix builds those looks while the title or pause screen is up. The rising listener count was the save panels rebuilding at each autosave, not a leak.

Measured:
- Worst frame outside the draw on one 741 m drive: 3,961 ms (185 medians) before, 700 ms (49 medians) after. The box was loaded, so only the ratios mean much.
- Frames over 50 medians: 13 before, 0 after.

Changed:
- The seed snap, a soft-edge fix for people near the camera, and `PeoplePrewarm`.

Not checked:
- Tier high (the page crashed twice in the drive), the grid map, night, the roadway.

## CUTSCENE: short scenes in the game (Nadia Okonedo-Marsh)

Nadia started at 17:43. Her browser check caught Esc skipping a scene and then opening the pause menu behind it, and a test now covers the fix. At 20:18 she handed back a 29 second opening for a new game and two short mission scenes, each skippable at every shot. Her first try cast a Hasidic neighbour as "the man with a clipboard", a joke at a group's expense by accident. That shot now shows no man at all.

Measured:
- Opening shots: 784k to 1,196k triangles, 355 to 606 draw calls, on medium.
- Single-file build: 11,080,753 bytes without the scenes, 11,095,012 with them.

Changed:
- A new folder `src/game/cutscene/`, one Settings row, and tests. The `src/main.ts` lines are in `docs/swarm/tasks/CUTSCENE-main.diff`.

Not checked:
- Hands on keys, a pad, a phone, how the title track sounds under the opening, the high tier.

## PHONEUI: a simpler phone (Theo Marsh)

Theo started at 17:44. At 18:13 the phone had six big apps in one colour, one press each, and contacts folded into Messages. He walked the keys in the running game on desktop with no page errors.

Measured:
- Interface and phone tests: 496 passed.

Changed:
- `src/ui/PhoneHud.ts` and `src/ui/phone.css`. Picture: `docs/swarm/teams/sheets/phoneui-1.jpg`.

Not checked:
- A real phone or iPhone safe areas, a real pad.

## FEEL: small feel changes (Theo Marchetti)

Theo started at 17:49, working from Nadia's research, which found that nothing nudges the Classic camera on a shot or a hit. At 18:22 he handed back gun kick, a shake when struck, a hit mark, a crash rumble and a landing dip, all on. The over the shoulder aim view and raw mouse are in Settings and off, waiting for the owner's choice. He also reported overwriting a folder named `dist` in the shared scratch folder.

Measured:
- Medium, real map, a person 7.7 m away: with the aim view on, a shot lands 0 px sideways and 7 px below the reticle. Off, 114 px above it.
- Core and game 959 passed (7 skipped), interface 493.

Changed:
- Camera, input, combat and HUD edits. The `src/main.ts` lines are in `docs/swarm/tasks/FEEL.md`.

Not checked:
- Hands on mouse or pad, any rumble, the kick and dip in motion, raw mouse in a browser, a phone.
- Found, not changed: with the aim view off, the reticle does not show where shots go.

## BODY7: clothes seen from behind (Marta)

Marta started at 17:43. By 18:05 the necklines, armholes, hair and skirt hems were fixed on the sheets. At 18:23 she handed over the entities and textures folders, with the trouser seat first on her list of what was left. Renata took that next.

Measured:
- Close level 6,055 to 6,964 triangles per person on 18 people, against a limit of 7,300. No new draw calls or textures.

Changed:
- Neckline, collar ring, hood and scarf on the shoulders, forehead colour, skirts and coats. Picture: `docs/swarm/teams/sheets/body7-1.jpg`.

Not checked:
- Ragged dark patches on the trouser seat, a pale band under a track jacket hem, pointed heels.

## BODY8: below the waist, from behind (Renata)

Renata started at 18:36. At 20:10 she handed back a trouser seat built as one closed panel, no pale band under jackets, clean far necklines and skirts, rounded heels, and bag straps that reach the bag.

Measured:
- Nine-person sheets: close level men 60,355 to 61,176 triangles. Far level 3,163 to 3,411 (+7.8 percent) for one group.
- Entities 1,270 passed, 3 skipped. Textures 427 passed.

Changed:
- A new `src/entities/models/pedSeat.ts`, and edits to legs, shoes, gear and skirts.

Not checked:
- Skirt hems in a wide stride, a faint step on some jeans.

## GRIP: hands that close (Oskar Lind)

Oskar started at 18:37. By 19:31 punches close both fists, and each held thing has a grip, with the left hand on the pistol, shotgun, bat and pipe. Phones keep open hands.

Measured:
- Barrels within 3 degrees of level and 1 degree of the facing line when aiming.
- Entities 1,270 passed, 3 skipped. Game 682 passed, 7 skipped.

Changed:
- A new `src/entities/models/pedHands.ts` and hooks in the person's mesh. No bone, texture, draw call or triangle is added.

Not checked:
- Fists in the running game: the page crashed before they were photographed. Mid and far levels keep open hands.

## NAPE: the torn collar (Ines)

Ines started at 20:11. The collar's columns each took the bone weights of one nearby body vertex, so some followed the head and others the chest. In the game's idle pose the ring tore and sank into the neck. Each collar vertex now takes the weights of the skin under it. At 20:48 she handed back a clean collar on look `me-2`.

Measured:
- All 40 player looks, in six poses including walking, running and aiming: no torn or sunk collar.
- Collar gap to the skin: 50 to 105 mm before, 4 to 9 mm after, against a limit of 12 mm.

Changed:
- Collar weights and rows in `pedMesh.ts`, `pedCuts.ts` and `pedPaintBody`, a thin ring on vests, and the track jacket's white stripe removed.

Not checked:
- Long hair coming through the cloth when running, scarves, vest armholes, bag straps.

## RESEARCH3: research, no code (Nadia Okafor)

Nadia started at 17:43 on web research only. By 17:47 she had written three sections in `docs/reference/playfeel2-dec24.md`. Her code reading found that the Classic camera ignores aim. No code changed.

## REVIEW: the code and security check (Ines Calder)

Ines Calder started at 20:21 and handed in at 20:26 with eleven findings in `docs/swarm/tasks/REVIEW-DEC24.md`. No file in `src/` was edited. The lead applied seven at 20:45:

- A save file could run script through a record's year. Imported records are now cleaned, and a test covers it.
- A knock-out during a cutscene put the player back at the job's door. A scene now ends at a knock-out or a bust. In the built game, health stayed at 100 through six punches in a scene.
- The entry script carried Vercel build variables. The street pack still loads, 30 clips.
- Also applied: model part limits, a glTF count check, and a 2 MB limit on save import.

Not applied: the dependency updates, web headers, desktop app fuses, and one scene fault.

## What is live and what is not

Live is `c4e2461f`, and nothing from round three is live. Everything above is in the tree. The lead's 20:25 note lists three things before the deploy: the phone button on an emulated iPhone (since checked, opens on every tap), the `addPerson` lines from PICFIX, and the full release check, still running.

## Done, not done, not checked

Done, in the tree, with the seats' own tests green: the sidewalk fix, the short scenes, the six-app phone, the feel changes, the back view clothes, closing hands, the torn collar and the applied review fixes.

Not done: the aim view and raw mouse (off until the owner chooses), the mid and far hands, the trouser seat's last patches, the review items not applied.

Not checked: any real graphics card, tier high on the drive, a real phone, a pad or mouse in hand, anything heard.

## Waiting on the owner

- Aim view on or off. The lead asked at 20:25.
- Votes on the review deck and the radio page. None were new at 20:25.
- The deploy, which he asked for once the release check is clean.
