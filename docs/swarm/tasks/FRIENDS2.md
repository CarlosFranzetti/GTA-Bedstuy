# FRIENDS2 (Theo): Los Fiesta inside the venues (27 Dec)

Status: built and seen in the running game (software drawing, `?map=real`, q low). Not committed by this seat, not heard, not played by hand.

## What is in
- `losWhere(hour, day)`: 'club' Monday, Friday, Saturday 22:00 to 02:00 (the night belongs to the day it starts on); 'shop' 13:00 to 15:00 daily; the rest as before. The club's door still opens 23:00 to 04:00 and needs the password flag, so a new game sees him there only after that mission.
- `src/world/interiors/guests.ts`: neutral hook. `src/game/npc/friendsInside.ts` (loaded with friends.ts) builds him in the room, poses him, adds the "Talk to Los" spot and a still body, takes it all out on leaving.
- Club: decks moved from 1.0 to 0.68 either side of the mixer, two black platters; DJ Sloth stands to one side while Los is there. Los steps aside when the player is let on the decks and comes back when the player walks more than 2.4 m from the booth spot.
- Shop: the south side of the second island's bins; flicks sleeves, lifts one every nine seconds.
- He is never put down or taken away in view. If his body is not in yet on the first (black) moment, he comes only once unseen, which in a small room can mean not until the next visit; it is asked for within 60 m of the door.
- `holdRight` became `holdHand(m, side, at, way)` (either hand; falls back to the forearm's end).

## Checked
- tsc clean. `tests/unit/game/npc/friends-inside.test.ts` (8): hours, one place at a time, unseen only, talk, booth handover, hands above the decks, twenty visits leave nothing.
- game/npc, interiors, waxshop, shop-door and entities folders pass (shoot.test failed twice while FRIENDS3 was mid-edit, passes now).
- `scripts/dev/cameo-check.mjs`: exit 0.
- Running game: `scripts/dev/friends-inside-shoot.mjs` (new and `&rocket=0`), no page errors. Hands at y 1.40 to 1.41 over decks at 1.357. Room frames: club 63 to 95 draws, about 76k triangles; shop about 30 draws, 47k.
- Pictures: `docs/swarm/teams/sheets/friends-decks-1.jpg`, `-2.jpg`, `friends-crates.jpg`.

## Not verified
- Sound, the F key pressed by hand, the DJ screen opened over the step aside, a real phone, medium or high.
