# CLUBROOM: the Aftersloth basement and Los Fiesta's booth (seat "Imani Vale", 27 to 28 Dec)

Status: DONE. Seen in the running game (software drawing, real map, low, medium and phone tiers). Not committed by this seat,
not deployed, not seen by the owner, no real graphics card or phone.

## What is in
- `src/world/interiors/clubDress.ts` (new): brick and concrete, joists, ducts, pipes, riser, plywood and perforated booth with
  invented stickers, two turntables with turning records, mixer with moving meters, effects box, monitor, headphones, clip lamp,
  drinks, towel, cables, record bag and crate, two speaker stacks, neon AFTERSLOTH sign with our own sloth, invented posters,
  mirror ball with travelling spots, four sweeping beams and floor pools, haze, bar with bottles, couches, door with red bulb.
- `rooms.ts buildClub` now only places people and spots and calls `dressClub`. The LED tile floor, lasers and white strobe are gone.
- New: a room camera (the club had none). Point lights for the people (three on low, medium and high, two on
  phone), inside the room's group, so they are not counted outside. A power cut dims the room, stops the records and beams.
- Unchanged: spots, colliders (two small ones added for bar stools), deck top 1.357, DJ Sloth's and Los's places.

## Measured (stepped by hand, same views; "before" = the committed rooms.ts in a scratch copy)
| medium, whole frame | draws | triangles |
| before | 75 to 118 | 114k to 131k |
| after | 65 to 70 | 129k to 147k |
Low after: 58 to 63 draws, 90k to 100k. Phone after: 35 to 39 draws, 42k to 50k (phone before not measured).
Twenty visits (medium): geometries 531 to 543, textures 428 to 435, programs 150 to 158. Old room: 556 to 568, 426 to 434,
125 to 130. So the growth in geometry and textures is the game's own; programs not proven flat.
Single file 10,927,287 bytes. tsc clean. Tests: world 1390 passed 6 skipped; game/npc 82; game/mission* 149; new `world/clubroom` 3.

## Pictures
`docs/swarm/teams/sheets/club-1.jpg` (floor), `club-2.jpg` (decks, hands), `club-3.jpg` (from the booth), `club-low.jpg`
(low and phone), `club-4.jpg` (player at the decks, player's camera, door, couches). Tool: `scripts/dev/club-shoot.mjs`.

## Weak / not verified
- The crowd are the same street figures as before and often dressed alike; the bartender still stands in front of the counter
  (no room behind it without moving the collider).
- The player's camera from the door end is far from the booth: Los is small until the player walks up.
- The DJ screen over the room, F by hand, sound, the power-cut mission in play: not tried. Motion seen only as stills.
- Entering compiles the people's shaders once more for the room lights (behind the black fade); the time on a real machine is unknown.
