# INSIDE3: the laundromat, the takeout and the Mossbell church (Nadia Ferro, 25 Dec)

Status: all three built, tests green, played with F in the hosted build on medium and phone. Real map only.
Sheet: `docs/swarm/teams/sheets/inside3-1.jpg`. Play tool: `scripts/dev/inside3-shoot.mjs <out> --dist <hostedDist> [--q phone]`.

## One thing for the lead: src/main.ts

In `new Interiors({ ... })`, next to `onWait`:

```ts
    onLaunder: () => {
      if (wanted.stars !== 1) return false;
      police.heat.reset(); wanted.clear();
      return true;
    },
```

Without it, washing still costs $12 and an hour; only the wanted level stays. NOT tried in the game (main.ts is not mine);
the room side is unit tested with a stub. `police` is declared (line 467)
after the `Interiors` block (line 440); that is fine because the arrow only runs in play.

## What is in it
- Loads of Regret Laundry (8 x 17 m): washers and stacked dryers with turning loads (one InstancedMesh), tables, carts,
  change and soap machines, wrong clock, lost sock board, attendant, three or four people. Wash $12, one hour; soap $2;
  attendant, sock board, clock, sleeping man.
- Ten More Minutes Kitchen (was "Sohn of a Brunch", building 3017810040): counter and screen, lit menu, kitchen with
  flame, drinks fridge, two chairs. Order $9 (+40 health, ten minutes), drink $2 (+8), Mei, overheard phone calls. A
  camera blocker keeps the lens on the customers' side of the counter.
- Mossbell church (16 x 20 m): tan ribbed block, eight folded timber facets, narrow coloured windows, stepped five behind
  the pulpit, pews, organ, drums, choir, food drive. Rest (+30 health, one hour), food drive (sign, then $5), choir
  (a public domain hymn), pastor. Door: the church model's own double doors (wing wall, facing Throop); a flood over the
  street's colliders finds a way from the sidewalk round the sign wall.
- Shared: `SpotApi.wait(hours)` and `SpotApi.launder()`, `InteriorsDeps.onLaunder`, `ShopKit.person(..., y)`,
  trades `laundry` and `takeout` with their own window paintings in `buildDekalb.ts`, `shops/extra.ts`.

## Measured
- Room meshes: laundry 6,390 triangles 4 draws; takeout 2,720 / 4; church 6,550 / 3.
- Whole frame inside, medium: 37k to 89k triangles, 35 to 41 draws (41 in two views: over the 40 target by one).
  Phone: 14k to 19k triangles, 15 or 16 draws.
- Longest `interiors.update` on entering: medium 12 to 54 ms over three runs, phone 14 to 29 ms.
- Single file 11,164,863 bytes (+189 on round 14's 11,164,674); room names are not in it.
- Tests (`--maxWorkers=1`): core 278, ui 498, world 1188 (6 skipped), game 687 (7 skipped); `tsc` clean.

## The 564 to 705 ms step (INSIDE2)
Not reproduced for a DeKalb room: medium, profiler on, 30 steps after the first F, all 9 ms or less, room entered.
Not tried in Pistachio Arms, so its cause is still unknown.

## Not verified
Nothing heard; no hands on keys; no real phone or graphics card; high and low tiers not rendered; the wanted-level
wash in the running game; a release check and boot check.

## Seen and not as good as Bravado
The laundry is pale and even (bright tubes, flat floor); loads and clothes read as flat coloured shards close up.
People stand still, the church pews are empty (seated people would need a sit pose).

## Lead's check, 25 Dec
- `onLaunder` is in main.ts. Played in the built game on medium: a wash costs $12 and an hour; with one star the star goes; with two stars both stay; leaving puts the player back on DeKalb; no page errors.
- Read every caption shown at the takeout and the church: the family and the faith are not the joke.
- Weak: the laundry's light is flat; nobody sits (no sitting pose), so the pews are empty and the sleeping man stands.
