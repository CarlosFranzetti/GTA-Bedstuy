# CLUB3 (seat Robin Castellano): darker club, crowded walls, sofas, tall tables, speakers that knock you out (31 Dec)

Status: DONE, not committed by this seat, not deployed. Seen with software drawing, real map, low and medium. Not seen by
the owner, no real graphics card or phone, nothing heard.

## What is in
- Darker light (ambient and lamps down; small lamps by the sofas), more grime on brick and floor, water stains, scuffs, gum,
  cigarette burns and butts.
- Walls: crooked, overlapping paper in clusters (flyers, torn posters, stickers, set list, painted banner, broken clock,
  small mirror, tape, dead bulb strings, marker tags). All invented, one atlas (cut-outs by alphaTest).
- Four worn sofas (west wall three, south wall one), the two wall guests now sit. Four tall tables with drinks, solid, no seats.
- Two 3 m stacks on the floor at x +-5.6, clear of the booth, the door, Los's talk spot and the wake sofa (tested).
- `interiors/speakerDaze.ts`: within 2.5 m dizzy after 3 s (roll, ring), wobbly after 7 s (half speed, bent path),
  faster within 1.5 m; wobbly and within 1.2 m of a cone 6 s more: falls, 2.6 s on the floor, black, wakes sitting on
  the west sofa, clock +1 game minute, health -8 (never below 1), no wanted level. Power cut: speakers silent, no effect.
  Reduced motion (the system setting): no camera roll. No in-game toggle.
- Hooks: `core/playerDaze.ts` (read by Player.ts, Camera.ts room view, combat/vitals.ts); Interiors.ts passes `fx` to rooms.

## main.ts (for the lead; without it the thump and ring are silent)
    import { speakerSound } from '@/world/interiors/speakerDaze';
    speakerSound.host = () => audio.sfxHost;        // next to `const interiors = new Interiors({`

## Measured (whole frame, same views, before = the room without this change)
| | before draws / tris | after |
| medium | 57-61 / 94k-104k | 58-62 / 101k-111k |
| low | 49-53 / 63k-69k | 50-54 / 70k-76k |
In the running game: walking 3.99 m in 1.5 s clear, 1.91 to 2.13 m wobbly; roll 0.035 / 0.075 rad; from the cone
dizzy at 1.6 s, wobbly 3.6 s, down 9.6 s; steps away: dizzy at 1.9 s, clear at 3.5 s; wakes at room (-7.35, -3),
health 100 to 92, no page errors.

## Pictures
`docs/swarm/teams/sheets/club3-room.jpg`, `-walls.jpg`, `-tables.jpg`, `-speakers.jpg`. Tool: `scripts/dev/club3-shoot.mjs`
(`--only views|fx`; give each run its own `--port` and `--root` a frozen copy, or another seat's edits reload the page).

## Weak
- Quite dark, the sofas especially: his eye decides.
- On low one sofa guest's place stayed empty in the run (as CLUB2 saw on the floor).
- F to stand up, sound, the decks and the power cut mission after this change: not tried by hand. Camera roll seen only as stills.
