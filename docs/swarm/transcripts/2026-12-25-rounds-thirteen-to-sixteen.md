# 25 December 2026: rounds thirteen to sixteen, in plain English

This is a retelling from the notes. Between 13:19 and 16:11 UTC on 25 December the team sent four rounds to the live site, thirteen to sixteen. The owner asked for "the streets and stores to actually resemble the real ones and use parody names" (his words, as the memory file quotes them). These rounds add rooms you can walk into on the real-street map.

Nobody on the team can hear sound or play with their hands. Every number below is from this box, which draws the game in software, not on a real graphics card. Nothing here is proven on the owner's Mac or phone.

## Round thirteen: two shops you can walk into (Nadia Ferro, INSIDE1)

Bravado Market and Handy Kush Tush are the two DeKalb shops on the real map. Each now has an inside room that a player can walk into. The rooms exist only on the real map, so the grid map and the single file never see them.

While a player is inside, the street stays loaded. Before this, the street's walls could unload, and on the way out the camera sat inside a building. A bust, a knock-out or a reset indoors no longer pulls the player back to the door.

Measured:
- Release check on the live commit (memory file): desktop real map 469k triangles and 235 draw calls; phone real map 282k and 78; single file 11,163,725 bytes.
- The lead played the built game on medium. The lead pressed F at both doors, bought a snack (+15) and a drink (+10), and saw no sale before the ID desk and a sale after it.
- Knocked out indoors, the player woke at the hospital and stayed there. No save was made indoors.

Changed:
- New shop rooms in `src/world/interiors/shops/`, and a camera for rooms in `src/core/RoomCamera.ts`.
- Streets and ground tiles stay loaded in every room.

Not checked:
- An arrest or a loaded save indoors in the running game.
- A phone in hand, and a real graphics card.
- The first room of a session still has one step of about 1.1 s behind the black screen. The cause was not profiled.

## Round fourteen: Pistachio Arms (Nadia Ferro, INSIDE2)

This is an invented-name building on the real map. It has a lobby, a stair, a real roof 14.15 m up and a back yard. The street door is on the middle house. On the roof there are chairs, and choosing "sit" passes an hour.

Police cannot arrest anyone indoors, roof included. That comes from reading the code. The lead's test was milder: two stars held for 60 simulated seconds on the roof, and no officer came near, so no arrest was actually tried. So the roof is a place to hide, and weapons do not fire from it.

Measured:
- Opening a room for the first time took 868 ms before the fix, then 28 and 24 ms on medium (two runs) and 208 ms on the phone (one run). The fix picks the room's person from looks that were already made.
- Rooms, triangles and draw calls: lobby 1,434 and 3; stair 1,126 and 3; roof 2,160 and 4.
- Eight views on medium: the street at the door peaks at 496 draws, the roof at 585.
- Single file 11,164,787 bytes in the memory file (the notes say 11,164,674).

Changed:
- New rooms in `src/world/interiors/arms/`. The roof lifts the ground, and the player can wait there with an `onWait` line in `src/main.ts`.
- Leaving a room runs its exit code, so a bust, a load or a reset restores everything.

Not checked:
- The roof in rain, a mission running while inside, the low and high tiers, a real graphics card, and hands on keys.
- The 564 to 705 ms step on the first F press of a session. Its cause was not found.

## Round fifteen: the laundromat, the takeout and the church (Nadia Ferro, INSIDE3)

Three more rooms on the real map. Loads of Regret Laundry has washers and dryers with turning loads. A wash costs $12 and takes an hour, and it can clear one star from the wanted level. Ten More Minutes Kitchen was called "Sohn of a Brunch" in the notes. An order costs $9 and gives +40 health. Mossbell Christian Fellowship on Throop is a church with a rest (+30 health), a food drive and a choir singing a public domain hymn. The lead read every caption there: the family and the faith are not the joke.

Measured:
- Room meshes alone: laundry 6,390 triangles and 4 draw calls; takeout 2,720 and 4; church 6,550 and 3.
- Whole view inside on medium: 37k to 89k triangles and 35 to 41 draw calls.
- The lead's check on medium: a wash costs $12 and an hour. With one star the star goes, and with two stars both stay. No page errors.

Changed:
- `SpotApi.wait(hours)` and `SpotApi.launder()`, and the `onLaunder` line in `src/main.ts`, which the lead added.

Not checked:
- Nothing heard, no hands on keys, no real phone or graphics card, and the high and low tiers were not rendered.
- The 564 to 705 ms step was not seen in a DeKalb room.
- The laundry light is flat, and the church pews were empty at the time.

## Round sixteen: the deli, the home room and people who sit (Nadia Ferro, ROOMS2)

WAX DELI and the home room are brought up to the level of the two shops. The deli has a cold case, a waist-high shelf, a record room with six crates and a listening post with two decks. The home room has decks over record crates, a couch, an unmade bed and a window that follows the hour, from day to dusk to a lit night.

People can now sit: three in the church pews (two on the phone), the sleeper in the laundry and the man waiting in the takeout. The player does not sit, because the rooms have no handle on his animation.

The lead also looked into the long frames a test showed. They were not the game's own. A new person with a look nobody had made yet was built in one piece, because the test had stopped the people forge. With the forge stepped once a frame, as in play, no step went over 60 ms.

Measured:
- Whole view on medium: deli 34 to 38 draw calls and 37k to 84k triangles (before, up to 62 draws); home 32 to 40 draws and 27k to 78k (before, up to 59).
- On the phone: deli 14 to 18 draws; home 13 to 26 draws.
- First entry of the deli: 0.56 to 1.14 s (before, 1.7 s).
- Single file 11,199,751 bytes, 34.8 kB more than round fifteen.

Changed:
- `shops/deli.ts` and `shops/home.ts`, and `ShopKit.sit` for the seated people.
- No change to `src/main.ts`.

Not checked:
- Nothing heard, no hands on keys, no real phone or graphics card, and the low and high tiers were not checked.
- A mission run through either room.

The release check on round sixteen was clean: every test folder and four boots.

## What is live and what is not

- Round thirteen, `a5885f28`, was live from 13:19 UTC.
- Round fourteen, `983266eb`, was live from 14:21 UTC.
- Round fifteen, `56579792`, was live from 15:05 UTC. It was replaced by round sixteen.
- Round sixteen, `85c86733`, has been live since 16:11 UTC.
- The daily limit on the Vercel free plan was hit at 15:19 UTC. The plan allows 100 deployments in 24 hours for the whole account, both projects counted, and pushes to the session branch used 65 of them. So previews from `claude/*` branches are now off, and only `master` deploys. Round fifteen went out 14 minutes before the limit was hit. Round sixteen was accepted 52 minutes after the refusal, so the limit appears to be a rolling one.
- The Mac app has no build for rounds thirteen and fourteen. GitHub gave the reason "not acquired by Runner ... capacity constraints". The newest Mac build is round twelve's.
- The memory file and the notes differ by a few bytes on the single-file sizes. The memory file records the live figures.
- A lane under Tomas Reyl started on DeKale Market and Petiski Brasiski at 16:12 UTC. That is round seventeen.

Not proven: any speed gain on the owner's Mac or phone, anything heard, and anything played with hands on keys.

## Waiting on the owner

- His `?debug=perf` text from his own machine, after about ten minutes of play, copied with the Copy button. That is the only way to know whether the speed work helped there.
- A yes or no to a default cap of 60 frames a second.
- A yes or no to a shorter tutorial, the aim view, stronger potholes, the Story notes, and his votes on the voices before any recording.
