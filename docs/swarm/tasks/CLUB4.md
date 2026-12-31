# CLUB4 (seat Nadia Brooks): patrons, drunks, a couple, a restroom at Aftersloth (31 Dec)

Status: DONE, not committed by this seat (the autosave takes it), not deployed. Seen with software drawing, real map, low and
medium. Not seen by the owner, no real graphics card or phone, nothing heard.

## What is in
- Eleven more people, one a frame after entry: two at tall tables, two at the bar (cups in hand), two talking by the door wall
  (left out on low and phone), three drunk (sways; leans on the east wall, head down; asleep on a sofa), and a couple kissing
  on the south sofa, dressed, one arm round. One of the dancers dances off the beat and stumbles.
- Walking into a drunk one: a caption from a pool of 12. Into the couple: "Do you mind?". Nobody is a combat target.
- "Intimate scenes" off: the couple sit apart and talk (unit test only, not pictured).
- Restroom `club:wc`: two stalls, long dripping sink, cracked mirror, hand dryer, flickering tube, wet floor, our own graffiti,
  club music muffled, somebody at the sink on the 1st, 3rd, ... visit.
- Files: `world/interiors/clubLife.ts`, `clubRestroom.ts` (new); small edits in rooms.ts, clubDress.ts, defs.ts, ambient.ts,
  speakerDaze.ts, clubFolk.ts, entities/models/rocketClub.ts (12 extra looks, adults only). Tests `world/club4.test.ts`;
  `clubroom.test.ts` new numbers: spots now include `wc-door`, crowd with the hook 14 -> 25.

## Spots (for the mission seat)
In `club`: `wc-door` (x 6.2, z 6.25). In `club:wc`: `wc-exit`, `stall-1`, `stall-2`, `mirror`, `sink`.
Events: `interior:entered` with `aftersloth:wc`, and `aftersloth` again on coming back. The extras are on
`room.group.userData.life` (order of `EXTRAS`).

## main.ts (for the lead: the "Intimate scenes" switch is not in Settings yet)
    import { intimateRows } from '@/ui/story/storySettings';
    // in `gameRows: [ ... ]`, after `...cutsceneRows(),`
    ...intimateRows(),

## Measured (same views, before = the room without this change)
| whole frame | before draws / tris | after |
| medium | 58-63 / 100k-121k | 70-75 / 102k-131k |
| low (before = CLUB3's figures, other views) | 50-54 / 70k-76k | 62-67 / 71k-88k, then 2 people removed on low (not re-measured) |
Restroom: medium 35-36 draws, 21k-38k; low 27-29, 14k-22k. Medium is 19 to 21 percent more draws.
Room update on entry, medium: the room's own build 0.6 to 1.0 s (as before, software); arrivals up to 70 ms.
Restroom in 48 to 110 ms, back 13 to 20 ms. No page errors.

## Pictures
`docs/swarm/teams/sheets/club4-room.jpg`, `-couple.jpg`, `-drunk.jpg`, `-wc.jpg`. Tool: `scripts/dev/club4-shoot.mjs`
(run it on a frozen copy with `--root`, or another seat's edit reloads the page).

## Not checked / weak
- Motion only as stills; the muffled music not heard; F on the door tried by script only.
- Coming back from the restroom the floor crowd is put in again (one a frame), and painted bodies may take a moment.
