# Task notes since 24 Nov 2026: what each is and where it stands

Status: current as of 29 Nov 2026. "Live" means deployed on the lead's checks (the fourth deploy of 27 Nov, commit `8c32323`, or the earlier 27 Nov deploys
in `MEMORY.md`); nobody here has heard or driven any of it. "Built, not live" is in the source tree but in no deployed build. Older notes are not listed.
A lane's note is its own claim.

| Note | Date | Status |
|---|---|---|
| `ASSETS-INTAKE.md` | 24 to 27 Nov | Done: 18 cars, 9 props, 11 surfaces, all CC0, in `src/assets/open/`; built, used by nothing yet. |
| `CAMERA.md` | 24 Nov (live 27 Nov) | Live: the Classic camera is the default; the body fade is not wired. |
| `LOADSCREENS.md` | 24 Nov | Not resumed. |
| `MODS.md` | 24 Nov, note added 29 Nov | Built: the player's own `.dff`, `.txd` and glTF files; the texture-dictionary fix (MODS3) and the PACKMEASURE note are inside. |
| `RADIO4.md` | 24 Nov | Done by the lane's report: DJ name mentions scheduler. |
| `STORY-CAST.md`, `STORY-MISSIONS.md`, `STORY-VENUES.md`, `WRITER.md` | 24 to 27 Nov | Built and tested, off (`PEDRO_STORY_ON`, `VENUES_ON`); need a scene UI and unseen in the game. |
| `SCENEUI.md` | 27 Nov | Built, not wired: the `main.ts` diff is not applied. |
| `RADIOPAGE.md` | 27 Nov | Live: the `/radio` page. |
| `BOOMBOX.md` | 27 Nov | Live: the boombox interface. Nothing heard. |
| `RADIOUX.md` | 27 Nov | Live: the phone-first layout (page 4,905 to 2,172 px). No real phone. |
| `TALK3.md` | 27 Nov | Live: new talk-show skits, hosts for the live stations. Nothing heard. |
| `CARCABIN.md` | 27 Nov | Live: a cabin per car type. Seen only through the glass. |
| `CARENTRY.md` | 27 Nov | Live: camera cut on the key press, 0.5 s at the door. Not driven by hand. |
| `STUCK.md` | 27 Nov | Live: stuck rescue and wedge relief. The 2,000-trial soak was not re-run under the new steering. |
| `CARFIT.md` | 27 Nov | Live: joined car-entry and stuck work, in-between steering. |
| `AMBIENT.md` | 27 Nov | Live: silent loading, longer environment loops, `?debug=audio`. Not heard. |
| `PACKMEASURE.md` | 27 Nov | Done: numbers in `docs/reference/pack-measurements.md`. Nothing from the pack is in the repository. |
| `VOICES.md` | 27 Nov | Samples only: why the talk voices sound digital, seven options. |
| `CARSCALE.md` | 27 to 29 Nov | Done: pictures and a table for the owner (`docs/swarm/teams/sheets/carscale-*.png`). |
| `CARSIZE.md` | 29 Nov | Built, not live, paused: pack-size cars; some sims red or unchecked when it stopped. |
| `CARSIZE2.md` | 29 Nov | Built, not live, paused: the 0.95 street fit; one sim test red, other test folders, boot checks and pictures not run. |
| `VOICEBAKE.md` | 29 Nov | Built, not live: 205 recorded clips for Buck Mercer, Mr. Abernathy and Candace Prowse, and the radio chain. Nothing heard. |
| `HOSTSAMPLES.md` | 29 Nov | Samples only, done: 27 voices (`docs/swarm/voice-samples/2026-11-29-other-hosts/`). |
| `VOICETUNE.md` | 29 Nov | Samples only, paused and partial: one Buck option (B3 line c) not made. |
| `ACCENTS.md` | 29 Nov | Samples only, in progress when paused: seven clips, no folder README. |

Retelling of the 27 Nov wave: `docs/swarm/transcripts/2026-11-27-car-audio-voices.md`. Of the 29 Nov wave: `docs/swarm/transcripts/2026-11-29-cars-voices-accents.md`.

## All other notes (added 26 Dec)

The date is when the note entered the repository's present history ("by 15 Dec" means that day or earlier); the text is the note's own heading. State is inside each note; what is
live or being released is in `MEMORY.md` and `docs/swarm/PRD.md`, Stage 22. Retellings: `docs/swarm/transcripts/2026-12-24-*.md` to
`2026-12-26-*.md`.

| File | When | What it is |
|---|---|---|
| `ACCENTS2.md` | by 15 Dec | lane (Dana, 29 Nov 2026) |
| `ANIM2.md` | by 15 Dec | feet that plant, blends that never pop (Mara Okafor) |
| `AUDIOFIX.md` | by 15 Dec | stuck engine, silent radio, engine level, Engine sound setting |
| `BODY-BASE.md` | by 15 Dec | bodies from the source shapes |
| `BODY-BODY.md` | by 15 Dec | 22 Nov 2026 evening |
| `BODY-CLOTHES.md` | by 15 Dec | See the note. |
| `BODY-FIT.md` | by 15 Dec | See the note. |
| `BODY-GAIT.md` | by 15 Dec | feet that stay planted through speed changes, weighted starts and stops (seat GAIT, Rowan Ashby) |
| `BODY-GAIT3.md` | by 15 Dec | do the feet slide, and the set-off ramp as visual only (seat GAIT3, Ines Marlowe, 23 Nov 2026) |
| `BODY-POSE.md` | by 15 Dec | arms that hang, a spine, standing like a person (POSE seat, Ines Varga) |
| `BODY-REVIEW.md` | by 15 Dec | the body team's eyes (REVIEW seat, Wren Calloway) |
| `BODY-SOMATO.md` | by 15 Dec | the cast as body types (Mateo, SOMATO seat, round 3, 23 Nov 2026) |
| `BODY-WARDROBE.md` | by 15 Dec | See the note. |
| `CAMFIX.md` | by 15 Dec | the camera screws up getting in and out of a car or changing views (22 Nov 2026) |
| `CARFINISH.md` | by 15 Dec | See the note. |
| `CARFIRE.md` | by 15 Dec | smoke, fire and an explosion for wrecked cars (lane CARFIRE, 15 Dec 2026) |
| `CARS3-table.md` | by 15 Dec | / type / class / 0-93% top (s) / stop 20 m/s (m) / lat g at 17 m/s / 90deg at 40 km/h exit km/h / roll deg / handbrake turn deg / spin... |
| `CARS3.md` | by 15 Dec | vehicle handling, 21 Nov |
| `CARS4.md` | by 15 Dec | new vehicle types, paint wear, the white-panel fault (Idris Valmont, 21 Nov 2026) |
| `CARS5.md` | by 15 Dec | vehicle sizes, the hovering look, real-vehicle shapes (22 Nov 2026) |
| `CARS6.md` | by 15 Dec | car body shapes after real vehicles (22 Nov 2026, lane CARS6, Odile Brandt) |
| `COMBAT2.md` | by 15 Dec | task record (hit anyone, reactions, blood, weapons) |
| `COMBAT3.md` | by 15 Dec | street fighting as play (1 Dec ask: "beating up [people] like Vice City, active") |
| `CONTROLS.md` | by 15 Dec | keys, pad and interface laid out by GTA convention (lane CONTROLS, 21 Nov 2026) |
| `D1.md` | by 15 Dec | data-schema (Stage 2) |
| `DAMAGE.md` | by 15 Dec | smooth bent-metal car damage (lane DAMAGE, 1 Dec 2026) |
| `DOORS.md` | by 15 Dec | front doors that open (Iris, 1 Dec 2026) |
| `FACES.md` | by 15 Dec | 21 Nov 2026 |
| `FACES2.md` | by 15 Dec | 22 Nov 2026 |
| `FACES3.md` | by 15 Dec | 22 Nov 2026 |
| `FACES4.md` | by 15 Dec | 22 Nov 2026 |
| `GFXCHECK.md` | by 15 Dec | screen artifacts, light and shadow faults (15 Dec 2026) |
| `GREEN3.md` | by 15 Dec | running notes |
| `IPHONE.md` | by 15 Dec | phone-tier memory and iPhone Safari issues (Ines Marlowe) |
| `LANDMARKS.md` | by 15 Dec | real places under invented names on the real map |
| `LANDMARKS2.md` | by 15 Dec | fifteen more real places, built to match open-licence photographs |
| `LANDMARKS3.md` | by 15 Dec | Bed-Stuy places on the grown map, and repairs |
| `LOOK.md` | by 15 Dec | lighting and look development (Stoop Light) |
| `MAINMAP.md` | by 15 Dec | task record (real-street map becomes the main map) |
| `MAP4.md` | by 15 Dec | task record (R4: the real map grown again) |
| `MDL.md` | by 15 Dec | models research (Stage 3) |
| `MDL2.md` | by 15 Dec | GTA-4/5-grade cars and people (models research, pass 2) |
| `MECHANICS.md` | by 15 Dec | weight, a camera that never jerks, getting in and out of cars (Dana Whitlock) |
| `MECHFIX.md` | by 15 Dec | regressions from the MECHANICS lane (Wren Calloway) |
| `MENU2.md` | by 15 Dec | one rule for every panel (lane MENU2, 22 Nov 2026) |
| `MOVE2.md` | by 15 Dec | over the hood, and more human movement (lane MOVE2) |
| `MUSIC.md` | by 15 Dec | legal sources for real recorded music (research only) |
| `NPCLIFE.md` | by 15 Dec | street people with groups, tasks, sayings and memory |
| `PEOPLE7.md` | by 15 Dec | partial result, 21 Nov 2026 |
| `PERF2.md` | by 15 Dec | bring phone and low back to budget (brief for Lena, from Greta Voss, ENGDIR) |
| `PERF3.md` | by 15 Dec | PERF3b: triangles and draws by category, phone and low (Dara Quint) |
| `PHONE2.md` | by 15 Dec | what is weak about playing on a phone, and the fixes (Tavi Okonkwo) |
| `PHYSICS.md` | by 15 Dec | lane (Rowan Hale), 18 Nov |
| `POLICE2.md` | by 15 Dec | task record (heat, arrest, busted, the jail) |
| `R1.md` | by 15 Dec | CC0 texture hunt, round 3 |
| `R2.md` | by 15 Dec | task record |
| `R2b.md` | by 15 Dec | block-face research pass 2, record |
| `R3.md` | by 15 Dec | task record (research-lighting) |
| `RADIO3.md` | by 15 Dec | seven mixes per SoundCloud station, hip hop, live pools, second talk station |
| `RADIOAIR.md` | by 15 Dec | the announcer is heard together with the station's audio |
| `RADIOCLEAN.md` | by 15 Dec | SoundCloud auto-fill, seamless tuning, blocked stations, cleaner radio screens |
| `RADIOLOOK.md` | by 15 Dec | looking at the new radio screen, the in-game run, the gaps |
| `RADIOREAL.md` | by 15 Dec | the RADIOCLEAN prototype and mock made the real thing |
| `REALBLOCKS.md` | by 15 Dec | blocks that look like their real blocks (Ines Calloway) |
| `REALBLOCKS2.md` | by 15 Dec | more real places and street feel on the real map (15 Dec 2026) |
| `REALFIX.md` | by 15 Dec | task record (making the grown real map releasable) |
| `RECORDS.md` | by 15 Dec | real music at WAX DELI (lane RECORDS) |
| `RECORDS2.md` | by 15 Dec | the dance crate at WAX DELI (lane RECORDS2) |
| `SCMIXES.md` | by 15 Dec | SoundCloud mixes per radio station |
| `SOUNDS.md` | by 15 Dec | See the note. |
| `STORES.md` | by 15 Dec | shop names, trades, signs and dressing |
| `SURFACES2.md` | by 15 Dec | one facade sheet, wall looks and ageing (Tamsin Orrell) |
| `SURFACES4.md` | by 15 Dec | road, pavement, grass, shopfront frames (lane notes, kept current) |
| `TALK2.md` | by 15 Dec | "The Group Chat 99.9" talk script |
| `TEXTURES2.md` | by 15 Dec | far buildings with facades, then more surface textures (lane notes, kept current) |
| `TRAFFIC2.md` | by 15 Dec | moving traffic follows the hour (22 Nov 2026) |
| `TREES.md` | by 15 Dec | task record (bushier trees, parks first) |
| `TUTORIAL.md` | by 15 Dec | the mini tutorial (lane TUTORIAL, 22 Nov 2026) |
| `VAULTCAM.md` | by 15 Dec | See the note. |
| `VOICEPICK.md` | by 15 Dec | the voices picked for the owner, recorded and measured (15 Dec 2026) |
| `REALBLOCKS3.md` | by 16 Dec | second batch of real places (16 Dec 2026) |
| `BARKS.md` | 24 Dec | See the note. |
| `BODY4.md` | 24 Dec | shoulders, waist and hips by person |
| `BODY5.md` | 24 Dec | trousers, waists, shoulders, neck and leg length, face colour. Seat: Noor. Status: done (partial items below). |
| `BODY6.md` | 24 Dec | fixes on top of BODY5. Seat: Iris. Status: started. |
| `BODY7.md` | 24 Dec | the back view. Seat: Marta. Status: started. |
| `BODY8.md` | 24 Dec | clothes seen from behind. Seat: Renata. Status: started 18:35 UTC. |
| `BODY9.md` | 24 Dec | 24 Dec 2026 |
| `CASTING.md` | 24 Dec | free, directable voices for more personality (24 Dec 2026, lane Ida Kowalczyk) |
| `CREDITS2.md` | 24 Dec | the credits screen (24 Dec 2026, seat Lou Marchbank) |
| `CUTSCENE.md` | 24 Dec | 24 Dec 2026 |
| `DEKALB.md` | 24 Dec | the shops of DeKalb Avenue round Throop (24 Dec 2026) |
| `FEEL.md` | 24 Dec | small feel changes (Theo Marchetti, 24 Dec 2026) |
| `FRONTS.md` | 24 Dec | 24 Dec 2026 |
| `GRIP.md` | 24 Dec | hands that close. Seat: Oskar Lind. Status: built, seen in pictures; not played by hand. |
| `HERO.md` | 24 Dec | the north side of the Kosciuszko block (24 Dec 2026, seat Marta Velez) |
| `MENUS.md` | 24 Dec | calmer menus, the title's "Controls" button |
| `NAPE.md` | 24 Dec | torn collar at the back of the player's neck. Seat: Ines. Status: started, reading code. |
| `PACKAGE.md` | 24 Dec | 24 Dec 2026 |
| `PHONEUI.md` | 24 Dec | a simpler phone |
| `PICFIX.md` | 24 Dec | 24 Dec 2026: picture glitches on medium and high, first-approach stops, listener growth |
| `RADIO5.md` | 24 Dec | fewer, better stations; DJs announced; a crate for offline |
| `RADIODECK.md` | 24 Dec | the radio as a review page (Noor Haddad, 24 Dec) |
| `RADIOLAB.md` | 24 Dec | Voice Lab, votes and notes on /radio |
| `RESEARCH.md` | 24 Dec | 24 Dec 2026 |
| `RESEARCH2.md` | 24 Dec | menus, crowd and play-feel research, 24 Dec 2026 |
| `RESEARCH3.md` | 24 Dec | 24 Dec 2026 |
| `RESEARCH4.md` | 24 Dec | 24 Dec 2026: the first ten minutes |
| `REVIEW-DEC24.md` | 24 Dec | code and security check, 24 Dec 2026 |
| `SCHOOLSIDE.md` | 24 Dec | the south side of Kosciuszko St, Throop to the school, and the Throop corners (24 Dec 2026) |
| `SCREENS.md` | 24 Dec | story posters, loading screen, title screen (24 Dec 2026, seat: Tobias Lind) |
| `SLOWDOWN.md` | 24 Dec | 24 Dec 2026: "framerate goes to crap, starts to get very very slow" |
| `SMOOTH.md` | 24 Dec | smoother play, measured causes |
| `SPEED.md` | 24 Dec | 24 Dec 2026, round 2: draws on Kosciuszko and DeKalb |
| `SPEED2.md` | 24 Dec | 24 Dec 2026: the stops (work that landed in one frame) |
| `STOPS2.md` | 24 Dec | 24 Dec 2026: the short stops left after PICFIX |
| `STOPS3.md` | 24 Dec | 24 Dec 2026: the last one-frame stops in play |
| `STORY2.md` | 24 Dec | See the note. |
| `THEME.md` | 24 Dec | a new title track (24 Dec 2026, lane Dario Venn) |
| `TREES3.md` | 24 Dec | Kosciuszko trees (seat: Nadia Okafor) |
| `VIEWER.md` | 24 Dec | 3D viewer in the review deck |
| `WEAR.md` | 24 Dec | 24 Dec: less brick, worn roads, walls and cars |
| `WRITERS-READY.md` | 24 Dec | lines waiting to be recorded (for CASTING) |
| `WRITERS-SAMPLES.md` | 24 Dec | thirty lines and two sketches to judge (24 Dec 2026) |
| `WRITERS.md` | 24 Dec | the writers' room (24 Dec 2026, Dorothea "Dot" Mazursky) |
| `ARRAYS.md` | 25 Dec | 25 Dec 2026, round 10: who holds the ~840 MB of typed arrays |
| `FACADE2.md` | 25 Dec | ordinary buildings more varied (25 Dec, seat Nadia Ferreira) |
| `FACADEKIT.md` | 25 Dec | from a street picture to one data entry |
| `FACES5.md` | 25 Dec | round 21: faces that read as masks |
| `FACES6.md` | 25 Dec | round 23: faces from the CC0 skin pictures |
| `HAIR.md` | 25 Dec | round 22: hair, hats, beards |
| `HUNTCARS.md` | 25 Dec | 25 Dec 2026: open-licence vehicles, textures (research and intake only) |
| `HUNTPEOPLE.md` | 25 Dec | open equivalents for people |
| `HUNTWALLS.md` | 25 Dec | seat "Oren Vale": CC0 wall and street textures |
| `INSIDE1.md` | 25 Dec | two DeKalb shops you can walk into (Nadia Ferro, 24/25 Dec) |
| `INSIDE2.md` | 25 Dec | walking into Pistachio Arms (Nadia Ferro, 25 Dec) |
| `INSIDE3.md` | 25 Dec | the laundromat, the takeout and the Mossbell church (Nadia Ferro, 25 Dec) |
| `INSIDE4.md` | 25 Dec | DeKale Market and Petiski Brasiski inside, and the player sits (Tomas Reyl, 25 Dec) |
| `LOADART2.md` | 25 Dec | four directions for the loading art |
| `OPENCAR.md` | 25 Dec | 25 to 26 Dec 2026: one open-licence car, the Fairheaven LT '80, behind `?opencars=1` |
| `PARKED.md` | 25 Dec | 25 Dec 2026: parked cars far from the player hold data only |
| `REVIEW-DEC25.md` | 25 Dec | code and security check, 25 Dec 2026 |
| `REVIEW3-DEC25.md` | 25 Dec | code, security and tidy-up, rounds 10 to 19 |
| `ROCKET.md` | 25 Dec | Microsoft Rocketbox people as pedestrians, a proof |
| `ROOMS2.md` | 25 Dec | WAX DELI and the home room, and people who sit (Nadia Ferro, 25 Dec) |
| `ROWS.md` | 25 Dec | neighbouring houses must look different |
| `SCHOOL.md` | 25 Dec | part of Sparrowhawk Elementary School can be walked into (Odette Marchetti, round 19, 25 Dec) |
| `SPIKES.md` | 25 Dec | 25 Dec 2026: the long frames that are left after round 8 |
| `STOPS4.md` | 25 Dec | 25 Dec 2026: the dent rebuild after a crash, then garbage per step |
| `STOPS5.md` | 25 Dec | 25 Dec 2026: the shadow caster merge of a streamed block, then the long collections |
| `STOPS6.md` | 25 Dec | 25 Dec 2026: what is in the live script heap, and the garbage per frame |
| `STREETLIST.md` | 25 Dec | the street-picture checklist (25 Dec 2026) |
| `TIERS.md` | 25 Dec | native, browser and phone (paper only, 25 Dec 2026) |
| `TUTOR2.md` | 25 Dec | a shorter tutorial (Odile Brandt, round 22, 25 Dec 2026) |
| `WAIST.md` | 25 Dec | round 19: pale slit at the front waist |
| `WEAR2.md` | 25 Dec | 25 Dec, round 18 |
| `CLOTHES.md` | 26 Dec | cloth that folds (25 Dec, seat Nadia Brandt) |
| `CULL.md` | 26 Dec | 26 Dec 2026: what could go |
| `DECK2.md` | 26 Dec | 26 Dec 2026: the review deck made pleasant |
| `FACEHUNT.md` | 26 Dec | faces the cast is missing |
| `FACESIN.md` | 26 Dec | the picked faces join the set |
| `HEADS.md` | 26 Dec | 25 to 26 Dec: head structure after FACES6 |
| `KOSCEAST.md` | 26 Dec | Kosciuszko from the big residence to Marcus Garvey, and the four Marcus Garvey corners |
| `LIFEFIN.md` | 26 Dec | finishing street life (Nadia Brooks, 26 Dec) |
| `LOADART3.md` | 26 Dec | realistic painted loading pictures (Mateo, 26 Dec 2026) |
| `LOADART4.md` | 26 Dec | the full loading set in the approved style (Ines, 26 Dec 2026) |
| `NPCMIND.md` | 26 Dec | personalities you can see, and street jobs (26 Dec 2026) |
| `OFFICERS.md` | 26 Dec | See the note. |
| `RADIOMOVE.md` | 26 Dec | real music plays, or the dial moves on |
| `RADIOSTART.md` | 26 Dec | the music really starts, then the announcer |
| `RESOURCES.md` | 26 Dec | more computer power and skills (checked 26 Dec 2026) |
| `REVIEW4-DEC26.md` | 26 Dec | the change from 54d4e3e4 to c4024419 |
| `RP-CAST.md` | 26 Dec | the cast of real people, version 2 of the file format |
| `RP-FINAL.md` | 26 Dec | make the realistic people path correct, light and ready |
| `RP-HAIR.md` | 26 Dec | hair, scarf, beards and socks on the realistic people |
| `RP-JOIN.md` | 26 Dec | the looks on the 34 version 2 people |
| `RP-LITE.md` | 26 Dec | the realistic people in a browser and on a phone |
| `RP-LOOKS.md` | 26 Dec | many looks, builds and pieces on the realistic bodies |
| `RP-MOVE.md` | 26 Dec | Rocketbox people doing everything ours do |
| `RP-NAMED.md` | 26 Dec | our own people on the realistic bodies (seat Theo Baptiste, 26 Dec) |
| `SHOPLOOK.md` | 26 Dec | the six DeKalb shops made believable (seat SHOPLOOK, "Imani Vega", 26 Dec) |
| `SHOPLOOK2.md` | 26 Dec | the other four DeKalb shops (seat "Minh Castellano", 26 Dec) |
| `STORES3.md` | 26 Dec | six more shops, clothes to buy (seat STORES3, Rosa Ndlovu, 26 Dec) |
| `STREETREAL.md` | 26 Dec | the street as real as the new people |
| `TALKTHEMES.md` | 26 Dec | 26 Dec 2026 |
| `THROOP1.md` | 26 Dec | Throop Avenue between Pulaski and DeKalb, and the DeKalb crossing |
| `WALLS2.md` | 26 Dec | seat "Nadia Brandt": photo stone and painted brick in the facade sheet |
