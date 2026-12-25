# ARRAYS (seat Mara Quinn), 25 Dec 2026, round 10: who holds the ~840 MB of typed arrays

Status, 08:00 UTC: STARTED. Nothing changed in `src/` yet. Reading the probes; writing the attribution tool first.
Brief: after the test drive (real map, medium, 741 m at 20 m/s, drawing stubbed) the page holds about 180 MB of script heap and
about 840 MB of typed arrays; a full collection about every 90 frames. (1) attribute the arrays by owner with a tool in
`scripts/dev/`, at boot and after the drive; (2) cut the largest safe share, each risky change with an off switch; (3) say
whether array memory drives the full collections at all.
Not mine: `src/main.ts`, `src/entities/parkedBuild.ts`, `src/entities/models/carModel.ts` (the lead is in them).

## Plan
1. `scripts/dev/arrays-owners.mjs`: boot as picfix-stream does, walk scene + known caches, sum UNIQUE ArrayBuffers by owner.
2. Table here. 3. Fixes by size. 4. picfix-stream pairs on a quiet box; picture pairs low and medium, day and night.
