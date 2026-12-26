# 26 December 2026, about 09:55 to 12:15 UTC: rounds 26 to 28 and the clothing options, in plain English

This is a retelling from `MEMORY.md`, the team channel and the lanes' notes. It is not a record of who said what in person. At 09:40 UTC the owner asked the lead to commit everything, push it, merge it, go live and deploy, then keep working. The lead did that in three releases: round 26 (the night's work), round 27 (Kosciuszko east) and round 28 (four loading pictures). One lane studied clothing for the realistic people. That study built nothing for the game. It gave the owner options to choose from.

Nobody on the team can hear sound or play with their hands. Every check here was made on this box, which draws the game in software, or in a headless browser. Nothing has been checked on the owner's Mac or phone. Nobody on the team has played the game on either.

## Round 26: the night's work goes live (the lead)

The owner's words at 09:40 UTC are in `MEMORY.md`: "merge everything go live and deploy and then we continue working after updating all Md files". The lead read that as a yes to everything from the night, including the loading pictures and the four faces.

The first full check of round 26 was refused. One line would have carried the host's build variables into the public page. The line was fixed, and the whole check was run again. Two commits carry the same message, `978a30de` at 10:28 UTC and `37959e25` at 10:46 UTC. The second is the one that went live at 11:02 UTC.

What went live: realistic people on the low, medium and high settings (Settings, "People: New / Classic"; `?rocket=0` turns them off), the faces of Odette, Clem, Akira, Adele, Pedro and Lana on the loading screen, six shops on DeKalb, Throop as it is today, and street life.

Measured:
- Release check clean. Four boots: desktop real 447k triangles and 221 draws; grid 454k and 215; phone real 272k and 94; phone grid 191k and 93.
- Single file build: 10,823,848 bytes.

Changed: the switches that were off for this work are now on.

Not checked: nobody has walked the game on the owner's Mac or phone.

## Five faces join the set (FACESIN, Ngozi)

At 09:45 UTC the lane posted that the five picked faces were baked and in the realistic set, which now has 39 bodies. Odette, Clem, Akira and Adele wear their own faces.

Measured: 217 of 217 tests in the realistic people set pass, and the type check is clean.

Changed: the picked faces joined the set. Nothing else was reported.

Not checked: nobody has seen these faces dressed in the running game.

## Round 27: Kosciuszko east (KOSC2, Nadia)

The lane's job was to rebuild the Kosciuszko side of the street from the residence to Marcus Garvey, using the owner's street pictures as a look only. The lane posted at 11:30 UTC that the work was done and that the switch was still off for the lead. The lead merged it and committed `a01681ce` at 11:31 UTC, which turned the switch on. Round 27 went live at 11:47 UTC.

The street as it now stands: the Gothic corner with its arches, five red houses with garages, the white pair, the charcoal new build, peach houses behind yards with cars, the takeout and the orange corner. Lit windows vary in colour here and on Throop, so the night looks less copied.

Measured:
- Against the switch off, in the running game, 13 views: medium at most 5 more draws and 68k more triangles. Low at most 4 more draws.
- Tests with the switch on: 1,302 passed and 6 skipped in the world set.
- Release check clean. Four boots: desktop real 446k triangles and 227 draws; grid 398k and 215; phone real 271k and 92; phone grid 191k and 93.
- Single file build: 10,823,848 bytes.

Changed: the new Kosciuszko records and kit files under `src/world/landmarks/facadeKit/`, and the switch in `runs.ts`, now on by default.

Not checked: the phone tier and the high tier, and walking the street in the running game (the lane's own list). Weak points the lane named: two signs half behind street trees, dishes that read as white cones, few panes in the Gothic windows, and a covered car that reads as a silver car.

## Round 28: four loading pictures (LOADART5, Noor)

The lane began with Lana, because the first picture of her was weak. It made her chest-up, with a leather jacket cut from her own body mesh so it follows her pose, and with hair, pores and a little shine. It then made the man by the red car and Margo at the decks. The lane did not reach Stavros behind the counter, Odette, or the elevated-train corner. Round 28 went live at 12:10 UTC with four pictures in all. The lead's own commit message says five. That is wrong: it is four.

Measured:
- The pictures were seen in the real loading screen on desktop, phone and wide screens, in a sheet at `docs/swarm/teams/sheets/loadart5-three-shapes.jpg`.
- UI tests: 522 passed.
- Release check clean. Four boots: desktop real 446k triangles and 227 draws; grid 422k and 215; phone real 271k and 92; phone grid 190k and 93.
- Single file build: 10,824,305 bytes.

Changed: `src/ui/paintedList.ts`. The sources are the same as before (Rocketbox people, CC BY cars, CC0 surfaces, all already in `docs/CREDITS.md`). The jacket, zips and hair are made by our code.

Three pictures were sent to the owner before they went live; he has not answered yet. The lane's own weak points: Lana's jacket is smooth and its collar points stand like two tabs, Margo's eyes are lowered and heavily lined, and the car man's hairline is the model's hard edge.

## Clothing options (CLOTHESOPT, Noor)

The lane started at 11:55 UTC. Its brief was a study: better clothes for Pedro and one woman, shown as options with pictures. It finished at 12:13 UTC. Nothing in `src/` changed. The lead's recommendation is option A.

The four options, close view only, on the software box:
- **A**: Pedro keeps his own head, hair and face and wears another man's whole clothed outfit. It looks real in the pictures. About 7,200 to 8,500 triangles, one draw. Dressing takes 65 to 115 milliseconds.
- **B**: the top of one outfit and the trousers or boots of another. Some pairs are clean, others show a band or a ragged edge. About 7,800 to 9,200 triangles.
- **C**: a jacket, hoodie, coat or shirt made by code from his own body. Weak: collar shards, a hood that is a flap, a coat skirt that is a flat tube.
- **D**: free garments from MakeHuman pushed onto the body. Broken on him, with holes and puffed shoulders. About 15,400 to 16,200 triangles, over budget.

Under option A, the cast would give about 18 outfits for Pedro and about 11 for a woman. The shops would sell whole looks, not a top here and trousers there. The lane's estimate for building A is two or three work sessions, and that has not been tried.

Measured: the numbers above, with the sheets in `docs/swarm/teams/sheets/clothesopt-*.jpg`.

Changed: nothing shipped. The study code is in `scripts/dev/clothesopt/`, and the notes are in `docs/swarm/tasks/CLOTHESOPT.md`.

The sheets for A, B and C were sent to the owner; he has not chosen yet. Not checked: nothing has been seen in the running game, in a car, or on a phone. The sheets show close range only.

## What is live and what is not

- Live: round 26 (`37959e25`, 11:02 UTC), round 27 (`a01681ce`, 11:47 UTC), and round 28 (`2d5a4961`, 12:10 UTC). Each had a clean release check.
- Not live: clothing. Only the options exist.
- Not checked: the owner's Mac, his phone, and sound. Nobody has heard the radio or the talk show music in this window.

## Waiting on the owner

- A choice on clothing: option A, or something else. The sheets are in the sheets folder.
- His votes on the review deck and the radio page, which the lead reads at every check-in.
- Which Buck and Flip voice samples he likes, in `docs/swarm/voice-samples/2026-12-26-human/`. The player cannot yet play the lines with their levels, breaths and overlaps.
- His test of the phone link, `?rocket=1&debug=mem`, which he has been sent.
- The `?debug=perf` text from his M4 Mac, because its speed has never been measured.
