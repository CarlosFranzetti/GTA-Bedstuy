# 27 December 2026, about 17:00 to 28 December 02:10 UTC: the arcade, the two friends, the club, in plain English

This picks up after the evening of 26 December. The owner asked for an arcade where Pedro plays two of his own games, and for two new people in the game: himself as a DJ called Los Fiesta, and his friend, Berserker Berkshire, who sometimes walks the street pulling a cart. He asked for new loading screens, and for "Let's push and deploy as many changes as we can soon". After "put the two of us into the game" he asked for a side quest: "He's in it make a side quest where he has to take the cart somewhere for a photo shoot". Three releases went out, rounds 37 to 39. The last went live at 02:10 UTC.

Nobody on the team can hear sound or play with their hands. Every check ran in software on this box.

## The arcade (the lead)

The arcade is a page of its own, not in the game yet. Pedro walks up to a cabinet, pays with a quarter, and plays. Phonyix runs full screen. aasssMASTER runs widescreen and takes the keys only while someone plays it. STAB, by Berk Doan, is a cabinet with a link to his own site, credited to him alone. The owner's games are credited to "Los Fiesta". Nothing is claimed for the arcade as a whole.

What went wrong: the lead reported a hand going into the machine. The notes do not say when it was seen. The quarter code now sends the elbow back, "clear of the panel".

Measured:
- Nothing. The notes give no numbers.

Changed:
- The arcade page under `arcade/`, its cabinets and credits.

Not checked:
- A real phone, a real graphics card and sound.

## Los and Berserker on the street (Nadia, FRIENDS1)

Nadia built both friends into the street. Berserker pulls the cart on Monday, Wednesday and Saturday, 10 to 17, along east Throop. Los walks, and stands outside Coyotto late at night.

What went wrong: on a slow line, Los appeared in our old body after 30 seconds, as the lead saw at 22:30 UTC in the first two pictures. The fix: both friends now wait for their own body, and the pictures were taken again.

Measured:
- Low: 4 to 9 more draws, and 14k to 22k more triangles.
- Medium: 3 to 9 more draws, and 22k to 33k more triangles.
- The cart: 3 draws and 2,560 triangles.
- Tests: game/npc 66 passed; entities 1650 passed and 5 skipped.

Changed:
- A switch, FRIENDS_ON, which is off with `VITE_FRIENDS=0`. New files for the two bodies and the cart, and small edits to the NPC and traffic code. No line in `src/main.ts`.

Not checked:
- Sound, playing by hand, phones. The cart does not avoid other people.

## Los inside the venues (Theo, FRIENDS2)

Theo put Los indoors. At the club he is on the decks on Monday, Friday and Saturday from 22:00 to 02:00, and DJ Sloth steps aside for him. The club door needs its password, so a new game sees him there only after that mission. In The Wax Museum he is at the crates from 13 to 15. Theo posted at 23:26 UTC that Los was inside.

Measured:
- The club room: 63 to 95 draws and about 76k triangles.
- The shop: about 30 draws and 47k triangles.
- Hands at 1.40 to 1.41 metres over decks at 1.357.

Changed:
- `friendsInside.ts`, and the decks moved. Eight tests.

Not checked:
- Sound, the F key by hand, phones, medium and high.

## Golden Hour, the photo shoot (Wren, FRIENDS3)

This is the owner's side quest, about four minutes long. On a cart day between 13:00 and 17:00 the player takes the offer, fetches a spare battery from a deli door, and walks ahead while Berserker pulls the cart past bags, a barrier and a person in the way. At the plain red brick north of Coyotto the player stands on the tape cross and holds still for three seconds. A flash goes off, and the cart's screens show the picture. It pays $120. A second shoot, on another day, pays $80. If the sun sets first at 19:30 the job fails kindly: "Light's gone. We go again Thursday."

Wren played it through on low, then medium, reported at 00:16 UTC. The print first had no viewer, only a card for eight seconds; CLUB2 fixed that later.

Measured:
- Tests: 325 passed, 7 skipped.

Changed:
- `friendsShoot.ts`, `friendsPhoto.ts` and small hooks. Round 38.

Not checked:
- Sound and phones. The wall spots are hand-placed.

## Loading pictures (Ines, LOADART6)

The owner asked for the old load screens to go and three more to be made. Ines removed the flat posters and the in-engine shots, with their files and tests. Loading, title and credits now use painted pictures: Los, Berserker and McBibbims, each in three crops. The lead's commit calls them seven painted pictures in all.

Two faults. Switches leaking pictures: at 00:16 UTC Wren found the cameo check failed with the switches off, because the picture files still went into those builds. At 00:20 the lead moved them into `cameo/<folder>/painted/`, and the check passed on four builds. The cream coat: the lead's brief says McBibbims's coat came out cream. At 00:20 the lead re-rendered it with the coat and hat yellow. The lead saw it on looking at the finished picture beside the owner's word, \"Yellow absolutely\".

Measured:
- UI and render tests with all seven pictures: 906 passed. tsc clean.
- Single file: 10,927,891 bytes, against a budget of 12,000,000.

Changed:
- Posters and shots removed. `src/ui/painted.ts` draws the loading, title and credits screens.

Not checked:
- The owner has not seen them. The title covers the records and the flyer. Los's face is still. No real phone or screen.

## The club room (Imani Vale, CLUBROOM)

Imani dressed the Aftersloth basement and Los's booth: brick, pipes, turntables with turning records, a neon AFTERSLOTH sign, a mirror ball, a bar and couches. The old LED floor, lasers and strobe are gone.

On medium, the draws went down but the triangles went up: from 75 to 118 draws and 114k to 131k triangles, to 65 to 70 draws and 129k to 147k triangles.

Measured:
- Medium after: 65 to 70 draws. Low after: 58 to 63 draws and 90k to 100k triangles. Phone after: 35 to 39 draws and 42k to 50k triangles.
- Twenty visits on medium: geometries 531 to 543, textures 428 to 435, programs 150 to 158.

Changed:
- `clubDress.ts` is new. Round 38.

Not checked:
- Motion (stills only), the DJ screen, sound, the power cut in play.

## The club crowd and the print (Teo Marsh, CLUB2)

Teo put realistic people on the club floor, ten on the floor and two by the couches, on low, medium and high. Phones and the classic look keep the old bodies. A bartender now stands behind the counter, and the Golden Hour print can be seen under STATS in the pause menu.

What went wrong: the lead saw DJ Sloth sunk in the stage with his arms turned backwards, and the simple-body dancers had the same fault. The fix puts him on the stage with his hands at the decks, checked on low. On low one place stayed empty, because the stock had no spare body.

Measured:
- Medium before: 65 to 70 draws and 129k to 146k triangles. After: 57 to 62 draws and 94k to 121k triangles.
- Low before: 58 to 63 draws and 90k to 100k triangles. After: 49 to 54 draws and 62k to 77k triangles.
- Ten visits on medium: geometries 577 to 586, textures 443 to 447, programs 147 to 156.

Changed:
- The club rooms, the bar, a club people hook and the pause menu's stats row. Round 39.

Not checked:
- Sound, motion (stills only), phones.

## What is live and what is not

- Live: round 37 (22:41 UTC, 27 December): Los and Berserker on the street. Round 38 (00:46 UTC, 28 December): the Golden Hour shoot, the new loading pictures, Los indoors, the club room. Round 39 (02:10 UTC): the club crowd, the bartender, the print under STATS.
- Not in the game: the arcade, which is its own page.
- Switches: `VITE_FRIENDS=0` takes out the two friends, the shoot and their pictures. `VITE_MCBIBBIMS=0` takes out McBibbims's pictures and name.

## Waiting on the owner

- Settled since the notes were written: the friend is in (the owner: "He's in it"), and Los has neat dark hair, as he asked. The three new loading pictures were sent to the owner before they went live; he has not said anything about them yet.
- Which arcade game comes next. The notes name Tadpole Dash, phoPhoenix and Notmspacman, which leans on a famous character.
