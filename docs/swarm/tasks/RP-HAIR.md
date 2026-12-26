# RP-HAIR (seat: Noor Haddad): hair, scarf, beards and socks on the realistic people

26 Dec 2026. Own worktree. Status: done; open points at the end.

## Cause of the grey haze
The bake gave every loose card, front and back, the same normal (pointing away from the middle of the head). A card seen from its other side was lit as if seen edge
on, took the grazing environment sheen and drew flat grey. The baked picture and its alpha were fine (dark colour under alpha, clean edges).

## Done
- `rocketbox-bake.mjs`: each card corner's normal is pulled onto the side its triangle is drawn from (the two sides get their own vertices). Hijab fringe: the face normal.
  Lashes untouched. 17 people changed, both sizes; masks and triangle counts unchanged.
- `rocketbox-cast.json` + `rocketbox-paint.mjs`: `hem` (Female_Adult_06: lace fringe made solid, which broke into grey speckles at the alpha cut), `lock`
  (Female_Adult_05: strand cut out of its cards), Sports_Male_03 plain pale socks and dark boots (the boot studs are geometry and stay).
- `rocketLooks.ts`: greyed or light-dyed hair paint stops at the jaw and lips (`BEARD`), so beards keep the photograph. Program key `rocket-look-3`.
- Test in `rocket-bake.test.ts`: card area lit from behind under 5 percent. The old files fail it (34 of 72 cases in that file), the new pass.
- Bytes: full glb 9,227,064 -> 9,277,424 (+50,360), low 4,229,020 -> 4,288,000 (+58,980). Largest 406,360 (limit in test 420,000).

## Tools
`scripts/dev/rp-hair-sheet.html` (`SHEET=rp-hair-sheet ... grip-sheet.mjs`, views `close;far;feet;dressed`). Sheet: `docs/swarm/teams/sheets/rp-hair-before-after.jpg`.

## Open
- The two afros still show faint thin lines between their card shells (less than before; visible in the close views and on greyed hair). They are the model's card layout.
- Greyed men's eyebrows are solid grey and bold. Not asked for, not changed.
- The scarf's lower edge is still the model's pointed card shape (white and even now).
- Studio light only: not seen in the running game or on a phone.
