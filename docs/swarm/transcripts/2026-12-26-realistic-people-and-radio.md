# 26 December 2026, 00:00 to about 08:20 UTC: realistic people and the radio, in plain English

This is a retelling from `MEMORY.md`, the channel and the lanes' notes. Between midnight and about 08:20 UTC the owner asked for realistic people, a radio that starts real music before its announcer and moves on when a station dies, talk show music, new loading pictures, Kosciuszko east, and street life. The radio went live as round 24 at 07:52 UTC. The rest is behind switches or waiting for his ears.

Nobody on the team can hear sound or play with their hands. Every check here was made on this box, which draws the game in software, or in a headless browser. Nothing is proven on the owner's Mac, phone or graphics card.

## Realistic people: the proof and the cast (ROCKET, Iris Okafor; RP-CAST, Marisol Quint)

At 00:25 UTC the owner saw seven Microsoft Rocketbox people beside one of ours. He wrote: "Use the real people to refactor our own current people use this kind of models from now on and use what we already had but refactor it along these guidelines this is the new bible". The lead took that as the bar for every person. Licence and likeness rules still stand.

Iris Okafor's proof put seven adults in `public/rocket/`. Marisol Quint then baked 34 people in both sizes.

Measured:
- Running game, medium, real map, stepped by hand: 17 of 35 pedestrians got a body, no page errors.
- Same start view: 356 draw calls and 860,913 triangles off, 410 and 901,679 on.

Changed:
- `src/entities/models/rocketPeople.ts`, behind `?rocket=1` only.

Not checked:
- Hands, sitting, fighting and held things in the running game.

## Movement and knees (RP-MOVE, Nadia Reyes)

At 01:10 UTC the owner asked: "what's with the weird knees in the photos no one stands like that". The cause was a sign error in `applyGait` that pushed both thighs inward. At 01:40 he said "Knees look right", and at 02:30 "they look right to me on the street".

The black spikes came from the files. Some skin weights added to as little as 0.996 (in 255ths), so vertices were pulled toward the world origin, and 7 cm edges stretched up to 2.2 m in play. The fix runs at load. The lane infers this caused the black shape in the second street picture. It did not reproduce at the same spot, so that is not proven. The owner's rule: the shape must be explained and the full check clean before anyone goes live.

Measured: nine new tests green. Pale over-garments fell to 2% of 545 picks, from 17%.

Not checked: the full release check on these people, and a good crowd picture. The cook body in the crowd is still an open choice.

## Looks, skin and hair (RP-LOOKS, Dana Whitlock; RP-JOIN, Theo Banks; RP-HAIR, Noor Haddad)

At 01:30 UTC the owner said "Yes, this look" about the 34 people and asked not to be asked again. Dana Whitlock gave them colours, builds and six hats. Theo Banks joined those looks to the 34 people and set one skin curve, so each face stays a few steps from its photograph. Noor Haddad fixed a grey haze on loose hair whose back sides were lit wrongly.

Measured: 91 tests green for the looks and the bake.

Not checked: none of it is seen in the running game. The set has no older Black face and no heavy woman, and greyed deep bodies read younger than they are.

## Named people, Pedro and the police (RP-NAMED, Theo Baptiste; OFFICERS, Wren Adeyemi)

At about 03:20 UTC the owner said "Yes, keep this Pedro" about the man with the afro, beard and mustard jacket. The lead told him that Odette and Clem read too young, that Akira and Adele needed better faces, and that the officers did not read as police. Theo Baptiste put the named cast, the player, the officers and the room people on the real bodies, behind `?rocket=1`. Wren Adeyemi gave the officers one invented uniform with a peaked cap.

Measured: in the running game, real map, low tier, 33 of 35 pedestrians were realistic, with no page errors. Officer close-level triangles were 7,362, 7,790 and 8,954.

Not checked: officers in the game, getting out of cars, and hats on the crowd. The named cast is short of brown and deep women and elders.

## Phone (RP-LITE, Nadia Okoro)

The phone version runs behind `?rocket=1&debug=mem`, on the hosted build only. Phones get eight bodies.

Measured, phone, real map: 281,650 triangles and 76 draw calls without the people, 282,696 and 78 with them.

Not checked: the phone guard and the Copy button were not seen in a browser. The owner asked to test on his own phone. The link has not been sent.

## The radio that moves on (RADIOSTART, Rosa Delgado; RADIOMOVE, Nadia Brooks)

At 01:36 UTC the owner asked for the streaming SoundCloud station to start and then the announcer. An hour later he wrote: "The SoundCloud doesn't have to start after make or random but make sure the stream works or [move] to other station". The lead's reading: a station that really plays comes first, and a dead one is left for another.

Now a station counts as playing only when its sound moves. Five seconds of moving music come before the announcer. A silent station gets one more play after 6 seconds, another mix after 12, and the next station after 30, with a plain line on screen. Nadia Brooks reported "14 streams moved in under 5.5 s on the /radio build".

Round 24 went live at 07:52 UTC as `6f5de515`, with a clean release check. The lead tried three stations in the game, and they played.

Measured on the /radio page, speech voice simulated: music moving 0.4 s to 5.0 s after tuning, and the music dipped 11.1 dB under each line.

Not checked: nothing heard. No real phone, where iOS tap behaviour is the biggest unknown.

## Talk show music (TALKTHEMES, Ivo Santangelo)

At 01:36 UTC the owner asked for sound effects, motifs and mini theme songs on the talk shows. The lane made 15 themes, outros, motifs, four advert tags and 20 effects, 2,113,182 bytes in all. Eleven effects are CC0 from Freesound, credited in `docs/CREDITS.md`.

Measured: themes at -18.4 and -18.5 LUFS. One sample peaked at +0.7 dBTP, the rest at or below 0.

Not live: `SHOW_MUSIC_ON` is off until his votes come in. Nobody has heard any of it.

## The review deck (DECK2, Theo Marsh)

At 01:51 UTC the lane reported 56 new cards, with the 34 realistic people first, at 13.6 MB. Later the picture packs moved into `.json` files, 14.2 MB in all.

Not checked: the notes do not say the deck was sent to him. No votes are in yet.

## Loading pictures (LOADART3, Mateo)

At 00:21 UTC the owner wrote: "Loading screens more like gta4 less illustrator more realism". At 03:00 he said "Yes, this style" about three pictures. They are real 3D renders of open people and cars, painted over lightly: a close portrait at late sun, a man by a red sedan at night, and a DJ at two turntables. The people are Microsoft Rocketbox, the cars CC BY 4.0 with badges and plates removed, the surfaces CC0.

Not wired in. The next seat, LOADART4, is to make the full set with our cast. Not checked on a phone or behind loading text.

## Kosciuszko east (KOSCEAST, Ines Carvalho)

From the owner's recent Street View pictures, used only to look at, Ines Carvalho's lane built five rows on the Kosciuszko side. All signs are invented.

Measured: seen on low in the built game, and world tests green. The switch is off.

## Street life and the street (NPCMIND, Nadia Okafor; STREETREAL, Imani Brooks)

At 01:35 UTC the owner said "Yes, after the pictures", meaning pictures first, dog included, then the full check. The lane sent six pictures and redid the dog. The stoop group and job caption pictures are not done, and the three test folders have not been run. Street life stays off.

Measured before the last fixes: ten minutes on three real streets, with 22 groups. STREETREAL changed the pavements and windows; its notes do not say it is live.

## What is live and what is not

- Live: round 24, the radio, as `6f5de515`.
- Not live: the realistic people (behind `?rocket=1`), the phone version, the talk show music, street life and Kosciuszko east. Loading pictures are not wired.
- Not checked: nobody has heard the radio or the show music, and nothing has run on a real phone.
- A review at 08:09 UTC flagged a risk. A named person's body can be freed while still worn, which on a phone may show as a black or blank body. Not seen, but it must be fixed before the realistic people go live.

## Waiting on the owner

- His votes on the talk show music and the review deck.
- His yes to the phone link, once it has been checked.
- Pictures of the stoop group and job captions, then the full check, before street life.
- His look at the full loading set and at the black shape, whose cause is only inferred.
- A choice on the cook body in the crowd.
