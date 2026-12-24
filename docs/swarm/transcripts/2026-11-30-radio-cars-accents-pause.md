# Radio, cars and accents: the 29 and 30 November team, in plain English

Status: historical record (not maintained)

*A plain-language retelling of seven seats' work on 29 and 30 November 2026, from their task notes and channel posts. Nobody on the team can hear sound or play with their hands. Every sound result is a signal measure, a test or a picture. The owner's ears decide.*

## What the owner asked for

On cars he chose the pack's size and asked for the cars to fit the real streets: "keep the real street sizes and adjust the overall car dimensions to compensate". On voices he asked for more individuality in the added hosts: "I want the added hosts to have more individuality, maybe some accents like French...". On 30 November, about radio: "Confused with SoundCloud stations: I want links to auto populate [the] last 20 or so streams; don't know why I have to add them". Then: "I want this pushed asap so finish up the most important things and deploy, then continue maximizing usage". After a preview: "Pause for now".

## CARSIZE2 (Odile): cars fitted to the real streets

Odile set every car to one factor, 0.95, the smallest that leaves room for the centre line and parked cars on a 9.1 m street. Trucks and the bus stay at today's size, and people were not scaled. The sedan is now 5.10 x 1.96 x 1.40 m.

- Measured: on a 9.1 m street, 0.354 m to the centre line and 0.25 m to a parked sedan. Typecheck clean. The single-file build is 11,956,380 bytes of 12,000,000.
- Changed: `STREET_FIT_SCALE` is 0.95. Parked cars sit 3 cm from the kerb, not 5 cm. A patrol car that backed out of a queue no longer drives into the car ahead; before that fix it caused 6 hard collisions on grid seed 21.
- Not checked: most test folders, boot checks and pictures (see CARFINISH).

## CARFINISH (Maren): the red test and the final checks

Maren found the cause of the red traffic test. A walker stood 3 m beside a car's turn line, outside the 2.4 m zone the traffic code watched, and was seen 2 m too late. The fix predicts walkers heading toward a turn line, on the real map only. The camera test for climbing over a hood is still red.

- Measured: traffic folder 272 passed, 7 skipped, 2 todo, none red. Physics 118 passed. Entities 1,206 passed, 3 skipped, 4 failed, all the same camera test: after landing the lens jumped 0.62 m (limit 0.5) and the view turned 553 deg/s (limit 240). Typecheck clean under `src/`; one error is in a radio screen test file, `tests/unit/ui/radioui.test.ts`, line 364.
- Changed: `TrafficAgent.coneGap` predicts walkers. Recorded voices and radio polish are switched off. One camera test's start distance moved; that did not change its failures, and it may be reverted.
- Not checked: game, world, core, render, ui, textures, transit, mods and assets folders; boot checks; car pictures; the byte count; the stuck soak. The cause of the camera jump is not found.

## VOICETUNE (Vera Lindqvist): Candace, Buck and Abernathy

Vera made options for the three recorded hosts, each on the same three lines as the 27 November pack. Each option has pitch and brightness measures. One of Buck's options is only partly made.

- Measured: pitch and brightness per option are in `options.json`. The pitch tracker is rough: Abernathy's option A3 dropped from 109 to 105 Hz, against about 8 Hz asked. Trust only large differences.
- Changed: samples only. Candace has options C1 to C4 and Abernathy A1 to A4. Buck has B1, B2 and B4, and B3 with lines a and b only. Nothing in `src/` or `public/` changed.
- Not checked: Buck's B3 line c was never made. "Less English" rests on the recipe alone, since a machine cannot judge an accent. Nobody has heard them.

## ACCENTS (Nadia Okonkwo): accent routes and a casting draft

Nadia tried several routes for the accented characters: foreign Kokoro voices reading English, Chatterbox's multilingual mode, accented Piper voices, and a recogniser check. One Piper set of 24 non-native speakers is CC BY-NC, which rule 3 does not allow. Her draft casts ten characters, including Cass Meridian (French), Mo Clement (African American, deep) and Tommy Tapedeck (Canadian).

- Measured: a licence table of the routes, and a speech-recogniser check on the words.
- Changed: 16 radio-polished clips for 10 characters, 812 kB, with a proposal, README and index page in `docs/swarm/voice-samples/2026-11-29-accents/`. Nothing in the game.
- Not checked: Chatterbox's multilingual renders stopped before the first line ended. Russian, Arabic and Puerto Rican have no true accent route yet. Nobody has heard the clips.

## ACCENTS2 (Dana): stronger accents

Dana tested whether the language setting of Chatterbox's multilingual model colours English. It does: Russian mildly, Spanish and Portuguese strongly. The owner's notes were: "Russian Boards (Boris), producer: more Eastern European" and "the Puerto Rican and Brazilian more pronounced, all the Latin American more pronounced".

- Measured: word error on the recogniser was 0.10 to 0.13 for Russian (the English control was 0.10), 0.28 to 0.41 for Spanish and 0.35 to 0.39 for Portuguese. Spoken-sound rewrites scored 0.04 to 0.32. The Spanish and Portuguese setting loses 30 to 45 percent of words.
- Changed: 1.95 MB of samples in `docs/swarm/voice-samples/2026-11-29-accents-2/`, with a README, proposal and index page. Stronger Boris settings barely shifted the accent.
- Not checked: lines 2 and 3 for Luiz, Lucho and Rico were not rendered. "More pronounced" is for the owner's ears.

## RADIOCLEAN (Nadia Verhoeven): radio stations that fill themselves

Nadia found why links had to be pasted: each SoundCloud station plays a checked pool of mixes, and pasted links join the same shuffled bag. Her prototype reads each account's newest uploads through SoundCloud's official widget, keeps sets of 30 minutes or more and picks among the newest 20. It sat behind `?radio2=1`. The hip hop account is dead (2 tracks, from 2017), so that station keeps its hand-checked pool.

- Measured: 7 of 9 accounts gave 17 to 20 long sets on the first page, in about a second. Tuning to a neighbour that was warmed up took 0.3 s, against 1.1 s. The first tune got slower, 2.4 s to 3.6 s. All 17 stations reached "On air" on desktop and phone with the network open.
- Changed: the prototype, a mock-up with "More stations" for failing stations, and a phone panel of 1,455 px against 2,651 px today, with 0 small tap targets against 461.
- Not checked: no run inside the game and no real phone.

## RADIOREAL (Maya): the prototype made the default

Maya took the prototype, made it the default in the tree, rebuilt the in-game radio screen and added "More stations" to the /radio page. Nobody has seen the new one in the game.

- Measured: typecheck clean. Radio folder 35 passed. Audio 704 passed, 6 skipped. UI 474 passed after one test fix.
- Changed: auto-fill is on by default (`?radio2=0` gives the old way). The screen has now playing, volume, Stations, More stations, My music and Advanced. The menu row is "Radio stations".
- Not checked: the new screen as a picture or in the game; the gap before and after tuning; the single-file byte count; a real phone. One line for `src/main.ts` is not applied: the gamepad route for the radio panel.

## What is live and what is not

- Live is still the fourth deploy of 27 November (`8c32323`). Nothing since has been deployed.
- A preview of the tree as it stood mid-work on 30 November is on branch `preview-now`: https://gta-bedstuy-1e0m3i1zs-carlosfranzettis-projects.vercel.app
- Three things block the next deploy:
  - Cars: four red camera tests, and most folders not yet run at the final sizes.
  - Radio: on by default, but nobody has seen the new screen or the auto-fill in the running game.
  - Voices: switched off, so the tree sounds like the live site.

## Waiting on the owner

- Retakes for Candace, Buck and Abernathy: https://claude.ai/artifact/1sbQfUbh3J2ELP4hGfr2dM
- The other 27 hosts: https://claude.ai/artifact/7pyrQgCzMYrttHcZsjK4uC
- Stronger accents for Boris, Marisol, Luiz, Lucho and Rico: https://claude.ai/artifact/3JgtMoDpdWjAc4UMajSHjf
- A live hip hop SoundCloud account, so that station can fill itself.
- Radio choices: shuffle among the newest 20 or newest first; keep or remove the paste box; prewarm on phones or not.
- The desktop release: Actions, "native", Run workflow, tag `v0.2.0`.
- Still open from 27 November: which graphics setting shows the screen artifacts.
