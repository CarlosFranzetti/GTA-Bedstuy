# TRASH: street litter (seat Nadia, 26 Dec)

Status: built, tests green (tests/unit/world/litter.test.ts, 9), seen in software renders at low. Real map only; the grid map keeps
its own kerb bags (nothing added to the single file). NOT seen on a real card or a phone; nobody has played it.

How it works: one mesh `props:litter` (+1 draw), rebuilt round the player every 10 m. Cap 9.8k triangles low, 24.5k medium/high,
phone none. Atlas 512 px painted in code (about 1.4 MB with mips); vertex buffers about 2.3 MB at medium.
Level: `src/world/data/litterLevels.ts` (bedstuy 0.65; blocks 0.7 to 1.3 of it by seed; a swept block, two bad patches).
Bags: Monday and Thursday 6 pm to 9 am. Without the main.ts line the hour is guessed from the night flag.

main.ts (lead): `import { setLitterClock } from '@/world/props/litterClock';` and, after `setPedDayContext(...)`,
`setLitterClock(gameDay, dayNight.timeOfDay);`

Frames: `scripts/swarm-render.sh node scripts/dev/litter-shoot.mjs <out> --dist <hosted build> --views scripts/dev/litter-shots.json --only <name>`
(one view a boot; each frame has a `-before` twin with the litter hidden).

Not done: bus stops (the real map has no bus-stop data); no contact shadow under bags; kicked things pass through walls;
things beyond 55 m (low) / 85 m (medium) are not drawn, so bags pop in there.
