# HUNTCARS (Ines Calloway), 25 Dec 2026: open-licence vehicles, textures (research and intake only)

Status: done in one short pass. Nothing added to `src/`. Sheet: `docs/swarm/teams/sheets/hunt-cars.jpg` (tool
`scripts/dev/huntcars-sheet.mjs`). Downloads (101 MB, not in the repository):
`/tmp/claude-0/s/790617274491/scratchpad/hunt-cars/dl/<key>/<key>.glb`; per-model records (author, licence, page,
description, triangles, material and node names, path in the mirror) in `.../hunt-cars/meta/picked.json`.
The scratch folder can be lost: `picked.json` paths let anyone fetch them again.

## The find
DanielZhabotinsky (Sketchfab, about 130 downloadable vehicles listed by the API) models invented late-20th-century
and 2000s cars under made-up names: the closest open thing found to the look asked for. 
- Page: `https://sketchfab.com/3d-models/<uid>` (uid in picked.json). Licence: **CC BY 4.0**, shown on each model page,
  returned by `api.sketchfab.com/v3/models/<uid>` (`license`) and written inside each glb (`asset.extras.license`).
  Each description also says, in the author's words, "I unconditionally give you permission to use this model ... modify it
  or implement it into a digital product". Credit is still owed (CC BY).
- Download without a login: the Objaverse mirror `huggingface.co/datasets/allenai/objaverse` (file path by uid in
  `object-paths.json.gz`). It is a 2022-23 copy: newer models are missing, and some files predate the author's later
  updates. Sketchfab itself needs an account.

## Ranked: use these first (triangles counted from the glb; wheels / doors read from node names)
| # | key | class | tris | textures | wheels / doors / interior | near a 2008 big-budget look |
|---|---|---|---|---|---|---|
| 1 | fairheaven80 | sedan, 80s | 22,168 | 13 | doors, door cards, hood, seats separate (wheel nodes: check) | 8/10 |
| 2 | fairheaven_cop | police | 23,813 | 15 | as above, light bar | 8/10 |
| 3 | canyon_taxi | checker-style taxi, 70s | 18,879 | 15 | wheels, inner doors, interior | 8/10, older than asked |
| 4 | conquer89_pickup | two-door pickup | 22,502 | 12 | hood, bed, interior | 8/10 |
| 5 | lct07_boxtruck | cab-over box truck | 13,294 | 10 | 4 wheels, interior | 7/10, Japanese cab |
| 6 | shvan_ambulance (also shvan92 van, same author) | van / ambulance | 27,621 / 23,940 | 14 / 13 | wheels, seats, dash | 7/10 |
| 7 | urban10 | compact SUV | 17,721 | 3 | wheels as one node (split needed) | 7/10, European |
| 8 | kiri10 | modern compact sedan | 12,862 | 3 | wheels one node | 6/10 |
| 9 | ace11 | hatch | 10,101 | 6 | 4 wheels, doors, hood separate | 6/10 |
| 10 | sigil07 | 3-door estate | 15,125 | 8 | doors one node | 6/10 |
| 11 | exterminator00 | muscle coupe with big wing | 13,549 | 8 | 4 wheels | 6/10 |
| 12 | compact07 | two-seat city car | 13,432 | 3 | wheels one node | 6/10 (the sheet stretches it to hatch length) |

Also downloaded: gazel (scadl, CC BY 4.0, Objaverse; a Russian flatbed light truck, real make, rigged; 5/10), town_bus
(own.guest, CC BY 4.0, 55,527 tris, made on a phone; 3/10, not worth taking), club90 (golf cart, same author),
longtail_bicycle (longtail, CC BY 4.0, a three-wheeler, 4/10).
Seen in the sheet: beside these, our SUV reads as a minivan and our pickup as a sedan with a bed. Cheap to note for the
loft work whether or not anything is imported.

## Listed only (not downloaded)
- Same author, CC BY, in the API list but NOT in the mirror (needs a Sketchfab login): Carter '98, Illinois '90 (and its
  police and two taxis: the best modern-sedan set), Murphy '97 Cruiser, Lightbody '90 MD pickup / tow / flatbed, Trinity '03,
  Tozzo '98. Also in the mirror, not fetched: Fairheaven SW '84, Negotiator '80, Riverside '88, LCT 3000 '95, MD '84 armoured.
  His "Brownstone Building Set" (CC BY, 68k tris) is one for the buildings seat.
- Motorbikes: Harley Davidson Breakout (FWSean, CC BY, 41k, university project, real brand), custom "JAWA" (kreems, CC BY,
  42k). Not looked at. Over our budget without reduction.
- Bicycle: Classic Bicycle (by__Rx, CC BY, 19.8k, university project), not looked at.
- roh3d (Chevrolet C10 1963, Cadillac 75, Chrysler 1960; CC BY, 15-18k): good, but too old and real brands.
- ddiaz-design Chevrolet Express 2003 (CC BY, 31k): description embeds a shop's photo; provenance not checked.

## Rejected
- "Honda CB 750 F" (Alex.Ka., uid f1213016..., labelled CC BY): its own description says "Model - Traffic Rider", a
  commercial game, and a texture holds that game's picture. Ripped. Deleted after the check.
- "Honda NR750" (comrade1280): "created for the motorbike simulator Ride"; whether he owns it is unknown. Do not take.
- Low-detail CC0 packs (Quaternius, PSX, Kenney): we already hold 18; too low for this bar.
- Poly Haven: no drivable car; only `covered_car`, `old_tyre`, two rusted rims (all CC0, polyhaven.com/license).
- CGTrader, Fab: paid or their own licences.
- Speed Dreams, TORCS, Stunt Rally, Rigs of Rods: NOT checked car by car in this pass (art licences are mixed, some GPL,
  which we do not accept). Stunt Rally's guessed licence path gave 404. No claim either way.

## Uncertain, check before anything ships
1. TEXTURE PROVENANCE. The older Zhabotinsky models share photo-like atlases (engine, lamps, dashboards) with names such
   as `UCB_BOTTOM`, `RIMSTOCK_05`, `RB4_Stamped...`, `GEN4DR_INTERIOR`. The names look like mod-scene habit; I could not
   establish where the pixels came from. Safest: take the GEOMETRY and paint with our own materials.
2. The plate and badge atlases carry film references and brand-like words. Drop both (the sheet hides them).
3. Several shapes are clearly based on real production cars (design, not a logo). Owner allowed brands on 24 Nov; the risk
   the lead described still stands.
4. Triangles are under 30k but 2 to 5 times ours (4,300 to 8,000): needs a near model only, our car far away.

## Textures (CC0, ambientcg.com, licence text https://docs.ambientcg.com/license/)
Fetched 1K zips into `dl/tex/`: Rust004, PaintedMetal004, Scratches001. Not looked at. Tyre and rim: Poly Haven
`old_tyre`, `rusted_wheel_rim_01/02` (CC0, not fetched). Glass needs no texture. Road dirt: our own mask is enough.

## What it takes to make one drivable, dentable, recolourable
1. An offline script (like `scripts/people-pipeline.mjs`): load glb, set metres, -Z forward, origin on the ground; rename
   nodes to our parts (body, glass, hood, doors, lamps, plate, wheels, details); drop engine, underside, badges, plates.
2. Wheels: where they are one node, split by connected pieces into four with pivots at their centres.
3. Recolour: one paint material slot gets our `lookFor` colour, wear and dirt; everything else one atlas or vertex colour,
   to keep 4 meshes plus wheels and the draw budgets.
4. Dents: `carDamage.ts` moves vertices of our lofts; weld and check the imported shell, and test that a dent does not
   open seams (hard-edged, unwelded glb meshes tear). Likely the largest job.
5. Doors: hinge pivots for the separate door nodes. Interiors: keep theirs near the player, or our cabin.
6. Size: simplify to about 12k near; fit to `VEHICLE_SPECS` without stretching (pick the class by real proportions).
7. Hosted and native only, fetched at run time (the single file has no room). Credit every model in `docs/CREDITS.md`.
Suggested first step (the owner's call): convert ONE sedan (fairheaven80) end to end and drive it before taking more.
