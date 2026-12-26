# REALPEOPLE: every person rebuilt on realistic open models

Owner, 26 Dec 2026: "Use the real people to refactor our own current people use this kind of models from now on and use what we already had but refactor
it along these guidelines this is the new bible". The picture he saw: `docs/swarm/teams/sheets/rocket-1.jpg`.

## The bar
- Microsoft Rocketbox avatars (MIT, notice kept in `public/rocket/LICENSE.txt`): real proportions, photographic skin, faces, cloth and shoes.
- What we built stays and moves over: the cast, body types, ages, outfits and colour rules, clips, foot planting, hits, sitting, held things, detail levels, crowd rules.
- The street must look like Bed-Stuy: mostly Black neighbours, with Caribbean, Latino, white, South and East Asian, Arab and Hasidic neighbours, all ages and builds.
  The source set leans white and slim. Fixing that is part of the job, not a later wish.
- No two people alike within one view. Clothes carry no logos or lettering. Children and teens never hurt, never in adult storylines.
- Medium and high first (browser on a computer, native). Low and phone next, with smaller files. The single file keeps the old bodies.
- Budgets on medium: one draw per person per level as today, close under 8,500 triangles, and no frame stops when someone new appears.

## Seats and files (stay inside your own; ask the lead for anything else)
| Seat | Job | Owns |
|---|---|---|
| RP-CAST | look at every avatar (adults, professions, children), choose about 30, bake them, one material per person, garment masks, finger bones | `scripts/rocketbox-bake.mjs`, `public/rocket/**`, the format note |
| RP-LOOKS | many looks from each body: garment and hair colours, skin, wear, builds (heavy, stocky, thin, elder), our hats, bags and glasses | `src/entities/models/rocketLooks.ts`, `rocketBuild.ts` |
| RP-MOVE | everything a person does: hands, held things, sitting, fights, knock-downs, vaulting, cars, eyes; making them without a frame stop | `src/entities/models/rocketPeople.ts`, `rocketSwitch.ts`, the hook in `Pedestrian.ts` |
| next | the player, Pedro, Lana and the named cast; low and phone; then the old bodies are retired one by one | |

The format between the seats is the one in `docs/swarm/tasks/ROCKET.md`. RP-CAST may ADD to it (masks, fingers) and writes each addition there first; the others must work with and without the addition.
Everything stays behind `?rocket=1` until the owner has seen the street full of them. (Superseded: see State below.)

## State on 26 Dec 2026, about 10:00 UTC
- **Live** (round 25): the code and 34 bodies are in the files, reached only with `?rocket=1` on the hosted build.
- **Being released**: on by default on low, medium and high (`ROCKET_DEFAULT` in `src/entities/rocketSwitch.ts`); phone off. Settings,
  Game, "People: New / Classic". 39 bodies: five made for Odette, Clem, Akira, Adele and one more elder (FACESIN).
- **Done**: RP-CAST, RP-LOOKS, RP-MOVE, RP-JOIN, RP-HAIR, RP-NAMED (player, Pedro, cast, officers, shopkeepers), RP-LITE (phone, first
  version), OFFICERS (invented uniform), FACEHUNT and FACESIN, the review fixes of REVIEW4.
- **Not verified**: medium and high booted in a browser with them (in `RP-FINAL.md` as of 08:15), a shopkeeper in a room, an outfit
  change, the officers and the new faces in the running game, a real phone or Mac.
- **Open**: strangers can still be dealt Odette's, Clem's, Akira's and Adele's bodies (`rocketStock.ts`); clothing choices (garments are
  part of the body, to be shown to him with pictures); the phone link promised to him; old bodies are retired one by one, later.
