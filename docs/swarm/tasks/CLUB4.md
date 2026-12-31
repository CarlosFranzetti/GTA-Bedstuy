# CLUB4 (seat Nadia Brooks): patrons, drunks, a couple, a restroom at Aftersloth (31 Dec)

Status: code written, tsc clean; tests and in-game pictures in progress. Not committed by this seat.

## Files
- `world/interiors/clubLife.ts` (new): the eleven extras, poses, cups, bump lines, the intimate switch.
- `world/interiors/clubRestroom.ts` (new): room `club:wc`. Small edits: rooms.ts, clubDress.ts (restroom door, sign), defs.ts (id),
  ambient.ts (muffled music), speakerDaze.ts (`where()`), clubFolk.ts, entities/models/rocketClub.ts (12 extra looks, adults only).

## Spots (for the mission seat)
`wc-door` (room `club`, x 6.2, z 6.25) ; in `club:wc`: `wc-exit`, `stall-1`, `stall-2`, `mirror`, `sink`.
Events: `interior:entered` with id `aftersloth:wc` (and `aftersloth` again on coming back).
