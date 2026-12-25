# INSIDE4: DeKale Market and Petiski Brasiski inside, and the player sits (Tomas Reyl, 25 Dec)

Status (in progress): writing the two rooms and the seat hook. Not yet tested or played.

Files: `shops/{dekale,petiski}.ts` (new), `shops/{install,kit}.ts`, `interiors/{defs,Interiors,rooms}.ts`,
`core/PlayerSeat.ts` (new), `entities/models/sitPose.ts` (new), `entities/Player.ts`. No `src/main.ts` change planned.
Seat hook: a `seat` on a spot; Interiors publishes it; Player draws the figure there while the body stays on the spot.
