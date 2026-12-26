# MCBIBBIMS2 (seat Nadia Ferreira-Cole): the lead's seven faults on McBibbims's look

26 Dec 2026. Branch of MCBIBBIMS merged. All seven worked through and looked at in the sheet page; two street pictures at medium.

## What changed
- Coat (`scripts/rocketbox-mcbibbims.mjs`, rewritten geometry): one cloth from collar to cuffs (sleeves stitched to the armholes' own
  points), sloping shoulders, ink navy, turned edges and lining, flat collar and lapels, one chest pocket, two low patch pockets.
  Covered body removed or drawn in. Matte through `userData.keepRough` (rocketPeople.ts, rocketLooks.ts `uKeep`; cameo only).
- Skin light olive with the photograph's grain; cap pulled in to the skull and painted as short hair; thin goatee; vine and
  line tattoos; thick rounded-square glasses; taller pinched felt hat; loose trousers let down over low black shoes.
- Own body (phones, Classic): low wide brim (`church` hat), dark thick frames (pedGear.ts, `cameo-` seeds only). The kit has no
  long coat: he wears a short jacket there.
- Bake: middle level of the half set uses a leaner kit; a floor for the far shins on the low set (both only with `kit`).
- Triangles: full 8,499 / 2,498 / 645; low 4,199 / 1,500 / 496. 322,404 + mask 3,538 bytes; low 142,316 + 1,553.
- Tests: tests/unit/entities 1573 passed, 4 skipped; tsc clean. No pinned number changed.

## Street shot tool (`scripts/dev/mcbibbims-ingame.mjs`; `--empty`, `--shot`, `--frames`)
- Flat walls were the tool: after a teleport the landmarks stood as far silhouettes. It now settles them and passes `warm=0`.
- The band across the frame is the live game on medium and high: gone with the post pass `fx` (haze) off, and at low. The AO
  depth proxies (`__gtaDebug.proxies.ao`) hold nothing of Garnetwick Corner's walls 5 m away (a ray reads 278 m or nothing), at
  boot and after building, so the haze reads a far distance there. Not fixed: src/render and main.ts are not this seat's.

## Still weak
- Collar and lapels read faintly on the dark cloth; the lining under the hem catches the sun and looks grey in a stride.
- Back of the hair keeps a ridge from the cap; goatee's side lines look drawn; face is smoother than the source's.
- Not seen: low and phone in the running game, a real graphics card. The likeness is from words only.
