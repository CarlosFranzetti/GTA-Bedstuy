# INSIDE2: walking into Pistachio Arms (Nadia Ferro, 25 Dec)

Status: DONE (seat). One line for the lead in `src/main.ts` (below). Real map only. Invented name only; no house number, no names, no flat numbers.

## What is there
- Street door on the built middle house (x 83.59): lobby (3600, 3280), stair (3600, 3340; a flight walked with the keys), roof, back yard.
- Roof is the REAL roof of the built landmark (14.15 m): `setGroundOver` lifts the drawn ground, the trio's footprint collider is
  swapped for its outline while up there, walk walls 0.25 m in from the edges. Chairs, "sit" passes an hour, string lights at night.
- Yard: the landmark's own fenced yard, through the lobby's back door (a camera and spots only).
- `enter`/`leave` hooks on rooms; `abandon()` calls `leave`, so bust, load, reset and pose restore everything. No saving inside (as the shops);
  the pagehide autosave stores no position while inside (existing rule).
- Files: `src/world/interiors/arms/`, `tests/unit/world/arms-interiors.test.ts` (6), `scripts/dev/arms-shoot.mjs`,
  sheet `docs/swarm/teams/sheets/inside2-1.jpg`.

## main.ts (in `new Interiors({...})`, after `onEat`)
    onWait: (h) => { dayNight.timeOfDay = (dayNight.timeOfDay + h) % 24; dayNight.update(0); },

## Measured (hosted build, headless)
- First room of a session: swap step 868 ms before, 28 and 24 ms (medium, two runs), 208 ms (phone, one run). Cause: the room's
  person was a new look, painted and meshed behind the black screen (CPU profile: all top entries in pedMesh). Fix in
  `shops/kit.ts`: a room's person is picked among looks already made (`lookReady`), so it helps the shops too.
  With the profiler on, one `step` of 564 to 705 ms right after pressing F remains in the FIRST room of a session, not the second;
  its cause was not found (the profile shows mostly native "program" time).
- Rooms (test, room meshes only): lobby 1,434 tris 3 draws, stair 1,126 / 3, roof 2,160 / 4.
- Eight headings, medium: street at the door max 496 draws, avenue end 515, roof 585 (five of the eight roof headings are above
  the same heading at the door, three well under; triangles max 1,028k against 1,014k). Phone: street 171, avenue 172, roof 179.
  So the roof is OVER "no more than a street view" in the worst heading: +14 to 18% medium, +4 to 5% phone.
- Single file: 11,164,674 bytes (+9.5 kB on round 11's 11,155,213); the arms rooms are not in it.

## Not verified
Anything heard; hands on keys; a real phone or graphics card; low and high tiers; rain on the roof; a mission or wanted level
started before going in; the grid map (nothing is installed there). The yard is dark and flat (the landmark's own yard, unchanged).

## Lead's check, 25 Dec
- `onWait` is in main.ts with the game's own clock step (the day counter turns at midnight), not the one-line version above. Played: 22:39, sat twice, 00:39, still on the roof.
- Read and played: arrests are blocked in every room, roof and yard included (`blocked` in main.ts), so an officer on the sidewalk cannot reach up 14 m. Two stars for 60 simulated seconds on the roof: nothing happened, but no officer came near either. The roof is therefore a hiding place; weapons do not fire from it.
- Not tried: a real graphics card, the roof in rain, a mission running while inside.
