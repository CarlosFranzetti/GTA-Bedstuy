# RADIO5 (24 Dec 2026): fewer, better stations; DJs announced; a crate for offline

Lane RADIO5 (Imani Okafor). Status: DONE in the tree. NOBODY HAS LISTENED TO ANY OF IT.

## How many stations GTA V had
https://en.wikipedia.org/wiki/Music_of_Grand_Theft_Auto_V : "shared between 18 stations, including two talk radio
stations", and one of them (The Lab) came with the 2015 PC version. So 17 at the 2013 release. We now have 14
(8 SoundCloud, 4 live music, 1 talk, 1 live news), down from 17.

## Line-up
Boiler Room, Stoop Hip Hop Radio, Resident Advisor (now also Dekmantel), Rinse FM, Soulection, Soul & Funk Live (now
also the 181.FM Beat hip hop stream), SilverStarSound, DJ RubyTunes Latin, The Lot Radio, WFMU Live, Indie & Rock Live,
SomaFM Underground 80s, WBSY Talk (the Group Chat is its second show: they take turns on tune-in and every 15 min),
WNYC 93.9 FM. Retired ids (`beat`, `dublab`, `groupchat`, `stoop`) resolve through `RETIRED_STATIONS`; saved station
names and pasted Dekmantel links move too. Not covered: jazz, country, mainstream pop, classical (owner to decide).

## Checks from this box, 24 Dec
- SoundCloud accounts through the widget (`scripts/dev/radio-accounts.mjs`): platform 96 sounds, resident-advisor 97,
  thelotradio 99, rinsefm 100, soulection 100, silver-star-sound 94, djrubytunes 100; dkmntl 1 (folded). All 112 pool
  links answered the oEmbed check.
- 31 mixes added to `src/audio/sc/mixes.json` (9 RA, 12 Boiler Room, 10 Lot Radio), 17 DJ fields that held show
  titles fixed.
- Live streams (curl): 181.FM (4), WFMU (4), Radio Paradise, KCRW, WNYC (2) answered 200. SomaFM answered 403 (this
  box is refused) and KEXP 502 twice: kept, each sits in a pool with other streams; NOT verified today.

## Announcer
DJ names at start, every 30 to 40 min, and near the end were already there (RADIO4, `djMentions.ts`). New tests
(`tests/unit/audio/radio5.test.ts`): on a stream the element volume dips and returns and is never paused; on SoundCloud
the duck goes through `widget.setVolume` and `pause` is never called.

## The crate (`src/audio/crate.ts`)
Hosted and native only; nothing is fetched until a station is not up after 0.6 s or there is no network. Two decks,
6 s equal-power cross-fade, next track bent to the playing tempo within 8 percent (TEMPO ONLY: beats and bars are not
phase-aligned), then a 2 s fade under the stream when it is ready. The station's host introduces it (browser voice).
Offline, the dial no longer hops away from a failed station. Tracks: 10 `dc-*` already in the repository and 10 new
`cr-*` (HoliznaCC0, CC0, 5; Kevin MacLeod, CC BY 4.0, 5), 22.2 MB, licence read on each track's page, in
`docs/CREDITS.md`. No SoundCloud or live audio is ever recorded or stored.

## Lines for `src/main.ts` (lead; not applied)
1. The save adapter, replace
   `setStation: (st) => { for (let i = 0; i < 12 && audio.stationName !== st; i++) audio.nextStation(); },`
   with `setStation: (st) => { audio.setStation(st); },`
2. Still pending from RADIOREAL, in the gamepad `onNav`, replace
   `if (panels.top === 'radio') { if (d === 'back') panels.back(); return; }`
   with `if (panels.top === 'radio') { radioUi.navigate(d); return; }`

## Results
tsc clean; audio 755 (2 skipped), radio 35, ui 474 (3 pinned counts then re-run, radioui 22 green). Single file
11,026,155 bytes of 12,000,000. Page and in-game list photographed with outside hosts blocked (so the crate was seen
on screen covering failed stations, and every music station read "off the air" there, as expected).
NOT done: heard by anyone; a real network-off run; the crate in the running game; emblem sheet for the retired ids.

## Later the same day: Dekmantel is back (owner: "wheres our dekmantel radio")
15 stations. `dublab` "Dekmantel Podcast" has its own place again, host Odell Reverb (recorded clips `dj-odell.mp3`),
5 hand-checked sets (all over 45 minutes) plus auto-fill from soundcloud.com/dkmntl. `sc` no longer borrows them and
`migrateScLinks` is removed. No other withdrawn Dekmantel set was found in the file's git history. On 24 Dec the widget
listed only 1 track for the account, so auto-fill may add little; not tried in the game. Still needed: the `dublab`
emblem in `src/radio/emblems.ts` (RADIOLAB's folder); one radio test fails until it is there.
