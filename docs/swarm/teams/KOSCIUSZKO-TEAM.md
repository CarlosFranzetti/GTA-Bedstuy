# The Kosciuszko block and the 24 Dec push: shared brief (lead, 24 Dec 2026)

Owner's ask in short: the Kosciuszko block between Throop and Marcus Garvey "looking legit" (buildings, colours, textures, window placement, trees, car and
street sizes), the shops of DeKalb as parodies, funnier writing, hosts with more personality, better graphics, smoother play in the desktop apps, and
packages for Mac, Windows and Linux. "Make the building's geometry yourself and create similar facades and textures."

## Rules for this push
- His pictures are Street View and satellite screenshots: `/tmp/claude-0/-home-user-GTA-Bedstuy/54ba189e-0a35-552e-8144-be49a8d9c2ae/images/` (1 to 20).
  LOOK ONLY (rule 2). Never copy one into the repository, sample a colour or texture from the pixels, trace over it, or send it anywhere. Judge by eye, build
  from scratch. Sizes come from the lot data below. They vanish if the box restarts, so what matters is written here.
- Every business, school, church and residence gets an INVENTED name. Do not reproduce the real graffiti: paint invented tags. Do not put a real person's
  name on anything, and write nothing anywhere that says who lives at an address. No house number digits on the residential buildings.
- Children and teenagers are never hurt (combat already ignores them); a school is a place to walk through, never a shooting ground.
- New landmark rows go in YOUR file (named in your brief); `landmarks.ts`, `layer.ts`, `tone.ts`, `types.ts`, `signs.ts` are shared: one-line additions, re-read
  before each edit. `src/world/roadnet/propsReal.ts`, `propsStream.ts` and tree code belong to TREES. `src/render/**` belongs to RENDER.
- Budgets: each building at most 18 draws near, share materials (`brickSheet:0` layers) wherever you can; low tier is already 250 draws at the start view
  against 220. New images over 60 kB hosted only. The single-file build must not grow by more than 150 kB in all.
- Four cores for everyone: one heavy job per seat at a time, scoped tests only.

## Orientation (grid frame: origin Throop x Kosciuszko, +x east, +z south)
The block is EAST of Throop. North side = odd numbers, facades face south. South side = even numbers, facades face north. DeKalb is the next street north,
Lafayette the next south. Lots (NYC Open Data; frontage x depth in feet, floors, year). Tax block 1782 = north side, 1787 = south side.

North side, west to east:
| Lot (BBL) | Real use | Size, floors | What the pictures show |
|---|---|---|---|
| 3017827501 (335 Throop, corner) | brick loft condos | 100x100, 4 fl | Pictures 6, 8, 9. Old factory: worn orange-red brick with pale mortar smears, brick piers between bays, corbelled brick tops. Segmental-arched double-hung windows on floors 1 to 3, dark frames, pale stone sills, a dark louvred AC grille under most; one narrow window column near each end. Arched ground-floor windows behind ornate black scroll grilles; a dark metal railing along the areaway. Added top floor set back: grey panels, tall glazing, three concrete balconies with thin horizontal rails, roof rail. At BOTH ends a terracotta-orange panel block with grey rectangles and a flaring grey cornice. |
| 3017820068 (321) | pipe shop warehouse | 50x100, 1 tall fl | Pictures 5, 7. Painted red-oxide brick, stepped or sloping parapet with razor wire coils; big dark open garage bay on the left with green hose and pipes inside, yellow-framed window, small red door, orange cones, a steel catwalk and stair climbing right; a large painted shop sign in yellow and red letters over graffiti. |
| 3017820067 (323) | loft of the same firm | 25x100, 3 fl | Pictures 5, 7, 10. Taller than its floors suggest. Red brick, dentilled brick cornice, four top-floor openings with pale lintels, blocked with concrete block or mesh; black iron fire-escape stair and a deep steel platform across the front on steel posts; loading dock with roller shutter and rust-red doors, yellow bollards and rails; faded painted wholesale board. |
| 3017820066 (325) | apartments | 25x50, 3 fl | Picture 12 left. Same family as the trio but stands FORWARD of it by several metres, its blank grey side wall showing; wider paired windows, no balconies. |
| 3017820065, 64, 63 (327, 329, 331) | apartments, a matching trio | 25x100 each, 4 fl (2006 to 07) | Pictures 1, 2, 3, 11, 12: THE HERO. White stucco with fine joints; pale sage-green flat bands at each floor and a stepped sage-green cornice with several ribs; grey recessed rectangular panels with raised frames under and over the windows (wide ones under pairs, small ones under singles); grey paired pilasters with recessed fields between buildings. Per building, floors 2 and 3: a recessed balcony bay (door plus transom, projecting concrete slab with stained edges, pale gold-green metal rail of thin bars with three square-in-square ornaments), one single window beside it, then a pair. Windows are black-framed: transom over two casements, curtains behind. Ground floor: white, larger black-framed windows with fine security grids, a dark glazed door in a grey surround with two wall lanterns, round alarm bell, small cameras. Fourth floor set back behind a terrace, same sage cornice; a stair bulkhead on each roof. |
| 3017820055 (333) | large residence | 160x100, 4 fl (2000) | Pictures 10, 11 right. Tan-orange brick, cream banded parapet, taller corner tower, regular paired dark windows with AC sleeves, darker tan base with cream course, dark fence and hedge. |
| 3017820054 and on (347 to 373) | row houses | 20 ft, 2 to 4 fl | not pictured |

South side (from pictures 13 to 18):
| Lot | What | What the pictures show |
|---|---|---|
| 3017870014 (322) | public school, 404x200, 4 fl (1959); ALREADY a landmark row | Brown-red brick with cream bands, red-painted base. Its YARD faces Kosciuszko opposite the hero trio: tall black picket fence, big plane trees, benches, picnic tables, basketball hoops, blue and red painted courts, a running loop painted round, a planted island. |
| lot(s) between the yard and 308 on block 1787 | gym or community podium with a 12-storey tower behind | Podium: two tall storeys, off-white stucco with horizontal joints and a grey lower band, ribbon windows high up, black steel door, glazed entrance doors, ramp down at the side with yellow post. Tower: dark red brick wings, white centre bay with brown bands, regular dark windows with AC units. Find the lot in the tiles. |
| 3017870006 (308) | flats 32x75, 4 fl | dark brick walk-up, tan roof |
| 3017870005, 4, 3, 2 (345 to 349A Throop) | corner brick group, 2 to 3 fl | dark red brick at the Kosciuszko corner with a fire escape |
| 3017870001 (351 Throop, at Lafayette) | church, 120x125, 1 fl (1997) | Pictures 16, 18, 19, 20. Low, tan ribbed block walls, very large folded brown shingle roof rising to one thin pale spire, wide eaves with gutter; raised lawn behind a brown retaining wall, clipped conifers, feathery deciduous conifers (dawn redwood look) on the kerb. |

Across Throop (pictures 9, 19): a 4-storey dark-red modern brick block with orange panels and balconies on the corner; brick walk-ups; a wide avenue with parked cars both sides, a bike lane, green street signs, signal mast arms.

Street feel: Kosciuszko is one-way, one lane, parking both sides; wide pale concrete sidewalks with big square flags, worn yellow kerb at driveways, stained and
patched asphalt, plane trees and honey locusts whose dappled shade covers the pavement, red and white parking signs on green posts, galvanised light poles.

## Names the owner chose
- The supermarket on DeKalb: "Bravado Market" (or "Encore Market"). - DeKalb's market: "DeKale Market". - The Brazilian place on DeKalb: "Petiski Brasiski".
- The dispensary at Throop and DeKalb: "Handy Kush Tush".

## Seats (each writes `docs/swarm/tasks/<SEAT>.md`)
HERO (north side, `landmarks5.ts`, `buildKosc.ts`), SCHOOLSIDE (south side and Throop corners, `landmarks6.ts`, `buildKoscSouth.ts`), DEKALB (`landmarks7.ts`,
`buildDekalb.ts`), TREES, RENDER, SMOOTH, PACKAGE, WRITERS, CASTING. No commit deploys: the owner sees pictures first.
