# COMPANY2 (seat Ida Sorell, 27 Dec): finishing REFILL

STATUS: done and committed on the seat's branch. One main.ts change waits for the lead (below).

## 1. Street jobs
Cause: somebody cast for a job had 75 s to get to their spot. One such walk, traced: 41 s waiting at a kerb, 15 s in a chat, 16 s walking, dropped
18 m short. Casting then waited 12 s and often picked the same kind of walk again. The crowd depends on what was dealt before in the
page, which is why it showed only after other tests. Fix: cast people are sent only where no crossing lies on the way (`crossings` in
`NpcLife`), never stop to chat (`npcOnJob`), and a failed casting asks somebody else at once, twice.
Not done: leaders of a company are still never cast (followers and loners are).

Offers per 10 minutes over 60 minutes (real streets, a stroll two minutes on, two off; before = f47fb698):
| seed | company after | alone after | company before | alone before |
| 21 | 3 3 3 2 2 3 | 4 3 3 2 3 3 | 3 2 3 2 3 3 | 4 2 2 3 2 3 |
| 22 | 3 3 3 3 3 3 | 3 2 3 2 3 2 | 3 3 3 3 2 3 | 3 2 1 3 3 2 |
| 23 | 3 3 3 2 3 2 | 3 2 3 3 2 3 | | |
| 24 | 3 2 3 2 3 3 | 3 3 2 2 3 3 | | |
It did not dry up, before or after. An offer stands 170 s and the next follows 35 s later, so 3 is near the most there can be.
First offer on seeds 21..32, company on: mean 86 s before (46..150), 72 s after (44..133).

A change to a test: `npcmind-jobs` `cast(kind)` accepted a standing offer of ANOTHER kind (the phone test was then handed the hat job).
It now waits for the kind it names and `play` checks it. Seeds, times and marks are as they were.

## 2. TrafficSystem.facing
The position is copied; the heading is taken every 0.4 m. Nearer than 62 m a person appears only behind a building, or behind BOTH the
camera and the way walked. Without the camera's direction, only behind a building (as the game behaved until now).
main.ts (lead): beside the other scratch vectors, `const camFwd = new THREE.Vector3();`, and in place of the `traffic.update` line:
`traffic.update(dt, away ? lastOutside : player.body.pos, away || cutscene.active ? undefined : cam.camera.getWorldDirection(camFwd)); // COMPANY2`
Left as it was: from 62 m out people appear anywhere, in view too; the grid map's last fallback can use 35 m with no sight check.

## 3. The families' boys
`hasidic-boy` outfit: dark jacket, white collar, dark trousers, skullcap, sidelocks, nothing carried. Picture
`docs/swarm/teams/sheets/company2-family.jpg` (low, software). The cap reads much like hair and the sidelocks are thin. No girl of
these families exists in the roster; none added.
