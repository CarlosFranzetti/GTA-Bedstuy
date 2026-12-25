# 25 December 2026: rounds seventeen to nineteen, in plain English

This is a retelling from the channel and the lanes' notes. Between 16:58 UTC and about 20:06 UTC on 25 December the team sent three rounds to the live site. Round seventeen put two DeKalb shops you can walk into, and let the player sit. Round eighteen made some cars and people look worn, and put fewer bare brick walls on the streets. Round nineteen added part of an elementary school to walk into, fixed a pale slit at the front waist of walking people, and repaired the far-away version of a few women. The owner asked for "the streets and stores to actually resemble the real ones and use parody names" (his words, as the memory file quotes them).

Nobody on the team can hear sound or play with their hands. Every number below comes from this box, which draws the game in software. Nothing here is proven on the owner's Mac, phone or graphics card.

## Round seventeen: two shops and a seat (Tomas Reyl, INSIDE4)

At 16:12 UTC Tomas Reyl wrote that he was starting on DeKale Market and Petiski Brasiski, then on sitting for the player. At 16:43 he reported both rooms could be entered, and the player could sit on the home couch and the roof chair.

DeKale Market has produce islands, bulk bins and a till. Petiski Brasiski has a tiled counter, stools and a TV. Pressing F sits the player down and stands him up again. A move key, a swing, leaving the room, or being moved 2.5 m or more also gets him up. Only the drawn figure moves. The body, the camera and the saves stay where they were.

The lead read the seat code and played the built game on medium. A knock-down, a teleport and leaving by the door each brought the figure back to its feet.

Measured:
- Rooms' own meshes, people aside: DeKale 7.8k triangles and 3 draw calls; Petiski 3.2k and 4.
- Whole view on medium: 34 to 39 draw calls, 39k to 87k triangles. On the phone: 14 to 19 draw calls.
- Single file 11,201,174 bytes, 1,423 more than round sixteen.
- Release check on the memory file's figures: desktop real map 466k triangles and 232 draw calls; phone real 282k and 78.

Changed:
- New rooms in `src/world/interiors/shops/dekale.ts` and `petiski.ts`.
- The seat code in `src/core/PlayerSeat.ts` and `Player.updateSeat`.

Not checked:
- Hands on keys, a gamepad or touch, a real phone, the high tier, night, and anything heard.
- Only the tutorial and police simulations were run from that folder.

## Round eighteen: worn cars and clothes a size off (Marek Olsen, WEAR2)

Marek Olsen started at 16:58 UTC. His brief was to make the streets and cars look used, and to take the brick out of the side streets. At 17:05 he reported the brick numbers. Bare brick had been 28.7% of real lots at the start, 17.6% after the first step, and was 12.9% now.

Cars: some ordinary cars now have an odd door (about 1 in 9, where it was 1 in 16), a steel wheel with no hubcap, a cardboard rear window and a taped mirror. Police cars, taxis, ambulances and buses are unchanged.

Clothes: some grown-ups wear one thing a size off, such as a top that is too big or trousers bunched on the shin. In 6,234 adult looks sampled, 23% had one. None were on children or teenagers.

Some windows now have a cardboard patch or a box fan. Potholes stay at strength 1 in the live game, and Marek made a picture at 1x, 1.75x and 2.5x for the owner.

The lead looked at the sheets and read the code. The cars are the visible gain. The start street and DeKalb look nearly the same, because their brick follows the real buildings, which is the owner's call. The lead also found the pale slit at the front waist that round nineteen fixed.

Measured:
- Bare brick 28.7%, then 17.6%, now 12.9% of 29,096 real lots. Red brick 16.6%, then 11.5%, now 7.7%. Any brick texture 34.2%, then 28.1%, now 16.3%.
- Draw calls at five spots on medium: 409, 458, 281, 338 and 366, the same before and after. On the phone: 112, 126, 71, 69 and 107, also the same.
- Triangles up 0.1%.
- Release check on the memory file's figures: desktop real map 466k triangles and 232 draw calls; single file 11,204,806 bytes.

Changed:
- Brick rules in `rowStyle` and `colourway`; car parts in `carLook`, `carSkin` and `carBodies`; clothes in `pedWardrobe.wearOff`.

Not checked:
- The window patches were seen in code and in triangle counts, not close up. Railings were not done.
- Nothing heard, and nothing on a real phone or graphics card.

## Round nineteen, first lane: a school to walk into (Odette Marchetti, SCHOOL)

Odette Marchetti started at 17:50 UTC. Part of Sparrowhawk Elementary can now be entered from its main street door on Kosciuszko. The lobby has a security desk, a trophy case, bulletin boards, lockers and a custodian. The gym has a stage, a hoop, a scoreboard and a PTA bake sale (brownie $2, pound cake $3, coffee $1). Only adults are in the rooms. She reported at 18:15 UTC.

The lead read every sign and line. There are no children in the rooms, and none of the jokes are about them.

Measured:
- Rooms' own meshes, people aside: lobby 4.4k triangles and 3 draw calls; gym 4.1k and 3.
- Whole view on medium: 32 to 38 draw calls, 32k to 81k triangles. On the phone: 13 to 18 draw calls.
- Tests, one worker: world 1207, game 687 and core 278 passed.
- Single file 11,206,021 bytes, 1,215 more than round eighteen. That tree also held the waist work still in progress.

Changed:
- New folder `src/world/interiors/school/`, with small edits to `interiors/defs.ts` and `roadnet/realWorld.ts`.

Not checked:
- Hands on keys, a gamepad or touch, a real phone, the high tier, night, and anything heard.
- The trophy plates and the scoreboard were nudged after the last pictures, and not photographed again.

## Round nineteen, second lane: the waist and the distant women (Ilse Brandt, WAIST)

Ilse Brandt started at 17:47 UTC on the pale slit at the front waist. She found three causes before she changed anything. The trouser seat panel was weighted to the hips only, while the body above it is shared between hips and torso, so a walking or running person's two parts apart. Long coats and skirts were cut away above the top of the coat. The hem band of jackets, hoodies and cardigans was weighted to the chest only. Her fix changes weights and cover heights. It adds no geometry and no draw calls.

She tested 64 street people walking and running. The see-through pixels at the close level fell from 125,864 to 9,911, a fall of 92%.

A second fault came up on the way. In the far level of some women, the middle of the waist was averaged from no vertices at all, so up to 170 of 388 vertices were written as NaN. It hit 1 of 36 women in a sample of 72 people. The band now widens until it holds a vertex, and everybody else keeps the same numbers.

The pothole choice came from the same round. Marek's picture at 1x, 1.75x and 2.5x was shown to the owner, who chose 1.75 from it. `POTHOLE_STRENGTH` is now 1.75.

Measured:
- See-through pixels on 64 people, close level: 125,864 before, 9,911 after. Middle level: 124,378 before, 11,203 after.
- The sheet `docs/swarm/teams/sheets/waist-1.jpg` shows walking people, before and after.

Changed:
- Seat and body skinning in `pedSeat.ts` and `pedMesh.ts`; the cover height in `noFoot`; the far waist band in `womanWaist`.

Not checked:
- The far women were not looked for in the running game; walking people near the camera were (below).
- A small lighter fold at the trouser fork. The lead says it is lit cloth, not a hole, and this change does not touch it.

## What is live and what is not

- Round seventeen, `a2dc3a8c`, went live at 16:58 UTC.
- Round eighteen, `68499753`, went live at 17:47 UTC.
- Round nineteen, `04acfc4e`, went live at 20:13 UTC. The first build on Vercel hung for nine minutes while fetching the code; the lead cancelled it and sent the same version again. The live file is identical to the checked one.
- While the lead checked round nineteen, the picture tool died. The lead held the release and ran the live version and the new one three times each, with the boot check at medium with pictures. Both stalled on this box: the live build finished 0 of 3 runs, the new one 1 of 3. Only then did the release go ahead.
- Round nineteen's release check was clean: every test folder and four boots (desktop real map 469k triangles and 235 draw calls, phone real 282k and 78), single file 11,206,039 bytes. The lead then looked at a dozen street pictures and four road pictures from that build, on the low setting: no open waists, and the potholes show.
- The newest Mac build is round eighteen's native run (51824189008).
- Not proven: any speed gain on the owner's Mac or phone, anything heard, and anything played with hands on keys.

## Waiting on the owner

- His `?debug=perf` text from his own machine, after about ten minutes of play, copied with the Copy button.
- Yes or no to a default cap of 60 frames a second, a shorter tutorial, the aim view, the Story notes, and his voice votes.
