# TREES3 (24 Dec 2026): Kosciuszko trees (seat: Nadia Okafor)

Status: started. Parts: 1 placement from tree data, 2 foliage, 3 sizes table. See docs/swarm/teams/KOSCIUSZKO-TEAM.md.

## Found at start
- `public/data/realmap-furniture.json` (fetched 11 Nov) already holds 13,155 census trees (R1R2 only), but NOTHING in the game reads it:
  `propsReal.ts` places a tree every 12 m by rule.

## Part 1, placement (done)
- Data: NYC Parks Forestry Tree Points (hn5i-inap), the live successor of the 2015 census, fetched 24 Dec 2026 by
  `scripts/fetch-tree-points.mjs`: 42,535 rows in the box, 23,687 near a street, `public/data/real/trees.bin` 118 kB (whole map).
- `propsReal.ts` puts trunks there (kerb clamped into the game's sidewalk; slid or dropped near poles, signals, crosswalks;
  `TREE_KEEP_OFF` keeps the built doors and driveways clear). Signals and lamps are placed first and do not move.
- Tiers: medium and high keep every tree, low drops 1 in 4 and phone 1 in 2, none dropped on Tompkins to Lewis by this block.
- Yard trees inside lots are not in the data set's street filter (SCHOOLSIDE plants those with `parts.tree`, old look).

## Part 2, foliage (done, `src/world/props/treeReal.ts`)
Real map only; the grid map and park trees are untouched. Five kinds, one trunk and one cloud mesh per chunk as before, leaf and
bark sheets painted in code. Low/phone about 180 triangles a tree (was about 150), medium/high about 320 (was about 200).

## Tools
`scripts/dev/trees-shoot.mjs` (fixed cameras, triangles, draws, tree share, trees per street). Test `tests/unit/world/trees-surveyed.test.ts`.
