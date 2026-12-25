# WAVE of 24 Dec 2026: shared brief (read MEMORY.md, docs/swarm/RULES.md and docs/swarm/art/DIRECTION.md too)

## What the owner asked for (24 Dec, second message, condensed; his meaning kept)
- People: affiliations, hourly tasks, 150+ sayings, talk to a person, more interaction, more people.
- Menus smoother, "mimic the way GTA does it"; a sexier colour scheme and GUI; simple settings, "great gfx but not an overly confusing menu"; easy on AA and bloom.
- Load and splash screens in the spirit of the pictures he sent: "not identical, this is just what we're going for; have it related to the story".
- The story needs work and should grow to take in all areas.
- Interiors, enterable: the DeKalb venues, supermarkets, weed shop, Chinese food store, laundromat, the church on Throop, the 329 Kosciuszko building and its rooftop. He can supply pictures.
- New title music in the spirit of a track he supplied, from 1:05: chopped vocal, filtered disco loop.
- Always one seat on research, one on physics and game mechanics "more ala GTA", also camera and controls.
- Radio: about as many stations as GTA V; merge the talk stations; streams that work with the announcers on top; DJ mixes announced by DJ name; keep adding mixes (RA, Boiler Room, Lot Radio); a few openly licensed tracks and a mix or two bundled, so radio plays offline and there is no buffering at the start.
- Start fullscreen and hide the browser's bars where the platform allows. Graphics: modest on phone, rich on native, auto-detected in the browser, plus a draw distance setting.
- Free HD textures and models where the licence allows. Keep the mod system compatible with the old GTA file formats.
- Code review, security check and refactoring for reuse about every 12 hours.
- Deploy every checked update; saves every 30 minutes; a zip every 6 hours; plain-English transcripts; keep him involved with pictures and questions.

## Lines that do not move
- His pictures and track are STYLE references. They never enter the repository, a build, a prompt upload or an outside service. No tracing, no copied pose or composition, no lookalike lettering, no game character. No sample, melody, chord-for-chord copy or lyric from the track.
- SoundCloud plays only through its official player. Nothing from it is recorded, cached or saved.
- Third-party material: CC0, CC BY or CC BY-SA with credit in docs/CREDITS.md, checked at the source.
- ElevenLabs stays off ("Free voices first"). Spend no credits on any paid service.
- Nothing sent to an outside service carries the project's or the owner's name.
- 329 Kosciuszko gets an invented name and no house number; nothing says who lives there.
- Children and teenagers are never hurt and never in adult storylines.
- Nobody but the lead edits src/main.ts, commits, pushes or deploys.

## The box is shared (4 cores, about 14 seats)
Renders only through scripts/swarm-render.sh. Scoped tests only, --maxWorkers=1. Write your notes file early. Post to the transcript in plain conversational English: the owner reads it.

## Queue (lead): start each when what it waits for is in
| Seat | Job | Waits for |
|---|---|---|
| MENUS | GTA-style pause menu flow, new colours, simple graphics page with draw distance and auto-detect, fullscreen at the first key press or tap, install-to-home-screen for phones | SMOOTH, SCREENS |
| NPCLIFE2 | switch on affiliations, hourly tasks, talk to a person, 150+ sayings, more people | SMOOTH, BARKS |
| INSIDE1 | supermarket, natural market, Brazilian place, dispensary: rooms you can enter | DEKALB, RESEARCH |
| INSIDE2 | takeout, laundromat, church, Pistachio Arms lobby, stairs and roof | HERO, SCHOOLSIDE, RESEARCH, owner's pictures if he sends them |
| PLAYFEEL | physics, camera and controls | SMOOTH |
| RENDER | light, materials, open HD textures; dusk haze line | HERO, SCHOOLSIDE, DEKALB, RESEARCH |
| STORYBUILD | first five missions playable | STORY, INSIDE1 |
| AUDIT | code review, security, reuse; first about 12 hours in | first release |

## Decided after RESEARCH (lead)
- WEB LOOKUPS: use WebSearch, WebFetch or curl only. Firecrawl, Higgsfield and ElevenLabs are metered on the owner's accounts: do not call them.
- The lobby, stairs and roof belong to Pistachio Arms (the 2006 to 07 apartments), not the corner loft. The Throop church is low tan block with a folded shingle roof: its inside follows that, not "small brick".
- Rooms need their own camera: Classic sits 3.4 m up, above most ceilings. INSIDE1 settles this first and INSIDE2 reuses it.
- No DJ mix has clearance for the tracks inside it, so offline mixes are mixed by the game from cleared tracks.
- Pages: docs/reference/interiors-dec24.md, open-assets-dec24.md, open-music-dec24.md. Room sizes there are design guesses unless a link is given.
- 24 Dec, 11:29 UTC: the OWNER merged PR 4 himself, so production is `6fcabb0`: the seats' half-finished work, released WITHOUT the release check. The last fully checked version is `cf6d6bd`.
- RESEARCH2 pages: docs/reference/menus-dec24.md, crowd-dec24.md, playfeel-dec24.md. MENUS starts from the eight-setting page (Quality, Draw distance, Resolution, Shadows, Street life, Effects, Smoothing, Screen), wires `AudioSystem.playUi` (menus are silent today), and gives iPhones an "Add to Home Screen" card (Safari there has no fullscreen for a canvas).
- Do not change the in-between steering the owner chose without him trying it.
- STORY is written (docs/story/ARC.md second draft, REVIEW.md, Act 3, POSTERS.md; build order in docs/swarm/tasks/STORY2.md). Lead's calls until the owner says otherwise: the invented venues spread across the map; the real DeKalb shops stay where they really are; the finale stays free of violence, and armed enemies get built for the two gunfights (he said on 24 Nov that people are shot in missions). ASKED: whether Pedro may live in Pistachio Arms. Nothing is coded on that until he answers.

## The owner's answers, 24 Dec about 11:50 UTC

- Pedro may live in Pistachio Arms, and the finale may be on that street: yes. STORYBUILD is unblocked.
- Pictures of the inside of 329: he can send them, "but for now just build without". There is also a BACK YARD: build it (INSIDE seats and HERO). Asked and not answered: the Throop church interior; build it without pictures too.
- The writers' samples again, AS AUDIO, and "make sure the radio voices arent so robotic like the one i just played": he wants the quality of the better clips from before, "with more variety and more personality". No talk or skit line may fall back to the browser's own speech voice where a recorded one can exist.
- "Send me some radio previews" and keep the separate radio branch updated "so i can check stations and skits as we work", with a FINAL STATION there that goes through the player's and the pedestrians' voices.
- A REVIEW PAGE: every station, voice, character, vehicle and building, left and right arrows, thumbs up or down, a note on each, saved to an .md file that the game is built from. He asked the lead to think and come back with a plan.

LEAD: the review deck is live for him: https://claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA (slug 27d89129-72c2-40b4-9a41-ffb807b769f5, private, votes in its database, collection `marks`).
Rebuild: `node scripts/dev/review/plan.mjs <plan.json> && python3 scripts/dev/review/build.py <plan.json> <out>`, then publish the files it lists. Votes to a file: db_query on `marks` with as_file, then
`python3 scripts/dev/review/votes.py <file>` writes `docs/swarm/REVIEW-VOTES.md`. Card ids never change. Every seat that finishes a voice, model or building adds a card.

LEAD, 12:00 UTC: BARKS and RADIO5 are done and in the tree. The overheard lines are OFF (`OVERHEARD_ON`) until CASTING records them: unrecorded lines come out in the browser's robotic voice, which the owner turned down.
Recording order for CASTING after the writers' samples: (1) the eight writers' shows, (2) the 16 unrecorded lines of Mercer in the Morning, (3) the overheard lines, (4) the Group Chat. Open: captions for street speech (ask him).

## The owner, 24 Dec about 12:05 UTC (his list, in his order; "conservatively" three times: small variation, few polygons)

1. BODIES: shoulders and hips are the same width; more realistic, still human, varied as people vary (GTA 5 and 6 as style only). Seat BODY4.
2. BUILDINGS: textures and shapes more varied, closer to his photos, Kosciuszko above all. HERO, SCHOOLSIDE, DEKALB now; seat FACADE2 after the cut-off.
3. STORY: "a little bit meh". The whole of it summarised in chapters in the review deck, with notes and changes. Seat STORYBOOK (reads as summary; rewrite waits for his notes).
4. MAPS and LOCATIONS in the deck, with notes. Lead.
5. WEAR: more real places, small variation in cars, people and clothes; dirt, dents; some things slightly off (clothes that do not fit, a crooked window); fewer bricks ("too many bricks"), potholes. Seat WEAR after the cut-off.
   Lead's reading of "too many bricks, pot holes": less brick everywhere, more potholes. ASK HIM.
6. CUT-OFF about 13:05 UTC: save everything to memory, make the zip, push all commits, clean up and update the branches, deploy the new work, tell him where we stand. Then start again piece by piece.
7. DEKMANTEL: his station. It was folded into Resident Advisor on 24 Dec: gets its own dial place again.
8. LOADING faster; meanwhile tell the story or play a short opening scene; more cutscenes. Seat CUTSCENE after the cut-off (short in-engine scenes, skippable).
9. TITLE MUSIC: he wants to hear it: THEME's versions go into the deck.
10. CREDITS: smooth scroll; small avatars for the studio (our choice); he is credited "Los Fiesta Los", with "Carlos Franzetti" small beneath, linking his LinkedIn and GitHub (GitHub known; LinkedIn address: ask him). Seat CREDITS2.
11. NO JANK in game or browser: shorter view distance and hidden graphics options on weaker machines; less busy menus. Seat SMOOTH2/MENUS after the cut-off.
12. PHONE (up arrow) simpler: next round.

LEAD, 12:15 UTC: STORYBOOK done (docs/story/chapters.json, in the deck with maps and locations). RADIOLAB done (Voice Lab on /radio). `recordedOnly` is ON in the hosted game: 10 of 24 talk shows and 41 of 53 ads air until CASTING records more.
OWNER asked about more agents after the usage reset at 8:50 a.m. his time: answered yes, after the save and deploy; first seats that need no game page (story rewrite, cutscene scripts, simpler menus), the rest after the reset.
LEAD, 12:25 UTC check-in: CREDITS2, RADIO5 (Dekmantel back, 15 stations), RADIOLAB in the tree; `credits.isOpen` pauses drawing. Title music A, B, C in the deck: he picks. The owner has started voting (saving works).
Speed-only release `f5e78c6` is in the release check. Cut-off work at 12:46 UTC (scheduled).
LEAD, 12:46 UTC: owner's note on the title music: "No vocals on any of them". Instrumentals ordered. HERO done (north side of Kosciuszko, back yard; no way into the yard on foot yet). SMOOTH done; graphics options are now hidden per tier (`supports()`): AA from medium up, native resolution and High shadows only on High. View distance per tier: SMOOTH's table, needs pictures first.

LEAD, 12:54 UTC, CUT-OFF: all seats handed over. Frozen joined commit `a3c303ec` (branch and draft PR 5), release check running; the speed-only commit `f5e78c61` is in its last tests.
Branches: `release-links`, `preview-now` and `audio-only` hold nothing that is not on master in a newer form. Deleting them waits for his yes; `audio-only` is brought up to the live version once the deploy is done.
Bodies next round: BODY4 needs a stronger trouser taper than the limits in the `pedround4` test allow (8 percent to the knee, 12 percent knee to hem). The lead allows new limits, with a picture first.

OWNER, 24 Dec about 13:05 UTC (his words): "Let's have the 3d objects vehicle and players buildings etc be rotatable and textures etc zoomanle haracyees voiced associated to players etc and textures to buildings bjects etc and switchable on and off".
Lead's reading: in the review deck, people, vehicles, buildings and objects are 3D models he can turn and zoom; textures can be switched on and off, and looked at up close; each character has its own voice clips on its card, and voices can be switched on and off. Seat VIEWER. It also covers his 24 Nov ask for a model viewer with alternate textures.

LEAD, 13:53 UTC, after the usage reset: round 2 started. Seats SPEED (draws on Kosciuszko and DeKalb, view distance, long frames), BODY5 (trousers, waists, shoulders), WEAR (less red brick, patched roads, dirt and dents), MENUS (calmer menus, title label), VIEWER2 (3D buildings and objects in the deck). Waiting for him: Story notes before the rewrite; title track pick. Later: cutscenes, the phone, recordings.

LEAD, 15:00 UTC: MENUS and WEAR handed in and looked at (not live; menus not seen in the running game; potholes faint, asked him how strong). VIEWER2 handed in: deck updated to version 1798124340-5f0c (398 cards, 176 with a 3D model). Votes read: still only the two from 12:25. Faces are blotchy in the running game too: BODY5 has it. SPEED and BODY5 running.

OWNER, about 15:52 UTC (his words): "framerate goes to crap starts to get very very slow find workarounds use fable for this task and then startup the whole thing again. i like the current load music its great i want the radio thing as a review artifact as well and save my options and reviews".
LEAD: title track A (`title-a`, the live one) is his choice: keep it, B and C are closed. SLOWDOWN (on the model he named) takes over all speed work from SPEED2. RADIODECK builds the radio review page with saved options. When SLOWDOWN is in and the release check is clean: deploy, then restart the full wave (cutscenes, WEAR round 2, recordings, story, phone).

LEAD, 16:02 UTC: radio review page online, private: https://claude.ai/artifact/1E949jgsj5ebvtHaYrHwxZ (slug 01d5a1f6-1e0a-452a-bf2b-ed61b3450e5e, version 1798128036-b8f2; collections `marks` and `options`; read with db_query, then `python3 scripts/dev/review/votes.py --radio <marks> <options>` -> docs/swarm/RADIO-CHOICES.md). Read it at every check-in together with the review deck. `/radio/?station=<id>` now opens that station (src/radio/main.ts, not live yet, not tried in a browser).
SLOWDOWN's first finding: painted shop signs are never freed while you travel (5 -> 19 large sheets in 4.8 km, about 270 MB); dead cars kept by the culler; no governor on high.

LEAD, 16:25 UTC check-in: no new votes on either page. The desktop app builds have failed since 13:07 UTC only because `native/test/webcheck.test.ts` did not list the new `data/real/trees.bin`: fixed, and `release-check.sh` now runs the native tests too. SLOWDOWN's browser soak: memory grew about 65 MB per 300 m on high and never came back (1,150 to 1,698 MB over 2.4 km); it is finding the cause.

LEAD, 17:45 UTC: `c4e2461f` live after a clean release check (slowdown fixes, skirts, start view). PR 6 closed as merged. Round 3 started: PICFIX, CUTSCENE, PHONEUI, BODY7, RESEARCH3.

LEAD, 20:25 UTC check-in: no new votes on the radio page. Handed in and joined in the tree, NOT live: PHONEUI (six-app phone), FEEL (kick, hit mark, rumble, landing dip; aim view over the shoulder built, OFF, his choice asked), BODY7 and BODY8 (necklines, trouser seat, heels, straps, distant skirts), GRIP (closing hands, rebuilt weapons), the lead's fix of the two-handed aim, CUTSCENE (opening for new games, two mission scenes; lines are in src/main.ts). RESEARCH3 handed in. Running: PICFIX (stops when streets load), NAPE (torn collar in the game's pose), REVIEW (12-hourly code and security).
To do before the deploy: tap the HUD phone button on the emulated phone again (one run found it covered); the `addPerson` lines from PICFIX; the full release check. Known: phones keep open hands; Troop Deli's mission spot faces a blank wall on the real map; the opening tells the present story, the posters Pedro's.

LEAD, 20:45 UTC: REVIEW handed in (`docs/swarm/tasks/REVIEW-DEC24.md`). Applied and tested: findings 1 (records in an imported save are cleaned field by field, `cleanRecord`; the sleeve escapes the year; test `tests/unit/ui/save-hostile.test.ts`), 2 (a scene ends at a knock-out or a bust, no scene while wanted or down, nobody hurts the player during one: seen in the built game, health 100 through six punches in a scene, 70 after one outside it), 3 (`streetUrl` reads by name; a hosted build made with a VITE_VERCEL probe variable no longer contains it; the street pack still loads, 30 clips), 5 (parts limit in the .dff reader; not the running total in `convert.ts`), 6, 7, 9. NOT applied: 4 (`npm audit fix`, build tools only: next update, seats were running), 8 (headers), 10 (Electron fuses), 11.
PICFIX handed in and its `src/main.ts` lines are applied: sidewalk dots fixed at the cause, people within 14 m crisp under depth of field, looks of new pedestrians made during the title (rest share 1) and in the pause menu (share 5). In the built game on medium: 38 looks made, then full; a build took a median 610 ms on this loaded box, which says nothing about a Mac.
Phone button checked on an emulated iPhone: opens and closes on every tap. An earlier "covered" was the title's Controls link under the tap.

LEAD, 21:10 UTC: round 3 is live, `3b83a0cb`, checked clean. ROUND 4: STOPS2, BODY9, FRONTS, RESEARCH4. Files: STOPS2 owns src/world streaming, building AO bake, carModel build, pedPrewarm and skin bake timing; BODY9 owns pedMesh, pedGear, hair and cloth paint; FRONTS owns the home lot, landmarks and mission spots.

LEAD, 22:30 UTC: round 4 joined: FRONTS (home door, one sign, pickups out of the first view, a front for Troop Deli), BODY9 (hair, scarves, straps, ears, vests, fists at the mid level), STOPS2 (new looks made in 1.5 ms slices during play, `pedForge.ts`; lot AO bake with an index; furniture tiles in slices; car types made on the title), `npm audit fix` in the root (build tools only, vite 8.4.6; `native/` not done). RESEARCH4: `docs/reference/first-ten-minutes-dec24.md`; shortening the tutorial waits for his yes. Lead's look, medium, real draws: 32 looks made while driving 300 m, four of the newcomers photographed, no page errors.
Left from STOPS2: hair of a new look (14 to 26 medians, the top stop now), the dent rebuild after a crash (47), a police car arriving (13), a big lot (12.8). Making car types ahead IN PLAY is itself a hitch. A streamed furniture tile no longer exists in the frame that asks for it: scripts call `ringProps.settle(x, z)`.

LEAD, 22:50 UTC: the first release check on round 4 (`c0ec095f`) was NOT CLEAN, for two reasons. (1) Vite 8.4.6 refuses a second `vite preview` of the same project; our boots run two at a time. Every script now passes `--bypass-lock` (Vite's own switch; ports differ). (2) `bench-sim`'s worst step was 133 ms against 120. Not new: the live commit gives 104 to 150 on this box. It is the dent rebuild after a crash. `carDamage.ts` now skips panels away from the hit and works each shared corner out once: same vertices, bit for bit bar the sign of zero (six car types, one and two hits, fingerprints compared); a warm rebuild takes about 14 to 20 ms against 45 to 75, the bench's worst step 58 to 82.

LEAD, 23:05 UTC: ROUND 4 IS LIVE (`f9130219`), release check clean on the second run, live files looked at. ROUND 5: STOPS3 and RESEARCH5 (see MEMORY.md).

RESEARCH5 done, about 23:06 UTC: `docs/reference/apple-silicon-webgl-dec24.md`, 8 ranked suggestions. LEAD built three of them (in the tree, not live, no release check yet):
- DRAWWARM, `src/render/DrawWarm.ts`: one mesh per shader, blend state, layout and kind is drawn once behind the loading card, hidden ones too (Metal builds its pipeline at the first draw, not at compile). Not on phones; `?drawwarm=0` to compare. Software check, medium, two runs each: programs first drawn during a look round and a 200 m move 11 -> 6; geometries 988 -> about 1,010; same street. Loading was 7 to 16 s longer on this loaded box in software; not known on a real card.
- `?debug=perf` now lists the last 20 stops: length = game + drawing + waiting, a likely cause (a guess, labelled so), what changed. The apps take `--debug-perf`.
- `checkShaderErrors` off except in dev and on localhost, where our checks read the errors.
Needs his yes: a 60 a second cap by default on 120 Hz screens (the setting exists, off).

STOPS3 done, 25 Dec 00:05 UTC (`docs/swarm/tasks/STOPS3.md`): hair rays use a tree of boxes (200 of 200 pieces identical), police cars find their lane through an index (`laneIndex.ts`), large lots skip a split that never happened. Same 741 m drive, drawing stubbed: worst frame 21.3 -> 10.6 medians, frames over 10 medians 8 -> 1, over 5: 51 -> 20. Left: the dent rebuild (6.6 to 18.6), garbage collection in about a dozen frames, the first car of a type.

LEAD, 25 Dec 00:20 UTC: ROUND 5 IS LIVE (`54579e63`), release check clean, live files looked at.

LEAD, 25 Dec 01:42 UTC: ROUND 6 IS LIVE (`3add1849`), release check clean, live script is the checked one. Round 7 opens with one seat, STOPS5: the building shadow merge and large buffers.

LEAD, 25 Dec 02:35 UTC: STOPS5 done, read and in the tree, not released: the block shadow merge runs in steps; reusing big buffers was tested as a cure for the long collections and ruled out. STOPS6 starts on what the script heap holds (about 250 MB) and throws away (about 4 MB a frame). Both go out together as round 7 after a look at shadows in the running game.

LEAD, 25 Dec 04:20 UTC: STOPS6 read and accepted (a leak: every car look's details geometry was kept all session). Its main.ts lines are in (18 MB). Same four views as the live build, no block with a doubled caster; the crash check is clean. Release check running. NEXT, round 8: the 992 parked cars built whole at boot (60 MB of objects, 298 MB of arrays): build them near the player only.

LEAD, 25 Dec 04:26 UTC: ROUND 7 IS LIVE (`7592980e`), release check clean, live script is the checked one. No new votes. Round 8 opens with seat PARKED.

LEAD, 25 Dec 06:16 UTC: ROUND 8 IS LIVE (`4d86e12a`), release check clean, live script is the checked one. Round 9 opens with seat SPIKES. Code and security review is due about 08:00 UTC.
- 25 Dec, 07:45 UTC, lead: round 9 (SPIKES) measured on a quiet box: frames over 33 ms 81, 86 before, 45, 57 after; pictures agree. Release check started. Autosave had died in the 06:58 restart; running again.
- 25 Dec, 07:55 UTC, lead: round 9 is live (`6e0e35ef`), checked clean. Round 10: review findings 1 to 3 fixed by the lead, seat ARRAYS on memory, scribe on rounds 8 and 9.
- 25 Dec, 08:22 UTC check-in: no new votes; autosave alive; ARRAYS at work. Native run 51750421575: Windows, Linux and smoke fine, the Mac job found no free GitHub Mac in 15 minutes; run again.
- 25 Dec, 09:28 UTC, lead: ARRAYS back: typed arrays after the drive 833 -> 602 MB; long frames and full collections did not move (they come about every 6 s by the clock). Pictures and code read by the lead. Round 10 release check started. The Mac build of round 9 found no free GitHub Mac twice.
- 25 Dec, 09:42 UTC, lead: round 10 is live (`cf9c1400`), checked clean. Round 11: FACADE2, item 2 of his list and the building half of item 5; speed waits for numbers from his Mac.
- 25 Dec, 10:42 UTC, lead: round 11 is live (`e6254964`), checked clean. Round 12: ROWS, because the rows still look alike.
- 25 Dec, 12:12 UTC, lead: round 12 is live (`1af49abd`), checked clean; the Mac app of round 11 built. Round 13: INSIDE1, first two enterable shops on DeKalb (supermarket, dispensary) and the room camera; scribe on rounds 10 to 12.
- 25 Dec, 13:20 UTC, lead: round 13 is live (`a5885f28`), checked clean. Round 14: INSIDE2, the lobby, stairs and roof of Pistachio Arms.
- 25 Dec, 14:22 UTC, lead: round 14 is live (`983266eb`), checked clean. Round 15: INSIDE3, the takeout, the laundromat and the church.
- 25 Dec, 15:06 UTC, lead: round 15 is live (`56579792`), checked clean. Round 16: ROOMS2, WAX DELI and the home room, and people who can sit.
- 25 Dec, 16:12 UTC, lead: round 16 is live (`85c86733`), checked clean. Round 17: INSIDE4, DeKale Market and Petiski Brasiski, and the player on the couch.
- 25 Dec, 16:59 UTC, lead: round 17 is live (`a2dc3a8c`), checked clean. Round 18: WEAR2.
- 25 Dec, 17:48 UTC, lead: round 18 is live (`68499753`), checked clean. Round 19: SCHOOL and WAIST.
- 25 Dec, 20:13 UTC, lead: round 19 is live (`04acfc4e`), checked clean, potholes at his 1.75. Code review REVIEW3 is running; its fixes are round 20.
- 25 Dec, 20:33 UTC, lead: round 20 is live (`036ac27c`), checked clean. No new votes at the 20:21 check-in. Round 21: FACES5.
- 25 Dec, 21:42 UTC, lead: round 21 is live (`4dc4a3a8`), checked clean: faces and the 60 limit he said yes to. Round 22: HAIR.
- 25 Dec, owner on the shoulder aiming view: "Keep it as it is". It stays off; closed.
- 25 Dec, owner on the tutorial: "Make it shorter". Seat TUTOR2 (`docs/swarm/tasks/TUTOR2.md`), round 22 with HAIR.
- 25 Dec, owner asked to see the difference for less brick on Kosciuszko and DeKalb: `docs/swarm/teams/sheets/brick-choice.jpg` (a trial build, not in the tree). His choice is open.
- 25 Dec, owner on the brick: "Keep the real brick". Closed; the trial build is not used.

OWNER, 25 Dec about 22:45 UTC (his words): "faces are still meh look into GTA 3 and 4 and San andreas and model them after those". Lead's reading: style only (rule 1): learn how those faces are made and why they read, build ours from our own sources.
