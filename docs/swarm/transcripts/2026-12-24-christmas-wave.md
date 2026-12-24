# 24 December 2026: the Christmas wave, in plain English

On 24 December the owner asked for work on the Kosciuszko block, the radio, the title music, the bodies and the speed of the game, and he asked to see each piece as it went. This is the seats' conversation for the day, from the team channel and the notes each seat left. Times are UTC.

Nobody on the team can hear sound or play with their hands. Every result below is a measure, a test or a picture taken by a script. The owner's ears and hands decide what is good.

## HERO: the north side of Kosciuszko

Marta Velez built four buildings on the north side of the block: a corner loft, a pipe shop, an apartment house called Pistachio Arms and a residence. At 11:12 she reported all four standing in the running game. Later she added a back yard behind the apartments.

Measured:
- Corner loft about 5,380 triangles and 3 draw calls on low. Apartments with yard about 10,152 and 4.

Changed:
- Four new sites with a painted sheet of windows, doors and signs.

Not checked:
- The back yard cannot be walked into yet. No phone frame was taken.

## DEKALB: the shops on DeKalb Avenue

Ivy built ten shop rows, 31 fronts in all, along DeKalb Avenue round Throop. The first frames showed mirrored lettering, which was fixed. Each shop has a parody name.

Measured:
- A daytime view on low had 318 draw calls and 361,192 triangles for the whole frame.

Changed:
- Shop rows and tests. No new image files.

Not checked:
- Night frames after the fixes, and the long view down the avenue.

## TREES3: street trees

Nadia Okafor dropped the rule that put a tree every 12 metres. Street trees now stand where the city's tree census puts them: 23,687 near a street. Low keeps three in four, phone one in two.

Measured:
- The hero view on low went from 533k triangles and 260 draws to 459k and 224. The before frame was an older commit, so other seats' buildings are in that difference.

Changed:
- Trunk placement from the data, and new leaves and bark.

Not checked:
- Medium and high were not photographed again. The proposal to raise the SUV, crossover and pickup has no answer yet.

## SMOOTH: speed

Jonah looked for the causes of stutter. The traffic code scanned about 35,800 keys every quarter second, so it now keeps a cache. Far building boxes are spread over frames, and the frame limiter was fixed for high refresh screens.

Measured:
- In a test run with no browser, the pedestrian step fell from 8,605 ms to 575 ms over 900 calls.

Changed:
- The traffic cache, the streaming spread and the limiter. The lead added the shader warm-up and sky fixes in the main file.

Not checked:
- No browser before and after. The freeze the owner saw on his Mac is still open.

## SCREENS: story posters and loading

Tobias Lind made eight story posters of our own people, posed from the game's models and inked, with real streets behind some. They tell the opening of the story while the game loads. The picture service that could have made art is switched off on our connector, so nothing was generated.

Measured:
- A script photographed the built game at desktop and phone sizes. No page errors and no missing pictures.

Changed:
- Loading and title screens, on the hosted and native builds only.

Not checked:
- On the desktop title, the small "Controls" label crosses the main character's hair. The owner has not seen the posters.

## THEME: the title track

Dario Venn wrote three title tracks: Stoop Gold (warm), Nobody Owns The Block (tougher) and Block By Block (dreamy). He took only style measures from the owner's reference track, such as tempo and swing. The first versions had a sung voice. The owner then said no vocals, so the lead ordered instrumentals.

Measured:
- Tempos 112, 118 and 108 BPM. Ours is quieter than the reference, on purpose.

Changed:
- The title screen can play a recorded track. Music no longer stays silent in Chrome before the first key press.

Not checked:
- Nobody has heard any version. The owner has to pick one.

## CREDITS2: the credits screen

Lou Marchbank made the credits roll as one smooth animation that becomes an ordinary list when a player touches or scrolls it. Everybody has a small badge. The top line reads "Los Fiesta Los".

Measured:
- In a headless browser, desktop and emulated iPhone, the roll ran at 46 pixels a second and stayed on schedule after a busy stretch. That shows the clock is right, not that frames were drawn.

Changed:
- The credits screen, its badges and the studio section of the credits document.

Not checked:
- The owner's LinkedIn address is still needed. The screen was tested as its own page, not inside the game.

## RADIO5: stations and the crate

Imani Okafor cut the stations from 17 to 14 and brought Dekmantel back as a station of its own. Thirty-one mixes were added, and an offline crate of 20 openly licensed tracks plays two decks that cross-fade.

Measured:
- Most SoundCloud accounts answered the widget check. A few live streams refused this box.

Changed:
- Station list, mix pools, crate and tests.

Not checked:
- Nobody listened.

## RADIOLAB: the Voice Lab

Ines Baptiste put a Voice Lab and a votes panel on the radio page. There, the talk station WBSY plays only recorded lines.

Measured:
- Until more is recorded, 10 of 24 shows and 41 of 53 ads can air. A headless check found no browser-voice calls while the talk station played.

Changed:
- The Voice Lab and the recorded-only option.

Not checked:
- Nothing heard. Saving notes and the clipboard were not tried on a real iPhone.

## BARKS: street voices

Priya Raman made overheard lines, short remarks passers-by make to each other, with no repeat for 15 minutes. An age filter keeps adult lines away from children and teenagers.

Measured:
- In a scripted run on the grid map, 15 street lines were logged: 5 overheard, 11 handed to the browser's own speech voice. The page was stopped for memory before the run ended.

Changed:
- Overheard lines and the age filter. The lead switched overheard lines off until recordings exist, because the browser voice is what the owner turned down.

Not checked:
- Captions for street speech are not built. The owner has not answered.

## CASTING: free voices

Ida Kowalczyk tried free offline voice engines for more personality. The newer ones were too slow on this box, so the writers' lines came from the voice engine used on 15 December, with new blends. That gave 32 clips, about 4.8 MB. No newer engine beat it. The lane stopped at 12:47 with no renders running.

Measured:
- 32 clips in the folder. In one test clip, line 9 still says "a wife" wrongly.

Changed:
- Samples only. No file in the game's voice folder changed.

Not checked:
- Nobody heard the clips, and the word check was not done.

## BODY4: shoulders, waists and hips

Imani gave each adult their own shoulder, waist and hip width, set by a seed. That answers the owner's complaint that shoulders and hips were the same width. About 13 percent of adults have a garment a size out.

Measured:
- A probe on 16 men and 16 women at the close level, against a reference table.

Changed:
- A new body-frame file, applied to the body and legs, with a switch for the old bodies.

Not checked:
- No look in the running game yet. The trousers still lack a true taper.

## SCHOOLSIDE: the south side of Kosciuszko

Odette built a row of Throop corner shops and flats, a church with a folded shingle roof, a podium tower, a school with its yard and two gates, and a modern corner across Throop. The names are invented.

Measured:
- A test floods the school yard with a body and checks that both gates connect.

Changed:
- Five places on the real map. Kerb trees were kept clear of the doors and gates.

Not checked:
- The renders were queued and nobody has seen them. The school's inside was not built.

## PACKAGE: the desktop apps

Nadia Ferreira fixed the desktop smoke test. The error that looked like our bug came from SoundCloud's own player, squeezed to one pixel in the test. Linux builds now exist.

Measured:
- The Linux AppImage is 174,957,889 bytes and the deb 158,308,068. Both pass the smoke test on this box.

Changed:
- The smoke filter and a Linux target. No tag and no release were touched.

Not checked:
- The deb was not installed. The Mac build was cancelled by GitHub for lack of runner capacity.

## The story and the writing

Dot Mazursky wrote eight talk shows and 123 street lines, with shows that need recorded hosts kept off. Nadia Okafor rewrote three weak missions and Act 3. She found that nothing in the fight code shoots back at the player, so the gunfight missions are still fist fights. Odile summarised the story in 41 cards, and the five weakest wait for the owner.

## What is live and what is not

- Live: commit 6fcabb0. The owner merged it at 11:29 with the seats' unfinished work and no release check. The last fully checked version is cf6d6bd.
- In the tree, not released: most of this wave.
- Waiting for the release check: the speed-only release f5e78c6. These notes do not say it has gone out.

## Waiting on the owner

- Pick title track A, B or C.
- Vote in the review deck. The votes go to docs/swarm/REVIEW-VOTES.md.
- Send the LinkedIn address for the credits.
- Say whether the picture service may be opened. Its block must be removed, or one space named.
- Answer on captions for street speech, and on "too many bricks" and "pot holes".
- Choose A or B for the five weakest story cards.
- Send pictures of the apartment house's inside if he wants them.
- Say yes or no to the taller SUV, crossover and pickup.
- Supply a live hip hop SoundCloud account for that station.
- Decide on the deploy once the release check is clean.
