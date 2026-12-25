# 25 December 2026: rounds ten to twelve, in plain English

Between about 09:25 and 12:15 UTC on 25 December the team sent three more rounds to the live site. Round ten cut the memory the game holds for pictures and shapes (the ARRAYS seat). Round eleven made ordinary city buildings less alike (FACADE2). Round twelve made neighbouring row houses differ, and stopped a road from disappearing under the ground (ROWS). Each round went out after a clean release check.

Nobody on the team can hear sound or play with their hands. Every number below is from this box, which draws the game in software, not on a real graphics card. Nothing is proven on the owner's Mac. Round ten made the game hold less memory, but did not make stutters less frequent. The vanishing road was seen only in the software renderer.

## Round ten: what holds the memory (Mara Quinn, ARRAYS)

The game keeps large blocks of numbers in the browser's memory. They hold shapes, pictures and lookup tables, and the browser calls them typed arrays. After a test drive of 741 metres the page held about 840 MB of them. Mara's brief was to find out who holds them, then cut the safe part.

A census tool counted each block once, by whoever holds it, and named about 98 percent of them. The largest holders after the drive were the shadow and lighting data for the building cells (147 MB), the blocks of streamed buildings (142 MB), the painted car skins (118 MB) and the wall picture sheet (56 MB).

Mara made four cuts, each with an off switch (`?keepcpu=1`):
- Car skins and the wall sheet drop their copy in memory once the graphics card has the pixels.
- A list of meshes kept for the shadow pass drops the ones that have gone.
- The normal directions for cells on medium and high are stored as 16-bit numbers.
- A restore after a lost graphics context paints the skins again from their seeds.

The useful lesson is about stutters. The browser's clean-up passes come about every 6 seconds by the clock, whatever is allocated, and their length follows the game's live script memory (about 177 MB in the probe). So the cut saves memory, not stutter. The lead also fixed two of Theo's review findings: a removed car now frees its wheels and door pieces.

Measured:
- Blocks of numbers after boot: 687 MB before, 497 MB after the cuts.
- Blocks of numbers after the test drive: 833 MB before, 602 MB after, 231 MB less, or 28 percent.
- Frames over 33 ms in four runs (cuts off, off, on, on): 70, 73, 67 and 75. No clear change.
- Median frame: 12.2, 12.6, 12.1 and 12.9 ms in the same order.
- The lead looked at 16 of the 24 pictures: the same car paint, walls and light.

Changed:
- New `src/textures/cpuCopies.ts`, plus small edits to the car skin, wall sheet, shadow proxy and context guard files.

Not checked:
- A lost graphics context on the grid map. The page is killed for memory on this box first, so only unit tests cover it.
- The largest holder left, the streamed blocks (142 MB). It was judged too deep for this round.
- A real graphics card, a real phone, anything heard, and hands on keys.

## Round eleven: buildings that are less alike (Nadia Ferreira, FACADE2)

The owner asked for buildings with the right colours, textures and window placement (MEMORY quotes him: "the buildings the colors the textures window placement"). Nadia ranked the faults from baseline photos. The worst was the blank side wall of a corner row house. The seat counted 123 such lots on the built rings. The second was the start corner at 835 DeKalb, which had a blank flank over the home door. Party walls that face a gap were bare brick or paint, and were only partly fixed. Rows with identical windows got a small change: drawn blinds and an odd sash, which are hard to see from the street.

Changed:
- Corner flanks now have windows, the start corner too (`cornerFlank` in `variety.ts`, and `buildDekalb.ts`).
- Party walls show the old neighbour's outline as a dark roof and back wall line, not a pale band.
- The lead's check at 10:30 UTC looked at twelve views on low. There were no bands, and the corner flanks had windows.

Measured:
- Building triangles on 278 real blocks: low up 2.3 percent in total (median block up 2.1 percent, 95th percentile up 6.4 percent, 13 blocks over 5 percent). Phone up 2.7 percent.
- Draw calls on low are the same in each view. On medium they are within 2.
- Tests: world 1,161 passed and 6 skipped; textures and render 823 passed.

Not checked:
- Medium and high by eye, the phone look, and night, at the time of the seat's note.
- Rows on Kosciuszko still looked alike, and far boxes still had plain sides.

## Round twelve: row houses that differ (Imani Brooks, ROWS)

Most of Kosciuszko between Throop and Marcus Garvey is hand-built landmarks, which the row builder never touched. The generic lots north of there were three identical two-floor brownstones, then seven new-build walk-ups with one shape. Elsewhere every row lot had a 1.4 m stoop, fixed window sizes, one trim colour and a cornice set by year.

Changed:
- New `src/world/buildings/rowStyle.ts`. Each tax lot gets the same look on every visit, and a neighbour is never in the same state. It sets paint and weathering, trim, stoop, cornice, window frames, a roof step of 0, 0.35 or 0.75 m, window size, lintels, a box bay on one lot in four, and two wide windows on one in five. The observed wall colours from photos are applied after it, so they stay. Lots wider than 14 m are left alone.
- The one landmark beside the home door is built at boot (`settleNear`), so the start view is no longer a flat red wall. It is 849 triangles.
- The ground under the real map was two triangles about 8 km wide. In the software renderer, at 1024 by 576 on medium, depth rounding let it cover the road 6 cm above. The ground is now tiles of about 350 m. The lead found this on his check, and the fault is older than this round. Nobody knows whether a real graphics card ever showed it.

Measured (low, desktop, static views, before and after):
- Start view: 456,593 triangles and 187 draws, now 455,065 and 195. The eight extra draws come from the landmark standing where its one-draw silhouette was.
- Lot view r6: 553,653 triangles and 231 draws, now 538,301 and 201.
- Building triangles over all lots: 3,399,579 down to 3,358,447.
- Tests: world 1,161 passed with 6 skipped, textures 435 and render 388 passed. The type check is clean.
- The lead looked at seven views on medium, day and night. Wide new builds now have a door reveal that follows the ground floor wall.

Not checked:
- The phone tier, the high tier, the grid map by eye, a real graphics card, and hands on keys.
- Far boxes have no roof step, bays or frames. A roof can jump up to 0.75 m when its house streams in.

## What is live and what is not

- Round ten, `cf9c1400`, is live from 09:37 UTC by the memory file. The lead's channel post says 09:42 UTC.
- Round eleven, `e6254964`, is live from 10:39 UTC by the memory file. The channel post says 10:42 UTC.
- Round twelve, `1af49abd`, is live from 12:10 UTC by the memory file. The channel post at 12:12 UTC says the same. The seat's own note still says "not deployed", because it was written before the push.
- The native Mac app of round eleven was built. The Mac builds of rounds nine and ten did not run: GitHub had no free Mac machine for them.
- The records differ by a few minutes on the live times, and the sizes of the single file differ slightly between notes: 11,155,224 bytes in the round eleven note against 11,155,213 in the memory file, and 11,160,668 in the round twelve note against 11,160,606 in the memory file. The memory file records its figures as the live ones.

Not proven: any speed gain on the owner's Mac. The vanishing road on a real graphics card. Anything heard, and anything played with hands on keys.

## Waiting on the owner

- His `?debug=perf` text from his own machine, after about ten minutes of play, copied with the Copy button. That is the only way to know whether the speed work helped there.
- A yes or no to a default cap of 60 frames a second.
- A yes or no to a shorter tutorial, the aim view, stronger potholes, the Story notes, and votes on the voices before any recording.
- The review deck and radio page: the last check-in that mentions votes, at 08:22 UTC, found none.
