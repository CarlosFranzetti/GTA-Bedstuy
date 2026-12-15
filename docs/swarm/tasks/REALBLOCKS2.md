# REALBLOCKS2: more real places and street feel on the real map (15 Dec 2026)

Lane REALBLOCKS2. Owner's ask (15 Dec): "do more work recreating the actual streets and locations as parodies".
Real map only (`?map=real`); the grid and the single-file build are untouched. This note names real places on purpose (studio only);
the game shows invented names only.

STATUS (update as work lands): IN PROGRESS. Audit written; sites fitted to the block rings with a throw-away tool; building rows,
a new `avenue` builder (rows of shopfronts from the real lot widths and floors), tests and frames follow.

## Method
- Lot facts come from the repository's own NYC Open Data tiles (`public/data/real/lots-*.json`: class, floors, year, frontage, depth,
  roof height) and the street network (`roadnet-r4.json`). Nothing was fetched for the data. A script decoded all 32,601 lots and
  joined each to its street edge (scratch only).
- A site frame (anchor, frontage direction, depth direction) is computed from the lot and its street edge, then pulled in until four
  corners lie inside the block's building ring (`tests/unit/world/landmarks.test.ts` checks it).
- Photos: the Wikimedia Commons API refused this box (rate limit) all session, so NO photo was looked at for these places. They are built
  from lot data and written facts only and every one is marked "approximate". No Street View, no Maps.
