# HASIDIC2 (seat Hester Lind, 26 Dec): the neighbours, second pass

STATUS: men redone, four women built, share by place in; tests and pictures as below. Nothing seen on medium, high, a phone or a real card.

## Looked at (looking only; nothing copied, pictures deleted after)
- Commons: "Hasidic Family in Street - Borough Park", "Hasidim in New York watching construction", "Young hasid", "The Squirrels 0008";
  Commons search page "Hasidic Williamsburg street", category page "Tichel" (listing only).
- Alamy preview pages (openly viewable, watermarked): woman with a triple stroller; three women talking on Lee Avenue; women with
  strollers in South Williamsburg (AP); girls walking home from school.
- Seen: long coats closing high, a small V of white shirt; wide hats with a tallish crown; thin twisted sidelocks; soft beards. Women's
  weekday dress is mostly dark: dresses or long skirts, cardigans, quilted jackets, bob wigs with a fringe, small knit hats and scarves,
  dark tights, flat shoes. The owner asks for varied patterns and colours, so ours vary more than the street does, in muted cloth.

## Built
- Men (`scripts/rocketbox-hasidic.mjs`): curled, waved or tucked sidelocks; beard with cut-out strand tips; coat closed to a small V,
  waistcoat on two, double-breasted on two; three hats; heavy man with belly, clean face picture; lining never drawn.
- Women (`scripts/rocketbox-hasidic-women.mjs`): high neck, long sleeves, waist, skirt to mid-calf, dark tights, low shoes; scarf (1),
  small hat on own hair (1), own hair as wig (2); cardigan (2), quilted jacket (1), bag (2). Legs under the skirt are taken away.
- Cloth (`src/entities/models/rocketHasidicDress.ts`): 12 patterns drawn by the shader on texels marked alpha 200, from rest position;
  no pictures, one draw; a person's cloth follows their id. One extra shader program, compiled when the first woman appears.
- Share (`pedBody.hasidicFactor`, `TrafficSystem.addPed` sets the place; real map only). Civilian picks, all ages, sampled: before 7.0%
  everywhere; after 22.8% towards Flushing, 18.4% north of Myrtle, 9.6% about DeKalb, 2.6% about Kosciuszko, 3.9% north at 2 a.m.
  After one, a second of the same household is likelier (34% of them follow another, was 7%). No Friday/Saturday rule (the game passes
  no weekday here); nothing puts them in cars or shops on purpose.
- Stock: two men and two women fetched before the opening crowd (one each on phone), then on demand, up to 3/4/5/1 of each sex.

## Weak
- Stride: the men's coat still shows a lighter flat panel between the legs from the side. Young man's face is narrow and warm-toned and
  his short beard looks speckled. Women: the scarf reads as a slouched beret; heeled source shoes only partly flattened; the skirt meets
  the bodice with a small ledge; side patterns stretch a little; their faces are four stock faces.
- No wig geometry of our own, no pram. Children keep our old bodies. Grown-ups dealt before a body has arrived keep the old ones.
- Street picture: one man; no dressed group was caught together.

## After a bake
    node scripts/rocketbox-bake.mjs <src> public/rocket Hasid_Male_01 ... Hasid_Female_04
    WRITE_HAND_FIT=1 npx vitest run tests/unit/entities/rocket-hand-fit.test.ts
Tests: rocket-*.test.ts, hasidic-stride.test.ts, hasidic-share.test.ts. Pins changed: rocket-looks body count 44 -> 48; STOCK dressed
now counts each sex (phone 1, low 3, medium 4, high 5).

## Tests
`tests/unit/entities` and `tests/unit/game`: 2,343 pass, 12 skipped, 1 FAILS: `npc/npcmind-jobs` "phone: found, played, paid, gone"
("no phone offered" at seed 21 within 300 s). Cause: the real-map crowd is different now (the share). The test is fragile without
this change too: a plain loop over seeds 21..28 offers the phone job on 5 of 8 before and 7 of 8 after. Seed and mark left alone:
the lead decides (the job needs three 'stoop' or 'shop' people standing near each other).
