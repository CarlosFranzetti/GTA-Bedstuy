# SHOPLOOK: the six DeKalb shops made believable (seat SHOPLOOK, "Imani Vega", 26 Dec)

Status: working. STORES3 and the session branch merged into the seat's branch.

## Plan
1. Dead Man's Cardigan and Fade to Broke first (hand back early), then the other four.
2. `shops/retailParts.ts`: baked warm light and soft floor shadow (vertex colours, no new draws), goods with shapes, painted surfaces in the room's atlas.
3. One layout file per rebuilt room; a room not yet rebuilt keeps STORES3's layout.
4. Try-on spread over frames with `pedMesh.lookSteps` (`Player.restyle`).
