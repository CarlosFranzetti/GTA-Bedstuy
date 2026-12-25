# WEAR2 (Marek Olsen), 25 Dec, round 18

Status: started (reading). Not deployed.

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
