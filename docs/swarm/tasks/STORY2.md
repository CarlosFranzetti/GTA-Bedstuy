# STORY2 (Nadia Okafor, lane STORY, 24 Dec 2026)

Status: DONE as writing. Nothing in `src/` was touched. Nothing here was played, heard or seen in the game: the story is
switched off (`PEDRO_STORY_ON` false, `VENUES_ON` false). What was measured is marked "measured".

## What exists after this lane

| File | What it is |
|---|---|
| `docs/story/REVIEW.md` | one page: what drags, what is generic, where Pedro lacks a want, where the comedy does no work |
| `docs/story/ARC.md` | second draft: the spine, who wants what, nine districts each with missions, a side job and a piece of the sound system, the home block place by place, venue moves, all three acts |
| `docs/story/missions/ACT1-06-second-wind.md`, `ACT2-01-last-mile.md`, `ACT2-07-personal-guarantee.md` | the three weakest pages, rewritten (same ids) |
| `docs/story/missions/ACT3-01-parts.md` to `ACT3-08-el-huracan.md` | Act 3, eight full pages (new) |
| `docs/story/POSTERS.md` | ten loading-screen scenes for the art seat |
| this file | build order and gaps |

Not rewritten, amended by a line in ARC.md's tables: ACT1-01, 02, 03, 05, 07, 08 and ACT2-02, 03, 04, 05, 06, 08. Their pages
still say "Mellowdrama" (read Handy Kush Tush) and still hold six "In Barranquilla" lines (keep three). BIBLE.md was not
edited: ARC.md says where it is newer (places, Kyle, Whit). SIDE.md was not edited: the ten new side jobs are one line each in
ARC.md section 3 and have no number sheets yet.

## Facts found (measured or read in code on 24 Dec)

- All seven venue doors in `src/world/venues/venues.ts` are inside x -233..231, z -321..156. The landmark rows span about
  x -1175..2345, z -1816..1227. (Read from the landmark modules with a script; not from a running game.)
- `git apply --check -p1 docs/swarm/tasks/SCENEUI-main.diff` FAILS on today's tree ("patch failed: src/main.ts:877").
  `src/main.ts` contains no `storyWire`, `PEDRO_STORY_ON` or `VENUES_ON`. The story is not wired at all.
- `VITE_PEDRO=1 npx vitest run tests/unit/game/story --maxWorkers=1`: 11 files, 93 passed, 7 skipped (measured, 24 Dec).
- Nobody in `src/game/combat` shoots at the player. There are fists, blood, six weapons for the player, temperaments that
  flee or fight back with hands. An armed man who fires does not exist.
- A character switch (`src/game/story/cast/switch.ts`) saves and reloads the page, and is reachable only from a debug call
  and a mission hook.
- No vehicle carries a visible passenger.
- Act 1's code still has nine PLACEHOLDER positions (`act1.ts`): home, Stavros's yard twice, the club's side wall twice,
  Wexcombe (a funeral home POI stands in), Second Act Thrift (the POI `church`), two record ids.
- Real landmark rows exist for the stand-ins: `wexcombe-medical-center`, `st-osric-church`, `alder-theatre`,
  `gantry-station`, `harrowgate-armory`, `redmoor-armory`, `mossbell-church`, `pistachio-arms`, `pretzel-pipe`,
  `bobbin-lofts`, `sparrowhawk-school`, and the DeKalb rows in `landmarks7.ts`.

Sizes below: **S** = under half a seat-run. **M** = one seat-run (about 350k tokens). **L** = more than one, or it needs
a decision first.

## Build order: the first five missions to switch on

Act 1, missions 1 to 5, in their own order. They are a chain in code already (`requires`), they are the five with the most
built, and between them they show the roof, the first long drive, the first heat, the best scene in the story and three
districts. Switch them on as two steps: 1 and 2 together, then 3, 4 and 5.

### Before any of them (shared)

| # | What is missing | Size | Whose |
|---|---|---|---|
| C1 | The `src/main.ts` wiring. The 27 Nov patch no longer applies; its nine insertion points (SCENEUI.md, "The numbered lines") must be found again on today's file: imports, cast look, `uiOpen`, the `dj:setFinished` forward, `wireStory`, reload hooks, the settings row, the F chain, the per-step update | S to M | the lead only |
| C2 | Gate the switch on the hosted build (`VITE_HOSTED`) so the single file never carries the story. On 27 Nov the story put the single file 11,852 bytes over; today's single file is 10,985,848 of 12,000,000, so it would fit, but it should stay out | S | lead |
| C3 | `setPicoHome` to the forecourt of Pistachio Arms on the real map; the grid map keeps its stoop | S | STORYBUILD |
| C4 | The brawl host: `wire.update` calls `host.onBrawl(sceneId, who)` and nothing answers. Spawn the fighter, call `fighterDown()` or `playerDown()` | M | STORYBUILD with the combat seat |
| C5 | Somebody has to SEE each mission once: a scene card with a scene open has never been photographed in the game | M (one capture script, five runs) | STORYBUILD |
| C6 | Voices: story speakers fall through to the browser voice (`StoryVoices.ts`). Not a blocker; it will sound "digital" until CASTING records them | later | CASTING |

### 1. `pico-rent-money`

| Missing today | Size |
|---|---|
| The roof step ("F on the horn"). Needs Pistachio Arms' stairs and roof (INSIDE2). Fallback written in the page's amendment: an `interact` on the forecourt, looking up | S with the fallback, waits on INSIDE2 otherwise |
| The horn as a prop on the parapet, and Pemberton's notice on the roof door (art; one mesh, one decal) | S |
| The two rent records and "Brooklyn Lights" as rows in the record data (today `wax-03` and `wax-04` stand in); tags for taste (cumbia, salsa, disco; decade; tempo band) | S |
| Yesenia standing at the door (CAST's placement exists; it is wired by C1) | with C1 |

### 2. `pico-lunes-night`

| Missing today | Size |
|---|---|
| Venue `bar-dance` reachable: `VENUES_ON`, its door and its room (the bar builder with other colours exists) | S once VENUES is on |
| The move to Gantry Junction: one `real` door in `venues.ts`, which needs a tax lot beside `gantry-station` | S to M (VENUES; a lot has to be chosen and its generic building replaced) |
| The crowd meter DURING the set. `gigs.ts` has the meter and the fee; the mission passes only on DjGame's score, and the floor ("under 15 for 20 s") is not enforced. Needs a per-second feed from the decks (which record is audible, its tags) and a meter on the HUD | M |
| Records need genre, decade and tempo tags the meter can read (check `src/game/records.ts`: not checked by this lane) | S to M |
| The train overhead (a timed plus or minus 3) | S after the meter |

### 3. `pico-paper-the-walls`

| Missing today | Size |
|---|---|
| Real positions: Stavros's yard and the club's side wall are offsets from the club's door (PLACEHOLDER). Needs `club:sidedoor` and the yard as named spots | S |
| Clem's Corner props at the wall (chair, crate, radio, sign) and the poster decal that covers the sign: the mission's whole point is that picture | S to M (props seat) |
| Flyering is built (`FlyerPrompt`), but the mission still uses a `sell` objective with a timer as a stand-in for "12 taken of 20" | S |
| NEW in this draft: a poster on a non-board wall near a patrol raises heat (`PoliceSystem.report`): Act 1's first wanted level | S |
| The avenues moved to Pennywhistle Row and Quillfeather Parade: two lists of points | S |

### 4. `pico-clems-corner`

| Missing today | Size |
|---|---|
| The six rounds. STORY-MISSIONS.md: "Clem's talk-down is one list of replies, not six rounds". The page's rounds, numbers and answers have to be entered in `sceneContent.ts` (about 60 lines of dialogue data) | M |
| The fight outcome needs C4 (the brawl host), an elder's health for Clem, and the "no gun on Clem" rule (the page offers a plain retry instead) | M with C4 |
| The sign fork is built. The "new sign" needs a lettered-sign prop swap | S |
| Clem as a seated person with his own look (CAST has `clem`; a seated idle may not exist: not checked) | S to M |

### 5. `pico-size-medium`

| Missing today | Size |
|---|---|
| Real places: Wexcombe and Second Act Thrift are stand-in POIs; point them at `wexcombe-medical-center` and `st-osric-church` | S |
| The three resale spots as real positions: Throop stoops (Block), the vintage van by Thistledown Park, the street by Tincture & Ledger (Gaslight Arcade after the move) | S |
| The rack panel and the three haggle scenes are built. Lana's appraisal line per garment kind is in the page; whether `RackPanel` shows it was not checked | S |
| Lana "rides with you": nobody is shown in the truck. A line on pick-up covers it | none now |

**Sum for the first five: about three seat-runs** (one for C1 to C5 with the lead, one for the crowd meter and records tags,
one for Clem's rounds, the brawl host and the props), plus VENUES turning its switch on. The two steps can each end with a
boot check and five pictures.

## After the first five (so the queue is visible)

| Step | Missions | What it needs that does not exist | Size |
|---|---|---|---|
| 6 | ACT1-06 (rewritten), 07, 08 | the "exactly two clean hits" rule in the spar scene; riders as cargo (a second fragile label); the warm-up ceiling in the live meter; the guest list is built; dates and the Intimate scenes switch are built | M |
| 7 | Act 2, Pedro's four (01, 03, 05, 07) | none of Act 2 is coded. The room meter (reply picker with one extra always-on reply); the van that reports (a listener on speed, braking, doors); `race` with fragile cargo; subtitles during a `stakeout`; a reading scene (the sleeve scene again) | M + M |
| 8 | Act 2, Lana and Adele (02, 04, 06) | a character switch that does NOT reload the page (today it saves and reloads); Lana's door scene; Adele's "treat" interaction and her slower police heat | L (the switch) + M |
| 9 | ACT2-08 and ACT3-06 as gunfights | armed men who fire back, take cover and can surrender. Both pages have a fists version so the story is not blocked | L |
| 10 | Act 3 | eight missions of content; three gig venue rows (`church-hall`, `armory`, `street`) with a rotating taste table; the hearing (the room meter with nine lamps); the rig as a prop built from nine flags; the mural wall; five rooms from INSIDE2 (roof, school hall, church hall, an armory hall, the lofts' top floor), each with an outdoor fallback written in its page | L (three to four seat-runs) |
| any time | the ten side jobs in ARC.md section 3 | number sheets in SIDE.md first (a writer), then one small mission each from existing kinds. Dispatch, Load-Out, Curb Alert and Dollar Van are `deliver`, `race` and fragile cargo only | S each |

## For the VENUES seat: the moves ARC.md asks for (ids unchanged; only the `real` door)

| Venue | From (today) | To | Near landmark row |
|---|---|---|---|
| `club` Mothhouse | Marcus Garvey Blvd (231, -133) | the Yards, the north industrial edge | `ridgeway-sanitation` (-834, -804) |
| `bar-dance` Sabor a Lunes | DeKalb (197, -93) | under the elevated line | `gantry-station` (1221, 15) |
| `bar-lounge` Tincture & Ledger | Kosciuszko (218, 9) | a former bank | `gaslight-arcade` (539, -644) |
| `afterhours` The Milk Run | Van Buren (225, 156) | behind the armory | `redmoor-armory` (356, 814) |
| `dispensary` (now Handy Kush Tush) | Tompkins (-233, -99) | the landmark's own shopfront | `brake-down-kush` (-61, -72) |
| `bar-dive` Glenda's, `gym` Second Wind | DeKalb, Willoughby | stay | |
| Stavros's yard, Plush's lot, Bluebird (spots, not venues) | offsets from the club | behind `alder-theatre`; by `ironside-station-house`; by `ridgeway-sanitation` | |

If the owner prefers the bars to stay on DeKalb where the real street's bars are (question 3 in the report), nothing in the
pages breaks: every mission names a venue id, not a street. Only the drives get short again.

## Decisions the lead may want to make (not the owner's)

- Tito's coop moves from "the roof of 411" (`cast.ts`) to the roof of Pistachio Arms. The old Air Rights missions name 411.
- "Mellowdrama" is retired as a name; the venue id `dispensary` stays. COMEDY.md's Cornell works there.
- The community board in ACT3-04 is the game's existing Community Board Three (Chair Tate, Mr. Alvin), not the radio's
  co-op board (Abernathy): two different boards, as in the game today.
- New names to check before anything ships: New New Wok, Winnie Tsang, Posy Hale-Whitmer, Earl Dixon, Lucinda Paz, Tanner
  Voss, "Seamless Relocations", "Mothhouse Open Air", "Getting Back Up", Sister Odell, Deacon Avery. BIBLE section 8's list is
  still unchecked too.
- The finale spawns no minors inside the closed street. A real block party has children at it; the lead's line and the
  mission system's simple rule win. Said plainly in the page.

## Not done

- No number sheets for the ten new side jobs. No edit to BIBLE.md or SIDE.md. The thirteen kept pages were not re-edited
  line by line against COMEDY.md (the aphorisms and catchphrases REVIEW.md lists are still in them).
- Act 3's love-line scenes (Margo's bar at the finale, Remy at the desk, Adele's breakfast, Teodor, Junior) are a line each.
- Line length, measured by a script over the eleven pages written here: 1,305 spoken sentences, 7 longer than the bible's
  14 words, none longer than 22. Nothing was read aloud or tried in the scene card.
