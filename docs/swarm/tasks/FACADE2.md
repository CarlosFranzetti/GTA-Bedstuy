# FACADE2 (round 11): ordinary buildings more varied (25 Dec, seat Nadia Ferreira)

Status: DONE, partial. Sheet: `docs/swarm/teams/sheets/facade2-1.jpg` (low tier, 16:00, blocks streamed in). tsc clean;
world 1161 passed / 6 skipped, textures + render 823 passed. Not run: sim, game, entities, the release check, boot checks.

## Ranked list (from the baseline photos)
1. Corner row-house flanks: one blank sheet (123 such lots on the built rings). DONE (`cornerFlank`, variety.ts).
2. The start corner: 835 DeKalb (a DeKalb landmark) had a blank flank over the home door. DONE (`flank: 'x0'`, buildDekalb.ts).
3. Party walls onto gaps: bare brick or paint. PARTLY (old neighbour outline, flue, bricked small openings, vents).
4. Rows with identical windows. SMALL (drawn blinds, odd sash, brick lintels, painted parlour floor, parapet shapes): hard to see.
5. Far boxes: a plain side wall until detail arrives (generic lots: NOT done, farFacade "plain" kind).
6. Very dark painted fronts in shade (Kosciuszko east of Garvey): NOT touched.

The flat dark red flank at the start: it is the far box. With detail in, it was brick over a grey foot, no windows; now it has windows.
The far box now has a grey foot and dark panes.

## Numbers
- Building triangles, 278 real blocks: low +2.3% total on the first count (median block +2.1%, p95 +6.4%, 13 over 5%);
  phone +2.7% (median +2.4%, p95 +7.3%, 15 over 5%). Low count was taken BEFORE party-wall glass/iron became brick
  (same triangles). Home blocks +0.3 to +2.8%.
- Draw calls (running game, --static): low identical in every view alone; medium within 2.
- Single file 11,155,224 bytes (+4,094; measured before the last one-line window-variant fix).
- The DeKalb flank first added 2 draws (four window variants); it uses one now: home view 215 -> 215, homeN 202 -> 202.

Tool: `scripts/dev/facade2-shoot.mjs` (`--static`), shots `scripts/dev/facade2-shots.json`.
Lesson: side views in a long shot list differ in draws by streaming order (side1 235/264); shoot the view alone to compare.
Party walls must carry no glass and no iron (`building-data.test.ts`).

## Lead's check, 25 Dec 10:30 UTC
- The old neighbour's outline read as a pale band floating halfway up the wall (sheet, 4th row). Now it is only a dark roof and back-wall line down to the ground (`partyExtras`). The sheet's party wall row shows the older version.
- Twelve views on low looked at after that: no bands, corner flanks have windows. World folder 1161 passed.
- Left for the next seat: rows on Kosciuszko still look alike; far boxes with plain sides; the start view is a flat red wall for the first seconds.
