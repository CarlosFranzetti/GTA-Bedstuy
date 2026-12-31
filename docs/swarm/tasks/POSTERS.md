# POSTERS (seat Dana Whitlock, 31 Dec): street posters and record sleeves

Status: built, not committed by this seat, not deployed. NEEDS THREE LINES IN `src/main.ts` (below) before a poster can be opened.

## main.ts (lead)
    import { appLinks } from '@/game/appLinks';
    // after the TACOTRUCK prompt line (`const tp = traffic.npc?.taco?.prompt(pos)`), inside the same slow tick:
    { const ap = appLinks.prompt(pos, isTouch ? PROMPT_KEY : 'F', uiOpen() || player.inVehicle || !!prompt); if (ap) prompt = ap; } // POSTERS
    // in the KeyF chain, right after `else if (missions.interact(fpos)) { ... }`:
    else if (!player.inVehicle && appLinks.use()) { /* POSTERS: his app, in a new tab */ }

## What is in
- Five posters drawn in code (`src/textures/painters/ownerPosters.ts`): re:parteé, Discogs Stream, RA NYC, the redrawn film
  poster, the redrawn comic cover. No screenshot, photo, logo or traced art. The film one has no director or actors; the comic
  one has invented figures, parody names on the sleeves and no number on the jumpsuit. Its table keeps the drinks, ashtray,
  buds, cigars and two small white lines, as the lead described: say if the lines should go.
- Street: 13 sheets, one merged mesh, one draw (`src/world/posters/streetPosters.ts`): Aftersloth's door (3), beside The Wax
  Museum (2), Coyotto's blank wall (3), the plumbing shutters (3), beside HOME (2). Construction fences: none, the real map's
  fences are chain-link round empty blocks far from anywhere.
- Inside: Discogs Stream on The Wax Museum's east wall; the comic cover on the arcade's back wall behind AASSSMASTER.
- Links (`src/game/appLinks.ts`): action key with the prompt up, new tab, noopener,noreferrer. Addresses from the READMEs:
  https://repartee-umber.vercel.app, https://discogs-stream.vercel.app, https://ra-nyc.vercel.app. A gamepad button cannot
  open a tab (browsers do not count it); touch goes through the main.ts line, not tried on a phone.
- 20 parody sleeves (`shops/parodySleeves.ts`), `nodsTo` never drawn (the strings are in the shipped script). Room sleeves
  went from 112 to 96 px so 68 fit on the shop's sheet.
- `VITE_POSTERS=0` leaves the posters out; the single-file build never has them (the sleeves it does have).

## Pictures
`docs/swarm/teams/sheets/posters-flat.jpg`, `sleeves-flat.jpg`, `posters-street.jpg`.

## Measured (software box, a frozen copy with the main.ts lines applied, real map, low)
- Draws added: street +1 (one merged mesh, 26 triangles), Wax Museum room +1, arcade +1. One 2048 x 640 texture (about 7 MB
  on the graphics card with mipmaps). Hosted script +15.8 kB with posters on, against `VITE_POSTERS=0`.
- Street views at the poster walls: 220 to 278 draws by day, 367k to 447k triangles (no "without" run of the same views).
- In the game: prompt "F Open RA NYC (new tab)" at Coyotto and "F Open Discogs Stream (new tab)" in the shop; no tab before
  the press, one tab with the right address after it (requests answered by a stub, the sites themselves were not loaded).
  No page errors.
- tsc clean; posters, waxshop, arcade, realworld tests 42 passed. The whole world folder was not run.

## Weak / not verified
- Posters are on walls found by eye and by collider per door (`off`): a change to those houses moves the wall under them.
- Aftersloth's three hang on the brick behind the areaway railing, the door box standing 1.1 m in front of the house (as
  before this seat). The film one is pasted on the tan wall left of the Afterloft door, not on the club's.
- RA NYC and Repartee links were not each pressed (same code). Not tried: phone touch, gamepad, the desktop app, a real
  graphics card. The plumbing shutters and HOME posters have no prompt test.
- COYOTTOIN's inside posters are separate and were not touched.
