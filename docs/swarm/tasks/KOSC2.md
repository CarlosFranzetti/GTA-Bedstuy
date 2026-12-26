# KOSC2: Kosciuszko east of the residence, rebuilt as facadeKit records (seat KOSC2, 26 Dec)

STATUS: done; switch `KOSC_EAST_ON` left off for the lead (`facadeKit/runs.ts`; `VITE_FACADES=1` shows it).
Words only (`KOSCEAST.md`); no picture opened or fetched. Not looked at: phone tier, high tier, walking in the running game.

- Records: `facadeKit/koscEast.ts` (five runs, fronts in metres). `koscEastBuild.ts` removed.
- Kit: `front.ts` (frame colours, joint lines, garage fill, carved second street face `flank.front`, cut corner, `plain`
  = one paint and one pane material), new `yard.ts` (stairs, hoods, columns, lancets, crests, awning, posts, game car
  bodies and a covered car), `build.ts` (setback yard and fence), `kit.ts` (window panes carry a seed, so lit windows
  differ at night; this also changes Throop: rooms, blinds and curtains behind its upper glass, day and night).
- Draws: 3 to 4 meshes a site. Against the switch off, running game, 13 views: medium at most +5 draws and +68k
  triangles; low at most +4 draws.
- Tests: `tsc` clean; `tests/unit/world` 1,277 passed, 6 skipped (off); 1,302 passed, 6 skipped (on).
  `facade-walk.test.ts`: player circle against these sites' colliders only (Kosciuszko and Throop), no rescues.
- Sheets: `docs/swarm/teams/sheets/kosc2-day.jpg`, `kosc2-night.jpg` (before = the old kit). Shots: `scripts/dev/kosceast-shots.json`.
- Weak: assembly and salon signs half behind street trees; banded posts only at two corners and hard to see; the porch of the
  forward peach house reads as a double door; dishes read as white cones; Gothic windows have few panes and pale blinds by day;
  the covered car reads as a silver car.
