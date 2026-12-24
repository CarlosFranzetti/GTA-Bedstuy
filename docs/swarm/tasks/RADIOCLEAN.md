# RADIOCLEAN (30 Nov 2026): SoundCloud auto-fill, seamless tuning, blocked stations, cleaner radio screens

Lane RADIOCLEAN (Nadia Verhoeven). Owner (30 Nov): "Confused with SoundCloud stations. I want links to auto populate [the] last 20 or so
streams; don't know why I have to add them. Also the stations are looking a bit complex in options: clean it up somehow. And SoundCloud
links should play seamlessly. The stations being blocked by [the] browser: maybe move those to the side."
Status: DONE for this run (investigation, prototype behind `?radio2=1`, mockups). Not committed by the lane. Investigation, prototype behind `?radio2=1`, mockups. Nothing changes by default. Nothing heard (no audio here).

## 1. What he sees now (pictures: docs/swarm/teams/sheets/radioclean-now-*.png, from the real Menu and RadioUi classes, tool scripts/dev/radioclean/)
- Pause menu, Radio tab: three rows only (Tuned to, Radio and Music volume, Radio library). This is already clean.
- "Radio library" panel (opened by the third row) is the mess: one 2,360 px scroll holding (top to bottom) a note about "My Library", Add files /
  Reset library, "Stations (17)" with SC / RA / LIVE / TALK badges and a legend, then "SoundCloud stations": nine collapsible rows, each
  "N sets - M links" (each opens a paste-a-link box, Test, reorder, after-hours flag, RA switch), then "Play loading theme", then NINE old
  synth "My Library" slot lists (Bed-Stuy Pop FM 0/15 ... Not on a station yet) that nothing plays any more, 461 controls under 44 px.
- /radio page: see sheets radioclean-now-radio-*.png (section 1b below).

### 1b. /radio page (sheets radioclean-now-radio-phone.png, -desktop.png)
Already phone-clean (RADIOUX): boombox, status row, SoundCloud card, 17 station tiles in two columns, four closed sections. Nothing to cut there
except that the tile grid has no place for stations that fail (they would sit in the main grid).
### Every control a player meets today, and what he could do without
- Menu > Radio tab: Tuned to, volume, Radio library: keep (this tab is fine).
- Radio library: Add files / Reset library / folder warning (keep, behind "My music"); Stations list with legend (keep, shorten); nine
  SoundCloud sections with paste box, Test link, move up/down, after-hours flag, RA switch (REMOVE from the first view); Loading theme
  button (move to Settings); NINE old synth "My Library" slot lists, 0/15 ... "Not on a station yet" (nothing plays them: remove).

## 2. Why he has to add links (from the code)
- The box (`RadioUi.buildScGroup`, `ScStation.addMix`) saves up to 40 pasted soundcloud.com links per station in localStorage. It is NOT needed.
- With none pasted nothing is missing: each SoundCloud station plays its hand-checked pool from `src/audio/sc/mixes.json` (bkhouse 9, hiphop 11+2 old,
  dublab 5, boogie 10, weird 10, yard 9, flashback 10, latin 8, sc 7; all 45+ minutes in most cases), shuffled in a bag, entered mid-set; the account URL
  is only the fallback when the pool is empty or fails. (The panel's "10 links / 14 links" counts the pool plus the account.)
- The panel text says pasted links "play after its own sets". The code does something else: on a station with a pool (`fromBag`) pasted links join the
  SAME shuffled bag as the pool mixes. The wording is wrong.
- Freshness: the pool is frozen. The Lot Radio's newest pool entry is dated 19 Nov in its title; the account's newest upload is 28 Nov. Auto-fill removes the staleness.
- The old random-start code already existed for accounts (`randomStart`, picks a random sound of 45+ min) but is bypassed whenever a pool exists.

## 3. Auto-fill through the official widget (measured 30 Nov, network open, `probe-widget.mjs` in the scratch folder, desktop Chromium)
Load `https://soundcloud.com/<account>/tracks` in the widget, `getSounds`. Each sound carries id, title, duration (ms), created_at, permalink_url, user.
The list is newest first. It returns one PAGE (about 20) and loads 20 more each time you `skip()` to the last item (seen up to 100 in 5 steps, about 2.5 s per page).
| station | account | first page | of those 30 min+ | s to ready / list | pages after skips | 30 min+ in about 100 | newest |
|---|---|---|---|---|---|---|---|
| Boiler Room | platform | 20 | 20 | 1.6 / 1.6 | 20,40,60,78,98 | 91 of 98 | 27 Nov |
| Stoop Hip Hop | uhhmradio | 2 | 2 | 0.9 / 0.9 | 2 (no more) | 2 | 8 Jul 2017 |
| Dekmantel | dkmntl | 7 | 2 | 1.0 / 1.0 | 7,14,33,53,54 | 28 of 54 | 24 Nov |
| Resident Advisor | resident-advisor | 19 | 19 | 1.0 / 1.0 | 19,39,59,79,97 | 96 of 97 | 27 Nov |
| Rinse FM | rinsefm | 20 | 20 | 1.1 / 1.1 | to 100 | 100 of 100 | 26 Nov |
| Soulection | soulection | 20 | 20 | 1.1 / 1.1 | to 100 | 99 of 100 | 29 Nov |
| SilverStarSound | silver-star-sound | 19 | 17 | 2.1 / 2.1 | 19,38,55,75,94 | 69 of 94 | 14 Nov |
| DJ RubyTunes | djrubytunes | 20 | 19 | 1.0 / 1.0 | to 100 | 99 of 100 | 28 Nov |
| The Lot Radio | thelotradio | 20 | 20 | 0.7 / 0.7 | to 100 | 100 of 100 | 28 Nov |
No failures. About 20 recent sets per station IS reachable: 7 of 9 accounts give 17 to 20 sets of 30+ minutes on the first page, in about one second.
Exceptions: Stoop Hip Hop (the account is dead: 2 tracks from 2017, so it keeps its 13-DJ hand-checked pool; to auto-fill it we need a live hip hop account or
playlist: owner's call) and Dekmantel (first page is mostly 3 to 8 minute clips; the long festival sets need 1 to 3 more pages, which the prototype loads muted).
Skipping short ones works from the returned duration. Lengths are real (hand pool minutes agree). Resident Advisor stays as it is (it already blends the RA NYC pool).

## 4. Prototype (additive; default path untouched; `?radio2=1`)
- `src/audio/sc/radio2.ts`: switch, constants (`SC_AUTOFILL_ORDER = 'shuffle'`, `SC_AUTOFILL_MIN_MIN = 30`, window 20, max 3 extra pages), per-station table
  (`AUTOFILL_STATIONS`: 30 min for all account stations; null for hiphop and sc), `djFromTitle`.
- `ScStation.autoPick`: list -> keep sounds of at least the station minimum -> not heard this session (by sound id, new round when all heard) -> pick (shuffle among the newest 20 eligible; `'newest'` is one constant away).
  Chosen shuffle because a radio that always opens on the same newest set feels dead and a tune-in is mid-set anyway; the pool is still only recent sets. Not decided by the owner.
  Loads up to 3 more pages muted when none eligible; empty list or nothing long enough marks the account bad so the station falls back to the hand-checked pool (now `fallback`).
  FINISH always picks a new set. DJ name for the announcer: `djFromTitle(sound.title)` ("Rico | Boiler Room: Osaka" -> Rico; "Caim @ The Lot Radio ..." -> Caim), title from the widget's sound object.
- `ScStation.prewarm()` + `RadioDirector.warmNeighbours()` (4 s after a SoundCloud station is tuned, the next and previous SoundCloud stations build their hidden player, silent).
- Tests: `tests/unit/audio/sc-autofill.test.ts` (9, fake widget). `npx vitest run tests/unit/audio tests/unit/radio --maxWorkers=1`: 739 green. `npx tsc --noEmit` clean.
- Single-file build 11,956,380 -> 11,959,086 bytes (+2,706; 40,914 left). The flag is read from `location.search` at construction, so it works on /radio/?radio2=1 and in the game.
- NOT checked: the prototype inside the real game (only the /radio page and fake-widget tests); a real phone; anything heard.

## 5. Seamless (desktop Chromium, network open, muted; `gap.mjs`: action -> first SoundCloud `playProgress` message after a `play` message)
| action | today | `?radio2=1` |
|---|---|---|
| first tune to a SoundCloud station | 2.4 s | 3.6 s (list read and skip added) |
| tune to another SoundCloud station never tuned | 1.1 s (and 0.8 s) | 0.3 s (and 0.17 s) when the neighbour had been prewarmed |
| back to a station already built | 0.08 s | 0.22 s |
| next set, same station | 0.05 to 0.10 s | 0.13 s |
Causes of the wait today: a new iframe plus the widget's own scripts per station (about 1 s); the first tune also loads the widget API script (about 2 s). `load()` into a persistent
frame was NOT tried: the prewarm gets the same effect with the existing one-frame-per-station design and no change to how a frame is driven. Caveats: prewarm needs the listener to stay about 5 s on a
station (a fast dial-flipper still hits cold stations at about 1 s); it adds up to two more hidden iframes (memory on phones: unmeasured, keep it off the phone tier until a real phone is tried);
next-set numbers look too small to be a full track load, so treat them as "under about 0.2 s, unverified". The first-tune cost rose by about 1.2 s because the list is read before the first pick (could be trimmed by starting the account's first sound at once).
Cannot be fixed from our side: a phone (iOS) blocks sound from an iframe until a tap in the page; SoundCloud decides when a new frame can answer; the 8 to 45 s timeouts and the "Tap to start radio" bar are the right answer there.
The first tap (title screen Space or tap) already unlocks audio for the page; a widget frame created later still may need its own tap on iOS.

## 6. Stations (network open; /radio page live script on desktop and iPhone 13 emulation; direct stream probe with an Audio element, 9 s each; curl)
- All 17 reach "On air" on desktop and phone. The 9 SoundCloud stations' clocks advance. Streams and talk show no clock in the page script (the audio element is not in the DOM) so the direct probe was used:
  181.FM Beat, WFMU Rock'n'Soul, Freeform, Drummer, Sheena, 181.FM Soul and Rock and Awesome 80s, KEXP, Radio Paradise Rock, KCRW Eclectic24 and WNYC (both URLs) all advance 4 to 8 s of media time in 9 s (mp3 and aac were both "probably" playable here).
- NOT judgeable here: SomaFM (Seven Inch Soul pool entry and Underground 80s: all three ice2/ice6 URLs answer HTTP 403 text/html through this box's proxy and the media element error 4); the catalog notes this sandbox is refused. Underground 80s already falls back to 181.FM Awesome 80s, and Soul & Funk Live picks among three. Probably fine for a player at home: unverified.
- So no catalog stream is verifiably blocked by the browser. What a player experiences as "blocked" is (a) "Your browser blocked the radio sound" / Tap to start radio (the autoplay rule; SoundCloud frames and streams that start after the gesture), and (b) a station marked "off the air" after failing. Both are runtime states, not a fixed list.
- Recommendation: keep all 15 above in "Stations" (Indie & Rock Live and the 80s stations included; both have fallbacks); build "More stations" at RUN TIME from `radioFailed(id)` (the panel already knows: `rl-dial-off`), so a station moves aside only while it is failing and comes back when it works. No replacement stream proposed: none failed that I could verify, and I will not offer an unverified URL.
- Not judged: Group Chat / WBSY Talk audio (speech), anything heard.

## 7. Mockups (real DOM, game fonts and menu look; scripts/dev/radioclean/mock.html; no horizontal scroll, 0 targets under 44 px)
- radioclean-mock-ingame-a1-phone.png (first try: name and genre on one line, genre cut off), a2 (adds a closed "More stations" with "2 off the air"), a3-phone (second pass: name over genre, tag at right, all legible). a2-desktop open view.
- First view: station on, volume, 15 stations one line each, "More stations" (closed), "My music" (one button), "Advanced" (closed; one sentence: the paste-a-link box, for sets we do not list). Panel 1,455 px on a phone against 2,651 px today, with 0 small targets against 461.
- radioclean-mock-radiopage-phone.png / -desktop.png: /radio list split into Stations and a closed More stations group (open in the picture). The gold bar on the two failing rows is a mock slip (current-marker rule), not intended.
- The in-game "Radio" menu tab and the "Radio library" would merge: the tab shows the list; the library's own-files controls sit behind My music.

## 8. What to ask the owner
1. SoundCloud stations fill themselves from the account's newest uploads (this is built behind `?radio2=1`): shuffled among the newest 20 (my pick; each tune-in differs) or strictly newest first (feels like "latest episodes", but always opens the same)? Cost of either: none; one constant. Keep the hand-checked pool as the fallback (yes by default).
2. The paste-a-link box: remove it, or keep it under "Advanced" with one sentence (the rest of the panel's SoundCloud sections go either way). Cost of removing: players lose a way to add a set; of keeping: one closed row.
3. Stations the browser blocks: no stream is verifiably blocked; propose "More stations" built from live failures (closed by default). Hip hop: the account is dead (2 tracks, 2017): keep the 13-DJ hand pool, or give us a live hip hop account or playlist to auto-fill (cost: his time; it is the one station that will go stale).
4. Prewarm: on (faster station changes, up to two more hidden frames) or off on phones until tested on a real iPhone.

## Files
`src/audio/sc/radio2.ts` (new), `src/audio/sc/ScStation.ts` (autoPick, prewarm, config.autoFill; the default path unchanged), `src/audio/RadioDirector.ts` (config line, warmNeighbours), `tests/unit/audio/sc-autofill.test.ts`,
`scripts/dev/radioclean/` (now.html/.ts, mock.html, shoot.mjs; vite dev server on 127.0.0.1:5199 to view), sheets `docs/swarm/teams/sheets/radioclean-*.png`. Probes (widget lists, gaps, streams) are in the scratch folder `.../scratchpad/radioclean/`: not in the repository.
