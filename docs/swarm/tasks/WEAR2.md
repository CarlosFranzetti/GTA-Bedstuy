# WEAR2 (Marek Olsen), 25 Dec, round 18

Status: done, tests below. Not deployed.

Plan: 1 brick numbers and views; 2 car dirt, dents, odd panels, hubcap, tape; 3 ill-fitting clothes (existing
garment fields); 4 small off things on buildings; 5 pothole strength constant + choice picture (live strength unchanged).
Sheets: docs/swarm/teams/sheets/wear2-1.jpg, wear2-potholes.jpg.

## Notes

### 1 brick (done, tsc ok; scripts/dev/brick-share.ts, `npx vite-node`, 29,096 real lots)
                before round 1 | after round 1 | now
bare brick          28.7%      |     17.6%     | 12.9%
red brick           16.6%      |     11.5%     |  7.7%
any brick texture   34.2%      |     28.1%     | 16.3%
Changes: rowStyle painted states drawn as flat render (+ orange -> render-sand), more render in colourway.ts, bare brick
neighbours jitter more. Observed walls untouched (440 observed, 113 of them bare brick).

### 2 cars (done, seen on a sheet: scripts/dev/wear2-cars.html/.mjs)
carLook: odd door or wing 1 in 9 (was 1 in 16), `noCap` (steel wheel tinted bare via per-instance colour, no draw), add bits
4/8 cardboard rear window, 16 taped mirror; carSkin: more road dust and sill dirt, dents bigger and ragged (no drawn ring);
carBodies: `anchors.mirror`; carExtras `wearBits`. Police, cabs, ambulances, buses unchanged.

### 3 clothes a size off (done, seen on walking sheets front/side/back)
`top.off` 'big' | 'sleeves', `bottom.off` 'short' | 'bunched'; `pedWardrobe.wearOff` (own seeded stream, adults and elders only).
Composed looks, 6,234 adults sampled: 23% have one (about 6% each), 0 children or teens. Named roster and cast are untouched.
Short: hem 6 cm up, sock shows (clear). Bunched: folds low on the shin (reads partly as a flare). Long sleeves and big
jacket: sleeve reaches 4 to 5 cm further over the hand, jacket stands 2.4 cm off (subtle past a few metres).
No new geometry. A lower hem for 'big' opened a hole at the waist, so the hem is not moved.

### 4 small off things (done)
facade.ts windows with `shade`: cardboard patch (about 3.5%) and a box fan (2.5%), existing materials. Seen only in code and
triangle counts, not looked for close up. Railings not done.

### 5 potholes (done; live value unchanged)
`POTHOLE_STRENGTH` = 1 in src/textures/streetShader.ts (size and frequency; 1 compiles to the old numbers).
Sheet wear2-potholes.jpg: 1x, 1.75x, 2.5x. What mostly changes on it is size; extra holes are few on one stretch.

### Verify
Sheet wear2-1.jpg (before/after, 14:00, static, medium + phone). Draws identical at all 5 spots on both tiers
(medium 409/458/281/338/366, phone 112/126/71/69/107); triangles +0.1%. Honest look: the streets at these spots are nearly
unchanged; brick halved by count but kosc and DeKalb still read brick (observed and landmark walls keep it), and dark
coursed walls on the side streets still read as masonry.

## Lead's check (25 Dec)
- Looked at the street, car, clothes and pothole sheets and read the code changes. Cars are the visible gain (`docs/swarm/teams/sheets/wear2-cars-clothes.jpg`); the
  start street and DeKalb look nearly the same, because their brick follows the real buildings: only the owner can decide to change those.
- Found, older than this round (it shows on people with and without a misfit): a pale slit at the front waist, at the shirt's hem, on several people in the walking pose. Next round.

## Potholes: decided (25 Dec)
- The owner chose 1.75 from the picture. `POTHOLE_STRENGTH` = 1.75.
