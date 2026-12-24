# TREES3 (24 Dec 2026): Kosciuszko trees (seat: Nadia Okafor)

Status: all three parts done 24 Dec (12:45 UTC); not committed by this seat. Parts: 1 placement from tree data, 2 foliage, 3 sizes table. See docs/swarm/teams/KOSCIUSZKO-TEAM.md.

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

## Trees per street (surveyed / data; rule before on low and medium)
| Stretch | data | after (all tiers but phone about the same) | rule, low | rule, medium |
|---|---|---|---|---|
| Kosciuszko Tompkins to Throop | 16 | 16 | 17 | 33 |
| Kosciuszko Throop to Garvey | 26 | 25 | 16 | 32 |
| Kosciuszko Garvey to Lewis | 40 | 39 | 15 | 32 |
| Throop DeKalb to Kosciuszko | 5 | 5 | 4 | 8 |
| Throop Kosciuszko to Lafayette | 7 | 7 | 6 | 10 |

## Frames (low tier, software render): docs/swarm/teams/sheets/trees3-1.jpg
Before = commit 15a713b (also without the other seats' buildings). Whole frame, so buildings are in the difference:
hero 533k/260 -> 459k/224, throop 542k/251 -> 473k/225, yard 502k/239 -> 446k/212 (triangles/draws).
Trees' share, low: before 23k to 34k triangles, after 23k to 33k. Medium: 66k to 269k with 22-card clouds; the clouds were then
cut to 16 cards and 6 per tree (about 25 % fewer tree triangles by arithmetic; medium NOT re-rendered).

## Part 3, sizes on this block (nothing changed)
| Item | Game | Data or ordinary figure | Verdict |
|---|---|---|---|
| Kosciuszko roadway | 9.8 m | CSCL 32 ft = 9.75 m | matches |
| Throop roadway | 12.2 m | CSCL 40 ft = 12.2 m | matches |
| Kosciuszko sidewalk (kerb to house fronts) | 4.0 m band | footprints: fronts about 10.8 m from centre, so about 5.9 m | game band 1.9 m narrower; the rest is lot ground |
| Throop sidewalk | 4.6 m | footprints about 10.6 to 10.9 m, so about 4.6 m | matches |
| Kerb height | 0.15 m | NYC standard 6 to 7 in (0.15 to 0.18 m), not surveyed here | fine |
| Sedan | 5.10 x 1.96 x 1.40 | mid-size about 4.90 x 1.85 x 1.45 | 4 % long, 6 % wide |
| Compact SUV (crossover) | 4.87 x 1.98 x 1.54 | about 4.60 x 1.85 x 1.70 | long, wide, 0.16 m low |
| SUV | 5.24 x 2.06 x 1.57 | about 4.85 x 1.93 x 1.75 | long, wide, 0.18 m low |
| Hatchback | 4.30 x 1.82 x 1.47 | about 4.30 x 1.80 x 1.45 | matches |
| Pickup | 5.93 x 2.14 x 1.54 | full-size about 5.90 x 2.03 x 1.95 | 0.4 m low |
| Minivan | 5.48 x 2.13 x 1.72 | about 5.20 x 2.00 x 1.75 | long, wide |
Ordinary figures are typical values from memory, not a looked-up source. By eye against the pictures: the parked SUVs there
stand clearly taller than the sedans; ours hardly do. PROPOSAL (owner's call): raise SUV, crossover and pickup height only
(about +8 to +20 %), which touches neither lane fit nor street widths.
