# STREETLIST: the street-picture checklist (25 Dec 2026)

Ask: "Start a checklist by street that we can start using to check off the images needed."

## Files
- `scripts/dev/streetlist/build.mjs` (run `node scripts/dev/streetlist/build.mjs`, about 2 s): writes the two files below from the game's real map.
- `docs/swarm/STREETS.md`: the checklist in text, priority 1 and 2 face by face, priority 3 per street.
- `scripts/dev/streetlist/template.html` -> `page.html` (82 kB, generated, self-contained): the tick page. NOT published; the lead does that.

## How it counts
A face = one block's run along one street on one side. Straight-on = max(lots / 2.5, length / 40 m) rounded up; corners = ends with a cross street (0 to 2);
shopfronts = lots PLUTO records as mixed or commercial. Lots are the game's placed lots, so approximate; vacant ones are left out. Highways and ramps left out.

| Priority | Streets | Faces | Pictures |
|---|---|---|---|
| 1 (Kosciuszko, DeKalb, Throop whole length; anything within 300 m of the start) | 10 | 174 | 1468 |
| 2 (avenues within 1 km) | 23 | 374 | 2903 |
| 3 (rest) | 201 | 2849 | 22086 |

Marked from the December pictures: done 2 (Kosciuszko south side Throop to Marcus Garvey; Throop east side Kosciuszko to Lafayette), part 3 (Kosciuszko north
side; Throop east and west, DeKalb to Kosciuszko). DeKalb shop fronts are NOT marked: DEKALB built them from public records without pictures.
The marks are by eye from the seats' notes; the list is `MARKS` in build.mjs (add a row when a face is built).

## Page storage (needs the artifact's database capability when published, as the review deck)
`claude.use('db')`; `db.collection('streets').limit(1000).onSnapshot(ok, err)`; `db.doc('streets/<faceId>').set({id, s, c, p, note, at})` (s, c, p: one
digit per straight-on, corner, shopfront picture: 1 sent, 2 built, 3 both). Also localStorage `streets.marks` as a backup; memory only if both are missing.
Face ids come from street, side and cross streets, so ticks survive a rebuild; if a face's picture count changes, extra digits are ignored.

## Checked
Headless Chromium, file page, phone 390 px dark and desktop 1200 px light: no page errors, no network requests, no sideways scroll, ticks survive a reload
without a database; calls seen with a stand-in database. NOT checked: the real artifact database, a real phone.
