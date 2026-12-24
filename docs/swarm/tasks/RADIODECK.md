# RADIODECK: the radio as a review page (Noor Haddad, 24 Dec)

Owner: "i want the radio thing as a review artifact as well and save my options and reviews". The lead publishes; this seat builds.

Status: BUILT, checked on a local server with a stub database. Not published. No `src/` edits. Nothing heard by anyone.

## Build and check
    node scripts/dev/review/plan.mjs <S>/plan.json
    python3 scripts/dev/radiodeck/build.py <S>/deck <S>/out <S>/plan.json   # builds the review deck into <S>/deck first if it is not there
    SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/radiodeck/check.mjs <S>/out docs/swarm/teams/sheets/radiodeck-1.jpg
The folder to put online is `<S>/out`: index.html, data.json and seven sound packs, 27.2 MB, 9 files.
A rebuild of the deck (new recordings) needs `<S>/deck` removed first.

## Publishing (lead)
Publish the folder as a NEW private page (publish_files), then declare:
`{"db":{"rules":[{"path":"","read":"admin","write":"admin"}]}}` (the review deck's rule, without its `downloads`: this page only copies text).
Until it is declared the page says "This device only, not saved online". Keep it private: it plays our parody announcers naming real stations.

## What is saved
- `marks/<key>`: id, kind, title, vote ('up', 'down', ''), note, at. Card ids are the review deck's (`show:x`, `station:x`, `voice:x`, `theme:title-a`, `writers:x`).
- `options/<key>`: id, title, value, label (the value in words), at. Ids: `station:<id>` (keep/change/drop), `order` (list of ids), `talk`, `balance`,
  `voice:<host>`, `topic:<slug>` (more/less), `volume`, `last`. An empty value means cleared.
- The newer `at` wins between devices. Without the database everything stays in that browser.

## How the lead reads them
`db_list` (as_file) collections `marks` and `options` of the radio page, then
`python3 scripts/dev/review/votes.py --radio <marks file> <options file>` -> `docs/swarm/RADIO-CHOICES.md`.
The deck call (`votes.py <file>`) writes the same output as before (checked against the old script).

## For the lead: `/radio?station=<id>` (the page does not read it yet)
In `src/radio/main.ts`: add `import { catalogEntry, resolveStationId } from '@/audio/stations';`, then before `const page = new RadioPage({`:
    const last = localLastStation('gta-bedstuy.radiopage.last.v1');
    const asked = resolveStationId(new URLSearchParams(location.search).get('station') ?? '');
    if (catalogEntry(asked)) last.set(asked);
and change the `lastStore:` line to `lastStore: last,`. It selects the station; sound still starts only after a tap. Not tried.
Until it is in, the page tells him to tap the station on the radio page's dial.

## Measured
check.mjs: desktop 1280 and phone 390, 60 checks, 0 failures, 0 page errors: every tab has no control under 44 px and no sideways scroll; vote, note,
keep/drop, order, announcer and balance settings, topic, voice choice, volume and last station are there after a reload and in a fresh browser
(stub database); WBSY Talk, an announcer, a show, title music and a voice sample advance when pressed; copy as text; no-database message and local restore.
Counts by the game's own rule: 10 of 24 talk shows and 41 of 53 ads and breaks air today.

## Not verified
The real database and the published page; anything heard; a real iPhone (iOS ignores a page's volume slider, so the saved volume has no effect
there); the dark theme on desktop and light on phone by eye; the "what the game does today" sentences come from the code and lane notes, not from a run.
The show clips are the deck's longest recorded stretch, not the whole of what airs. Topics list is the owner's two lists; no claim which have a show.
