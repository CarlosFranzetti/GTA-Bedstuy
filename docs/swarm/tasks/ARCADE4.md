# ARCADE4: crooked signs, a wider room with machines placed unevenly, four laserdiscs (seat "Theo Vance", 31 Dec 2026)

Status: DONE, not committed by this seat, not deployed by it, not seen by the owner. No main.ts lines. Owner's words: "lost quarter is
great but make the signs a bit crooked and run down." / "arcade is great but dont space them evenly and make it wider and have a few diff
laserdisc youtubes for like 4 machines from lasercade".

## What is in
- Front (`interiors/arcade/front.ts`): name board dropped about 3 degrees at its right end, dead S, stuttering Q, rusted bracket holding
  and one torn loose, sagging cable on a zip tie, bulbs missing; coin sign leaning, cracked and taped; sun-faded and peeling paint;
  cracked window taped; flyer and sandwich boards askew. Still 2 meshes open, 3 shut.
- Room 12 -> 16 m wide (`layout.ts`; `arcade/src/room.ts` takes an optional half width, the standalone page is unchanged): pair
  shoulder to shoulder, aasssMASTER pulled out askew, STAB, one alone across the north-east corner, a pair on the west wall, TADPOLE
  DASH and LASERDISC FOUR facing each other on the floor (notes on their backs). Askew cabinets have several small colliders. Lil Dee
  turns aside from solids; booth, prizes, claw, carpet path, duct, haze follow the width.
- `cabinet.ts` `lean` (game only): square rubber edges, coarser tube, one kick plate a colour; `content.ts` shares like materials.

## Laserdiscs (`game/arcade/laserdisc.ts`)
LaserCade's list has no rights holder's channel for any of these; no uploader's right to upload is confirmed.
| machine | title (as the list gives it) | channel | id |
|---|---|---|---|
| ONE | Dragon's Lair Full Playthrough / Entire Game / Animation / Laserdisc Arcade / 1983 | Hillside Games NC | vgEJREf8PZU |
| TWO | Space Ace - Full Playthrough | DoctorBadvibes | rlQrjjHW8Iw |
| THREE | Road Blaster longplay (arcade game, 1985) | laffer35 | ciMTAcqdh4o |
| FOUR | Cobra Command [Arcade Longplay] (1984) Data East {M.A.C.H. 3 hardware} | hirudov | 0j9xL5NxkYg |

## Measured (low, software drawing, stepped by hand; before = f3a1ab36, same camera places)
| view | draws | triangles |
|---|---|---|
| from the door | 91 -> 102 | 53.3k -> 45.5k |
| wide / back | 127 -> 127, 108 -> 116 | 61.9k -> 37.6k, 53.1k -> 37.5k |
| west / east | 91 -> 93, 74 -> 76 | 52.2k -> 36.2k, 40.5k -> 36.3k |
| from above | 132 -> 141 | 62.6k -> 38.7k |

Medium, same places: draws 98 -> 109, 134 -> 134, 115 -> 123, 98 -> 100, 81 -> 83, 139 -> 148; triangles fewer everywhere
(69.7k -> 59.9k door, 70.2k -> 43.9k wide, 60.5k -> 42.5k west). The door is the worst case: +12% low, +11% medium.

## Checks
tsc clean; `tests/unit/game/arcade` 21 of 21 (new: four discs; every play spot clear and reachable from the door); interiors files of
`tests/unit/world` 57 of 57; page build builds. In the game (`scripts/dev/arcade4-shoot.mjs`): no YouTube request before a press, four
requests to youtube-nocookie after, Lil Dee walked up, no page errors. Pictures: `docs/swarm/teams/sheets/arcade4-{outside,room,plan}.jpg`.
(STAB, the booth and the other machines were not opened in this run; their tests pass.)

## Weak / not verified
- YouTube is blocked here: none of the videos seen playing, embedding of the two new ones not rechecked (list says embeddable, 1 Dec).
- A see-through horizontal band crosses the room from some camera places (`in-west`); it is in the before build too, so older than this
  lane. Likely the smoke layers (`dressing.ts` haze), not confirmed.
- No phone, real graphics card, Electron; nothing heard or played by hand.
