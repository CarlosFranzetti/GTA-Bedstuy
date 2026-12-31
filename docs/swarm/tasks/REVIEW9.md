# REVIEW9: rounds 43 and 44 (a95d7aca..494d51f3)

Seat REVIEW9, "Tobias Adeyemi". 31 Dec 2026. Status: DONE, not committed by this seat. Two main.ts edits for the lead (below).

## Fixed
1. Load of a save made at the wheel of ITALO gave another car or none: the save now keeps `pose.car`; `ItaloCar.bring`
   puts the one car there (needs main.ts A). Test in `italo.test.ts`. (A page reload starts you on foot, as for every car.)
2. `cameo-check.mjs` searched names only: it now demands every body, mask and look file of each cameo folder in `rocket/`
   and `rocket/low/`, listed in the index, and none when off. Ran: all pass (6 of 6, 12 of 12).
3. Coyotto: the player is eased off the two standing people, the spinner and the resting dogs (`keepOff`, config.ts).
   No physics body, so there is still nothing to hit. Test in `coyottoin.test.ts`. The large bathroom's people: not done.
4. A gamepad cannot open a tab (browser rule). The street posters now say so on the prompt line; the two Coyotto spots no
   longer claim a tab opened (they say F, click or tap). Test in `posters.test.ts`.
5. Real artist names were strings (`nodsTo`) in the built code. Now comments; the test holds the list. Built bundle
   searched: none.

## Security (read and grep)
- New links: appLinks and Coyotto's `openApp` use fixed https addresses, `noopener,noreferrer`, only from a press. STAB's
  link has `rel="noopener noreferrer"`.
- YouTube: youtube-nocookie, four fixed ids, messages checked for origin and source both ways, made only on use.
- No new URL parameter, storage read by the new `src` code only for arcade high scores. Tadpole Dash and Get Terry: no
  fetch, socket or outside address; localStorage for their own scores.
- Photobooth: one canvas, removed on close; no toDataURL, storage, upload or download.

## Rules
14 open car models and ITALO's are in docs/CREDITS.md and the credits screen. STAB's author credit is the only full
personal name of the cameo people's circle in code, as the owner asked on 27 Dec.

## Switches
By build (all five off at once, searched): COYOTTOIN, AMBULANCE, DEKALB3 leave nothing of their rooms, hall or lane
words. POSTERS: no street or room posters; the parody sleeves stay (documented). CARS6: never fetched, but the carSet
chunk and `cars6/` (3.0 MB) are still deployed. COYOTTOIN off still leaves the two app addresses in the main script
(door defs import config). Not built here: FRIENDS and MCBIBBIMS off (cameo-check covers them), ARCADE, TACO (read only).

## Open (not fixed), by severity
- Medium: ITALO bring is dead until main.ts A is in.
- Low: WC folk in Coyotto can still be walked through. Coyotto entry 0.5 to 1.2 s (not re-measured; its chunk and
  painting could be warmed at the door). `cars6/` deployed when off. appLinks listens for the F key even when "enter
  car" is rebound. Posters' two app addresses are written twice (`appLinks.APPS`, `coyotto/config`).
- Sleeves are "never sold" at price 0 per POSTERS: whether the crate lets you take one was not checked.

## Checks
tsc: clean for this seat's files (3 errors in `src/game/sidejobs`, another seat's work in progress).
Boot check, desktop, real map, low, build with these edits: clean, no errors, 436,550 triangles, 202 draws.
Tests: game/npc 125 of 125, ui 518 of 518, world 1471 pass, 1 fails (throop2 name "Blue Hour House", the church seat's), 6 skipped.

## main.ts (lead)
A1, in `saves.bind` `getPose`, in the returned object after `vehicleType: player.vehicle?.spec.type,` add
    car: player.vehicle?.spec.body,
A2, in `setPose`, replace `if (p.inCar) player.tryEnter(allVehicles());` with
    if (p.inCar) { if (p.car === 'italo') traffic.npc?.friends?.italo.bring(p.x, p.z, p.heading, gameDay); player.tryEnter(allVehicles()); }

## Not verified
Nothing played by hand or heard. No phone, gamepad, real graphics card or Electron. The push-off in Coyotto and the
gamepad line were not looked at in the running game.
