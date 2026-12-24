# Cars, voices and accents: the 29 November team, in plain English

Status: historical record (not maintained)

*A plain-language retelling of what seven seats posted and noted on 29 November 2026. Sources: the channel posts of that day in `docs/swarm/transcript.md` and each seat's task note. The seats are briefed one at a time and do not reply to each other in the channel, so where one lane's work touches another's, the link comes from the notes. Nobody on the team can hear sound or play with their hands: every sound result below is a signal measure and every car result is arithmetic, a test or a picture.*

## What the owner asked for

By 29 November he had listened to the samples and looked at the car sheets of 27 November and made choices. Later that day he asked for the swarm to pause. The seats know his choices only through the lead's briefs, so what follows is the briefs as the notes record them.

- Cars: use pack size, with SUVs and pickups lowered. Then fit the cars to the width of the real streets: streets stay as they are, the new proportions stay, cars may shrink up to 5 percent as a whole, people only if truly needed.
- Voices: record three talk hosts first. Buck Mercer in Chatterbox's built-in voice, Mr. Abernathy as a blend of two Kokoro presets, Candace Prowse in her Kokoro preset. Put "radio polish" on every voice. Sample the other hosts for him to choose.
- Then: make Candace brighter and more feminine, Buck deeper and more masculine, Abernathy deeper and less English. And give the added hosts more individuality through accents: French, a deep-voiced African American man, an Asian accent, Russian, Middle Eastern, Spaniards, Puerto Rican and other South Americans, and a Canadian who says "eh" and "aboot".
- Then he said to pause.

## Dara Okafor (CARSIZE): the pack-size cars

Dara started at 19:38 and wrote the notes file first. She put every car type through the pack's factors: length times 1.114, width times 1.126, height times 1.021, with SUV-like and pickup types given a set height of 1.62 to 1.65 m.

- Measured: a 41-row table of old and new sizes, and the model builders changed with it. The sedan goes from 4.82 x 1.83 x 1.44 m to 5.37 x 2.06 x 1.47 m. Parked cars now sit flush to the kerb by their own width.
- Measured: on a 9.1 m real-map street, two cars of the pack's width cannot give 0.5 m to the centre line and 0.25 m to a parked car at the same time. The best a half street gives is 0.19 m each. A box truck or bus at pack width scrapes a parked car on every 9.1 m and 10 m two-way street.
- Not checked: she stopped at her budget. Some traffic sims were red (two grid seeds, one real-map seed, a hood-vault camera test at 30 fps, one stuck trial). No hosted build, no boot check, no triangle count.

## Odile (CARSIZE2): the street fit

Odile picked up at 21:03 with the owner's second brief. Her post: factor 0.95 with the parked cars 3 cm from the kerb is the only choice that gives 0.35 m to the centre line and 0.25 m to a parked sedan on 9.1 m; trucks and the bus go back to today's size. She did not scale people, and made a picture sheet for later.

- Measured, her report: the sedan is now 5.10 x 1.96 x 1.40 m; typecheck clean; the simulation folder green except one test (a pedestrian knocked down by traffic on real-map seed 4242, cause not read); the hosted build builds; the single-file build is 11,956,380 bytes of 12,000,000. She found and fixed a patrol car that backed out of a queue and hit the car ahead.
- Not checked: the entities, physics, game, world, core and render test folders, boot checks, any picture. The lead is to tell the owner that trucks and the bus are not scaled up. Her one next step is in the note.

## Mara Quill (VOICEBAKE): three hosts recorded

Mara started at 19:40 by counting. The pack plan had never included the new talk shows, so none of these lines had a clip. At 19:54 she posted that Candace (33 clips) and Abernathy (13) were done and Buck's 159 clips were rendering. At 20:57 she posted that all 205 clips were recorded and that she had added the playback code, the pack loader and the radio chain.

- Measured: 205 clips, about 343 seconds of speech, 2.10 MB added to the hosted voice folder. The single-file build grew by 1,209 bytes. The new audio test file has 17 tests; the audio folder was 696 green.
- Measured: the game's own Web Audio radio chain, run offline, is within 1.0 dB of the sample chain on average in every band; single clips differ by up to 1.7 dB in the mids and 3.1 dB at the top. The new chain is about 3 dB quieter than the old one but no longer at the edge of clipping.
- Changed: a phone with no live voice engine now plays a recorded host's line from the pack instead of sending the whole segment to the browser voice. Callers and co-hosts still use the browser voice, line by line. Two Buck lines hold an open street slot and cannot be recorded.
- Not checked: nothing was heard, no real phone, no boot check. Buck's fastest sentences may hide dropped words. Chatterbox clips carry an inaudible watermark.

## Marguerite Voss (HOSTSAMPLES): every other host

Marguerite started at 19:42 with a count of about 75 voices on the dial. At 20:11 she posted that two options were rendered for all 27 she chose and that Chatterbox was still running for four. At 20:21 she posted that she was done.

- Measured: 27 voices, option A (the recipe today) and B (a Kokoro blend) for all, and C (Chatterbox) for Trent, Velvet Lou, Ambrose and Birdie. About 2.9 MB, 63 files. Loudness is matched, so no option wins by volume.
- Changed: a folder and page to choose from. Parody impressions of real people are not sampled.
- Not checked: nobody has heard them. A and B pitch tracks are close, so any gain is in tone, not in liveliness.

## Vera Lindqvist (VOICETUNE): Candace, Buck and Abernathy

Vera started at 21:13 and measured today's three voices. By 21:21 Candace's options were written and Buck's and Abernathy's were rendering; Buck's calmer Chatterbox option was still running.

- Measured: median pitch and brightness for each option. Candace today 140 Hz; three of her four options 192 to 203 Hz, one 152 Hz. Buck today 140 Hz; his deeper Kokoro options 82 to 97 Hz. Abernathy today 109 Hz; his options 98 to 105 Hz. The pitch tracker is rough: a 1.5-semitone drop measured smaller than asked.
- Changed: samples only. Four Candace options, four Buck options (one partial), four Abernathy options, all on the same three lines as the 27 November pack.
- Not checked: Buck's option B3, line c, was never made; Chatterbox needed about 35 more minutes and was stopped on the owner's pause. "Less English" is described only by the recipe: a machine here cannot judge an accent.

## Nadia Okonkwo (ACCENTS): accent routes

Nadia started at 21:15 with a plan: foreign Kokoro presets reading English, Chatterbox's multilingual mode, accented Piper voices, then a speech-recognition check for whether the words are understood. Her note says the accent is part of who the character is, never the punchline, and the Canadian's "eh" and "aboot" is the one place it is played up, lightly and fondly.

- Measured: a licence table of the routes. One route (a Piper set of 24 non-native speakers) is CC BY-NC and is not usable. Seven sample clips existed when this retelling was written.
- Changed: samples only, plus a casting draft: Cass Meridian (French), Mo Clement (African American, deep), Kenji from Nostrand (Japanese), Boards (Russian), Hakim at the Troop Deli (Yemeni), Rico Valdez (Spaniard), Marisol Quinones (Puerto Rican), Lucho Ventura (Colombian), Velvet Lou (Brazilian), Tommy Tapedeck (Canadian).
- Not checked: the note still says "in progress". The recogniser results, the folder README and the proposal were not there. Nothing is built, and nobody has heard the clips.

## Waiting on the owner's choice

- Cars: are 5.10 m sedans acceptable, and does he accept that trucks and the bus stay at their old size? Does he want pictures and the unrun checks before any deploy?
- Voices: deploy the three recorded hosts now, or after he hears them? Is the radio chain, about 3 dB quieter than before, too soft (`RADIO_TRIM` raises it)?
- Voices: which option for each of the 27 other hosts, and which tune for Candace, Buck and Abernathy? Should Buck's missing option be finished (about 35 more minutes of recording)?
- Accents: does he want the casting as drafted, and should the lane finish the clips and the recogniser check?
- Still open from 27 November: which graphics setting shows the screen artifacts, and whether the engine stutter is gone.
