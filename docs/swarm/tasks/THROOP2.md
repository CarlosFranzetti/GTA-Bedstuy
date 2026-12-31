# THROOP2 (seat: Ines Barragan, 31 Dec): the peeling brick church, then the Throop houses near DeKalb

Switch: `VITE_THROOP2=0` builds without it. Words only: MEMORY.md, 31 Dec 17:45.

## Church: replaces St. Osric's (lot 3018130041, Gates Ave, 44 x 30 m, at about x -515, z 500)
Why: of the eight churches, it stands on an avenue, is red brick already, is wide enough for towers, gable and wings, and was the
most generic (the plain `buildChurch` from lot facts). The other two on avenues are Mossbell (Throop, built from his own pictures)
and Cedarvane (Lafayette, only 22.5 m wide, built after a described real church). The owner can move it: the builder takes any site.

## Built (all behind `VITE_THROOP2=0`)
Church (`buildPeelingChurch.ts`): painted brick with red patches, centre gable with diamond brickwork and louvre, blind arch with a thin
white cross, two towers with stepped caps, two wings with hipped dark-red roofs, terracotta band, five red windows, white board
(keeps the invented name St. Osric's), plank doors, three bare trees, green plywood fence with torn paper, tags and seven of POSTERS'
sheets (`streetPosters.ts`, wall `church`, no extra draw). The fence is open before the two doorways. The door does not open.

Houses (`facadeKit/throop2.ts`, fittings in `throop2Art.ts`):
| run | lots | what |
|---|---|---|
| tenement | 3017720046-49, west, north of Pulaski | cream, 4 floors (lots say 3), fire escape, three maroon awnings (cafe shut, wine and liquor, jeweller), yellow blade sign |
| limestone | 3017730004-06, east, beside the buff houses | three houses, round heads (flat on low), green/red/green cornices, one fire escape |
| slate | 3017690004, east, near Hart St | blue-grey, roof deck and hut, red grocery sign, plank fascia |
| yard | 3017680046, west, near Hart St | picket fence, steel gate, bus stop pole, bins, blank grey wall 9 m back |

Choices the lead may undo:
- Not built again, already standing from THROOP1: the slate corner house with the white street floor and roof deck, the black deli corner,
  the orange-red blocks with cream bands and diamonds. His new words for those match them.
- The "dark blue-grey house with grocery and liquor" may BE that corner house; a second one stands near Hart St because the corner's
  ground floor has the home door.
- The stretch nearest DeKalb is full, so the new houses are up Throop, 100 to 200 m north.
- Lot 3017680047 is the game's pharmacy (the `rx` place): not touched.

## Checks
tsc clean. `tests/unit/world` 86 files, 1477 passed, 6 skipped. New: `throop2.test.ts`. No page errors in the captures.
Sheets: `docs/swarm/teams/sheets/throop2-church.jpg`, `throop2-houses.jpg`.

## Draws and triangles (whole frame, software box, people and cars hidden; off -> on)
| view | low | medium |
|---|---|---|
| church front | 326k/111 -> 333k/105 | 513k/153 -> 520k/147 |
| church angle | 359k/116 -> 550k/164 (*) | 904k/286 -> 912k/280 |
| church night | 566k/175 -> 573k/169 | 1035k/315 -> 1042k/309 |
| tenement | 477k/156 -> 443k/166 | 789k/253 -> 804k/266 |
| limestone | 456k/174 -> 450k/181 | 810k/308 -> 823k/315 |
| slate | 501k/175 -> 496k/187 | 771k/322 -> 781k/335 |
| yard | 567k/178 -> 562k/188 | 841k/284 -> 848k/296 |
(*) depends on what has streamed: another run of the same build gave 366k/110. Low views already over 220 draws stay as they were.

## Weak or not verified
- No walk into the walls or fence in the running game (colliders checked in tests only). Phone tier not captured. No real graphics card.
- Brick patches are flat-edged shapes; up close they read as cut-outs. Church side and back walls are plain.
- Awning and plank lettering is small, and absent on low. Low draws the limestone arches flat.
- The plank board's top line and the roof rail read thin on low.
