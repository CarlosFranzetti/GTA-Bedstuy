# 26 December 2026, about 12:15 to 24:00 UTC: rounds 29 to 33, McBibbims and the new shop signs, in plain English

This picks up where the morning retelling stops. The owner's big requests came in one message at about 21:05 UTC: a real-looking record shop, trash on the streets, people begging, an LGBTQ crowd at a bar he calls Coyotto, and Hasidic men and women dressed alike. Five releases went out, rounds 29 to 33. The last went live at 22:06 UTC with the new shop signs.

Nobody on the team can hear sound or play with their hands. All checks were in software on this box. Nobody has seen the game on the owner's Mac or on a phone.

## McBibbims (seats MCBIBBIMS2 to MCBIBBIMS5)

McBibbims is a club promoter. He goes by that name and no other, and the team uses no other name for him. He hands out flyers for an after-hours night called the Afterloft from 9 p.m. to 4 a.m., and stands at its door from 4 to 10 a.m. He cannot be hurt, and the game makes no joke about him as a person. The owner said of the second version of the model, "He looks amazing".

Four seats worked on him through the afternoon: Noor on the street life, Nadia Ferreira-Cole on his coat and hair, Imani on the posters, and Teodora Vance on the two outfits. The owner's clothing words, as MEMORY quotes them: "Yellow absolutely and at night let's go with all black except the shirt". The team read that as a light yellow coat and hat by day, all black at night, and a plaid shirt in both. The navy version does not ship. His hands have no tattoos.

The first release with him was round 32, at 20:56 UTC. MEMORY.md puts him in round 30, but the round 30 commit does not hold his files.

Measured:
- Trouser poking through the coat over one stride: 971 pixels before the fix, 1 after.
- Night colour set: 4,582 bytes, or 3,312 bytes on low.
- Play-through, hosted build, low: greeted, flyer taken, errand taken, three posters, $40, never hurt.

Changed:
- The cameo files, the night colours, and posters on the wall behind each errand spot.

Not checked:
- Software drawing only. Medium, high, phones and a real graphics card were not looked at.
- The car test reached about 35 km/h on the pavement, and nobody has seen the walk-off in a picture.

## Haze on near walls (HAZEBAND, Noor)

The pale band across close walls came from a stand-in scene built once at boot, which missed most newer buildings. The fix reads depth from the colour render itself. Round 31, 17:57 UTC.

Measured, medium:
- Wax view: 416 draws to 388, and 896k triangles to 831k.
- Throop view: 451 draws to 427, and 1,114k triangles to 1,001k.

Changed:
- The depth path in the renderer. The old stand-in half is now unused.

Not checked:
- A real graphics card, and the high setting by eye.

## Four known faults (BUGS26, Delroy Ames)

The black oval on Throop at night was the player's own hair, seen from inside the shot camera. The four fixes: the shot tools hide him, the elevated line is hidden in indoor rooms off the map, the shop mirrors read as mirrors, and the Kosciuszko dishes are flat plates. 

Measured, medium, the deli room: 140,203 triangles and 92 draws before, 99,471 and 91 after.

Changed:
- The shot tools, the interior train rule, the mirrors and the dish code.

Not checked:
- The phone and the high setting.

## Hands that hold things (HANDS2 and HANDS3, Imani and Noor)

The owner's words, as MEMORY quotes them: "playmobil or lego kind of situation, thumb vs everything else", for flyers and for guns. The hands have no finger bones. Flyers, phones and guns are held properly. This went out in round 32.

Measured:
- About 38 KB a loaded body. No new draw calls or triangles.

Changed:
- Pinch and cup hands, a gun grip, and a flyer held out toward the street.

Not checked:
- The pistol sits high in the hand. A brick sinks into the fingers.

## Surface tiles from the owner's photos (PHOTOTEX, Ines Baptiste)

The owner allowed use of his own street photos: "Yes I took them you can use them at will". Fourteen tiles came from plain surface only, with no faces, plates or names.

Measured:
- The notes give 28 files and 1.29 MB if every key is used. The review counted 30 JPEGs, 1,485,910 bytes, in the hosted build.

Changed:
- The tile loader and its tests. No building uses the tiles yet.

Not checked:
- A real graphics card and a phone.

## The review (REVIEW5, Nadia Okonkwo)

A reading-only review of rounds 28 to 31. Its main finding: New game kept old mission progress. The round 32 commit says New game now starts clean; the notes do not confirm the exact fix. It also found half the old haze code is dead.

Measured:
- Nothing. It was reading only.

Changed:
- Nothing.

Not checked:
- Nothing was run in the game.

## DeKalb round Throop (DEKALB2, DEKALB2-BUILD, DEKALB3)

The owner sent sixty-three street pictures of DeKalb round Throop. The brief from them copies no shop name, plate or person. Nadia Ferreira built a corner block, a long brick building and a pink house. They joined the main line at 21:18 UTC behind a switch that is still off. Hollis Marten's repairs are on a separate branch.

Measured, low, ten views for DEKALB2:
- Triangles: minus 2k to plus 17k. Draws: minus 3 to plus 5.
- Totals 422k to 516k triangles and 192 to 293 draws. The brief's limits of under 500k and 240 were not met.
- DEKALB3 adds minus 1 to plus 6 draws. The draw saving the brief asked for is not done.

Changed:
- The new blocks and their signs, behind the switch.

Not checked:
- The phone, the high setting, and a walk down the street in the running game.

## Shop signs (SIGNS2 and SIGNS3, Rosa Quintero and Nadia Ferreira)

The owner's words, as MEMORY quotes them: "I want the store signage to be varied and more original at least a few diff types." The record shop is now The Wax Museum. Three rival delis stand side by side on DeKalb, and two Bodega Kings face each other on Tompkins. Twelve kinds of sign are in use, with seven open fonts and awnings on about half the shops.

Measured:
- Low: draws minus 13 to plus 1, triangles within plus 3k.
- Medium, two runs: draws minus 18 to plus 11, which is about the run-to-run noise.

Changed:
- The names, sign kinds, fonts and awnings.

Not checked:
- The fonts fall back to other faces in the single file. Small print is soft at street distance.

## The record shop (WAXSHOP, Nadia Okonkwo)

The owner wrote: "The Wax Museum should have a cool sign maybe with a Vinyl and the inside should also look more realistic like a record shop". The seat read how record shops are laid out but looked at no pictures. It built a turning record sign, and a room with bins, sleeves, a counter and decks.

Measured, hosted build, low: the room is 39.8k triangles and 29 draws.

Changed:
- The front and the room, on the seat's own branch. Not on the main line.

Not checked:
- Pictures of the front on medium. The record turns on its hanger, so it is edge on for part of each turn.

## The road paint (LANES, Nadia Brooks)

The seat painted DeKalb from Tompkins to Marcus Garvey: a red bus lane, a green bike lane and a bus stop. It is behind a switch and not on the main line.

Measured:
- The paint is 1,726 triangles in one draw. The bus stop is 368 triangles in one draw.

Changed:
- The paint and the stop. No main file was touched.

Not checked:
- Whether traffic flows better. No traffic code reads the switch.

## What is live and what is not

- Live: round 29 (13:27 UTC, mirrors and clear signs), round 30 (14:28, Pedro for every new game), round 31 (17:57, no grey band), round 32 (20:56, McBibbims and hands), round 33 (22:06, new signs).
- Live but switched off or unused: the DeKalb blocks, and the photo tiles.
- Not live: the record room, the road paint, and the DeKalb repairs.
- Being built: TRASH, CROWD (begging, and the Coyotto crowd near 417 Throop) and HASIDIC, as MEMORY lists them. The lead's brief also names DEKALB4 and HASIDIC3. I found no notes for either.
- Not checked for anything: sound, the owner's Mac, and phones.

The lead reads the owner's message this way: everybody is a person first. No joke is on who anyone is, nobody is marked as a target, and the player gets no reward for hurting anyone.

## Waiting on the owner

- A choice on clothing for the realistic people. The lead recommends option A.
- Whether people may walk into Coyotto, or stand outside only.
- Which Buck and Flip voice samples he likes, and his votes on the review pages.
- The phone test, CULL's list, and the `?debug=perf` text from his M4 Mac.
