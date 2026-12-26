# HANDS2 (seat: Imani)
Status 26 Dec: built and pictured; entities, game/npc, game/combat and tsc clean. NOT committed by the seat. Owner: "fix that hand flyer issue. No bones for the hands; Playmobil/Lego kind of thumb vs
everything else, for this and for shooting guns". The realistic hand stays; no rebake, no finger bones.

## What changed
- `rocketPinch.ts` (new): the thumb found on each body's own hand (a separate piece of mesh); PINCH (fingers nearly straight and together,
  thumb laid against the index, 1 cm gap) and CUP made at load; hold points measured per body and shape (pinch: between the two skins;
  grip, gun, cup: the middle of the curl).
- The baked `gun` hand is now used (was read by nobody); the supporting hand on a gun closes with grip.
- Fixed: the realistic people's hands were never posed by combat (the hands hang on the figure, the view looked only on the forearm bone),
  so weapons floated by an open hand.
- `npc/props.ts`: flyer and phone are pinched, bag and dog lead gripped; a flyer holder raises the forearm across the body
  (`Pedestrian.npcOffer`) so the picture faces the street. The flyer is now a thin sheet held by its lower edge.
- `anim/offHand.ts` `carryOut`: a carrying arm hangs 0.11 rad further out (realistic people) so the thing is not inside the hip.
- Older generated bodies and phones: unchanged.

## Numbers
No new draw calls or triangles. Extra memory: about 38 KB a loaded body (pinch and cup vertex sets); a posed copy of one body mesh's
positions and normals is made the first time a shape is used, as grip and fist already were.

## Not in the game
Nobody but the player ever holds a gun (no officer or stranger draws one), and nobody holds a cup, cash, a card, a broom or a tool.

## Pictures and scripts
`docs/swarm/teams/sheets/hands2-{before,after,ingame}.jpg`; `scripts/dev/hands-sheet.html` (with `grip-sheet.mjs`), `scripts/dev/hands-ingame.mjs`.

## Weak
The pistol sits high in the hand and the index is not checked to be inside the trigger guard; a brick is thicker than the cup so fingers
sink into it; a filming hand is straight fingers on the back of the phone; dog lead and cameo phone shots not looked at in game.
