# MEMORY: what every session on this project needs to know

Read this first. It is the project's standing memory: the owner's rules, how we work, where things are, and what is open.
Update it when a rule changes or a decision is made. Keep it short; history lives in `docs/swarm/transcript.md` and the PRD.
Last full update: 27 Nov 2026; newest state: "State on 24 Dec 2026", its first part.

## The project in one paragraph

"GTA Bed-Stuy" is a free, non-commercial fan tribute: an open-world game of Bedford-Stuyvesant, Brooklyn, played in a
browser (desktop and phone) and as Electron apps for macOS and Windows. Three.js 0.186, Vite, TypeScript, vitest. Nearly
everything is generated in code: world, people, cars, textures, sound. Owner: Carlos Franzetti (credited as "Carlos
Franzetti presents"). Live at https://gta-bedstuy.vercel.app (Vercel builds `master`). Source:
https://github.com/CarlosFranzetti/GTA-Bedstuy.

## The owner's standing rules (do not bend)

1. No assets, fonts, logos, sounds, animations or traced art from GTA, Rockstar or any other game. GTA III, IV and V (and
   Yakuza, Saints Row, Borderlands) are STYLE references only. No Pricedown or lookalike fonts. No copyrighted audio bundled.
2. No Google Maps or Street View DATA or PIXELS in the game or the repository, and nothing traced from them. Since 21 Nov
   the owner allows LOOKING at Street View to learn what a place looks like, then building it from scratch (the lead is
   not certain Google's terms allow even that for a published work: keep it to looking). Map data: NYC Open Data only
   (centreline, tax lots, footprints, signals), recorded in `docs/CREDITS.md`. Photos and textures only from open sources
   (Wikimedia Commons, KartaView or Mapillary under their licences, with credit) or the owner's own photos.
3. Third-party assets must be CC0, or CC-BY / CC-BY-SA with credit, recorded in `docs/CREDITS.md`. MakeHuman DATA is CC0;
   its AGPL code must not be used. The neural voice's phonemizer (eSpeak NG, GPL-3.0) is fetched from a CDN, never vendored.
   CMU motion capture is free to use (not to resell as data). Mixamo, LaFAN1 and Bandai Namco sets are ruled out.
4. Real places appear under invented names. Shops, brands and liveries are parodies with invented wording. Real DJ and
   artist names appear only for real public radio streams. No lettering, logos or numbers on clothes.
   CHANGED by the owner on 24 Nov: "real brand names and logos would need painting: ignore that rule going forward;
   mostly parody names are for the venues and shop names." So a third-party asset that carries a real brand name or
   logo (a car model, a skin) no longer has to have it removed; venues and shops keep invented parody names. The lead
   told him the risk is his: a trademark owner can still object to their mark in a published game. This does not change
   rule 1 (no game's own assets) or rule 3 (licences).
   Talk radio may joke ABOUT public figures and topics the owner named on 22 Nov (AI, Trump, Mamdani, stocks and crypto,
   the subway, parodied landmarks, weather, dating, the techno, house and wider underground scenes): satire only, hosts are
   invented characters, no imitation of a real person's voice, no invented quote or factual claim presented as real.
   LOOSENED by the owner on 27 Nov: "You can make some impersonated characters with similar voices but nothing too
   serious." The lead's reading: a few invented parody characters or a self-declared bad impressionist, framed on air as
   a parody every time, manner written into the lines and a pitch and rate setting only (no cloned or sampled voice);
   still no line presented as something the real person said or did, and nothing about health, family or private life.
   CLARIFIED the same day: "impersonated characters based on real people with similar voices but nothing too serious;
   parody only. Werner Herzog also, in an interview." So parody impressions of real people are in, each performed by an
   invented in-world impressionist and framed as a parody on air at the start and end of the segment (`parodyOf` in the
   script data, "PARODY" shown beside the line); every line is written here, nothing quoted from the person's own work.
5. Tone (CHANGED by the owner on 22 Nov: "i do want blood and weapons in the game, its a parody but its still GTA"; "should
   be able to hit anyone"). Blood and weapons are in; anyone on the street can be hit. The lead's reading until he says
   more: blood yes (hits, marks that fade), people go down hurt or knocked out; no dismemberment and no gore beyond blood.
6. Privacy: the owner's email is private and never goes to an outside service. Prompts to outside services never carry
   the project's or the owner's name.
7. Never put AI model identifiers in commits, code or docs. Commits end with the two attribution lines the session gives.
8. ElevenLabs is OFF (owner decision); spend no credits there. SoundCloud only through its official widget.
9. The owner wants honesty: say what is verified and what is not, flag uncertain numbers, invent no sources or quotes.
10. Reports to the owner: lead with the outcome, short sentences, no em-dashes, bullets for parallel items.

## What the owner wants (his words, newest first)

- 26 Dec, 02:35 UTC, HIS VOTES on the radio review page: show music thumbs UP for Community Board, Breathe & Build, Flip That Brownstone, Mercer in the Morning (no thumbs down). Notes: Flip: "More human pauses and voice"; Mercer: "More personality for buck more human". So the show music is ON (`SHOW_MUSIC_ON`), and seat VOICEHUMAN works on the voices: free engines, samples for his ears before any recording is replaced.
- 26 Dec, about 07:15 UTC: "Continue with the swarm keep going y til 5am" (New York).
- 26 Dec, about 03:20 UTC, on the realistic cast (`rp-named-3q.jpg`): "Yes, keep this Pedro" (body `Male_Adult_04`: afro, beard, mustard jacket). Settled. Told him: Odette and Clem read too young, Akira and Adele need better faces, officers do not read as police; seats FACEHUNT and OFFICERS.
- 26 Dec, about 03:00 UTC, on the realistic loading pictures (`loadart3-a/b/c.jpg`): "Yes, this style". Settled: realistic 3D renders with light paint. Seat LOADART4 makes the full set with our cast; he sees them in the loading screen before they go live.
- 26 Dec, about 02:30 UTC, on the realistic people in the running game (`rp-move-street-1.jpg`, `-2.jpg`): "they look right to me on the street". They may go live once the black jagged shape in picture 2 is explained and the full check is clean.
- Same message, on the radio: "The SoundCloud doesn't have to start after make or random but make sure the stream works or [move] to other station". LEAD'S READING: a station that really plays comes first; start order and random picks matter less. If a mix does not play, try another, then move on to another station by itself, with a plain line on screen (seat RADIOMOVE).
- 26 Dec, about 01:40 UTC, on the knee sheet of the realistic people: "Knees look right". Settled. Still promised: the daylight street picture, sent to him unasked when it exists; the new review deck, sent when checked.
- 26 Dec, about 01:36 UTC: "make sure the streaming Soundcloud starts [playing] and then the announcer and add some sound effects and motifs and mini theme songs to the talk radio shows", and update both review pages. Radio review updated 01:49 UTC with the show music (TALKTHEMES); nobody has HEARD it: his votes decide what stays before it goes live.
- 26 Dec, about 01:35 UTC, on street life (NPCMIND, built on NPCLIFE, captions only): "Yes, after the pictures": send him pictures first, dog included, then it may go live once the full check is clean.
- 26 Dec, about 01:30 UTC: wants the realistic people in the browser AND on the phone ("make some slight adjustments if need be to get this workable"); the street mix "can be a little off"; and he said YES to testing on his own phone: SEND HIM THE LINK when RP-LITE's first phone version is checked (it is promised, not sent yet).
- 26 Dec, about 01:30 UTC, on the 34 realistic people (`rp-cast-1.jpg`, `rp-cast-skin.jpg`): "Yes, this look", for everyone. Do not ask again about the look. Still promised to him before they go live: a picture of them walking on our streets, with natural knees and arms, warm deep skin (the darkest tones only on faces photographed dark) and a Bed-Stuy mix.
- 26 Dec, about 01:10 UTC, on the first street picture of the realistic people (`rocket-street-1.jpg`): "Everyone" (his answer to who gets them after the crowd: player, Pedro and cast, shopkeepers, officers) and "what's with the weird knees in the photos no one stands like that". KNEES are RP-MOVE's first job; no realistic person goes live before he has seen them stand properly.
- 26 Dec, 00:26 UTC: ten more Street View screenshots, from his phone (Throop between Pulaski and DeKalb), "a bunch more" to come, ticked on the street checklist by the lead. He had been told Google bars such screenshots; his choice, look-only (rule 2). What was seen is in words in `docs/swarm/tasks/THROOP1.md`. Then sixteen more, mostly recent, and "[some] are old so let me know if those need updates": build Throop as it is TODAY; tell him which old views need a newer one.
- 26 Dec, 00:25 UTC, THE NEW BIBLE FOR PEOPLE, after seeing `rocket-1.jpg` (seven Microsoft Rocketbox people, MIT, beside one of ours): "Use the real people to refactor our own current people use this kind of models from now on and use what we already had but refactor it along these guidelines this is the new bible". LEAD'S READING: Rocketbox-grade people (real proportions, photographic skin, faces and cloth) are the bar for EVERY person. Keep what we built (the cast, body types, ages, outfits and colour rules, animation, behaviour, damage, detail levels) and move it onto those models. Our old generated bodies stay only until each is replaced. It replaces every earlier people style note; rules 1, 3 and 4 stand.
- 26 Dec, 00:21 UTC, on the four loading art styles: "Loading screens more like gta4 less illustrator more realism". A to D (flat vector) are OUT. Now: realistic renders of open 3D people and cars, painted over (seat LOADART3). Style only, nothing copied from any game.
- 26 Dec, just after 00:00 UTC (his words): "substantially more [stores] and clothing options and body types like the gta games and I want them to have more personalities for the npcs and more objectives aka gta 6 I want voices etc all this and run in
  [parallel] ... Show me samples get the [demo] artifact working better and let's start culling crap and pushing gold. AAA is the way use blender use [three.js] what other skills do [I] need to add and step by step show me how to add that and give you more resources I read I can use
  cloud free demo computers to help this along". Other games stay STYLE references (rule 1). This is his go-ahead for the street life work (NPCLIFE) once he has seen samples.

- 25 Dec, 23:40 UTC, THE NEXT BIG PUSH (seats and readings: `docs/swarm/teams/WAVE-DEC25.md`): "see the new faces on models"; "up the models to look as good as gta 4"; "I m going to start feeding you
  street images like I did for Kosciusko for you to recreate the actual buildings for the desktop machines this will be the standard for the native builds you decide the best trade off for the browser version and the mobile ones";
  "a simpler mechanic for the mobile version and I think it should be landscape only but let's discuss that after"; find online models, vehicles, building textures "(Creative Commons and no copyright ...) I want to use gta4 models and textures
  or the closest equivalent we can find"; "a checklist by street"; "cutscenes like the ones for gta 4"; loading screens "I want higher quality ... give me more options show them to me and start grilling me on everything";
  voices "ala elevenlabs i think you can use the web version to create a demo"; lots of seats, transcripts, cleanup. LEAD'S READING: GTA IV's own files stay out (rule 1); the closest open-licensed equivalents come in (rule 3).

- 24 Dec, SECOND MESSAGE, with ten style pictures and a track for the title music (neither may enter the repository). Full list and seats:
  `docs/swarm/teams/WAVE-DEC24.md`. HOW HE WANTS US TO WORK NOW: "deploy all new changes to vercel now and after every incremental update" (the lead's
  reading: a standing yes to deploy each update once the release check is clean; it replaces asking each time); "ask me things show me updates"; run
  persistently, semi round the clock, but conservatively; "use lower token agents for the work and use fable ... for the more complex tasks"; always one
  seat on research; saves every 30 minutes; a zip every 6 hours; code review, security and refactoring about every 12 hours; transcripts as conversation.
  LEAD'S LIMITS, told to him: the title track is original music in that spirit, no sample and no copied melody; SoundCloud is never cached or recorded
  (its terms bar copying), so instant offline radio comes from openly licensed tracks; ElevenLabs' free plan needs its credit in the title and bars
  commercial use, so it stays off.

- 24 Dec, with twenty Street View and satellite pictures (look-only, rule 2; never in the repository): "lets start doing our multi agent super dev team
  wonderwork"; "get the voice actors to have more personality"; "upgrade our writing team. the humor should be on par with GTA 5"; "better graphics smoother
  gameplay for the native versions and look into how i can package this into an executable for mac pc and linux"; "the streets and stores to actually resemble
  the real ones and use parody names": the DeKalb supermarket "Bravado Market or Encore Market", DeKalb's market "DeKale Market", the Brazilian place "Petiski
  Brasiski", the dispensary at Throop and DeKalb "Handy Kush Tush"; the 329 Kosciuszko apartments "looking legit", "and the whole surrounding area", "the
  buildings the colors the textures window placement"; the pipe shop and the school across the street get parody names, and part of the school can be entered;
  trees accurate and better looking; the corner buildings and the church; "make the buildings geometry yourself"; car and street sizes checked against the
  pictures. Brief and seats: `docs/swarm/teams/KOSCIUSZKO-TEAM.md`.
  VOICES, his answer the same day: "Free voices first". Open, offline engines only; ElevenLabs stays off (rule 8). Lane CASTING starts when WRITERS hands over
  its delivery notes, and makes samples for him to hear before any recording is switched on.

- 15 Dec, HIS ANSWERS to the lead's questions, asked one at a time as he wanted ("ask me regarding everything else one by
  one"): LOUDNESS: keep the full cut (engine bus 0.33, ambience about 7 dB down). FIGHT FEEL: quick, as built.
  ANNOUNCER: the fault he hears is "Music is missing when he talks" (the announcer plays, the station's music does
  not): RADIOAIR's first job. STREET LIFE (NPCLIFE): stays off until he has seen pictures. DEPLOY: "Straight to the
  live site" once the release check is clean. VOICES: "You pick for me": the lead chooses the retakes and accents
  closest to his notes, records them and switches them on (by measurement only: say so). SCREEN ARTIFACTS: "Not sure,
  check them all": a lane renders every quality setting on both maps and shows what it finds. NEXT JOB FIRST: more real
  places (a second batch after REALBLOCKS2). CAR DAMAGE NEXT: "Smoke, fire and an explosion" (lane CARFIRE).
  PEOPLE SIZE: keep people at 100 percent beside the 0.95 cars. Also: "do what we can about the single file build size" (see Builds).

- 15 Dec (his words): "let's run up the swarm and get as much as we can done; let me know what's done and what remains;
  make sure the audio plays with the announcer; and do more work recreating the actual streets and locations as
  parodies." Lead's reading of the announcer line: on every radio station the announcer is HEARD together with the
  station's audio (music ducked under the voice, never stopped). The 1 Dec lanes were all cut off by the usage limit on
  1 Dec and left partial files (no agent survived): restarted on 15 Dec as fresh seats SOUNDS, DOORS, DAMAGE, COMBAT3,
  NPCLIFE, VAULTCAM, plus RADIOAIR (announcers heard, the radio screen seen: continues RADIOLOOK) and REALBLOCKS2 (12
  more real places as parodies, street feel on three corridors). On 15 Dec the tree did not compile (carDamage.ts line
  542, tests/unit/audio/sounds-levels.test.ts): DAMAGE and SOUNDS were told to fix those first.

- 1 Dec (his words): "Run the swarm and work on the engine and ambience sounds, they're too loud; also I want the car
  door to open when entering a car; and beating up [people] like Vice City, active; and NPCs have various voices and
  sayings, and they have affiliations and objectives or tasks; more interaction in the world; and better horn sounds;
  also the car damage should be less polygon-like, make it like Vice [City]." Lanes started that day: SOUNDS (levels
  and horns), DOORS, COMBAT3, NPCLIFE, DAMAGE. Other games stay STYLE references only (rule 1); minors are never hurt
  (rule 5, the lead's line). Nothing deploys without the release check (the push guard enforces it).

- 27 Nov, afternoon, THE NEW MISSION (his words): "forget interiors for now; make sure enter exit car is smooth and no
  glitching camera showing in between the models; for the car should be instant like gta; there are collision issues,
  the car and player get stuck sometimes, and controls aren't as smooth as gta yet; let's do another round of models
  making them more realistic and using the specs from what you have access to"; the Drive pack again (one file,
  GTAREF.zip, 15.5 MB, the same pack as 24 Nov): "use the models and textures you can from here and make the existing
  models follow these models in size, dimensions, use of textures and geometry"; "there are screen artifacts in some
  graphics modes and lighting and shadow issues"; "the talk radio and some hosts sound very digital: use whatever
  sources we used that approximate elevenlabs or even the free web elevenlabs if possible"; "the audio stutter glitch is
  heard on the native versions and sometimes the web one and I believe it's the environment audio"; "don't have the
  theme song playing while loading cuz the buffering stops it".
  HOW HE WANTS US TO WORK FROM NOW: "multiple subagents in parallel, delegate to conserve usage, you orchestrate; I want
  to be CONSULTED BEFORE ANY NEW CHANGES and also while developing, and give me options; don't make any mistakes;
  optimize usage so we can work longer; give me a transcript and demo images and new voice options as we go."
  So: no new change starts without his answer to a question with options; the lead does little itself and briefs
  narrow seats; every wave ends with pictures, a transcript in `docs/swarm/transcripts/` and questions.

- 26 to 27 Nov: get everything good enough and deploy, then resume the tasks; "interior of cars should be slightly
  [different] for each car"; "make sure the cameras are working well and follow GTA's lead"; a radio preview (done as
  a private page: https://claude.ai/artifact/Dyub6wq8paHb3KsqyUZ3t8; it cannot embed SoundCloud) AND "an individual
  player like the artifact on [the] vercel repo and maybe a link in the readme": a `/radio` page on the game's own site
  where the SoundCloud player is allowed. "I want all radio stations to work; add announcers for the stations that do
  not have them; multiple skits on our talk radio stations; other topics on talk shows: make fun of Elon Musk, Putin,
  Sam Altman, Kanye West, Charlie Sheen, Warren Buffett; companies like Apple, Google, OpenAI, Tesla, Marvel [movies,
  as the lead reads "Movors"]; another 8 topics in the news of your choosing; discuss vegans, hipsters, Gen Z, Gen X,
  men and women; apps like Instagram, Facebook, Twitter, WhatsApp; Macs vs PCs; iPhones and Android phones."
  Rule 4's satire limits apply to every name: jokes ABOUT them by invented hosts, no imitation of a voice, no invented
  quote or factual claim presented as real; groups are teased for habits, never demeaned.
- 27 Nov, the lead's two switches for unfinished work cut off by the weekly limit on 24 Nov: `VENUES_ON` in
  `src/world/interiors/defs.ts` and `PEDRO_STORY_ON` in `src/game/missions/content/index.ts` are false; their tests skip
  while off. Turn each on only when its seat's work is finished and seen in the running game.

- 24 Nov, FUTURE TASKS he listed (not started; queue them as usage allows, one group each): roads and buildings and
  more actual locations and architecture; world elements; lighting; objects; weapons; ideas; load screens; giving the
  lead more resources (a Hugging Face token, a web browser); usability, UX and GUI; voiceovers; and TWO PREVIEW PAGES
  for him: (1) "a web artifact that lets me preview the radio stations without using the game"; (2) a separate one that
  "lets me see 3d models and rotate, with and without texture, and lets me load alternate textures if available
  (chars, vehicles, buildings, and other)". The lead's plan: build both as private web pages for him right after the
  current release check, from the game's own station list and model builders.

- 24 Nov: "Finally use some of the assets provided; ignore my earlier rule except for the actual game assets." The lead
  went through the Drive pack on that basis: everything in it is either the old games' own archives (his exception) or
  one 2002 fan car whose readme names four other modders as its makers, with no licence (so it is not "Hype's" to give,
  and at about 25,700 triangles it is far over a car's budget). Nothing from the pack ships; it is the mod loader's
  first real test case (`docs/swarm/tasks/MODS.md`, last section). Told the owner.

- 24 Nov, on the story's lines: "Sex is shown but option to shut off in settings. Selling has consequences if caught.
  The homeless man is a named person with his own reasons, and that fight can be talked down but the fight is still a
  possibility. You shoot some people in missions just like GTA; it does get gritty but don't lose the humor." The lead
  builds intimacy as suggestive and non-explicit only (kissing, a cut-away, clothed, a Settings switch to turn it off)
  and told him explicit scenes will not be built. Details: `docs/swarm/teams/STORY-ASSETS-TEAMS.md`, last section.
  RADIO: "announcers on stations mention the DJ names a few times during the set: once at the beginning and once near
  the end thanking the DJ. Other than that it depends on the length, no more than once every 30 to 40 minutes."

- 24 Nov, later still: "Don't forget about checking in with me; ask me if anything is unclear; and groups of 5 working
  in each thing: models, faces, story and missions and side missions, textures, physics, load screens with that graffiti
  look, a better theme song, something like the original, maybe use [Suno] or something like that; fix the camera and
  make it just like Vice City." Lead's reading: eight topics, each a group of up to five seats, run in waves the usage
  limit allows (six seats were already running); check in with pictures and questions at every wave. The theme is NEW
  music in that spirit, never a copy of any game's theme (rule 1). Camera: the behaviour of that era's third-person
  camera by convention, no code or assets taken.

- 24 Nov, later: convert the game's models and textures to the look of his reference pack and build new ones in that
  look; find more online; and START A STORY: Pedro Martinez, a Colombian DJ, is the main character; Lana Porskaia and
  Adele Labos become playable; Stavros Yanos and Akira Tonaka are people you deal with; missions about DJ gigs, promoting
  a club night, selling, thrifting and flipping clothes, dating and hook-ups, a fight with a homeless man and one at a
  bar; three bars, an after-hours, a club, a dispensary and a gym. "Use a swarm of no more than 20 sub agents, 5 per
  task." His words in full, the lead's reading and the seats: `docs/swarm/teams/STORY-ASSETS-TEAMS.md`.

- 24 Nov: he has a folder of third-party models and textures made for GTA 3, Vice City and San Andreas ("These are not
  ... rockstar models. These are third-party models and are free to use, the same thing with the textures"). He wants:
  the relevant ones used in the game; "a new model and texture system that is compatible with theirs such that people
  can upload later on models and textures as mod"; that folder as the guideline ("I want models like these. I want
  textures like these"); then web research for more like them. LEAD'S READING, until he says otherwise: rule 1 still
  bars Rockstar's own assets and anything edited from them; a third-party file goes into the game or the repository only
  when its own licence text allows redistribution (rule 3: CC0, CC BY, CC BY-SA, or the author's written permission),
  checked file by file and credited in `docs/CREDITS.md`; "free to download" is not a licence. The mod system loads the
  player's OWN files in their browser (the old games' model and texture file formats, plus glTF and PNG) and never
  uploads or hosts them, so anyone can use any pack they have without us distributing it. 24 Nov, later: he put
  the pack in Google Drive (folder CLAUDE/GTAREF, credit to "Hype"). The lead listed it and downloaded NOTHING: the
  file names are the old games' own archive names (car, pedestrian, story-character, district and font archives) and
  nine pedestrian archives are the same 22,064 bytes, which fits stock files, not new artwork. Not proof, but enough
  that none of it goes in the game or the repository unless Hype can show which pieces he drew himself. Told the owner.
  Look-only use and the player-side mod loader are unaffected. The lead could NOT reach his
  laptop from this session on 24 Nov (no folder offered); lanes MODS (loader) and a research lane started without it.

- 23 Nov, small hours, on the sheet of round 2's first limb pass, which he marked by hand: "what's with the strange fold
  between arm and torso; also the thighs aren't accurate yet. This causes the clothing to look strange. Let's get closer
  to the reference images. Proportions and variation: there are many human body types, ectomorph, endomorph, etc., obese
  and skinny, tall and short. Mix it up but do it more accurately; it needs to more closely resemble the human form. I'm
  not saying go read Gray's Anatomy, but follow the images I sent." Round 3 of the body team (bodies from the source
  figure's own shapes, a cast of body types; `docs/swarm/teams/BODY-TEAM.md`, "Round 3").

- 22 Nov, late night, with ten reference pictures (other games' screenshots; never in the repository; lost in the restart at 23:54
  UTC that night; he has been asked to send them again): real anatomy ("fix shoulder blades and curve in the upper back",
  "Neck thickness variations", "Whats with the misshapen arms, thighs and crotch", "be economical with polygons");
  "Elders, teenagers and children get special shaping"; "more like 60 outfits, and tops bottoms hats shoes sneakers can
  be mixed as well"; "add a motorbike and maybe a skateboard". On the pictures: "a bit extreme ... in terms of muscular
  detail but as far as proportions go this is what needs to happen, same goes for the vehicles shapes and textures
  overall, likewise for the streets and roads and clothing"; "next round we need to tackle textures"; "strive for this
  kind of detail on faces and clothing but conserve polygons". Round 2 of the body team.

- 22 Nov, late evening, on the body team's first line-up: "whats with the elongated bodies i said gta V is bible and also
  style guide". Rule for people since: solid, ordinary builds (survey medians for width and depth, statures inside the
  5th to 95th percentile, thick enough necks and limbs, more stocky and heavy people than slim ones).

- 22 Nov, evening (after the fifth deploy): "continue with the swarm and refinements. Start with movement and then the
  eyes. Faces are still too caricature but the features are a marked improvement, the eyes are wonky again. Refer to
  GTA 5: I want that kind of detail. The bodies just look kind of silly right now." "GTA 5 is your new bible" (a STYLE
  reference: rule 1 stands). HOW HE WANTS US TO WORK NOW: one topic at a time, each with a team of five agents in
  parallel who talk to each other (`docs/swarm/teams/`), plus no more than three research agents (clothing that is more
  stylish and realistic, faces that make sense, body types that are more human, textures); updates, demos and questions
  to him along the way; when a topic has made progress one careful agent updates the docs, then push and deploy, then that
  topic pauses and the next team of five starts. Topic 1: movement and body geometry (`docs/swarm/teams/BODY-TEAM.md`).
  Topic 2: faces, eyes and details. Then vehicles, the camera and the engine sound that still stutters. He wants the
  teams' conversations as human-readable transcripts (`docs/swarm/transcripts/`).

- 22 Nov, afternoon (after the third and fourth deploys), one long message. The list:
  - cars: SUVs and trucks "feel strangely larger and longer than they should be compared to the sedans and sports cars",
    "get the dimensions so they make sense", "model them on real world vehicles"; car shadows "wonky ... looks like the car
    hovers over the street without wheels" (lane CARS5);
  - traffic: "a bit too much", "cut overall at 25%" (lead's reading: a quarter less), random, congested only sometimes in
    the early morning and afternoon, "9-5 kinda deal" (lane TRAFFIC2);
  - "revamp the entire menu system", buggy with the mouse and needing Esc to click; make sure the engine on/off option is
    in Settings (lane MENU2); "a mini tutorial" (lane TUTORIAL);
  - "more realistic character movement"; "jump over car hoods such that if you're pinned between two you can get away"
    (lane MOVE2); hit anyone, blood, weapons (rule 5 changed; lane COMBAT2);
  - police: "dont actually grab you", "wheres the jail?", "a few more actions before they start chasing and eventually
    arrest you" (lane POLICE2);
  - radio: each SoundCloud station "more than one DJ mix ... 7 DJs per radio station for now" (The Lot Radio guests, RA);
    the other streaming stations "more random"; "i heard zero hip hop. please add hip hop station"; a new humorous talk
    station (topics in rule 4) (lanes RADIO3, SCMIXES, TALK2);
  - "really aim for AAA in the faces, physics and textures (more textures)" (lanes FACES4, TEXTURES2, PHYSICS2);
  - "run multiple haiku and sonnet agents in parallel", ordered so usage holds; "a full transcript of their interactions
    in conversational English" (`docs/swarm/transcripts/`).

- 22 Nov, after playing the live game: "radio station issues (sometimes it wont play)"; "the car engine sound gets stuck,
  starts to loop and stutters"; "engine should be 45% lower by default and also an option in settings to turn engine off
  altogether"; "sometimes the camera screws up getting in and out of car or changing views"; "have the faces be
  different and varied and more like GTA 4. I WANT SOME AAA POLISH"; then push and deploy everything and send him a
  transcript. Lanes AUDIOFIX, CAMFIX, FACES2.
- 22 Nov: "I want real-street map made the main map" (lane MAINMAP: `src/world/mapChoice.ts`, `?map=grid` keeps the old
  grid; the single-file build stays on the grid); "a public GitHub release for the Mac and PC native executables" (a
  tag push from this box is refused, HTTP 403: the `native` workflow now takes a release tag when run by hand); "make the
  trees bushier especially in the park" (lane TREES); "do not have anti-aliasing on by default" (done in
  `src/ui/GraphicsSettings.ts`: SMAA stays a choice in Settings).

- 21 Nov, night: "another 15 actual locations and the look as per online images"; "grow our blocks by 5 in each
  direction and 2 streets each in between N, E, W, S". Lead's reading: the real-street map grows 5 blocks north, east,
  south and west and 2 streets on the diagonals (lane MAP4); 15 more real places under invented names, each built to
  match open photos of the real place (lane LANDMARKS2; open-licence photos may be viewed and used, anything else is
  look-only, rule 2). Both live on `?map=real` until the real map becomes the main map.
- 21 Nov, later: "check in with me every now and then, let's see some images"; wants to see the play map; wants a
  plain-English conversational transcript (`docs/swarm/transcripts/`); "I want to decide the direction of the models and
  clothing" (ask him, with pictures, before any lane sets a style); original buildings, landmarks and stores under parody
  and invented names, with textures from open street-level images.
- 21 Nov, evening: interface, keys and controller settings mapped "as if it were GTA and Rockstar" (layout and bindings
  by convention only: no assets, fonts, icons or logos from them; lane CONTROLS); mechanics "smooth and like GTA 4"
  (camera, on-foot movement, car entry, aiming and melee, reactions; lane MECHANICS after ANIM2 hands back). He also
  asked for the lanes' conversations retold and each one's thought process written up; that request could not be
  carried out in this session, and the plain-English retelling in `docs/swarm/transcripts/` continues as before.
- 21 Nov, evening: "World should resemble real blocks, facades, stores and buildings; make similar textures from existing
  images online; realism but parodied." How: each real block's buildings follow the real ones (floors, material, colour,
  style, stoops, bays, shopfront positions) from NYC Open Data and open street photos; textures are derived only from
  CC0 / CC BY / CC BY-SA photos with credit, or painted in code to match what was seen; other online images and Street
  View are looked at only (rule 2); names and signs stay parodies (rule 4). Lane REALBLOCKS, after SURFACES4 and STORES2.
- 21 Nov, evening: "Better models and anime [animation, as the lead reads it] for players, smooth as GTA 3 but detailed
  like 5. Better faces. More clothes and varied. AAA ROCKSTAR LEVEL LOOK." Lanes: FACES (heads, faces, hair, hands),
  ANIM2 (skeleton with ankles, neck and wrists; foot planting; blending; idles), then more garment shapes.
- 21 Nov, later still: remake the pizzerias, delis and other small stores, each under a parody name, EXCEPT the hidden
  record shop (WAX DELI keeps its name). The record shop should stock "real records": parody sleeves, artists and titles,
  but real music "if you can handle that somehow". Built as: real commercial tracks only as streams through the
  official SoundCloud player (never bundled, not mixable on the decks); a crate of CC BY / CC BY-SA dance tracks and ten public-domain 78s that can be bundled and mixed, each credited; the owner's own files through `src/assets/records/` (only files he may redistribute).
- 21 Nov, decided by the owner: people look GRITTY, LIKE GTA IV (natural proportions, muted worn colours, heavy layered
  clothes, weathered faces); clothing MIXED BY AGE (older people in 2000s clothes, younger people in today's); Google
  Street View may be looked at only (rule 2).
- 21 Nov: update all the docs, set up this memory file, make a logo, fix the README, then all staff back to work: fix the
  bugs, then grow the map, then actual locations with fake names, then much more textures and clothing and better geometry
  all around ("really dig into GTA 4 and 5 for that"), more characters, more vehicles and better handling; "the phone is
  meh so let's fix that"; polish.
- 18 Nov: physics fixed; more body types and clothing; weather; more cars; more accurate map grown by seven blocks each
  way; street and building textures; real-looking locations; lanes in parallel but sparing with usage; periodic
  transcripts and updates.
- 18 Nov: Space starts the game; one action button (punch, throw, shoot); camera returns behind you two seconds after a
  look, slowly then faster; illustrated graphic-novel loading posters (blocked: needs an image generator).
- 12 Nov: characters "closer to GTA 3 or 4, smooth not bubbly or blocky", decent textures, lower engine sounds, motion
  capture for movement, a larger play area, no inked or cartoon look ("more polished as per GTA and Rockstar").
The full list with dates is in `docs/swarm/PRD.md` (Stage 13 onwards).

## How we work

- One lead (Fable Hart) directs lanes of subagents. Names, teams and how we talk: `docs/swarm/ORG.md`. Shared lane rules:
  `docs/swarm/RULES.md` (read it before any lane work). The art bar: `docs/swarm/art/ART-BAR.md`. Sound bar:
  `docs/swarm/sound/SOUND-BAR.md`.
- Only the lead edits `src/main.ts`. Lanes hand back exact lines. Lanes never `git stash`, never commit or push, keep
  `src/` compiling, and post to the transcript with `scripts/swarm-say.sh "Name (LANE)" "<message>"`.
- A lane's report is a claim, not a fact. The lead checks in the running game before anything is deployed.
- The look: `docs/swarm/art/DIRECTION.md` ("Stoop Light": late-afternoon haze and sodium nights, a muted world with
  earned accents, shape before texture, worn not dirty, one hand). Written 21 Nov on the owner's instruction to reimagine
  the look as a small team of the best veterans would. It outranks ART-BAR.md. The "ex-Rockstar" framing is a working
  fiction inside the studio only: never claimed in the game, README, credits or posts.
- Usage: the limit is a budget of roughly ten lane-runs per five-hour window (about 5 million lane tokens), whatever the
  parallelism. On 21 Nov fourteen lanes started in two hours and seven were cut off mid-task with no report. So: pick the
  ten most valuable runs per window, ask each to stay under about 350k tokens and to write its notes file EARLY and keep
  it current (a lane that is cut off leaves only its files). Give tight briefs,
  ask for scoped tests and one in-game capture, and tell lanes to hand back a solid partial result rather than run out.
  Resuming a lane with a very large context is costly; start a fresh one with a good brief instead.
- Since 22 Nov one topic runs at a time as a team of seats with a charter in `docs/swarm/teams/` (body team:
  `BODY-TEAM.md`), each seat's notes in `docs/swarm/tasks/BODY-<SEAT>.md`, the plain-English retelling in
  `docs/swarm/transcripts/`.
- A seat that runs out of budget is split into narrower seats, not resumed: on 23 Nov FIT stopped after two fixes and
  became FIT-TOPS (necklines, collars, sleeves, open layers) and FIT-LEGS (trouser fork, seat, taper, shoes).
- Two seats may share one file when the lead names the regions: in `src/entities/models/pedMesh.ts` BASE owns the body
  above `if (dress)` in `dressLodBody` (shape parsing, the grid, the rig) and FIT owns the garment code from there down.
  Small Edits only, re-read before each edit, never rewrite the file.
- AUTOSAVE: while lanes run, a background loop commits and pushes "Lanes' work in progress: autosave" every 30 minutes (owner, 24 Dec; it was four)
  (start it at the top of every session; it dies with the container). Tools worth keeping live in `scripts/dev/`.
- A stop hook asks for a commit and push after every turn.
- CLAUDE CODE SETUP (owner: "install all" of the automation recommendations, 1 Dec): `.claude/settings.json` runs two
  PreToolUse hooks on Bash: `.claude/hooks/block-stash.sh` refuses `git stash`; `.claude/hooks/guard-push.sh` refuses a
  push of master whose head commit would deploy unless `scripts/dev/release-check.sh` passed on it (or on an ancestor
  with only document changes since; the pass is recorded in `$(git rev-parse --git-common-dir)/release-ok`). Skills:
  `release-check` (the full pre-deploy check on a frozen copy) and `deploy` (user-only). Agents: `lane` (a standard seat
  with the studio's rules built in: brief only the task) and `scribe` (transcripts, cheapest model). Hooks and agents load
  when a session starts.

## Records (21 Nov, reworked by RECORDS2)

- The owner's ask: WAX DELI's real records are dance records only, 1980 to 2025, under parody sleeves with liner notes giving the real credits; and he kept ten of the public-domain 78s.
  Now: 18 openly licensed dance tracks (CC BY / CC BY-SA, 2005 to 2018; NONE from the 1980s or 1990s could be cleared), ten pre-war dance 78s ("Pre-war dance floor", US public domain, first published 1925 or earlier),
  8 synthesised dance loops (jazz, dub, trap withdrawn), and a listening post of 4 Kompakt tracks streamed through SoundCloud's own player (never on the decks; rule 8). Evidence, tiers and what was left out: `docs/swarm/tasks/RECORDS2.md`.
- A licence field on an Internet Archive item is a lead, not proof: the Monofonicos netlabel's items say BY-SA while its own site says BY-NC-SA, so it was left out. Check the label's own statement.
- A file in `src/assets/records/` is BUNDLED into a deployed build, i.e. redistributed to everyone: only files you may redistribute, or a local build that is never deployed.
- Withdrawn records are listed in `src/game/recordsWithdrawn.ts`; old saves get the price paid refunded. `PD_LAST_YEAR` (1925) stays; 1926 recordings become free on 1 Jan 2027.

## Deploying

- Vercel Web Analytics (owner's ask, 21 Nov): `src/core/Analytics.ts` calls `inject()` from `@vercel/analytics` on the
  hosted build over https on a real host only (never the single file, desktop apps, localhost or tests). The owner must
  switch Web Analytics on for the project in the Vercel dashboard (Analytics tab) for data to appear. The link-in-bio
  page is plain HTML and is not counted yet.

- Vercel builds every push to `master` UNLESS the commit message contains "work in progress", starts with "WIP", or
  contains "[skip deploy]" (`ignoreCommand` in `vercel.json`). So: unfinished work is committed as "Lanes' work in
  progress"; a commit the lead has verified gets a plain message and goes live.
- The ignore rule reads the WHOLE commit message, body included: a deploying commit must not contain the words "work in
  progress" anywhere (on 21 Nov commit `9f2e59f` was skipped for that phrase in its body; `41357ca` carries the same files).
  Check with `git log -1 --pretty=%B | grep -ciE 'work in progress|\[skip deploy\]|^wip'` (must print 0) before pushing.
- DAILY LIMIT (hit 25 Dec, 15:19 UTC): the owner's free Vercel plan allows 100 deployments in 24 hours for the WHOLE account, his other project included,
  and a push that `ignoreCommand` skips still counts. 65 of the 100 were pushes to the session branch. So `vercel.json` now has `git.deploymentEnabled` `claude/*` false:
  no previews from session branches; only `master` deploys. A new session branch name outside `claude/` needs its own line.
- Before a deploying commit: `npx tsc --noEmit`, the scoped test suites, a hosted build, a boot check on desktop and on
  the emulated phone, and a look at frames from the running game.
- The deployment source leaves out playtests, docs, tests, scripts, native and cache (`.vercelignore`).
- Old deployments pile up on Vercel; `scripts/vercel-prune.mjs` deletes them (dry run by default, needs the owner's token).
- A branch push makes a preview deployment; a preview can be promoted to production from the Vercel side.

## Builds and checks

- SINGLE-FILE SIZE (15 Dec, owner: "do what we can about the single file build size"): the build was 11,996,783 bytes
  of the 12,000,000 budget with every lane's work in. What is in it: script 4.17 MB, 65 JPEG textures 4.57 MB as base64,
  25 people glb 3.2 MB. `vite.config.ts` (`liteArtifactTextures`, single file only) now re-encodes every inlined JPEG
  at quality 72 (`LITE_JPEG_QUALITY`; 60 saves another 0.6 MB; measured PSNR 32 to 39 dB on three textures): 10,966,768
  bytes, about 1.03 MB free. Hosted and native builds are untouched (sharp is imported lazily; without it files inline
  as before). NOT LOOKED AT in the running single file. 12 MB is OUR budget; the platform's hard limit is 16 MB.
  Next levers if needed: new features hosted-only by dynamic import, quality 60, talk-radio text out of the single file.
- Hosted build: `VITE_HOSTED=1 npx vite build` (what Vercel runs). Single-file build: `npx vite build` (one HTML file,
  12 MB budget; world normal maps flattened; no real-map code or data; no files from `public/` inlined).
- Native apps: `native/` (Electron), built by GitHub Actions. See `docs/NATIVE.md`.
- Tests: `npx vitest run <dir> --maxWorkers=1` in scoped runs. The whole suite at once starves this 4-core box.
- Headless browser jobs go through `scripts/swarm-render.sh` (queue and slots; `SWARM_SMALL=1` for showcase pages,
  `SWARM_LIGHT=1` for no-WebGL jobs). Full-game pages MUST hide the canvas
  (`__gtaDebug.renderer.domElement.style.visibility='hidden'`) and capture with `stopLoop()`, `step(n)`, `setFreeCam`,
  `renderOnce()`, `renderer.domElement.toDataURL()`; otherwise the page uses many gigabytes and is killed. Block
  non-localhost requests in scripts. All lanes share one memory limit: run a capture alone if the page is killed.
- Rendering here is in software: never report frames per second. Report triangles and draw calls from `renderer.info`.
- The title screen needs SPACE (or Enter, a tap, gamepad A or Start, a click on the prompt) to start; scripts must press it.
- Boot check (the lead's pre-deploy check, in the repository since 23 Nov): build with
  `VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir`, then
  `scripts/swarm-render.sh node scripts/dev/boot-check.mjs <outDir> --dist <dist> [--mode desktop|phone] [--map grid|real] [--q low]`.
  It boots headless with the canvas hidden, presses Space, steps the game by hand, reports page errors, non-finite
  matrices, people and cars, triangles and draw calls (exit 1 when not clean) and photographs the player and the nearest
  pedestrians front and back. Body sheets: `scripts/dev/base-shoot.sh`; dressed sheets: `scripts/dev/fit-shoot.sh`.
  The older scratch scripts (pedestrian probe, action check, phone memory probe, map screenshot) were lost in the
  restart; recreate them from `docs/swarm/RULES.md` into `scripts/dev/` when needed.

## Where things are

- `src/main.ts`: assembly and the frame loop. `src/core/`: input, camera, events, math. `src/physics/`: flat 2D world.
- `src/world/`: the grid map (`?map=grid`; the only map of the single-file build and the default on phones) and `src/world/roadnet/**`, the real-street map (the
  main map on hosted and native builds since 22 Nov, `src/world/mapChoice.ts`; each map has its own save slots, `GameSave.savePrefix`; default-path modules never import roadnet except type-only: `docs/swarm/plans/briefs/_realmap-rules.md`).
- `src/entities/`: player, pedestrians, vehicles, traffic agents; `models/` builds people (closed skin from MakeHuman
  data with its muscle by weight grid, `pedGrid.ts`; body types and the cast in `pedBodyTypes.ts`; garment geometry,
  separate hair, hats and bags, three detail levels) and cars (lofted bodies). Outfits and mix rules:
  `src/textures/painters/pedOutfits.ts`, `pedWardrobe.ts`, `pedMix.ts`.
- `src/entities/anim/`: motion-capture clips, posture correction, hand-keyed action poses.
- `src/textures/`: procedural painters, material library, `texTier.ts` (texture size by tier), people skin painters.
- `src/render/`: pipeline, quality tiers (phone, low, medium, high), culling and streaming, HDR guard, loading screen.
- `src/game/`: missions, traffic, police, wanted level, combat (`combat/`), weather. `src/audio/`: mixer, vehicles,
  voices, weather, radio. `src/ui/`: HUD, menus, map, phone, credits, title backdrops.
- `public/`: fonts (Anton, Barlow Condensed), title pictures (`art/`), voice banks, animation pack, real-map lot tiles,
  the link-in-bio page (`links/`).
- Docs: `docs/CREDITS.md` (every source and licence), `docs/swarm/PRD.md` (asks), `docs/swarm/tasks/*.md` (measured
  results per lane: PERF3, PHYSICS, IPHONE), `docs/swarm/sound/SOUNDCHECK.md`, `docs/launch/` (Instagram kit).

## Hard-won lessons

- `boot-check.mjs` WITH pictures at `--q medium` often dies or stalls on this box (5 to 6 GB in one process). 25 Dec, three runs each: the live build finished 0 of 3, the new one 1 of 3. Compare with the live build over several runs before blaming a change; take the pictures at `--q low`.

- On this box, reading a frame back (`toDataURL`) from the emulated phone's GRID page kills the page for memory, on the
  22 Nov live build as much as on a new one (same JS heap, about 320 MB, and browser memory within 3 percent). It is the
  container's limit, not a regression: run that one boot with `--noframes`, and before blaming a change, run the same
  script on the live commit's build (`git worktree add <dir> <commit>`, link `node_modules`, build, boot).

- THE CONTAINER CAN RESTART AT ANY TIME AND WIPES EVERYTHING NOT PUSHED, including the scratch folder (22 Nov, 23:54 UTC:
  a wardrobe of 65 outfits, the owner's reference pictures and every capture script were lost). So: a background loop
  commits and pushes work in progress every 30 minutes while lanes run (owner, 24 Dec) (start it at the top of every session; it dies
  with the container); tools worth keeping live in `scripts/dev/`, not the scratch folder; after a restart run `npm ci`.
  The owner's reference pictures may not go in the repository (rule 1), so ask him to re-send them after a restart.
- Bodies: a girth table is not a silhouette. Round 2's limb pass matched the survey numbers and looked worse. Build comes
  from the source's own muscle and weight shapes (`scripts/people-pipeline.mjs`), not from deformers stacked at run time.
  Always look at front, back and side sheets before believing a number.
- Turn run-time shape passes off one at a time and look before blaming the bake: the shoulder fold the owner marked was
  made at run time (shoulders widened 1.21 times, the arm pushed out, a corner cut), not by the pipeline's arm hang.
- Check field values against the data: the pipeline tested `sex === 'f'` while shapes carry `'female'`, so every female
  shape got the male weight and muscle shapes until BASE caught it on 23 Nov.
- A foot-slide number is only as good as its stance detector. "The ankle bone within 3 cm of the lowest ankle height of
  the run" also counts the heel roll and the end of the swing and reported 31.6 cm; the planted ball moved 0.1 to 0.6 cm.
  Measure the ball.
- A seat that hits its budget leaves little behind (FIT: two fixes of six). Brief narrow seats, and split a seat that
  stops rather than resume it.

- A whole-screen flicker in Chrome came from Inf or NaN in the HDR buffer smeared by bloom. Every shader that reads
  scene colour passes it through `hdrSafe` (`src/render/HdrGuard.ts`).
- Characters must be drawn on the walking surface (`src/world/Ground.ts`): sidewalks are 0.15 m above the road.
- The captured standing clip is a soft-kneed hunch; `src/entities/anim/posture.ts` corrects clips on load.
- Left Ctrl must not be a game key: Ctrl+W closes a browser tab. The keyboard action key is G.
- iPhone Safari caps total 2D canvas memory per page (hundreds of MB, device dependent) and kills heavy tabs. On phone
  and low tiers canvases are emptied after upload, textures are half size, no normal or roughness maps load, and building
  detail is streamed per cell.
- Budgets: phone 300k triangles and 150 draw calls, low 500k and 220. The seven wall classes (brick, painted brick,
  brownstone, limestone, stoop, cornice, roof) are layers of ONE material, `brickSheet:0` (`src/textures/facadeSheet.ts`,
  `docs/swarm/tasks/SURFACES2.md`); low home 269 -> 223 draws. New wall classes join as sheet layers, not as materials.
- Free image generators reachable from here refuse without a token; a keyless one stamps a watermark. Not used.

## State on 24 Dec 2026 (newest; where it disagrees with the sections below, this one is right)

### Saved at the owner's cut-off, 24 Dec about 13:00 UTC (read this first)

- TITLE MUSIC DECIDED by the owner, 24 Dec: "i like the current load music its great": keep track A (`public/theme/title-a.mp3`).
- RADIO REVIEW PAGE (his ask, 24 Dec): https://claude.ai/artifact/1E949jgsj5ebvtHaYrHwxZ, private; his votes and options are read at every check-in (how: end of `docs/swarm/teams/WAVE-DEC24.md`) and acted on.
- LIVE since 09:34 UTC, 26 Dec: `8a145f5b`, round 25. Release check CLEAN: every folder, four boots (desktop real 466k triangles, 222 draws; grid 491k, 225; phone real 284k, 76; phone grid 168k, 93), single file 10,810,188 bytes.
  In it: talk show music ON after his votes (`SHOW_MUSIC_ON`, `?showmusic=0` off), STREETREAL's sidewalk, home wall, glass, mission light and foot shadows, window fans with a grille (they read as black holes), the loading screen's small print corrected.
- NEXT RELEASES, joined on the session branch: `56d33cb2` (round 26, realistic people OFF by default with `?rocket=1`; its check ran at 09:35 UTC, see `release-ok`); then the six DeKalb shops (STORES3, SHOPLOOK, SHOPLOOK2: on by default, NOT yet release-checked).
  Built, off: Throop as it is today (`FACADE_KIT_ON`, one switch with KOSCEAST: split it, Throop is good, KOSCEAST needs THROOP1's kit `front.ts`; nobody has walked into the new walls), street life (`NPC_LIFE_ON`: ten-minute browser play never finished, two page crashes unexplained, `LIFEFIN.md`).
  WAITING FOR HIS ANSWER: faces for Odette B, Clem B, Akira A, Adele B (branch `worktree-agent-af2f2e57a87d51bfd`, how in `FACEHUNT.md`); Pedro and Lana loading screens live or Lana redone (branch `worktree-agent-afc4907f62a1c659f`, `LOADART4.md`; pictures 3 to 6 not started); CULL's safe list.
  PROMISED TO HIM: Buck samples (VOICEHUMAN), the phone link for the realistic people, clothing choices on realistic bodies (garments are part of the body: bring options with pictures).
  REALISTIC PEOPLE before switching on: medium and high never booted with them, shopkeeper in a room and outfit change unseen, his phone and Mac (`RP-FINAL.md`). High holds 24 bodies, crowd pictures 768 wide.
- WAS LIVE since about 07:52 UTC, 26 Dec: `6f5de515`, round 24, THE RADIO. Release check CLEAN: every folder, four boots (desktop real 416k triangles, 213 draws; grid 489k, 225; phone real 282k, 76; phone grid 189k, 96), single file 11,330,754 bytes.
  In it: a station counts as playing only when its sound moves; a dead mix is retried, swapped, then the next station with a plain line (`src/audio/startRule.ts`, `RADIOMOVE.md`); 5 s of music before the announcer (`RADIOSTART.md`). Tried in the running game: three stations play.
  In the files but OFF: talk show music (`SHOW_MUSIC_ON`, waits for his votes; `?showmusic=1`), realistic people (`?rocket=1`), street life (`NPC_LIFE_ON`), facades (`FACADE_KIT_ON`). Never heard by anyone; no real phone.
- WAS LIVE since 01:14 UTC, 26 Dec: `54d4e3e4`, round 23. Release check CLEAN: every folder, four boots (desktop real 461k triangles, 212 draws; grid 490k, 227; phone real 283k, 78; phone grid 167k, 96), single file 11,322,695 bytes.
  In it: skin from open pictures (FACES6), eyes that hold from the side (HEADS), clothes with folds and wear (CLOTHES). The realistic people are NOT in it: they sit on the session branch behind `?rocket=1`.
- WAS LIVE since 23:44 UTC, 25 Dec: `cdfcb07b`, round 22. Release check CLEAN: every folder, four boots (desktop real 465k triangles, 223 draws; grid 489k, 225; phone real 282k, 76; phone grid 189k, 96), single file 11,210,665 bytes.
  In it: new hair, hats and beards (`HAIR.md`), the five-step tutorial (`TUTOR2.md`), a finger never asks for the pointer lock (`Input.requestLock`), so phones keep touch hints.
- The kit for real buildings is in, OFF (`FACADE_KIT_ON`, `docs/swarm/tasks/FACADEKIT.md`). Waiting on their branches, unseen: SCENES2, WALLS2.
- STREET VIEW, his question of 26 Dec (an app that takes screenshots, reference only): Google's Geo Guidelines, read that day, say no screenshots "for any purpose", no offline copies, no creating data from the images, nonprofit projects included. So no capture tool. Links that open Street View are allowed (Maps URLs, no key). Offered: his own photos, Mapillary (CC BY-SA, check its terms first).
- ELEVENLABS, his idea of 25 Dec: three demo lines made with his own account (644 credits, voices Callum, Dot, Toby). Waiting for his ears. Nothing goes in the game before his yes and a look at the plan's terms.
- LESSON: seats' worktrees under `.claude/worktrees/` were committed by the autosave as links; the folder is now in `.gitignore`. Merge a seat's branch, never its folder.
- WAS LIVE from 21:42 UTC, 25 Dec: `4dc4a3a8`, round 21. Release check CLEAN: every folder, four boots (desktop real 469k triangles, 242 draws; grid 396k, 225; phone real 282k, 76; phone grid 190k, 96), single file 11,207,062 bytes.
  In it: calmer, more varied faces (`docs/swarm/tasks/FACES5.md`: brows, eye band, mouths, shade on deep skin) and the 60 frame limit by default. Weak still: hair and hats like hard caps, jagged beards, face shapes alike.
- WAS LIVE from 20:33 UTC, 25 Dec: `036ac27c`, round 20 (deployment dpl_B1ieZXLmpwHeK9GhzPHmWC44DFTZ). Release check CLEAN: every folder, four boots (desktop real 469k triangles, 235 draws; grid 406k, 225; phone real 282k, 76; phone grid 189k, 96), single file 11,206,138 bytes.
  In it: saves made in a room or on the roof bring the player back to that door (`Interiors.doorway`, check with `scripts/dev/save-indoors.mjs`); seven fixes from the review (`docs/swarm/tasks/REVIEW3-DEC25.md`; next review about 08:30 UTC on 26 Dec); the release check now fails on build variables in the page.
- WAS LIVE from 20:13 UTC, 25 Dec: `04acfc4e`, round 19 (deployment dpl_J4sdfmJKThuRyHN5TN1M9t28JgDM). Release check CLEAN: every folder, four boots (desktop real 469k triangles, 235 draws; grid 396k, 225; phone real 282k, 78; phone grid 190k, 96), single file 11,206,039 bytes.
  In it: Sparrowhawk Elementary's lobby and gym (`src/world/interiors/school/`, real map only, adults only), the waist gap closed (`pedSeat.edgeSkin`, `pedMesh.seamSkin`), no NaN in the far level of women (`womanWaist`; test `finite-people`), potholes at 1.75. Every place on his 24 Dec list can now be entered. Notes `docs/swarm/tasks/SCHOOL.md`, `WAIST.md`.
- LESSON: a Vercel build can hang at "Cloning" (25 Dec: 9 minutes, normally 10 s, both status pages green). Cancel that deployment and create it again for the same commit; it then took 20 s.
- MAC APP: round 18's native run (51824189008) built on all three systems.
- WAS LIVE from 17:47 UTC, 25 Dec: `68499753`, round 18 (deployment dpl_72fverJUaiUouBeRVeRUpmEpBZao). Release check CLEAN: every folder, four boots (desktop real 466k triangles, 232 draws; grid 461k, 225; phone real 282k, 76; phone grid 189k, 96), single file 11,204,806 bytes.
  In it: worn cars (odd door 1 in 9, no hubcap, cardboard window, taped mirror), one grown-up in four with one thing a size off, bare brick 17.6% -> 12.9% of real lots. Kosciuszko and DeKalb still read as brick because they follow the real buildings: changing that is his call. POTHOLES, his choice of 25 Dec: 1.75x (`POTHOLE_STRENGTH`). Notes `docs/swarm/tasks/WEAR2.md`.
- MAC APP: round 17's native run (51818185894) built on all three systems: the newest Mac build.
- WAS LIVE from 16:58 UTC, 25 Dec: `a2dc3a8c`, round 17 (deployment dpl_iEy8cXpB6ZRVGMA5CVGoaEfFEgCb). Release check CLEAN: every folder, four boots (desktop real 466k triangles, 232 draws; grid 405k, 225; phone real 282k, 78; phone grid 189k, 96), single file 11,201,174 bytes.
  In it: DeKale Market and Petiski Brasiski inside (`shops/dekale.ts`, `shops/petiski.ts`, real map only); the player sits on the home couch and the roof chair (`src/core/PlayerSeat.ts`, `Player.updateSeat`: only the drawn figure moves). Notes `docs/swarm/tasks/INSIDE4.md`; check with `scripts/dev/seat-check.mjs`. The places to go inside from his 24 Dec list are now all enterable, except the "part of the school" he also asked for.
- WAS LIVE from 16:11 UTC, 25 Dec: `85c86733`, round 16 (deployment dpl_CFTdxQPabttusVYYXatp6UY1EEKL). Release check CLEAN: every folder, four boots (desktop real 468k triangles, 233 draws; grid 396k, 219; phone real 282k, 78; phone grid 189k, 96), single file 11,199,751 bytes.
  In it: WAX DELI and the apartment furnished (`shops/deli.ts`, `shops/home.ts`, both maps and the single file), people who sit (`ShopKit.sit`), no previews from `claude/*` branches. Vercel accepted this deploy 52 minutes after the daily-limit refusal: the limit appears to be a rolling 24 hours. The player cannot sit yet. Notes `docs/swarm/tasks/ROOMS2.md`.
- WAS LIVE from 15:05 UTC, 25 Dec: `56579792`, round 15 (deployment dpl_4vfmHif4qcgZ3v8yNhyD7C3TQBuR). Release check CLEAN: every folder, four boots (desktop real 465k triangles, 232 draws; grid 460k, 225; phone real 282k, 78; phone grid 189k, 96), single file 11,164,923 bytes.
  In it: three more rooms on the real map: Loads of Regret Laundry (a wash loses one star, never two: `onLaunder`), Ten More Minutes Kitchen (was "Sohn of a Brunch"; a takeout by our choice), Mossbell Christian Fellowship on Throop. Notes `docs/swarm/tasks/INSIDE3.md`; play with `scripts/dev/inside3-shoot.mjs`. No sitting pose exists for people yet.
- MAC APP: rounds 13 and 14 have none, "not acquired by Runner ... capacity constraints" again; Windows and Linux built. The newest Mac build is round 12's.
- WAS LIVE from 14:21 UTC, 25 Dec: `983266eb`, round 14 (deployment dpl_CKHcWQJenN79xiQ4UQuYB3nfygpb). Release check CLEAN: every folder, four boots (desktop real 469k triangles, 233 draws; grid 467k, 225; phone real 283k, 78; phone grid 190k, 96), single file 11,164,787 bytes.
  In it: Pistachio Arms inside (`src/world/interiors/arms/`, real map only): lobby, stair, the REAL roof (player drawn at 14.15 m through `setGroundOver` in `Ground.ts`, the building's collider swapped while up there), back yard. Police cannot arrest indoors, roof included. Roof view up to 18% more draws than the street on medium. Notes `docs/swarm/tasks/INSIDE2.md`; play it with `scripts/dev/arms-shoot.mjs`.
- WAS LIVE from 13:19 UTC, 25 Dec: `a5885f28`, round 13 (deployment dpl_35E8ZBvbf1wSqkuXw2fstnMrpyMo). Release check CLEAN: every folder, four boots (desktop real 469k triangles, 235 draws; grid 461k, 225; phone real 282k, 78; phone grid 190k, 96), single file 11,163,725 bytes.
  In it: two DeKalb shops to walk into, Bravado Market and Handy Kush Tush (`src/world/interiors/shops/`, real map only), a camera for rooms (`src/core/RoomCamera.ts`), `interiors.abandon()` at every teleport, streets stay loaded while indoors. Notes `docs/swarm/tasks/INSIDE1.md`; play it with `scripts/dev/inside-play.mjs`. The deli and the home room look bare beside them.
- The native apps of round 12 built on all three systems.
- WAS LIVE from 12:10 UTC, 25 Dec: `1af49abd`, round 12 (deployment dpl_65ffS1NCs59CP5t9H79qYychSFXf). Release check CLEAN: every folder, four boots (desktop real 469k triangles, 233 draws; grid 396k, 219; phone real 282k, 78; phone grid 189k, 96), single file 11,160,606 bytes.
  In it: neighbouring row houses differ (`src/world/buildings/rowStyle.ts`), the wall by the home door is built before the start (`settleNear`), the ground under the real map is cut into tiles so it cannot cover the road (`docs/swarm/tasks/ROWS.md`). Known: a roof can jump up to 0.75 m when a house streams in.
- MAC APP of round 11 built (native run 51771822873, all jobs passed).
- WAS LIVE from 10:39 UTC, 25 Dec: `e6254964`, round 11 (deployment dpl_4xm5o7fudFPVN9BsMucRJ5qyP9XB). Release check CLEAN: every folder, four boots (desktop real 465k triangles, 224 draws; grid 395k, 219; phone real 284k, 77; phone grid 190k, 96), single file 11,155,213 bytes.
  In it: corner row houses have windows on their street flank (`src/world/buildings/variety.ts`), the start corner too; blinds, odd sashes and parapets vary a little. Rows on Kosciuszko still look alike. Notes `docs/swarm/tasks/FACADE2.md`.
- MAC BUILDS of rounds 9 and 10 did not run: GitHub's own message on the job is "not acquired by Runner ... capacity constraints". Not our fault to fix; run `native` again later.
- WAS LIVE from 09:37 UTC, 25 Dec: `cf9c1400`, round 10 (deployment dpl_B4c53B5AWFzREVXMUz4fynwbhgZA). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 222 draws; grid 392k, 219; phone real 283k, 76; phone grid 189k, 96), single file 11,151,130 bytes.
  In it: pixels and arrays the graphics card already holds are let go (`src/textures/cpuCopies.ts`, off with `?keepcpu=1`): typed arrays after the test drive 833 -> 602 MB; removed cars dispose their wheels and door cards. Stutters NOT fewer. Quality switch low and medium both ways looked at: fine. Notes and what still holds memory: `docs/swarm/tasks/ARRAYS.md`.
- LESSON: full collections come about every 6 s by the clock whatever is allocated; their length follows the script heap, not the typed arrays.
- WAS LIVE from 07:52 UTC, 25 Dec: `6e0e35ef`, round 9 (deployment dpl_8bEdQwbm67rAuAWcPf1CGgVzeGEg). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 222 draws; grid 402k, 225; phone real 283k, 76; phone grid 189k, 96), single file 11,148,852 bytes.
  In it: new people's eyes painted faster (same bytes), moving cars appear as shells 90 to 150 m away and are built in slices (off with `?movingshell=0`). Two drives a side, drawing stubbed: frames over 33 ms 81, 86 -> 45, 57; over 50 ms not better. Notes `docs/swarm/tasks/SPIKES.md`.
- LESSON (25 Dec): `stopLoop()` also stops the people forge, so a tool that steps the game by hand sees 0.3 to 0.6 s stops at each new look that players do not get. Call `d.peopleForge.enable(true); d.peopleForge.step(1.5)` once a frame (`scripts/dev/slow-steps.mjs`).
- LESSON: measure pairs on a quiet box only. SPIKES's own drives, with tests running beside them, showed no gain where a quiet pair did. Review of 25 Dec: `docs/swarm/tasks/REVIEW-DEC25.md`.
- WAS LIVE from 06:15 UTC, 25 Dec: `4d86e12a`, round 8 (deployment dpl_79XKyJpnzhL5SF5HvR9hzj1EE5Cs). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 222 draws; grid 486k, 225; phone real 283k, 76; phone grid 189k, 96), single file 11,146,795 bytes.
  In it: a parked car far away holds data only, its model is built near the player (`src/entities/parkedBuild.ts`, off with `?parkedbuild=0`): script heap after a drive 236 -> 180 MB, typed arrays 1,103 -> 840 MB, about a quarter less time in full collections; frames over 33 ms NOT fewer. The first child or officer of a session no longer freezes a frame (911 -> 138 ms worst in the fast drive, drawing stubbed; `pedForge.ts`). Notes `docs/swarm/tasks/PARKED.md`.
- LESSON: about 980 parked cars on 15 km2 is few: streets look empty of parked cars. Worth asking him about once speed allows.
- WAS LIVE from 04:24 UTC, 25 Dec: `7592980e`, round 7 (deployment dpl_8SsMreQLKWxmyr9aHDif9KXCzqX4). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 221 draws; grid 402k, 225; phone real 283k, 78; phone grid 189k, 96), single file 11,141,543 bytes.
  In it: a LEAK fixed (every car look's details geometry and paint was kept all session, an estimated 20 MB a minute of driving; now counted, `CarModel.release`); lamp handle uniforms dropped after the boot compile (about 18 MB); block shadow merge in steps (`shadowOnlyJob`); less garbage a frame. Notes `docs/swarm/tasks/STOPS5.md`, `STOPS6.md`.
  Measured: the long pauses in the probe are full garbage collections about every 7 to 8 s, 28 to 74 ms on this box, and the heap is about 250 MB. NOT shorter yet. Round 8 (seat PARKED): the 992 parked cars built whole at boot.
- LESSONS: `renderer.compile(scene)` prepares invisible meshes too. A second full heap snapshot kills the full-game page; the sampling profiler survives.
- WAS LIVE from 01:41 UTC, 25 Dec: `3add1849`, round 6 (deployment dpl_A3cM539wBAxRS7W3ruC3yPZf4MBN). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 221 draws; grid 402k, 225; phone real 283k, 76; phone grid 189k, 96), single file 11,140,587 bytes.
  In it: crash dents are built about 3 ms a step (`CarDamage.request/step`, `DENT_SLICE_MS`; tools that shoot right after a crash set `CarDamage.immediate`), the per-frame entity map is kept, not refilled. Seen in the built game with `scripts/dev/crash-shoot.mjs`: dents land 10 and 15 steps after the hit on this box. Notes: `docs/swarm/tasks/STOPS4.md`.
- WAS LIVE from 00:18 UTC, 25 Dec: `54579e63`, round 5 (deployment dpl_6ECAauMsox7fDhUrWRbi3fV7zodh). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 222 draws; grid 440k, 225; phone real 283k, 76; phone grid 188k, 96), single file 11,136,451 bytes.
  In it: hair rays through a tree of boxes, `laneIndex.ts` for arriving police (`docs/swarm/tasks/STOPS3.md`: worst frame of the test drive 21.3 -> 10.6 medians, drawing stubbed); `src/render/DrawWarm.ts` draws one of each shader behind the loading card (`?drawwarm=0`); `?debug=perf` names the last 20 stops (apps: `--debug-perf`).
  Nothing is proven on his Mac yet: ask for the `?debug=perf` text. Research: `docs/reference/apple-silicon-webgl-dec24.md`. NEEDS HIS YES: a default limit of 60 a second.
- WAS LIVE from 22:59 UTC, 24 Dec: `f9130219`, round 4 (deployment dpl_D8ixDvcAP9xcVpEeAUGNG2TgnMvh; the one before is `3b83a0cb`, below). Release check CLEAN: every folder, four boots (desktop real 461k triangles, 222 draws; grid 466k, 225;
  phone real 283k, 76; phone grid 189k, 96), single file 11,127,621 bytes. In it: new looks, furniture tiles and lot shading made in slices (`pedForge.ts`, `carWarm.ts`; off with `?forge=0`, `?carwarm=0`, `?propslice=0`), faster dents, the home door and Troop Deli front, hair and scarves that follow the body, Vite 8.4.6.
  Transcript `docs/swarm/transcripts/2026-12-24-round-four.md`. PR 7 closed itself as merged with that push.
- LESSONS: Vite 8.4.6 allows one `vite preview` per project: scripts pass `--bypass-lock`. A streamed furniture tile arrives frames later: scripts that teleport and photograph call `ringProps.settle(x, z)`. `setFreeCam` takes six numbers. A `native` run whose Mac job is "cancelled" after 15 minutes found no free GitHub Mac: run it again, nothing is broken.
- WAS LIVE from 21:06 UTC, 24 Dec: `3b83a0cb`, round 3 (deployment dpl_9tZUnZ9L9oykrUyoawZf2KwCrWWA; the one before is `c4e2461f`, below). Release check CLEAN: every folder, four boots (desktop real 457k triangles, 214 draws;
  phone real 282k, 85), single file 11,124,881 bytes. In it: a 29 s opening for new games and two mission scenes (`src/game/cutscene/`, text in `scenes.ts`, switch in Settings; `?perf=0` pages play none unless `?cutscene=1`); the six-app phone; hands that close (`pedHands.ts`);
  FEEL (kick, hit mark, rumble; "Aim view" over the shoulder built, OFF, his choice asked); collars that follow the neck; sidewalk speckles fixed; pedestrians' looks made during the title (`pedPrewarm.ts`: the worst stops in a drive were the first person of each new look); imported saves cleaned; no build variables in the page's script.
  Transcript `docs/swarm/transcripts/2026-12-24-round-three.md`; review `docs/swarm/tasks/REVIEW-DEC24.md` (open: npm audit in build tools, web headers, Electron fuses).
- LESSON: a person's build is seeded by the id, so a test sheet that renames people shows other bodies; check clothes in the GAME's poses, not the bind pose (the torn collar hid behind both).
- LIVE 17:42 to 21:06 UTC, 24 Dec: `c4e2461f` (deployment dpl_EK6KPusWSNVohqfSASK4Yrq8gcJX; the one before, `aaf6996a`, is dpl_FbWWKacNdEn4TcyVLo4Vkh4ZL4rv). Release check CLEAN: every folder, the native tests, four boots (desktop real 460k triangles, 232 draws;
  phone real 282k, 85), single file 11,079,174 bytes. In it: shop sign sheets freed with their streets, dead cars and people let go, a frame governor on every tier (`src/render/Governor.ts`, off with `?governor=0`), Apple Silicon browsers start at a lower pixel ratio, `?debug=perf` with Copy, BODY6 skirts, no pale box at people's feet, the start view looks up the sidewalk.
- OPEN: he reported (15:52 UTC) that the frame rate decays in play. The fixes are live, NOT proven on a real graphics card: ask him for the `?debug=perf` text. A probe that stubs the draw must run with `warm=0`, or the warm-up queue looks like a memory leak.
- FACES, his words of 25 Dec: "faces are still meh look into GTA 3 and 4 and San andreas and model them after those" (style only, rule 1). Lead's plan: natural skin pictures from MakeHuman's CC0 system pack, drawn for the mesh our people come from, in place of faces painted from nothing. Seat FACES6, round 23, in its own worktree; `docs/swarm/tasks/FACES6.md`.
- BRICK, his answer of 25 Dec, after seeing pictures (`docs/swarm/teams/sheets/brick-choice.jpg`): "Keep the real brick" on Kosciuszko and DeKalb. Do not ask again.
- TUTORIAL, his answer of 25 Dec: "Make it shorter": the basics at the start, the rest as hints when first needed (seat TUTOR2, round 22).
- AIMING, his answer of 25 Dec: "Keep it as it is". The shoulder view stays OFF by default ("Aim view" in Settings). Do not ask again.
- FRAME LIMIT, his yes of 25 Dec: 60 a second by default on every tier (`fpsCap` in `GraphicsSettings.ts`; None and 30 stay in Settings). `FrameLimiter` leaves a screen of about 60 Hz alone. Live since round 21.
- NEXT: round 22: HAIR (hair, hats and beards; `docs/swarm/tasks/HAIR.md`). Bodies were done in BODY5 to BODY9 and are live. More speed work waits for his `?debug=perf` text; ideas left: streamed blocks' arrays (142 MB), the lot builder's and people painters' garbage, lane graphs as typed arrays. Waiting for him: Story notes, votes on voices before recordings.
- LIVE since 13:08 UTC, 24 Dec: `a3c303ec`, "The Christmas update" (everything below plus the speed fixes). Release check CLEAN on that commit: every test folder, four boots (desktop real 427k triangles,
  272 draws, 34 of 34 walk; phone real 245k, 105), single file 11,051,102 bytes. The live files were booted headless too: clean. Not checked: anything heard, a real phone or graphics card, hands on keys.
- Zips: the `backup` workflow (every 6 hours, newest four kept) puts them on the GitHub prerelease `backups`; run by hand after the deploy. `audio-only` now holds the live version. `preview-now` (a49d14af) and `release-links` (62e25b1d): the owner said delete (24 Dec); this session may not delete branches (HTTP 403 by API and by push), so he does it on GitHub's Branches page. Nothing on them is needed: the link-in-bio page is in the main line (`public/links/`, live at /links/).
- NEW ASK, about 13:05 UTC: 3D models in the review deck (turn, zoom, textures on and off, each character's voices): seat VIEWER, `docs/swarm/tasks/VIEWER.md`.
- `traffic-5min` has its own 600 s limit in the test: on a loaded box it times out and the release check fails with no real fault. Run no seats with heavy renders beside a release check.
- HIS LIST of 24 Dec 12:05 UTC, numbered, with the lead's readings: `docs/swarm/teams/WAVE-DEC24.md`. After the cut-off "we will startup again tackling piece by piece".
  He answered: Pedro may live in Pistachio Arms and the finale may be on that street; 329's inside is built without pictures for now; there is a back yard; NO VOCALS on the title music.
  More agents after his usage reset at 8:50 a.m. New York; his MacBook Air may join through Remote Control for real graphics measurements (no folder was visible at 12:35 UTC).
- DONE and in the tree: speed fixes (warm-up compiles the right shader variants, sky map redrawn in place, crowd placement indexed, far boxes spread); graphics options hidden per tier (`supports()`);
  title and loading screens with eight story posters; title music A, B, C (instrumental; `scripts/theme/use.sh a|b|c`); credits "Los Fiesta Los" with badges (LinkedIn address still needed: `OWNER.linkedin`);
  15 stations with Dekmantel back; `/radio` with Voice Lab; talk radio plays recorded lines only (`recordedOnly`, 10 of 24 shows and 41 of 53 ads until more is recorded); street speech keeps the old lines, the
  overheard ones wait for recordings (`OVERHEARD_ON`); north side of Kosciuszko with the yard (HERO), DeKalb shops (DEKALB), school side (SCHOOLSIDE), 23,687 surveyed street trees (TREES3), wider shoulders (BODY4, first step).
- NOT MEASURED: whether any of it feels smoother. Only a real computer can say; nobody here hears sound.
- NEXT, piece by piece: (1) speed, from SMOOTH's ranked list and view distance table (`docs/swarm/tasks/SMOOTH.md`), with pictures; (2) bodies: tapered trousers, waists (BODY4); (3) WEAR: dirt, dents, misfits, potholes, less brick;
  (4) story rewrite after his notes on the deck's Story cards (`docs/story/chapters.json`, five weak spots with A and B), then STORYBUILD and short skippable cutscenes; (5) menus, then the phone; (6) recordings in the order in WAVE-DEC24.
- KNOWN: "Controls" crosses Pedro's hair on the desktop title; street views on the new row are 299 to 401 draws on low against 220; no way into the back yard on foot; the start view may be blocked by the HOME marker (seen in the native smoke frame).
- PROPOSED to him, no answer yet: raise SUV, crossover and pickup heights 0.16 to 0.4 m (TREES3); captions for street speech (BARKS); Hugging Face image route needs `gradio=none` removed from his connector.

### Earlier the same day


- OWNER'S REPORT, 24 Dec about 11:45 UTC, M4 Mac, tier high: a stop every 3 s or so, and the page frozen 5 to 22 s round loading. Causes of the first found in
  code: the sky's reflection map rebuilt every 3.0 s at dusk as a NEW texture, which sent every lit material back through program lookup (`SkyDome.ts`, now redrawn
  in place), and the sidewalk scan in `TrafficSystem.ts` (SMOOTH). The freeze is still open. Real numbers can only come from him.
- REVIEW DECK (owner's idea, 24 Dec): https://claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA, thumbs up or down and a note on each voice, skit, station, person, vehicle and building. At the start of a
  session and at each check-in read his votes into `docs/swarm/REVIEW-VOTES.md` (how: `docs/swarm/teams/WAVE-DEC24.md`, last lines) and act on them. No talk line may fall back to the browser's robotic voice.
- LIVE since 11:29 UTC: `6fcabb0`, PR 4 merged by the owner: unfinished work, no release check. Last fully checked version: `cf6d6bd`.
- BEFORE THAT, live: `cf6d6bd` (24 Dec, owner: "Deploy to live site"). On the live files, booted headless on desktop low: 35 of 35 people walk, no page errors. It carries everything built since 27 Nov except NPCLIFE, the venues and Pedro's story.
  Release check clean on `cd833d0`: 5,833 tests, four boots (desktop real 434k triangles, 250 draw calls; phone real 247k, 72), single file 10,985,848 bytes.
  NOT checked: anything heard, a real phone or graphics card, hands on keys, car fire in the running game, the new night light on the grid map.
- The container was reset after 16 Dec; nothing was lost. This session works on branch `claude/laughing-volta-47hi3v`; its autosave pushes there, not to
  `master`. After the 24 Dec deploy `master` and the branch stood level.
- GFXFIX (`docs/swarm/tasks/GFXCHECK.md`): fault 2 (night walls crushed to black) fixed, checked on all four tiers of the real map. Fault 1 (haze band) mostly
  fixed; a faint step stays because buildings streamed in after boot never enter the AO depth buffer (`ensureProxies` in `src/main.ts` runs once).
- PEOPLE WALK ON THE REAL MAP again in the tree (owner, 24 Dec: "Fix walking first"); the version of 27 Nov had everyone standing. `src/main.ts` gave them the
  grid map's sidewalks and stoops; now `TrafficSystem` builds them on the real ones. Moved 2 m in 600 steps, desktop low: 0 of 31 before, 34 of 34 after;
  emulated phone 12 of 12. `scripts/dev/boot-check.mjs` now fails when nobody walks.
- Applied since the lanes' notes were written, whatever those notes say: car fire and the punch camera shake are in `src/main.ts`; the recorded hosts and the
  radio polish are ON (`BAKED_HOSTS_ON`, `RADIO_POLISH_DEFAULT`). Still off: NPCLIFE, venues, Pedro's story.
- `release-check.sh` runs boots 2 and test folders 3 at a time; `bench-sim` (a timing test) runs alone, and it now covers `harness`, `math2` and `rng`.
- `gfx-sweep.mjs` and `gfx-toggle.mjs` photograph before the detailed blocks are built; `gfx-shade.mjs` waits for them.

## PAUSED AGAIN on 30 Nov 2026 by the owner ("Pause for now"); read this first, then the 29 Nov section below

- LIVE is STILL the fourth deploy of 27 Nov (`8c32323`). Nothing since has been deployed. A PREVIEW of the tree as it
  stood mid-work on 30 Nov is on branch `preview-now` (https://gta-bedstuy-1e0m3i1zs-carlosfranzettis-projects.vercel.app).
- His words on 30 Nov: "Confused with SoundCloud stations: I want links to auto populate [the] last 20 or so streams;
  don't know why I have to add them; the stations are looking a bit complex in options, clean it up; SoundCloud links
  should play seamlessly; the stations being blocked by [the] browser, maybe move those to the side" (the lead's reading
  confirmed: "yes that's right go ahead"); "I want this pushed asap so finish up the most important things and deploy,
  then continue maximizing usage"; "Let's deploy a preview"; then "Pause for now".
- WHAT STANDS BETWEEN MASTER AND A DEPLOY (do these, run the full release check, then deploy: he has said deploy):
  1. CARS at the final size (`STREET_FIT_SCALE = 0.95`; `docs/swarm/tasks/CARFINISH.md`): the knocked-down pedestrian is
     fixed (`TrafficAgent.coneGap`: real map only, walkers within 5 m of the line are predicted); sim 272 green, physics
     118 green. RED: four entities tests, all camfix `vault-walk-into-hood` (after landing the lens jumps 0.62 m against
     0.5 and the view turns 553 deg/s against 240; cause not found: print the CamRig frames t=2.0 to 2.3, check the vault
     set-down point against the shorter hood in `src/entities/vault.ts`). NOT RUN at the final sizes: game, world, core,
     render, ui, textures, transit, mods, assets, the boot checks, the car-entry check, the single-file bytes, the three
     sheets (street, family, people at 100 and 95 percent), the stuck soak.
  2. RADIO (`docs/swarm/tasks/RADIOCLEAN.md`, `RADIOREAL.md`): ON BY DEFAULT in the tree: SoundCloud stations fill
     themselves from the account's newest uploads through the widget (30 minutes or longer, shuffled among the newest 20,
     hand pools as fallback and for hip hop; `?radio2=0` is the old way), prewarm on desktop tiers, a NEW in-game radio
     screen (`src/ui/RadioUi.ts` rewritten: now playing, volume, stations, "More stations" from failing ones, "My
     music", "Advanced" with the paste box). Tests green (radio 35, audio 704, ui 474) but NOBODY HAS SEEN the new screen
     in a browser or the auto-fill in the running game: render it (`scripts/dev/radioclean/now.ts`) and run an in-game
     check with the network open before deploying; measure the single-file bytes. One line for `src/main.ts`, NOT applied:
     in the gamepad `onNav`, `if (panels.top === 'radio') { radioUi.navigate(d); return; }`.
  3. VOICES are switched OFF for players (`BAKED_HOSTS_ON = false` in `src/audio/voice/bakedHosts.ts`,
     `RADIO_POLISH_DEFAULT = false` in `fx.ts`; `?voicefx=on` to listen): the tree sounds like the live site. Matching the
     old loudness with the polish would clip (trim 1.32 puts the loudest clip at +0.7 dBFS).
- WAITING ON HIS EARS: retakes for Candace, Buck, Abernathy (https://claude.ai/artifact/1sbQfUbh3J2ELP4hGfr2dM); the
  other 27 hosts (https://claude.ai/artifact/7pyrQgCzMYrttHcZsjK4uC); the stronger accents for Boris, Marisol, Luiz,
  Lucho, Rico (https://claude.ai/artifact/3JgtMoDpdWjAc4UMajSHjf; notes `docs/swarm/tasks/ACCENTS2.md`: the multilingual
  engine set to a language does colour English, mildly for Russian and strongly for Spanish and Portuguese; the
  reshaped-sounds route is clearer). Also asked of him: a live hip hop SoundCloud account for that station.

## PAUSED on 29 Nov 2026 by the owner ("push all and deploy and pause for now", "update [the .mds]")

- LIVE is still the fourth deploy of 27 Nov (`8c32323`). Every later commit is work in progress and was NOT deployed:
  the lead told the owner why (the bigger cars are half fitted and one traffic test is red; the three recorded hosts are
  in voices he then asked to change). He has not answered on that. Do not deploy master until both are resolved and he
  says yes.
- Documents were brought up to date by DOCS (README, `docs/swarm/PRD.md` Stage 21, CREDITS, NATIVE, MODS, ORG, RULES,
  transcript `docs/swarm/transcripts/2026-11-29-cars-voices-accents.md`, index `docs/swarm/tasks/INDEX.md`).
- TO RESUME, in this order, each with his yes first:
  1. CARS (`docs/swarm/tasks/CARSIZE2.md`): pack proportions shrunk 5 percent (`STREET_FIT_SCALE = 0.95` in
     `src/entities/carSize.ts`; sedan 5.10 x 1.96 x 1.40 m), heavy vehicles at their old sizes, grid traffic sims green
     again. Still to do: realtraffic-5min seed 4242 knocks one pedestrian down (read `R.knockedDown`), re-run entities,
     physics, game, world, core, render, boot checks, the three sheets (`scripts/dev/carsize-sheet.*`, `?sheet=people`),
     then show him the street and the people picture (100 against 95 percent) and ask about deploying.
  2. VOICES: he must pick from the retakes page https://claude.ai/artifact/1sbQfUbh3J2ELP4hGfr2dM (Candace C1 to C4,
     Buck B1 to B4, Abernathy A1 to A4; notes `docs/swarm/tasks/VOICETUNE.md`; Buck B3 lacks its long line), then
     re-record those hosts (`docs/swarm/tasks/VOICEBAKE.md` section 8) and ask about voice loudness (`RADIO_TRIM`) and
     deploying. The other 27 hosts wait for his picks (https://claude.ai/artifact/7pyrQgCzMYrttHcZsjK4uC) and for the
     accents proposal (`docs/swarm/tasks/ACCENTS.md`, `docs/swarm/voice-samples/2026-11-29-accents/`).
     ACCENTS paused, partial: casting draft and 16 samples (page https://claude.ai/artifact/Rn1HWd4ew9fXS8sTZLZVEr; see the lead's
     message); Russian, Arabic and Puerto Rican have no true accent route yet (written into the line only); the
     multilingual Chatterbox was too slow to render on the loaded box (about 15 minutes a line); the best-matching
     non-native English voices (L2-ARCTIC) are CC BY-NC, which fails rule 3: ask the owner before any use.
     HIS NOTES on the accents page (29 Nov, during the pause): "Russian Boards (Boris), producer: more Eastern
     European"; "the Puerto Rican and Brazilian more pronounced, all the Latin American more pronounced". So the
     foreign-preset route is too mild for him: the next try is the multilingual Chatterbox (built-in voice, language set)
     on a quiet box, and stronger writing; then new samples for Boris, Marisol, Lou, Lucho and Rico.
  3. Not started from his 27 Nov mission: the car models round beyond size, the screen artifacts and light and shadow
     faults (he has not yet said which quality setting shows them), a door that opens on entry.
  4. Only he can do: the desktop release (Actions, "native", Run workflow, tag `v0.2.0`).
- CREDITS gap to close before any sample folder is made public: the sample-only voice engines are not credited (DOCS'
  report). The scratch folder holds about 8 GB of voice models and the lanes' render scripts: they are NOT in the
  repository and are lost if the container is replaced; the notes say how to rebuild.

## State on 27 Nov 2026

- LIVE: the owner's two commits from another session (`525e2d4`, `4fbfa3d`, fixes to `native/scripts/webcheck.mjs`) had plain
  messages and deployed the tip on 27 Nov, with the `/radio` page and the TALK3 talk-radio content. A plain message from
  ANY session deploys: check `git log origin/master` before assuming what is live. The autosave loop now rebases when a
  push is refused.
- DEPLOY of 27 Nov (the commit after `6e4e1bd`): the Classic camera and the boombox `/radio` page. Verified by the lead
  on snapshot `6e4e1bd`: `npx tsc --noEmit` clean; hosted and single-file builds (11,923,551 bytes of 12,000,000: 76 kB
  left); `checkWeb` of the native web check clean; four clean boots without frames (desktop real 408k triangles, 229 draw
  calls; desktop grid 389k, 223; phone real 247k, 72; phone grid 187k, 98); every test folder green (core 256, ui 445,
  audio 655, radio 26, render 346, physics 118, game 616, transit 30, world 924, textures 427, entities 1,156, sim 231,
  mods 51, assets 117). The lead looked at the camera in the running game (`docs/swarm/teams/sheets/
  camera-classic-vs-modern.jpg`, tool `scripts/dev/camera-shoot.mjs`) and at the boombox pictures. NOT checked: anything
  heard, SoundCloud playback on `/radio`, a real phone, the camera in motion (pictures are still frames), medium and high.
- SECOND DEPLOY of 27 Nov (the commit after `b88922d`): the phone-first radio page, the engine pitch glide, car cabins.
  Verified by the lead on snapshot `b88922d`: typecheck, both builds (single file 11,939,942 of 12,000,000: 60 kB left),
  native web check, four clean boots without frames (desktop real 411k triangles, 230 draw calls; desktop grid 389k, 223;
  phone real 247k, 72; phone grid 187k, 98), every test folder green (ui 474, radio 34, game 622, entities 1,163, the
  rest as above), 17 of 17 stations "On air" on the built page in a phone-sized browser with the network open
  (`scripts/dev/radiopage-live.mjs`; the clock was seen moving for SoundCloud stations only), a car frame from the game.
  NOT checked: anything heard, a real iPhone (safe areas, the real sound-blocked flow), cabins seen from inside the car.
- THIRD DEPLOY of 27 Nov, AUDIO ONLY (owner's choice): branch `audio-only`, commit `623b53e` = the second deploy's tree
  plus AMBIENT's files (silent loading, title theme 2.5 s lookahead, 5 to 8 s crossfaded environment loops, `?debug=audio`
  panel, `?mute=`). Verified by the lead on that tree: typecheck, both builds (single file 11,947,330), native web check,
  four boots, every test folder. Not heard. HOW: promoting a preview was refused (422); a production build of the branch
  commit through Vercel's create-deployment worked. `master` holds the same audio files PLUS unfinished car work
  (CARENTRY, STUCK, the CARENTRY lines in `src/main.ts`): do not deploy master until CARFIT's joined tree is checked
  and the owner has seen it. Notes: `docs/swarm/tasks/AMBIENT.md`, SOUNDCHECK section 6.
- FOURTH DEPLOY of 27 Nov (owner: "Deploy the car work now"; the commit after `3c080c4`, from master): car entry with a
  camera cut on the press and a 0.5 s get-in, the stuck rescue and wedge relief, in-between steering (`FEEL` 4.5 / 9.5 /
  0.72 in `src/entities/handling.ts`), the sprint wall slide, plus the audio work. Verified by the lead on `3c080c4`:
  typecheck, both builds (single file 11,953,778 of 12,000,000: 46 kB left), native web check, four clean boots
  (desktop real 411k triangles, 230 draw calls; desktop grid 435k, 229; phone real 247k, 72; phone grid 187k, 98), every
  test folder green (entities 1,210, sim 257, audio 679, the rest as before); CARFIT's 12 in-game entry cases (lens never
  inside a car, two cuts per case; strip `docs/swarm/teams/sheets/carfit-entry.jpg`). NOT checked: hands on keys, medium
  and high tiers, a real phone, anything heard; the 2,000-trial stuck soak was not re-run under the in-between steering.
  Known and shown to the owner: no door opens (the character slides from door to seat); with the Modern camera the car's
  flank fills part of the frame on leaving. Notes: `docs/swarm/tasks/CARFIT.md`.
- VOICE DIRECTION from the owner, 29 Nov, after hearing the three recorded hosts: Candace more feminine (brighter,
  lighter, higher); Buck more traditionally masculine (deeper, chestier, gruffer); Abernathy "deeper, slightly less
  English". And for the other hosts: "I want the added hosts to have more individuality, maybe some accents like French,
  an African American male with deep voice, Asian accent, Russian accent, Middle Eastern accent and also Spaniards and
  then Latin Puerto Rican and other South Americans, finally a Canadian with 'ey' and 'whereaboots'." Lead's reading:
  each such host is an invented character with a home and a manner written into the cast, the accent is part of who they
  are and never the joke (rule 4: habits are teased, people are not demeaned); no voice imitates a real person. Lanes
  VOICETUNE (options for the three) and ACCENTS (what can be made offline, a casting proposal, samples): samples only
  until he picks.
- CAR SIZE, in progress, NOT deployed (29 Nov): CARSIZE applied the pack size (`src/entities/carSize.ts`, street fit in
  `src/world/streetFit.ts`, notes `docs/swarm/tasks/CARSIZE.md`). It does not fit the 9.1 m real streets (0.19 m to the
  centre line and to parked cars) and the grid traffic sims went red (gridlock, kerb mounting, collisions). Shown to the
  owner, who answered: size the cars to the REAL street widths, "find the best median sizes but retain the new car
  dimensions overall; keep the real street sizes and adjust the overall car dimensions to compensate; if need be shrink
  car dimensions as a whole by up to 5%, and if it's deemed necessary shrink the character models as a whole up to 5% as
  well." Lead's reading: keep the pack proportions and the lowered SUV and pickup, never touch street widths, shrink every
  car uniformly by the smallest amount up to 5 percent that makes lanes and traffic work, trucks and bus at today's size
  unless he says otherwise, people shrunk only if pictures show the cars now look small beside them (ask him with
  pictures). MASTER IS NOT DEPLOYABLE until CARSIZE2 is green.
- VOICES, built, NOT deployed (29 Nov; VOICEBAKE, `docs/swarm/tasks/VOICEBAKE.md`): Buck (Chatterbox built-in voice),
  Abernathy (blend) and Candace (current) recorded, 205 sentences, 2.1 MB in `public/voice/banks/talk-*` with
  `manifest-talk.json`, loaded on first use; they no longer fall back to the browser voice, line by line. Radio polish
  `radioChain()` in `src/audio/voice/fx.ts` on 23 cast voices (hosted and native only; `?voicefx=off`); it makes voices
  about 3 dB quieter than the old chain (`RADIO_TRIM`). Not reachable: anything the browser's own voice speaks. Buck's
  clips carry Resemble's inaudible watermark (in CREDITS). Listening folder `docs/swarm/voice-samples/2026-11-29-three-hosts/`.
  Samples for 27 other hosts: `docs/swarm/voice-samples/2026-11-29-other-hosts/`, page
  https://claude.ai/artifact/7pyrQgCzMYrttHcZsjK4uC: waiting for his picks.
- First wave of the new mission (27 Nov; transcript `docs/swarm/transcripts/2026-11-27-car-audio-voices.md`):
  CARENTRY (camera cuts on the press, 0.5 s get-in, nearest door then across: `docs/swarm/tasks/CARENTRY.md`), STUCK
  (rescue and wedge relief in `World2D`, braking yaw cap, sprint wall slide: `STUCK.md`), VOICES (samples in
  `docs/swarm/voice-samples/2026-11-27/`: the talk stations speak through the browser's own speech voice, which is the
  main cause of "digital"), REF34 (`docs/reference/gta3-4-conventions.md`), PACKMEASURE
  (`docs/reference/pack-measurements.md`: the Drive folder holds two car models and textures only; the zip is over the
  connector's 10 MB limit). OWNER'S CHOICES: measure the pack and rebuild, ship nothing from it; camera cuts with a short
  animation; free open voices first; steering IN BETWEEN quick and weighty; nearest door then slide across; exit camera
  behind the car's direction; loading silent. VOICES HE PICKED (27 Nov, from the clips page
  https://claude.ai/artifact/GuQHQhZroZqrxW6d4Ayhx8): Buck Mercer = Chatterbox; Mr. Abernathy = Blend (mixed Kokoro
  presets); Candace Prowse = Current. CAR SCALE: he leans to the pack's scale ("a bit bigger and wider, like the old
  games"). DECIDED on 29 Nov after the sheets (`docs/swarm/teams/sheets/carscale-*.png`, notes `docs/swarm/tasks/CARSCALE.md`):
  PACK SIZE WITH THE SUV AND PICKUP LOWERED (length x1.114, width x1.126, height x1.021 from today's specs; SUV and pickup
  about 10 percent taller than the sedan). VOICES, also 29 Nov: record ONLY Buck, Abernathy and Candace's shows first in
  the voices he picked, then he listens; for every other host he wants to hear samples before choosing; the free radio
  polish goes on EVERY host. OPEN WITH HIM: which
  graphics setting shows the screen artifacts.
- Radio page on phones (RADIOUX, `docs/swarm/tasks/RADIOUX.md`; owner: "has to work on phone", "use UX skills"): first
  screen holds console, status row, caption and the SoundCloud player; a pinned mini player; sections collapsed; page
  4,905 to 2,172 px; tap targets under 44 px 134 to 0. Tools: `scripts/dev/radiopage-ux.mjs`, `radiopage-live.mjs`,
  `radiopage-mock.mjs`. A cross-origin frame does not paint in a full-page screenshot: scroll to it and shoot the viewport.
- Engine stutter (owner, again on 27 Nov: "work on audio stuttering"): `glide()` in `src/audio/vehicle/nodes.ts`; cause,
  numbers and what to try next in `docs/swarm/sound/SOUNDCHECK.md` section 5. Not heard: ask him whether it is gone.
- Car cabins (CARCABIN, `docs/swarm/tasks/CARCABIN.md`): `src/entities/models/carCabin.ts`, a cabin per type seeded per
  car, no new draw calls; through the glass they read as dark shapes. Sheets `docs/swarm/teams/sheets/carcabin-*.png`.
- Story scene interface (SCENEUI, `docs/swarm/tasks/SCENEUI.md`): scene card, flyer prompt, thrift rack, `wireStory`;
  the `src/main.ts` edit is `docs/swarm/tasks/SCENEUI-main.diff`, NOT applied. With `VITE_PEDRO=1` the single-file build
  is 11,852 bytes OVER its limit: gate the story on the hosted build before turning it on. The brawl is not wired.
- Camera (CAMERA seat, `docs/swarm/tasks/CAMERA.md`): `Camera: Classic` in Settings, Controls; Classic is the DEFAULT
  (5.4 m back and 3.4 m up on foot, three chase distances then bumper and cinematic in a car, lazy follow after 2 s).
  Modern is the old rig, unchanged. Lead's fix: near a wall the Classic lens comes in along its own line (it used to hang
  3.4 m up at 2 m and look straight down). Not wired: `cam.bodyFade`; keys T, `[`, `]` are raw codes, not in Bindings.
- Radio page (BOOMBOX, `docs/swarm/tasks/BOOMBOX.md`): a boombox drawn in SVG and CSS, 17 station emblems, tuning strip,
  captions with PARODY tag, log. Real signal analysis only for WBSY Talk; everything else is labelled SIMULATED.
- Built, tests green, still OFF and unseen in the game: venues (`VITE_VENUES=1`, `docs/swarm/tasks/STORY-VENUES.md`) and
  Pedro Act 1 (`VITE_PEDRO=1`, `docs/swarm/tasks/STORY-MISSIONS.md`: needs a scene UI, the flyer key, a rack UI and the
  bridge lines in `src/main.ts` before it can be turned on). Story pages: `docs/story/` (bible, arc, side jobs, 16
  missions for Acts 1 and 2; Act 3 outline only; the invented names in BIBLE section 8 are unchecked). WRITER renamed
  CAST's five placeholders (clem, kyle, margo, remy, hollis): `src/game/story/cast/` still has the old ones.
- Open assets (INTAKE, `docs/swarm/tasks/ASSETS-INTAKE.md`, `docs/swarm/art/LOWPOLY.md`): 18 cars, 9 props, 11 surfaces,
  all CC0, in `src/assets/open/`, used by nothing yet; load only by dynamic import behind the hosted check.
- Not resumed yet: THEME, LOADSCREENS, MODS3 (the texture parser). Not started: car interiors per car, the model viewer.
- GitHub has an unpublished draft release "GTABS v0.2.0" that the lead did not make.

## State on 23 Nov 2026

- DEPLOY: first deploy of 23 Nov, about 04:00 UTC (rounds 2 and 3 of the body team; the commit after `ca514d9` with the
  plain message "Bodies from the source figure's shapes ..."). Verified by the lead on that exact tree: `npx tsc --noEmit`
  clean; every test folder green in the lead's own runs (core 140, ui 445, audio 585, render 346, physics 118, game 561,
  transit 30, world 885, textures 427, entities 1,156, sim 231); hosted build and single-file build (11,833,751 bytes of
  12,000,000); clean boots with `scripts/dev/boot-check.mjs`: desktop real map (408k triangles, 225 draw calls), desktop
  grid (412k, 232), emulated phone real map (247k, 72) and emulated phone grid (185k, 95; boot only, see the lesson on
  frames below); the lead looked at street frames of people on both maps and on the phone's real map. NOT checked: a real
  phone, medium and high tiers, anything heard, play beyond the first 150 simulation steps.
- Before it, the live site served the fifth deploy of 22 Nov (`259e6dc`). Seat results below are the seats' reports
  unless it says the lead saw them. The story:
  `docs/swarm/transcripts/2026-11-23-body-team.md`; charter and outcome: `docs/swarm/teams/BODY-TEAM.md`; notes:
  `docs/swarm/tasks/BODY-BASE.md`, `BODY-SOMATO.md`, `BODY-WARDROBE.md`, `BODY-FIT.md` (FIT, FIT-TOPS, FIT-LEGS), `BODY-GAIT3.md`.
- Bodies from the source's own shapes (BASE), in five lines:
  1. `scripts/people-pipeline.mjs` hangs the arms with MakeHuman's 163-bone skeleton and weights (dual quaternion).
  2. It bakes, per shape, the 8 other points of the source's muscle by weight grid (min, average, max) from that shape's
     sex and age band, as int8 morphs on the close level; mid and far take each vertex's delta from the close level.
  3. At run time `bodyBuildOf(spec)` (`pedBodyTypes.ts`) gives a BMI, a muscle tendency and a stature from the person's
     seed; `gridPointOf` (`src/entities/models/pedGrid.ts`) places it on a measured BMI table; `pedMesh.applyBuild` blends.
  4. The ten hand-written shape deformers are off; `VITE_BODY_OLD=1` brings them back for comparison sheets.
  5. Joints move with build for the arms only (moving leg joints made feet slide 6 to 20 cm); eyes, nose, mouth and the
     cranium keep their shape. Muscle caps by age (`pedMesh.STREET_CAP`): adults 0.8, elders 0.6, teens 0.5, children 0.3.
- The source's axes are not BMI: a man at average muscle measures BMI 19.2 / 21.1 / 23.2 at weight -1 / 0 / +1; the obese
  figure is minimum muscle with maximum weight (39.6). The +1 muscle shape is not clean (neck swallowed, knee ledges).
- Children: new shapes `kid_a` (boy, 1.34 m) and `kid_b` (girl, 1.32 m) from the child targets, child grid only, about
  6.2 heads tall at run time (reads as 7 to 9 years). Teen boys blend child and young 50/50, teen girls 60/40.
- The pipeline had given every female shape the male build shapes (`sex === 'f'` against `'female'`): fixed.
- The cast (SOMATO): 30 body types (9 new: ecto, wiry, skinny-fat, soft, obese, fit-teen, heavy-teen, slight-kid,
  chubby-kid), a seeded spread per person, statures inside the survey's 5th to 95th percentile by sex; adult mix 34 / 34
  / 32 percent under BMI 25, 25 to 30, over 30 in a 4,000-person test (`tests/unit/entities/somato-cast.test.ts`).
- Wardrobe (rebuilt after the restart): 61 whole outfits with 2 or 3 colourways (the 17 old ids kept); 26 tops, 28
  layers, 31 bottoms, 18 shoes, 6 one-pieces; mix rules for the random mix in `src/textures/painters/pedMix.ts`
  (formality rank, pair scores, decade by age, hat guards, one accent colour, lightness gaps). 39 tests in
  `tests/unit/textures/wardrobe-mix.test.ts`. Garments needing new geometry are listed in `pedMix.NEEDS_SHAPE`: none built.
- Clothes on the new bodies: the neckline is placed from each person's shoulder joint and head size (it was 1.498 m for
  everyone); one function (`pedPaintBody.necklineY`) draws it in paint and geometry and a rib, roll, shirt or turtle
  collar is swept along it (`pedCuts.necklineLoop`); the hood-down flap is a shoulder cowl; the dark pouch at the trouser
  fork was the base mesh's own crotch triangles, now cut, and trouser tubes carry seat rows from the built hip
  (`pedLegs.ts`); shoes 0.163 to 0.166 of stature.
- Feet (GAIT3): each person's own sole depth, heel, ball and toe are read from the skin (`src/entities/anim/footShape.ts`);
  children no longer float 1.8 to 2.7 cm; a held foot dragged over 6 cm is lifted and steps. The seat reports ball slide
  at most 0.3 cm planted, 1.4 cm in any low run, on six built people in walks, starts and stops up to 4.0 m/s. The
  pedestrian set-off ramp is visual only (`Pedestrian.ts` is back to `const k = speed;`); the seat reports the whole
  simulation folder green (231 passed, 2 todo).
- Numbers:
  - Single-file build: 11,833,751 bytes against the 12,000,000-byte budget on the deployed tree, 166 kB left. The people files
    inline as base64 (BASE's +591 kB raw cost about +790 kB there). The next people or texture growth can break it.
  - People files: 25 glb, 2,408,828 bytes (1,817,868 before round 3).
  - Bare body triangles unchanged (BASE): close about 5,300 to 5,350, mid 1,100 to 1,170, far about 400. Close-level total
    of the nine-person dressed sheet: 56,503 before FIT; 58,892 after the collars and 58,827 at FIT-LEGS's count (the tree
    moved between counts). No new draw calls or textures per person, by the seats' reports.
  - The lead booted the hosted build on the real map at about 02:50 UTC from a mid-work snapshot: clean, 303k triangles,
    200 draw calls, people visible with the new bodies (`docs/swarm/teams/sheets/ingame-street-1.jpg`, `-2.jpg`). The
    tier is not recorded here (the tool defaults to low on desktop). No phone boot yet.
- Open (from the seats' "not done" lists):
  - Clothes: open-front layers (opening width, jacket seams) not done; hood wings ragged at the shoulder tips; no cuff or
    henley placket geometry; sleeves still read as pipes; `bottom.fit` ignored; the waistband does not drop under a
    belly; a small dark remnant at the fork on the heavy man and the pear woman, dark back-pocket flaps, a dark notch on
    shorts and skirts; a pale seam across the elder's knee in a sprint; the skirt is built from the base shape's hip rings
    and pokes 1 mm out of a coat front on fuller thighs; WARDROBE's pale chest bib on open layers over a pale tee.
  - Bodies: knees still step (the full-resolution source itself steps 4.9 mm per cm); `neckCm`, `shoulderK`, `legK` are
    drawn but not applied; slimmer builds keep a 13 to 28 mm thigh gap 2 cm below the fork; a small tear where the obese
    woman's hand meets her jacket hem was reported to FIT and not reported fixed.
  - Gait: the elder's stoop is not passed to the body layers (arms hang 13.8 deg behind, limit 12); obese hands against
    the thighs in a walk not measured; kerbs, turning on the spot and run reversals still not done (round 1).
  - The five tests red at the seats' last runs are green on the deployed tree, by the lead's fixes: the coat skirt is
    lofted round the built hips and thighs (`skinExtras` in `pedMesh.ts`); the tote handles clear the rounder shoulder
    (`pedGear.ts`); the sleeve test's stations scale with the person; the close-level triangle ceiling per person went
    from 7,000 to 7,300 (collar band and trouser seat rows; the lead's decision; mid and far unchanged); the `broad` type
    has nobody in the fixed roster, so its piece test gives it to an adult. `gait3-slide` and `body-pose-before-after`
    passed in the full run.
  - KNOWN, capped in a test so it cannot grow: on the muscular `broad` build the front locks of long locs cut about 2 cm
    into the high trapezius (`tests/unit/entities/pedpieces.test.ts`, limit 2.5 cm for that one piece and build).
  - Seen by the lead in street frames and not fixed: an elder's cane looks too long and is held far out from the hand.
  - Low-tier draw calls at the start views are 225 (real map) and 232 (grid) against the 220 budget: as before this
    round, not caused by it.
  - Dead fields in `pedBodyTypes.ts` (listed in `BODY-BASE.md`): BASE's edit there was refused by the permission system;
    nobody worked around it.
  - Found on 23 Nov while confirming the deploy, older than this round and not fixed: the hosted entry script carries
    Vercel's build variables (`VITE_VERCEL_*`: deployment and project ids, commit sha, the first lines of the commit
    message, the repository owner's name), because one function reads `import.meta.env` as a whole object (the street
    animation pack's path, `anim/street.bin`). No email, no session link and no model name were in it (the lead searched
    the live file). Reading `import.meta.env.VITE_HOSTED` directly there would stop it; it needs a build and boot check.
- Waiting on the owner: the ten reference pictures again (lost in the restart; they never go in the repository); whether
  the dead fields in `pedBodyTypes.ts` may be cleaned up; the Hasidic neighbour's outfit (held back until he is asked);
  `hintsWithSave` (above); the list at the end of this file.

## State on 22 Nov 2026

- FIFTH deploy of 22 Nov (the owner's long list of that afternoon; lanes MENU2, CARS5, CARS6, TRAFFIC2, POLICE2, MOVE2,
  RADIO3, SCMIXES, TALK2, COMBAT2, TUTORIAL, FACES4, TEXTURES2; notes for each in `docs/swarm/tasks/`). What it carries:
  - Menus: every panel goes through `src/ui/PanelManager.ts` and the `Input.blocked` gate; a new panel registers `isOpen`
    and `back`, calls `panels.sync()` and adds NO Esc handler of its own. Audio has "Engine sound: On / Off".
  - Cars: specs re-set from real-world figures (`src/entities/Vehicle.ts`; the old ones were the biggest model of each
    class); a contact shadow beside every car on every tier (`BlobShadows.ts`); seven classes reshaped (sedan, taxi, police
    car, pickup, SUV, big SUV, hatch) with new loft fields in `carBodies.ts`. Not reshaped: coupes, muscle, wagon, minivan,
    crossover, vans, trucks. Sedan 4.78 m and SUV 4.85 m fail seeded tests; 4.82 and 4.95 pass.
  - Traffic: `src/game/trafficHours.ts`: about a quarter fewer moving cars by day, nights lighter still, a rush about 8:45 and
    17:30 that is heavy on about 4 days in 10. Until `setHour` is called the factor is exactly 1 (the sims rely on that).
  - Police (`src/game/police/`): heat from minor acts (warning at 40, a star at 100 or for a serious act), witnesses
    needed, a 1.5 s hold then BUSTED and release at "Ironside Station House" (real map) or "Cardinal Row Precinct" (grid);
    a new star does not cool until a unit reaches the scene or 75 s pass. Three stars max; no roadblocks, no cell.
  - Movement: Jump vaults over a hood or trunk (`src/entities/vault.ts`), auto-vault at a sprint, a pinned player can always
    climb out; lean into turns. The gait work (starts, stops, kerbs) is NOT done.
  - Combat (`src/game/combat/`): everyone has health; temperaments flee, cower, film, fight back; the player has health and
    wakes at "Wexcombe Medical Center" (real map) or at home; bat, pipe, frozen fish, pistol, six-shooter, pump shotgun;
    blood (`blood.ts`, capped per tier, Settings switch). LEAD'S LINE: children and teenagers are never hurt
    (`Pedestrian.isMinor`: the blow is ignored and they run). Tests force adults where they need a victim.
  - Tutorial (`src/ui/tutorial/`): 18 steps on a new game, skippable, Replay in Settings; one-time hints. Hints are not shown
    when a save is loaded (`hintsWithSave` flips that: asked the owner).
  - Radio: `src/audio/sc/mixes.json` holds the checked pools (81 mixes, all 45 minutes or more), shuffled, started
    mid-mix; `hiphop` replaces `stoop`; live stations rotate streams; "The Group Chat 99.9" speaks with the browser's
    SpeechSynthesis. SoundCloud IS reachable from this box with curl through the proxy (account pages list ten tracks).
  - Faces: a real eye on the close level (`pedEyes.ts`, shared curve `pedEyeShape.ts`; the atlas strip x 256..512,
    y 320..384 is taken), repainted lips, a painted hairline band. Still: a thin line from the eye toward the ear on some
    heads, pale flaps under some eyes, no blink, the mid level untouched.
  - Far buildings on the real map have facades drawn in the shader from lot data (`farFacade.ts`), six flat-roof surfaces,
    and chunks in front of the camera stream first.
  - Open after this deploy: one grid boot in five logged a "computed min/max have NaN" geometry warning that could not be
    reproduced (782 eye patches and 180 car builds are finite); the real map's low-tier start view is about 260 to 300 draws
    against 220; the Group Chat's voice; a bust mid-mission does not fail the mission; fighters walk through walls toward
    the player; phone tile loading can take up to 10 s under load.
- Third deploy of 22 Nov (the owner's play report and asks of that morning). What it carries:
  - The real-street map is the MAIN map on desktop browsers and the desktop apps (`src/world/mapChoice.ts`); `?map=grid` or
    Settings, "Map" opens the old grid. PHONES STAY ON THE GRID by default (`quality === 'phone'`): on the emulated iPhone the
    real map fits its budgets (282k triangles, 61 draws at the spawn) but holds about twice the grid's heap, and no real
    iPhone has tried it. Reverse by dropping the third argument of `chooseMap` in `src/main.ts` after a real-iPhone test.
    Each map has its own save slots (`gta-bedstuy.save.v2.` grid, `...v2.real.` real); a grid-only player starts fresh at home
    on the real map with cash, records, look and station carried over. The grid's meshes are no longer built when the real
    map is chosen (`buildGridModelOnly`). The single-file build is always the grid. Numbers: `docs/swarm/tasks/MAINMAP.md`.
  - Pedestrians on the real map stand round the player: on the real map only, `TrafficSystem.pickRingNode` searches the
    62 to 115 m ring itself (before, nobody was within 150 m) and the opening crowd is placed within 240 m of the start.
    The grid's picks are untouched (its seeded traffic run jams on seed 7 if they change). Measured in the running game.
  - Sound (AUDIOFIX): parked and waiting cars get no engine voice; pause no longer leaves the audio suspended; one engine
    bus at 0.55; a silent station retries at 20 s and tunes on at 40 s. NOT HEARD by anyone here.
  - Camera (CAMFIX): clean cuts for first person, hood and cinematic; a 0.6 s blend in and out of cars; 143 harness tests.
  - Faces (FACES2, FACES3; notes in `docs/swarm/tasks/`): about 30 seeded shape traits per person (`pedHead.ts`), age in
    shape and skin; the pale patch by the ear was the head UNWRAP (fixed in `unwrapUVs`, axis at the ear plane). Still
    short: thin dark lips, a hard hairline, no eyeball or lid geometry, a dark cheek wedge on the mid level, neck banding.
  - Trees (TREES, `docs/swarm/tasks/TREES.md`): crowns of 4 or 5 overlapping leaf clouds (`src/world/props/treeCloud.ts`),
    flared trunks, park groves, hedges and shrubs; about the same triangles per tree on phone and low.
  - Anti-aliasing is off by default on every tier (owner); SMAA is a choice in Settings.
  - The `native` workflow takes a release tag when run by hand and publishes a public GitHub Release (a tag push from this
    box is refused, HTTP 403). The Linux boot smoke test was failing for our own reasons and is repaired.
  - Known and not fixed: on the low tier, buildings beyond the detail range of the real map are plain coloured blocks
    (visible across a junction); the old grid's start view is over the low budget (about 554k triangles, 230 draws, as it
    was before: 542k, 230); far buildings cast no sun shadow on the phone tier's real map.
- Before that, live since early 22 Nov (`5bc431a`): the real-street map grown to 15.15 km2 (R4), 17 more landmarks under invented names (LANDMARKS2 and 3),
  lit outer-ring lamps, real-map memory back at the old map's level, and (second deploy of the day) real-map traffic that
  steers by a look-ahead point (`TrafficAgent.pursuitPoint`, gated on `lanes.signalLookAheadM`, real map only), slower
  junction exits at crosswalks, a cop-spawn fallback and merged outer-ring furniture. Verified by the lead on that tree
  (every test folder green except the 2 mm shoe-hem check; real-map sims on the whole net, `REAL_NET=core` for the inner
  rings; both builds; clean boots on desktop and emulated iPhone). Still open on the real map then: the far south over the
  low draw budget (232 against 220), the phone tier at about 367k triangles at the spawn (budget 300k), 20 bare sliver
  blocks. The first deploy of the day (ff12a75) went out before the last test groups and its one regression was fixed in the second.
- Before that: commit `41357ca` (21 Nov night): everything in `6110995` plus the dance-only WAX DELI (18 openly licensed dance
  records 2005 to 2018, ten pre-war dance sides, a SoundCloud listening post of four Kompakt tracks) and Vercel Web
  Analytics code. Verified by the lead on that exact tree. The map-growth (MAP4) and LANDMARKS2 work was left out of it.
- Before that: commit `6110995` (21 Nov evening): Stoop Light look, GTA-convention keys and pad, weighty movement and camera,
  27 parody shop trades with per-trade windows, 20 landmarks, 28 public-domain records, people and vehicle upgrades.
  Verified by the lead on that exact tree (see its commit message). The car camera is the older 4.6 m / 1.7 m rig: the
  lower 4.1 m / 1.45 m rig hid the road behind the roof. Grid-map era style is off (`GRID_ERA_STYLE`): with it on,
  tests/unit/sim/traffic-5min gridlocks.
- Listed on 21 Nov as unreleased and unverified (much of it went out on 22 Nov): phone memory cut, physics rework,
  weather, 37 vehicle types. Red on 21 Nov: grid and real-map traffic sims, real-map draw-call tests.
- Done 21 Nov, not yet used in the game: the logo (a brownstone with a tall stoop: `docs/brand/`, rules in
  `docs/brand/BRAND.md`), new app icons and favicon; the GTA IV and V style study (`docs/reference/gta4-5-study.md`, with
  its sources file: style reference only, many numbers are marked as estimates).
- 21 Nov results the lead looked at: landmarks (20 places under invented names on the real map, `src/world/landmarks/`);
  the shared facade sheet; garment repairs (hems, cuffs, shoulders, trouser seat); player handling model with lean and
  weight (`src/entities/handling.ts`), which made keyboard steering too weak (8 sim tests red: driving-feel, vehicle-qa,
  pursuit) and must be retuned or switched off (`Vehicle.playerHandling = false`) before release.
- Cut off by the usage limit on 21 Nov with no report: GREEN2, PHONE2, CARS4, SURFACES3, HANDLING2, STORES (notes in
  `docs/swarm/tasks/`); restarted as fresh lanes under DIRECTION.md.
- People heads (FACES, 21 Nov): close-level head budget 1,400 to 3,200 triangles. What would close the gap, for the faces
  team: a player head mesh with a 1024 px texture on medium and high, eyeball and lid geometry with a face bone, an ear UV
  chart, hair shells that fade into the scalp (`docs/swarm/tasks/FACES.md`).
- Record shop: the 21 Nov RECORDS crate was reworked by RECORDS2 (see "Records" above; `docs/swarm/tasks/RECORDS.md`).
- Real map R4 (MAP4, 21 Nov night; live since early 22 Nov): 15.15 km2, 1,406 nodes, 2,360 edges, 32,601 lots in 83
  tiles, data in `roadnet-r4.json`, `roadnet-controls-r4.json`, `places-real-r4.json` (`docs/swarm/tasks/MAP4.md`). The 581
  R3 block numbers are kept (landmark sites use them): never rebuild the network without
  `src/world/data/raw/r3-block-keys.json`. Outer-ring furniture streams per tile (`propsStream.ts`); roads are built at boot.
- LANDMARKS2 and LANDMARKS3 (21 Nov night; live since early 22 Nov): 17 more real places under invented names
  (`src/world/landmarks/landmarks2.ts`, `landmarks3.ts`), 7 from open-licence Commons photos (looked at, nothing
  sampled; credited). Seven invented names still need a one-by-one web check (`docs/swarm/tasks/LANDMARKS3.md`).
- Not started: medium and high tier performance.
- Waiting on the owner: a Hugging Face token or his own
  pictures for the loading posters; a test on a real iPhone (`?debug=mem` shows memory numbers); one story voice clip
  re-bake; deleting old Vercel deployments.
