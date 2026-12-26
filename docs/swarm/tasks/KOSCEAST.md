# KOSCEAST: Kosciuszko from the big residence to Marcus Garvey, and the four Marcus Garvey corners

From the lead's look at recent pictures the owner sent on 26 Dec 2026 (Street View, look-only). Words only: no picture is in the repository, nothing is measured or
sampled from one, none is a texture source. Sizes: city lot data below. Surfaces: our CC0 photos. Every name on a sign is INVENTED; no house numbers, no real graffiti names.

## North side, west to east (after the Honeycomb Residence, lot 3017820055)
| Lot 301782.. | Size ft, floors | What it looks like today |
|---|---|---|
| 0054, 0053 | 20x100, 2 on a high basement | A matching pair in smooth WHITE stucco scored like blocks; thin tan flat cornice; tan window heads and sills; toothed corner strip between the two; three bays; RED front door up a straight stone stoop with iron rail; barred basement window; iron fence, clipped evergreens and shrubs in front |
| 0052 | 20x100, 2 on a high basement | White clapboard siding, grey-green bracketed cornice, roof deck with railing, brown door with oval glass, brick-red painted basement and stoop, a big purple flowering bush |
| 0051 | 25x100, 4 | NEW BUILD: dark charcoal glazed brick, pale stone lintels with a small keystone, large black windows in two bays; right bay glass doors: two concrete balconies with black iron rails (one full of plants) and one flat rail; black glass door left; black tube wall lamps; side walls pale panels in a grid; stair head on the roof |
| 0050 | 20x80, 2 | Stands FORWARD of the next ones to the pavement line. Peach brick, flat top with rain streaks, white casements, a deep recessed porch with two doors, two satellite dishes |
| 0049, 0048, 0047 | 20x100, 2 (city says 3 with the basement) | The same peach brick set BACK some 5 m: flat roofline, white windows, small white gabled hoods over paired doors with iron gates, short concrete steps; paved front yards with parked cars, bins and junk behind ornate black iron fences and gates |
| 0046 | 25x100, 2 | Old house in pale green-grey clapboard, narrow tall windows, small metal hood over a side door, iron stoop; a car under a tan cover beside it |
| 0144, 0143, 0142, 0141, 0040 | 20x80 each, 2 over a garage | Five red brick houses of one design: low roof edge with white (one black) gutters and downpipes, one wide triple window per floor, paired doors at the first floor up a long straight steel stair, white garage door beneath, tall black iron fence with sunburst panels. One is done up in black: windows, doors, gutter. One has a bay window, one a pale slatted fence. The last is the corner: plain brick flank on Marcus Garvey with tags, a big street tree |

## The four Marcus Garvey corners
- NORTH-WEST: the last red brick house above.
- NORTH-EAST, lot 3016010068, 23x82, 3 floors: orange-red painted brick, heavy BLACK bracketed cornice with a pale metal edge, plain stone lintels, rows of small tie plates. Street floor along
  Marcus Garvey: a community group's office: long white board, black letters, a second square white board with a gold flourish on the corner; roller grilles, posters, tags; grey corner post; steel
  crowd barriers. East of it a red brick stoop row (3016010067 to 64, 2 floors on basements).
- SOUTH-EAST, lot 3016050001, 100x125, 4 floors: THE SHOWPIECE. Dark brown brick commercial building, 1930, Gothic trim in pale terracotta: a band of small pointed arches over the street floor, thin
  twisted columns between bays, a bracketed stone cornice, a parapet of brick panels with small diamonds between arched stone crests; big black multi-pane windows, brick panels framed in stone between
  floors; plain light grey set-back storey on top. Street floor: tall black-framed windows with white blinds, a planted lobby door, black plinth; a run of PINK and purple fronts on Kosciuszko. Corner
  door cut across. Hydrant with two yellow posts, trees in low hooped rails.
- SOUTH-WEST, lots 3017870036, 37, 38, 30x91 and up, 4 floors: dark red-brown brick, tan rendered parapet, stone band under the top floor, splayed stone lintels with keystones; first floor windows near the corner
  under round arches with carved shells; street floor painted near-BLACK; a tall black kitchen duct up the Kosciuszko wall; carved black doorway with a pediment; fire escapes on the Marcus Garvey side. Corner shop: a Caribbean
  takeout, black board with cream letters, BLUE and white striped awning, food posters. Its neighbour west is the school's corner.
- Lamp and signal poles here wear three painted bands, red, black and green. Red tactile pads at the ramps, silver bins, delivery riders on green e-bikes.

## Check against what is built (fix only if clearly wrong)
- School front: brown brick, top cornice of pale stone, cream panels with small rosettes between the upper windows, dark green multi-pane sashes, brick painted dark red up to the first sills, low black fence, stone doorway.
- Residence front: wide segmental-arched entrance in tan stone with dark green doors, two big lanterns, green street-floor windows, striped cream parapet, low brick wall with fence, honey locusts.

## Results (seat Ines Carvalho, 26 Dec)

STATUS: built, tested and seen in the built game (low tier, headless, still frames). Switch left OFF.
Sheet: `docs/swarm/teams/sheets/kosceast-1.jpg` (in order: Gothic corner, the white, peach and dark houses from the east,
red five, takeout corner, Assembly corner, white houses and the dark new build).

- Tests: `tsc` clean; `tests/unit/world` with the switch off: 67 files, 1,225 passed, 6 skipped; with it on: `kosceast`,
  `landmarks`, `facadekit`: 285 passed. Other folders not run (only world landmarks changed).
- Fixed after first pictures and tests: the Assembly and Arcade sites moved inside their blocks, Arcade narrowed to 31 m
  and Five Gutters to 24.6 m deep so they stop before the neighbours' lots; paired doors were blank pale slabs; the
  takeout block's black street floor was blank; every shutter had the same posters.
- Triangles / draw calls, low tier, hour 15, 960 x 540, switch off -> on:
  Gothic 462k/157 -> 435k/163; Gothic close 456k/153 -> 434k/159; north row 513k/255 -> 461k/252;
  red five 523k/274 -> 497k/268; takeout 495k/237 -> 478k/243; Assembly 491k/190 -> 472k/197; white houses 473k/225 -> 441k/222.
  Several views are over the 220 draw budget both before and after.
- Weak in the pictures: walls of the pale houses are flat; windows repeat one pattern; yard cars are simple blocks; a
  street tree hides part of the Assembly sign.
- Not looked at: medium and high tiers, night, the far level, walking into the fences and walls, a phone. The brief's
  checks of the school front and the residence front were not done. Painted lamp-pole bands, tactile pads and delivery
  riders were not built.

- Files: `src/world/landmarks/facadeKit/koscEast.ts` (records, five site rows), `koscEastBuild.ts` (builder), test
  `tests/unit/world/kosceast.test.ts`, camera shots `scripts/dev/kosceast-shots.json`. Shared edits: two lines in `landmarks.ts`,
  two in `layer.ts`. No `src/main.ts` line. Hosted and native only (the landmarks layer is real path).
- Turn on: `FACADE_KIT_ON = true` in `facadeKit/runs.ts` (this also turns on the guessed `quillfeather-row`).
- Rows: Tartwell Arcade (Gothic corner, lot 3016050001), Saltbox Stoops (0054 to 0046), Five Gutters Row (0144 to 0040),
  The Stoop Assembly (3016010068 and the stoops 0067 to 0064), Auntie Pepperpot Corner (3017870036 to 38).
- Names, checked with a web search on 26 Dec: "Auntie Pepperpot" (no restaurant of that name; places called "Pepperpot"
  exist in Derby, Milwaukee and Jamaica); "Stoop Assembly" (no such group; "STooPS" is a real Bed-Stuy arts group and an
  assembly member once held "stoop" talks: the lead may want another name); "Pink Pelican" (no salon found in Brooklyn);
  "Tartwell" (nothing found); "Saltbox Stoops", "Five Gutters Row" (nothing found). A quick look, not a clearance.
- Surfaces: only the existing sheet materials and flat paint; no new photo or texture, so nothing new for `docs/CREDITS.md`.
- Estimates: setbacks, colours and sizes of details are by eye from the words above; nothing measured from a picture.
