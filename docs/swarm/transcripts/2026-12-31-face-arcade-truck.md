# 28 December 2026, 03:00 UTC to 31 December 2026, 10:30 UTC: the review, the arcade, the taco truck, Coyotto and a new face, in plain English

This picks up after round 39 went live at 02:10 UTC on 28 December. On 29 December the owner sent a message with eight photos of himself. He said "My face isn't the best likeness", and asked to "let's fix the loading screen" once the new face is signed off. Later that night he asked for "the arcade it's near coyoto", with photos of Coyotto's outside, and a taco truck he wanted called "taco for". The name came through cut off. Two releases went out in this stretch: round 40 on 28 December, and round 41 on 31 December, after its first deploy failed to build. Nobody on the team can hear sound or play with their hands. Every check ran in software on this box.

## A review after round 40 (Nadia Okafor, REVIEW7)

Nadia read every change since round 36 and ran one headless club job. She found four small faults and fixed them. Los could answer a pitch meant for Berserker Berkshire when both were in reach, so the nearer man answers now. A load or Reset could offer the photo shoot again on the same game day. A body could stay pinned for the session if the player left the club fast. She also deleted the scripts that had made the old posters.

Measured:
- Club, medium, after eight visits: 143 to 150 shader programs. Geometries 682 to 707, textures 438 to 457.
- npc tests: 84 passed. The cameo check was clean.

Changed:
- Small edits in `friends.ts`, `friendsShoot.ts` and `rocketStock.ts`.
- The old picture scripts are gone.

Not checked:
- Nothing was seen on screen. Police during the shoot was read in code only.
- Still open: the AO half of `AoProxy.ts` does nothing, and a Reset keeps the crowd's grudges until a reload.

## The arcade you walk into (Theo Lark, ARCADEIN)

The arcade is called Lost Quarter. It stands on Throop's west side, next to Dripp and Sons, with a neon sign, a window and a door. It is open from noon to 2 AM. Inside, three cabinets work and three are dead, with a change machine. PHONYIX runs full height, aasssMASTER runs widescreen, and STAB is a card that opens Berk Doan's own site only after a click. Each game runs in its own blank frame, so the keys reach the game and not the city. The wallet holds whole dollars, so a quarter is a $1 item that buys four plays.

Measured:
- The room, low: 63 to 97 draws and 42k to 55k triangles.
- The street in front, low, the whole frame: 154 to 260 draws and 325k to 390k triangles.
- A walk in, three games paid, out again: cash 120 to 119, two quarters, no page errors.

Changed:
- New files under the arcade folders. The switch is `VITE_ARCADE=0`.
- Three lines for `src/main.ts` went to the lead, who keeps that file.

Not checked:
- No phone, no real graphics card, nothing heard, no gamepad.
- The desktop app was not run, so whether STAB's link opens there is unknown.
- The cabinet cards are too small to read from the street. aasssMASTER and PHONYIX do not follow the game's volume setting.
- One channel post wrote the name as LAST QUARTER. The notes and the sign say Lost Quarter.

## The taco truck (Marisol, TACOTRUCK)

Marisol parked a mint-green step van on Throop, just past the Van Buren corner from Coyotto. It is out from 18 to 4. The cook works inside, and on some nights two or three people wait in line. Pressing F at the window costs $4 and gives back 20 health. The truck wears its own parody wrap, an invented soda called SODA TROMPO. Its name is one constant, set to "TACO FOR" for now, because his words came through cut off.

Measured:
- The truck: 2,534 triangles in four meshes, 13.7 kB in the hosted build only.
- Low, night view: 213 draws and 543,590 triangles, against 202 and 513,752 without it.
- In game: one sale took the wallet from $120 to $116. No page errors.

Changed:
- The truck, its hours and its buying are in the game's npc folder. The switch is `VITE_TACO=0`.
- The lead wired a sale to heal the player.

Not checked:
- No traffic came by that stretch in five game minutes, so the car seen passing was the player's own.
- No prompt shows at the window, and the van's lights read pale green.
- Not played by hand, not heard.

## Coyotto's front and the plumbing corner (Marisol Vega, COYOTTO2)

Coyotto has its own front, built from the owner's outside photos in words: dark brown brick, a black awning with white script, bulbs along the edge, a recessed door, a railing, a chalkboard and a bare tree. Across Throop, the corner building is now DRIPP & SONS PLUMBING SUPPLY, an invented name. The switches are `VITE_COYOTTO2=0` and `VITE_PLUMBING=0`.

Measured (draws and triangles, switch on against off, same cameras):
- Coyotto view, low, by day: 232 and 505,596 off; 245 and 506,599 on.
- Coyotto view, low, at 10 p.m.: 263 and 537,001 off; 294 and 554,088 on.
- Tests: the world folder 1402 passed and 6 skipped; the npc folder 88 passed.

Changed:
- The new front and the plumbing house, both built on the facade kit.

Not checked:
- No phone, no high tier, no real graphics card.
- The low tier is already over its budget (500k triangles, 220 draws) at these places with the switches off.
- An old street sign, "COPIES 10 CENTS", and a white paper still hang on Coyotto's long wall.

## Los Fiesta's new face (LOSFIESTA2, no lane name in the channel)

The first face was not a good likeness, so the head was reworked from his photos. The work is in `scripts/rocketbox-losfiesta.mjs`, where a new function moves where the hair grows. The baked files wait in `scripts/dev/losfiesta-next/`. The new face went to him as a picture on 31 December.

Measured: no numbers in the sources.

Changed: the script and the baked files. Nothing in the game has changed.

Not checked:
- The face is not live, and the owner has not said yes.
- The avatar sources from Microsoft's Rocketbox live only in the scratch folder, so they must be fetched again after a restart.

## The release, and the build that failed (the lead)

Round 40 went live at 03:03 UTC on 28 December, after a clean release check with four boots.

Round 41 failed on its first deploy. The commit `44c41fd8` passed the release check, then its build failed on Vercel. The cause was `.vercelignore`: it left out the `arcade/` folder, which the game now imports. The local builds were made from the whole tree, so they could not see the problem. The lead had told the owner the round was live before reading the build's state. That was wrong, and the lead corrected it. The release check now builds from the tree Vercel receives, through `scripts/dev/deploy-source.py`. The lesson: after every deploy, read the deployment's state, not only that it exists.

The fixed round went live at 10:28 UTC on 31 December as `b875c69d`, with Vercel's state READY. Its release check was clean, with a single file of 10,931,156 bytes.

## What is live and what is not

- Live: round 40 (03:03 UTC, 28 December) and round 41 (10:28 UTC, 31 December): Lost Quarter, Coyotto's outside, DRIPP & SONS and the taco truck. The arcade is not in the single file build.
- Not live: Los Fiesta's new face, and the loading picture made from it.
- Switches: `VITE_ARCADE=0`, `VITE_COYOTTO2=0`, `VITE_PLUMBING=0` and `VITE_TACO=0`.

## Waiting on the owner

- A yes or no on Los Fiesta's new face. Only after his yes will the loading picture be rendered again.
- The taco truck's full name. He sent "taco for" cut off.
- Whether the name Lost Quarter stays. Theo's notes say to ask him.
