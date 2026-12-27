# HASIDIC3 (seat Noa Feld, 27 Dec): finishing round on the neighbours

STATUS: the seven items done and baked; tests, build, boot and street picture in the lead's report.

- Women: source shoes and trouser hems removed below 0.19 m; dark-tights ankle and low flat shoe built (`rocketbox-hasidic-women.mjs`).
  Lining full length in the cloth's dark tone; skirt hugs the bodice; cardigan/jacket hem over the join, thin belt without one;
  tichel close to the head with knot and two ends; smaller pillbox set back; prints small and low in contrast, laid flat from front or side
  (no squeeze at neck or flank); plain collar; a skirt face seen edge-on keeps its tone (normal bent toward the eye).
- Men: beard cut texels keep their colour (white specks were lost colour under clear texels); gentler tips; white shirt only in the V,
  dark under the coat; collar points removed; coat closed to the hem, fronts hang more from the hips; young man's tint less yellow.
- Test `hasidic-stride`: the built shoes share the kit corner, so cloth is now kit above 0.22 m. `npcmind-jobs` phone: says how often
  the job is offered (7 of seeds 21..28; at least 5 asked), played on the first of them with the same checks.
  Measured: seeds 21..36, offered within 300 s of asking on 12 of 16; wait 75 to 267 s. In play the job is one of six, so it is rare-ish.
- After a bake: `WRITE_HAND_FIT=1 npx vitest run tests/unit/entities/rocket-hand-fit.test.ts`.
- Weak: see the report. Not seen on high, a phone or a real card.

## Checks (27 Dec)
- tsc clean. entities 1,625 pass, 5 skipped. world 1,362 pass, 6 skipped. game 719 pass, 7 skipped, 1 FAILS: `npc/mcbibbims` "only the
  loader reaches his files": `shops/deli.ts` and `shops/waxFront.ts` (from the session branch, not this seat) import `mcbibbimsFlyer`.
- Hosted build and boot (desktop low, no frames): clean, 449k triangles, 222 draws.
- Bytes: the 18 neighbour files and masks, full and low, 3,561,521 (before 3,556,322).
- Sheets: `docs/swarm/teams/sheets/hasidic3-{men,women,street}.jpg`. In the street picture the four were dealt by the game and PLACED
  together by `scripts/dev/hasidic-ingame.mjs` (medium, block at -33,-915).
- Far level of the women: hands get 48 triangles (the far hand was thinned; the limb test had passed only because the skirt was in its cut).
