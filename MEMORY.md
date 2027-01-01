# MEMORY: what every session on this project needs to know

Read this first. It is the project's standing memory: the owner's rules, how we work, where things are, and what is open.
Update it when a rule changes or a decision is made. Keep it short; history lives in `docs/swarm/transcript.md` and the PRD.
Last full update: 26 Dec 2026; newest state: "State on 26 Dec 2026", the last section. History: `docs/swarm/history/`.

## The project in one paragraph

"GTA Bed-Stuy" is a free, non-commercial fan tribute: an open-world game of Bedford-Stuyvesant, Brooklyn, played in a
browser (desktop and phone) and as Electron apps for macOS and Windows. Three.js 0.186, Vite, TypeScript, vitest. Nearly
everything is generated in code: world, cars, textures, sound; people are open realistic models (Microsoft Rocketbox, MIT) since 26 Dec, our generated bodies the fallback. Owner: Carlos Franzetti (credited as "Carlos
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

- 1 Jan, about 00:30 UTC: "send me a SHAREABLE ARTIFACT REVIEW OF THOSE 3 OPTIONS SO I CAN SHOW BERK AND THEN WE PICK ONE AND PUSH AND DEPLOY ... PICKER ASAP". The page is written (`docs/owner/picker/index.html`: three videos a.mp4, b.mp4, c.mp4 beside it, a pick button each; names nobody); publish it with `publish_files` when the three films exist, send him the link (he shares it himself: the tools cannot), then his pick's scene goes into the release (with the ElevenLabs credit in `docs/CREDITS.md` and the credits screen, and a way to play it in the game).
- 1 Jan, about 00:12 UTC (his words): "USE Edgars VOICE AND generate the cutscene make sure its funny and he keeps running faster and more VAGINE! VAGINE!!! MOTHERFUCKING... VAGINE! and do this quick i want 3 options made in parallel by various lower token usage subagents". So: Los Fiesta's voice is now the library voice "Edgars" (Grg1wFrjwBhJwkVhkxgb; he switched to it himself in the ElevenLabs player; "Adam" is out); more shouts recorded (berk-15..18); THREE versions by Sonnet seats: CUTA "the chase" (`dropoff-a`), CUTB "deadpan long lens" (`dropoff-b`), CUTC "fast cuts" (`dropoff-c`), films `docs/owner/dropoff-A/B/C.mp4` at 12 pictures a second, 960x540, low. The box films ONE at a time (memory), so the three come one after another, not at once: told him. Seat CUTDROP built the engine (`docs/swarm/tasks/CUTDROP.md`) and was told to stop before its hour-long film. ElevenLabs this evening: about 1,740 credits; balance unknown.
- 31 Dec, about 23:35 UTC, HIS VOICE PICKS for the cutscene: "berk 2 and the deep seductive voice for me". SETTLED until he says otherwise: Berserker = the designed voice saved as "Cart Runner" (Ao379F8toZpAjvlaCItL); Los Fiesta = library voice "Adam" (cTg0Xk7oR3ftMYg8iA41). Lines recorded again (594 credits; about 1,350 spent this evening in all; balance unknown) and cut into `public/voice/scenes/dropoff/` under the same names (map in its README). He has not heard the new takes of the actual lines yet.
- 31 Dec, about 22:55 UTC, on the cutscene voices: "berks voice should be raspier and a more pronounced accent he sounds like a cross between turkish and french"; "and los voice is deeper and more sexy". So the first takes (Metin, Roger) are OUT. Sent him: three DESIGNED voices for Berk (ElevenLabs voice design from his description; preview ids zMhklxIxln4YtQHd8R9n, Ao379F8toZpAjvlaCItL, GKWtEw7RpxFwlf76q1gv; the pick must be saved with `creative_save_designed_voice` before use; previews expire) and three library voices for Los (A "Adam" cTg0Xk7oR3ftMYg8iA41, B "Whitaker" uUM6lvMQuLeFAQPcgTOo, C "Jack" CDNnnvya0Ivgdh0hMxhP). WAITING for his picks; then the lines are recorded again and the files in `public/voice/scenes/dropoff/` replaced (same names).
- 31 Dec, about 22:35 UTC, A CUTSCENE he scripted ("I want to see A 3D CUTSCENE the interaction between me and berk using elevenlabs voice (a raspy young man's turkish accent)", "Save the animation"): Berk passes Los with the cart in front of the church, asks for help ("Hey man help me pull this cart? Then I need to take stuff upstairs."), Los: "Sure bro lets do it", Berk: "Vagine!" and bolts the other way; Los: "Bro! wait"; three rising shouts; "wait"; four rising shouts; Los stops, bends over panting: "bro, wait."; Berk: "Vagine!" "I need to go to drop off service"; cut to Berk dragging the cart into the arcade; fade out, 1.2 s, fade in: Berk by the elevated train with the cart: "Vagine, Vagine!!"; cut to Pedro. Seat CUTDROP (scene id `dropoff`, video `docs/owner/dropoff-cutscene.mp4`, `scripts/dev/scene-video.mjs`). VOICES made on ElevenLabs (558 credits; his balance still unknown): Berk = library voice "Metin - Natural Bilingual" (x9l4k9f2ksZrMAwtiApc), Los = premade "Roger" (CwhRBWXzGAHq8TQ4Fs17), a stand-in and not his own voice; files and their map in `public/voice/scenes/dropoff/`. Nobody has heard them: his ears decide. ElevenLabs is not yet credited in `docs/CREDITS.md` or the credits screen: must be before this ships.
- 31 Dec, about 23:20 UTC, on the club restroom scenes: "no switch just blurred. the swich removes the blur but i dont want that to be in options its an easter egg and well figure out a convoluteds method to get that". So: NO Settings switch for these scenes (this replaces his 24 Nov "option to shut off in settings" for them; the row the lead added on 31 Dec is taken out of main.ts again; `intimateOn()` stays in code, default on); the second restroom scene is shown BLURRED; a hidden easter egg (method to be invented with him later) removes the blur. LEAD'S LIMIT, told to him again: no sexual picture is made, so what is under the blur is clothed and suggestive only (kissing, a stall door, a joke), never explicit.
- 31 Dec, about 22:35 UTC, on the ElevenLabs sample of Buck (stock voice "Bill", voice id pqHfZKP75CvOlQylNhV4, model eleven_v3): "BUCK IS GREAT". SETTLED: that voice is Buck's. His plan's credits are still unknown (about 1 credit a letter; ask before a big batch).
- 31 Dec, about 22:30 UTC, to "Shall I replace the cars you voted down with open real models?": "REPLACE THE," (cut off; the lead reads it as yes to the cars and told him so; seat CARS6: lofted cars stay as fallback).
- 31 Dec, about 22:10 UTC: on Petiski Brasiski's room behind the always-shut shutter: "Add a side door" (seat PETISKIDOOR). Also that evening: the review notes PDF shrunk on his word to 42 pages (`scripts/dev/guide/build.mjs`, `TIGHT`); ElevenLabs reconnected by him and one sample made (Buck, the stock voice "Bill", 193 credits; the account's plan and credits could not be read; waiting for his ears and his credit number); asked him whether the cars he voted down may be replaced by open real models (no answer yet).
- HIS VOTES ON THE REVIEW DECK, about 300 of them, mostly cast on 30 Dec and NOT READ BY THE LEAD UNTIL 31 Dec 21:30 UTC (seat GUIDE found them; the rule "read his votes at every check-in" was not kept during the quiet check-ins: keep it). Snapshot: `scripts/dev/guide/review-data.json`. WHAT THEY SAY:
  VEHICLES: DOWN on 35 of the cars we loft in code (sedan, SUV, hatchback, saloons, coupes, vans, police car, yellow cab, bus, pickup, limousine, hearse, tow truck, sweeper...); UP on the open-licensed real models of 26 Dec (the found car, Eighties sedan, Modern sedan, Checker taxi, Police cruiser, Small SUV, Eighties pickup, City bus) and on a few of our trucks (box truck, garbage truck, step van, ice cream truck, school bus, flatbed, food truck, beater, exotic). READING: open real models are the bar for cars now; each lofted car he voted down is to be replaced by an open-licensed model (rule 3) or rebuilt to that standard (seat CARS6).
  PEOPLE: UP on all 37 realistic people cards; DOWN on the eleven cards of the OLD bodies (Pedro, Lana, Adele, Stavros, Akira, Clem, Kyle, Margo, Remy, Hollis, the old street mix): the old bodies go wherever they still show.
  RADIO VOICES: UP on the new voices of Candace, Buck and Mr. Abernathy and on 18 others; DOWN on 14: Lorraine Static, Dana Okafor, the OLD Buck Mercer, Juniper Vale, the old Candace Prowse and Mr. Abernathy, Lucho Ventura, Cass Meridian, and the street-voice banks birdie, gcvoice, jess, linden, odessap, rick. STREET VOICES: down on passers-by 3, 7, 9, 10, 11; up on two. These are the first to be re-voiced.
  BUILDINGS: up on 29; DOWN on Saltmarsh park, Plumtree brownstone row, the brownstone row from the street, the dive bar outside and inside, the club inside (before CLUBROOM), the after-hours inside, the gym outside and inside. LOCATIONS: up on all 79. OBJECTS: down on the mailbox and the newspaper box. STATIONS: down on Soul & Funk Live. LOADING SCREENS: down on eight old text lines. TITLE MUSIC: "No vocals on any of them". TUTORIAL on a phone, his note: "Text shouldn't overlap and make it less busy it will fade away after a few seconds and only the [important] buttons stay".
- 31 Dec, about 21:10 UTC: "faces 2nds and 3rd are good for now but also sometimes make me like 25pounds fatter as the game goes on". So the face is SETTLED for now (LOSFIESTA10, both the moustache and the clean variant); do not rework it unasked. Later in a save (as game days pass) Los Fiesta is sometimes about 25 pounds heavier (FRIENDS4).
- 31 Dec, about 21:00 UTC, THE BIG GO (his words): "lets model all that stuff i sent you get arcade up to speed drop me in the game loitering and buying records and djing also. lets get that ambulance the dog the brazilian logo and also V doesnt change views when not in car. fix please. then lets start getting some free elevenlabs voices as those sound way better i think you do them on the web as a workaround. or find me something else comparable but free. get me that lovely PDF of what skills etc we need so i can help you. add a sort of todo list that coincides with our review decks and that way i can print and make notes as i listen. lets kill the robo voices theyre awful and get everything ready and push push push and deploy and then Prep me a Zip please AND as you know lets swarm up a bit and use that fable guy cuz we got a whole reset last night but also other agents lets get some work done!"
  LEAD'S READING: (1) "drop me in the game" is his YES to the face of LOSFIESTA10: it goes live (moustache as the everyday look; clean days and the grey cap come with FRIENDS4), then his loading picture is rendered again; Los Fiesta also loiters, buys records and DJs. (2) RULE 8 CHANGES on his word: ElevenLabs may be used again for voices, FREE plan only, no paid credits; its free plan asks for a credit and bars commercial use (the game is free and non-commercial: credit it in `docs/CREDITS.md` and the credits screen); no cloned voice, no real person's voice; nothing sent there carries his or the project's name (rule 6). The lead cannot use their website; the connector spends the account's free monthly characters: samples first, his ears decide, then the worst robot voices are replaced; a free comparable engine is tried beside it. (3) Fable seats are allowed again for the hard parts (his usage was reset); Sonnet seats for the rest. (4) The V key must change the camera view on foot too (bug). (5) The PDF and a printable to-do list that follows the review decks. (6) Deploy each batch when its release check is clean; then a zip for him.
- 31 Dec, about 20:40 UTC (his words). FACE: "were close mustache is lower and thicker by 24% more hair on top, not balding and 5% wider face lower lip is 7% bigger and neck is 4% longer and 9% less wide" (LOSFIESTA10). BERSERKER: "Berk will be fine with it he also thinks its hilarious. also sometimes he comes and says he has to go bring stuff upstairs and you come help me and he runs off with the cart. running and yelling 'i need to go to drop off!' vagine". So a small street bit for seat FRIENDS4: now and then he walks up, says he has to bring stuff upstairs and asks you to come and help, then runs off with the cart shouting "I need to go to drop off!" and "VAGINE!" (you may follow: a short carry job upstairs, or just the gag).
- 31 Dec, about 20:10 UTC (his words). FACE, on the two variants of LOSFIESTA8: "more grey hair and more hair and 15% thicker eyebrows and 4% higher eyebrows and sometimes a grey baseball cap and mustaches sometimes but also 20% thicker and not as fu manchu". So BOTH variants stay: some days the moustache (thicker, no long drop at the corners), some days none; some days the grey cap (seat FRIENDS4 makes the days: one body with a picture laid over it, as McBibbims' night outfit, not two bodies). BERSERKER'S SHOUT: said "VAJ-een" (the first part as in "badge", the second as "gene"); written on screen "VAGINE!"; sometimes two or three times in a row; while he walks and while he pulls the cart. It is his own shout and nothing more is said or shown about it (no reason given in the game, no joke on him, nothing about him as a person: he is real).
- 31 Dec, about 20:00 UTC, another poster of his: "HERES another street poster and maybe i want it all dirty and crooked near aftermoth [Aftersloth] maybe inside the arcade but a bit obscured by machines". In words: a comic-book cover for a vinyl night: a fat yellow slanted title with a red drop shadow ("NOFUCHSGIVEN!"), "VOL. 1 NO. 1" and a price in the corners, a torn-paper caption ("9pm-till we ... somewhere else"), a footer bar ("VINYL SESSION, NO TURKEY, NO RACIST PILGRIMS"); a woman in pearls and an orange jumpsuit with a number on it lounging on a leather sofa with a martini and a phone with a man on a video call, a skyline at night in the window, a lamp, a turntable, shelves of records; seven record sleeves fanned across the front with artists' names and joke titles about a holiday dinner; a table with a whisky, an ashtray, lines of powder, a tray of buds and cigars. LEAD'S LIMIT, told to him: the two people are drawn as lifelike, particular faces, so they are REPLACED by invented figures of our own (the lead does not say who anyone in a picture is, and a real person does not go into the game in a jumpsuit beside drugs); the sleeves carry parody names (rule 4), the joke titles may stay; the rest (title, layout, comic look, the table) is redrawn by us. Placed dirty and crooked by Aftersloth's door and in the arcade half behind a machine. With seat POSTERS.
- 31 Dec, about 19:40 UTC (his words), with a poster of his: "some more posters for the street also when you interact with discogs stream it should run the vercel deployment same goes for RA-NYC. we will also have some other repos." FACE, on version 7: "IM horrified with the current face lol, i look like a ventriloquist dummy.. lol. lets go back to the ones above but eyebrows are 20% thicker than the old one. a little bit more hair all around a bit more grey. eyebrows maybe 5% higher than now and nose is 5% longer". So versions 2 to 7 are DROPPED: the LIVE face of 27 Dec is the base again (LOSFIESTA8), with only those four changes; shown to him with and without the moustache, since he asked on 31 Dec 14:00 to remove it and "the ones above" has it. LESSON: on a likeness, change one or two things a round and show; six rounds of stacked changes drifted far from him.
  THE POSTER he sent, in words: a worn mid-century film poster for a night with two DJ names ("RASHO:MAN b2b DAYBREAKS & DONUTS", "ONLY FOR THE HEADSTRONG!!"), red brush lettering on cream paper, with photographs of a real film's actors, a real director's name and red brush characters. LEAD'S LIMIT, told to him: the words, the layout and the brush lettering may be redrawn by us for a street poster; the actors' photographs and the director's name do not go in (real people, a film's own pictures, no licence known: rules 1 and 3); ours gets drawn figures of our own.
  INTERACTIVE POSTERS: the Discogs Stream and RA-NYC posters open his own deployed apps when the player uses them (a link opened on the player's own key press, in a new tab, as STAB's card does; the addresses from his repositories).
- 31 Dec, about 19:10 UTC, with one photo: "lets put this dog in the game her name is Lalila". In words: a medium, short-haired black dog with a deep chest, soft folded ears, brown eyes, a muzzle gone grey-white round the nose and chin, a pale collar; she sits and looks up. The lead told him: most likely one of the dogs inside Coyotto; he may say if she should walk with Los Fiesta instead. Never hurt-able. Goes with seat COYOTTOIN.
- 31 Dec, about 19:00 UTC (his words). FACE: "nose is longer and bigger by 8% make the angle more dramatic for eyebrows and thicker by 11% and darker and not as wiry". RECORDS: "i want some vinyls cover art and artist names that are based on real ones. look at repARTEE repo for names and artists, and check discogs for the artwork." (LEAD'S READING: parody sleeves and parody names that nod to real ones, drawn by us; real covers are looked at, never copied; rule 4 keeps real artist names to real streams.) POSTERS: "I want posters around the game for some of my other apps and repos. Repartee being one of them. Make a poster and art for Discogs Stream and have it crooked and in the record shop and maybe one of the other bars, then i want a banner for Ra-NYC also crooked somewhere in Coyotto and also a photobooth." COYOTTO INSIDE (so it becomes a place you walk into): "theres a long bar THAT curves and its not a dj booth but there are turntables and mixer on the bar and people sometimes spin from the other side of the bar, its strange theres also a few booths like a diner and theres always a dog or two in there. also there are 3 bathrooms the larger one always has like 3-4 people". QUEUED: COYOTTOIN (the room), POSTERS (his apps: Repartee, Discogs Stream, RA-NYC; a photobooth), RECORDS3 (parody sleeves and names).
- 31 Dec, about 18:40 UTC (his words): on Berserker's shout: "as he pulls the cart". And: "i want ambulance and taxi missions like GTA had. make the fighting a bit more like GTA lets copy those mechanics and make me a step by step, illustrated PDF of everything i still need to connect SKILLS, and Blender and [cut off: asked him what else] at the end give me a few pages of maps where i need to take pics and arrows pointed at the pics we need." LEAD'S READING: paramedic and taxi side jobs in that tradition, built from scratch (rule 1: how they play is a convention, nothing is taken from any game); fighting closer to that feel (lock-on, combos, block, dodge, as COMBAT3 began); a PDF for HIM: every connection and tool still missing, one step per picture, then map pages of the neighbourhood with numbered arrows where photos are wanted (from the street checklist). QUEUE, in this order as seats free up: AMBULANCE (the vehicle and its station; running), FRIENDS4 (Berserker's shout while he pulls the cart; Los Fiesta's black outfit, grey cap and karate moves for fights, after his yes on the face), THROOP2 (the church and houses), PHOTOTEX2, SIDEJOBS (ambulance and taxi jobs; after the ambulance exists), FIGHT2, GUIDE (the PDF and photo maps).
- 31 Dec, about 18:20 UTC, fourteen photos of an ambulance (his own, at night). His words: "THE LAST batch had me doing my karate moves which will happen later when i fight with someone." "heres the ambulance from the volunteer ambulance emergency place on marcus garvey and greene." FACE (on version 5): "face is way off. 35% thicker eyebrows angled down at 73% and my nose should not break in the middle its the old nose from the goatee face. a bit more hair a bit more grey. and 35% less chin. eyes are 14% bigger". BERSERKER: "also Berkshire is turkish and sometimes he walks around screaming Vagine!" (a shout of his own, now and then; nothing else is made of where he is from).
  THE AMBULANCE, in words (the real corps's name, the city service's badge, the makers' badges and the plate are NOT copied: ours is an invented volunteer corps of the neighbourhood, an invented unit number and plate, our own blue star mark): a heavy pick-up chassis with an extended cab, white, a black push bar with a row of small lamps over a chrome grille, big square mirrors, amber marker lamps on the cab roof, chrome wheels with many studs (twin rear wheels), a step under the doors; a tall white box body with square corners, clear lamp lenses high on every side, compartment doors with chrome latches, a side door with a small window, a scene light on an arm at the front of the box; a band along the whole side of red between thin green and black stripes with AMBULANCE in white on the red; the corps's name in an arch of red letters over two straight lines, "Since" and a year in green script, a small line of the places it serves in red; a blue six-armed star on the box sides, the cab and the rear doors; AMBULANCE mirrored in red on the bonnet; the back in red and white chevrons pointing up, two rear doors with square dark windows each with a star, a white board with the name in red, a wide diamond-plate step bumper. It lives at a volunteer station on the avenue: a low white metal-sided building behind a red iron fence with a long white board sign for a first-aid school, flags on poles. Seat AMBULANCE.
- 31 Dec, about 17:45 UTC, twenty more pictures: "heres some more streets a church that replaces one of the others and some textures more photos in a minute i have a cool ambulance that i want" (the ambulance photos have not come yet: its own vehicle seat when they do). IN WORDS:
  EIGHT STREET VIEW SCREENSHOTS of Throop near DeKalb (LOOK-ONLY, rule 2: never in the repository, nothing traced): a four-storey cream-painted brick tenement with a fire escape and two shops under deep maroon awnings with gold lettering (a cafe, shut behind a gate; a wine and liquor shop with a jeweller's corner; a yellow blade sign above); a row of three-storey pale limestone houses with round-arched windows and doors, banded stone, pressed-metal cornices painted green and red, a fire escape, a bike lane with a white line on the street; a three-storey house painted dark blue-grey with white stone lintels and sills, a set-back roof deck with a rail, a grocery with a red sign and a liquor shop with a fascia of weathered wood planks; the corner with a white-painted ground floor, a small black-fronted deli and crates and bins by the wall; newer three and four-storey blocks of orange-red brick with cream brick bands and small cream diamond tiles, iron rails on the parapets, a brown steel door, window grilles, tags on the side wall; a tall blank grey rendered side wall, a wooden picket fence with a steel gate, a bus stop pole, black bins.
  THE CHURCH (his own photos, at night; "replaces one of the others", so it takes the place of an existing church landmark under an invented name): a big Romanesque church of brick once painted cream, the paint peeling to red brick in patches; a wide centre gable with patterned brick in its peak and a small arched louvre, a great blind round arch below with a thin white cross; square corner towers with small stepped stone caps, lower wings with hipped dark-red roofs and paired round-arched windows; a band of patterned terracotta, a row of five tall narrow windows with red frames over a white name board; round-arched doorways with old wooden doors at both ends; bare trees in front; a plywood site fence along the pavement, painted dark green and covered in torn posters and tags.
  THE CORNER AT NIGHT (his own): a tan brick building with a deep blue box awning, a red neon sign on a brick building across the avenue, a heap of black rubbish bags at the kerb, a signal on a long arm; a brownstone block's pavement at night with black wheeled bins, iron stoop rails and fences, strings of small lights on the stoops.
  TEXTURES (his own photos, his permission of 26 Dec covers plain surface patches): two of exposed-aggregate concrete pavement (dark grey stones in pale cement), three of rough brick painted white with thick mortar. Copies wait in the scratch folder (`tex/owner-tex-1..5.jpg`; ask him again if a restart loses them): seat PHOTOTEX2 makes tiles from them.
  TWO MORE of himself in the brown track suit (the zigzag mark on chest and thigh, hair pushed up): look-only.
  QUEUED after the four seats now running: the church and these Throop houses (seat THROOP2), the textures (PHOTOTEX2), the ambulance (when its photos come), Los Fiesta's black outfit and grey cap (after his yes on the face).
- 31 Dec, about 17:20 UTC, with nineteen photos of his own (a car, himself, DeKalb at Throop; "more photos coming right up"). His words: FACE (on version 4): "my cheekbones are a little more pronounced the eyebrows are higher up and bushier and its an angle not a double brow lol." CAR: "i want this car with the ITALO Plates in the game. Thats another outfit for me." STREET: "theres some more street images and buildings the bike lane should be that color. and petiski brasiski is that storefront which is always [shut] make a parody logo outline like the one they have either brass knuckles or an acorn or something else show me before you commit". HE PICKED (31 Dec, about 18:00 UTC, from four sketches): "Acorn logo": a salmon outline of an acorn, the nut left open on one side.
  WHAT THE PHOTOS SHOW, in words (the photos stay out of the repository; plates of other cars, people and real shop names are never copied):
  THE CAR: a late-1980s compact four-door saloon, warm metallic grey, boxy, a flat boot lid with a small lip, a black panel across the tail between wide lamps (amber over red, a clear strip inboard), a thick dark grey plastic bumper, a single tailpipe at the right, a heated rear screen with fine lines, a small round lock in the middle of the boot lid, a maker's word in small chrome letters at the right of the lid (ours is invented). Its plate reads ITALO on a white plate with a blue band on top and a yellow band below (ours keeps ITALO and the three bands; no state's name or web address).
  THE OUTFIT: a black zip work jacket with a hood, black jeans, a thin chain; his hair grey-flecked and pushed up.
  DEKALB AT THROOP: the kerb lane on the market's side is a BUS LANE painted brick red with a white edge line; on the other side a BIKE LANE painted green, a yellow line along the kerb, a white line and a hatched white buffer to the parked cars, white bike and arrow marks. A bus shelter of glass and steel with a blue end panel stands outside the market. The MARKET (ours: DeKale Market) fills the ground floor of a new seven-storey block of dark purple-brown brick with tall dark-framed windows and glass balconies; a black shopfront band with white letters and round green signs; green doors. East of it: a three-storey old red-brick house with carved stone lintels and a cornice, its ground floor the Brazilian place (ours: PETISKI BRASISKI): a black fascia with an outline logo in salmon pink beside the name in white capitals, lamps on arms above, a black roll-down shutter covered in white tags (always shut), an iron handrail and two steps; then a three-storey house painted dark grey with cream lintels over a white ground floor; then the corner, with a brick apartment block with yellow diamond tiles behind. Opposite: a four-storey grey block and a red-brick block with steel balconies, a low white-topped garage between; further east a pale four-storey block with strip windows; a new red-brick block with dark soldier courses, peach panels beside the windows and a shop on the corner (name invented); a shop wall painted with fruit and vegetables on the far corner. Litter, a small tree in a low iron fence, blue and grey bins.
- 31 Dec, about 16:30 UTC (his words): FACE, third round: "my nose isnt broken or crooked lets keep the first nose just a bit longer my mouth is also wider as is my chin. i have more hair and salt and pepper but not too grey. my sideburns are slightly longer and fade. i have a slightly rounder face 14% more. and my bottom lip is bigger like 20% more and redder, eyes are hazel and i have bushier eyebrows and they have a 160 degree angle at the end and are slightly raised so the last 20% are angled down." (Still no moustache, no receding hairline, no beard: his words of 14:00.) "lost quarter is great but make the signs a bit crooked and run down." "arcade is great but dont space them evenly and make it wider and have a few diff laserdisc youtubes for like 4 machines from lasercade". "the club is great a few more patrons and drunk people and some couple making out on the couch". A BATHROOM in the club: "there should be a bathroom where you end up selling drugs at a later mission also you go in there with some girl that was dancing with you and makeout and the second time sexy things happen but its blurred (maybe theres a code to unblur but ill think about that later,) she ends up picking your pocket when she leaves. and you have to chase her and get your stuff back because she also stole a set of keys that youll need for a mission. so this is like the second part of that mission." LEAD'S LIMIT, told to him again (as on 24 Nov): kissing is shown, clothed; the second time the door shuts and the picture cuts away (no sexual picture is made, blurred or not, so there is nothing to unblur); a Settings switch turns the scenes off. Everyone in it is an adult.
- 31 Dec, about 14:00 UTC, HIS ANSWER on the new face and a list (his words, typos kept out): FACE: "Face needs changes"; "i hate the new receding hairline and beard. you gave me please go back to the one before just remove the mustache and add a tiny bit more grey and a few loose hairs here and there sometimes i wear a grey baseball cap"; "keep the nose remove the high forehead change and its less of a angle in reality". So: the face of 27 Dec again (low hairline, stubble), NO moustache, a little more grey, a few loose hairs, the new nose kept but straighter (less of a hook), no high forehead; a grey baseball cap some of the time. Show him before it goes live, then the loading picture.
  CLUB: "make the club a bit darker dirtier and have more random less symmetrical crap on the walls diff sizes also some sofas and a few tall tables no chairs to stand and drink at also big ass speakers that knock u out for a min if u get too close they first make u dizzy and you get slow and wobbly if you stay too close you fall over".
  ARCADE: "lets add notmspackman, tadpole dash, and getterry to the arcade is there any more arcade games ive setup? maybe add a couple of laserdisc games that just STREAMS the youtube like LASERCADE DOES. I WANT SOMETHING A BIT MORE INTERESTING FOR LAST QUARTER OUTSIDE AND INSIDE. some cig smoke inside maybe and a little dude that comes and talks shit to you unless youre playing something". (Notmspacman leans on a famous character: rule 1 decides what of it may ship; YouTube only through its own player, never copied.)
  STREET: "add the taco truck to the game and coyote outside as well keep that neon sign inside somewhere" (both were already live since 10:28 UTC that day; the neon coyote sign stays, inside); "the taco truck is always on throop by coyoto and theres always some asshole outside 'sorry to bother you' then you say i dont have money they turn around try someone else and since theyre high they always turn around and ask you again"; "plumbing supply is same owners as pretzel" (asked him what "pretzel" is if no shop of that name is found).
- 29 Dec, about 22:30 UTC (relayed from his other chat, his words): "Let's do the arcade it's near coyoto here's coyoto outside photos and another street photo also add this taco truck and call it taco for". So: NEXT FEATURE is the arcade you walk into, near Coyotto (not Coyotto's inside). Coyotto's OUTSIDE from his night photos, in words: ground floor of an older tan brick building painted dark chocolate brown with raised horizontal brick bands; black fabric awning, white handwritten script, underline swoosh and a star (ours says Coyotto); big multicoloured bulbs (red, blue, green, orange) along the awning edge; recessed black door in a worn wood frame, small warm window, stickers; low black pipe railing, blue A-frame chalkboard, a locked road bike; gooseneck wall lamps; wide bare concrete forecourt; bare street tree, black hydrant with silver cap; the wall runs long and blank to the corner, fire escape above. PLUMBING BUILDING: three-storey red-brown brick corner building, dark cornice, long white banner with black block letters (parody name), two graffiti roll-down shutters, black door at left, hydrant with orange cones. TACO TRUCK: older mint-green step van, white bumper and grille surround, round headlights, green LEDs along the roof edge, white string lights on the serving side, serving window with open flap, orange lit menu board, neon ABIERTO in the windscreen, parked at a corner by a crosswalk on Throop; the real drink brand's ads on its sides are NOT copied (our own parody wrap). Its NAME came through cut off ("taco for"): ASKED him, do not guess in the game.
- 29 Dec, about 17:00 UTC, with eight photos of himself: "My face isn't the best likeness here's some more photos after I sign off on fixed let's fix the loading screen". So: Los Fiesta's face is redone (lead's job), shown to him, and ONLY after his yes the loading picture is re-rendered. What the photos show, in words: long narrow face, high forehead with a receding hairline at the temples and hair swept up and back, dark going salt-and-pepper; strong straight nose, long; deep-set dark brown eyes under dark straight brows, hooded lids, lines across the forehead; hollow cheeks with deep folds from nose to mouth; grey-and-dark stubble, full on chin and jaw, moustache joined to it; thin lips, a wry closed smile. Hair stays dark and NEAT (27 Dec).
- 27 Dec, about 22:15 UTC: "Let's push and deploy as many changes as we can soon". LOADING PICTURES, same hour: "make sure the load screens are the new [ones] delete the old ones and generate 3 more" (seat LOADART6: old flat posters and old shots out of every screen; new: Los Fiesta, Berserker, McBibbims).
- 27 Dec, about 18:50 UTC: "Yes" to handing routine work to Sonnet helpers until his weekly usage resets (start such seats with model `sonnet`: new cabinets, signs, docs, small fixes, routine checks). Hard parts stay with the lead. No Fable seats to save usage: it draws on the weekly limit faster (Anthropic's help page). Better a fresh session per job than one long one.
- 27 Dec, about 20:00 UTC, TWO NEW PEOPLE: the owner himself as **Los Fiesta** ("a DJ and a rave kid always hanging or DJing at the venues", in the record shops and walking about; he will send more outfits; hair dark and NEAT: "Darker hair looks great", then "Less messy hair the first was good"), and his friend as **Berserker Berkshire** (Turkish; around as well, "sometimes walking around pulling that cart"). Demos sent; 27 Dec, about 20:40 UTC, asked whether his friend is fine with it, he answered "put the two of us into the game": read as yes for both. Seats FRIENDS1 (street, cart) then FRIENDS2 (club decks, record shop). Then he wrote "He's in it make a side quest where he has to take the cart somewhere for a photo shoot": seat FRIENDS3, brief `docs/swarm/tasks/FRIENDS3-SHOOT.md`. Bodies: `cameo/losfiesta`, `cameo/berserker`; notes `docs/swarm/tasks/LOSFIESTA.md`. Their photos never enter the repository. His friend said yes ("He's in it"); no jokes on who he is. Credits: his games are "by Los Fiesta", STAB is by Berk Doan, nothing is claimed for the arcade as a whole.
- 27 Dec, THE ARCADE (a page of its own, not in the game yet): Pedro in a dirty arcade playing the owner's own games; Repartee stays out. Phonyix fullscreen, AassMaster widescreen, STAB by his friend Berk Doan (credited to Berk alone, linked); his own games are by "Los Fiesta", "(Carlos Franzetti)" small beneath, "Original ideas, mashed-up concepts". Source `arcade/`, notes `docs/swarm/tasks/ARCADE.md`, page https://claude.ai/artifact/VAaWytyiVocztaK1Wr31PF . OutRun's repository holds Sega ROM files: never use it.
- 26 Dec, about 13:35 UTC: "Yes" to every new game starting as Pedro (saves keep the person they have; New game makes him Pedro; `castBootLook` in main.ts). Clothes (whole outfits) not answered yet.
- 26 Dec, about 21:05 UTC (his words): "The Wax Museum should have a cool sign maybe with a Vinyl and the inside should also look more realistic like a record shop look online at [interiors] for record shops. also add some random trash throughout the streets in this neighborhood as unfortunately its not the cleanest. other neighborhoods later will have different people and different buildings and less or more trash. add a few people begging as thats also a part of life here. I want the LGBTQ crowd represented usually better dressed than everyone else but not always they often congregate at coyote bar off throop. we'll call that bar Coyotto for now. Also the hasidics must be represented same hats & suits for all the men. the women have long dresses that are always very similar but patterns and colors vary. ensure the men at least have different bodies and faces but also mostly similar beards." LEAD'S READING: seats WAXSHOP, HASIDIC, then TRASH (amount set per neighbourhood) and CROWD (begging, Coyotto). Everybody is a person first: no joke is on who they are, nobody is marked as a target, the player gets no reward for hurting them.
- 26 Dec, evening: sixty-three street pictures (five batches, repeats left out) of DeKalb round Throop, Throop down to Kosciuszko, that crossing, and Tompkins from DeKalb to Pulaski, sharp and recent, "mark them off the checklist there are plenty coming". Ticked by the lead; what they show is in words in `docs/swarm/tasks/DEKALB2.md` (seat DEKALB2 builds the first part). HIS PERMISSION, same evening: "Yes I took them you can use them at will": patches of plain surface may become textures (PHOTOTEX, joined: 14 tiles, `src/textures/photoTiles.ts`, `photoWall` and `photoGround`; not used on any building yet; `paintRoseBrick` looks like wood, redo); whole photos, people, plates, real names and graffiti never enter the repository or a build. This covers his own street photos only, not Street View screenshots (rule 2) and not pictures of people.
- 26 Dec, evening, SIGNS: "I want the store signage to be varied and more original at least a few diff types." The record shop WAX DELI becomes **The Wax Museum** (this replaces his 21 Nov "keeps its name"). Names for existing delis and bodegas, as he corrected them ("Nee" on purpose): New Fresh Deli, Deli A Fresh Nee II, The Fresh New New York Deli, Mr. Nee Fresh Deli III, Bodega King II, King II Bodega Queens Organic; "absolutely have two across the street from each other or three down the block in bed stuy style", the one at Kosciuszko and Throop included. Joined: SIGNS2 and SIGNS3 (twelve kinds of sign, seven OFL sign fonts in `public/fonts/signs/`).
- 26 Dec, afternoon, A CAMEO: a club promoter who goes by **McBibbims**, nothing before it (final, an alias the person asked for: use no other name anywhere, and never say who he is; if a real name comes up in chat it is never written down), promoting "some after Hours party from 4a-10a called Afterloft". The owner on the second version of the model: "He looks amazing", and the person is fine with it under the alias. So the look is SETTLED and he may go live once the full check is clean. He cannot be hurt; no jokes on him as a person.
- 26 Dec, 09:40 UTC: "Let's do it commit all new changes push them merge everything go live and deploy and then we continue working after updating all Md files". See "State on 26 Dec". The release check still stands before every deploy.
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
  record shop (WAX DELI kept its name until 26 Dec: now The Wax Museum). The record shop should stock "real records": parody sleeves, artists and titles,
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

## State on 26 Dec 2026 (this section is the truth about now)

- PHOTOTEX2 done 1 Jan 20:50 UTC (NOT released; `docs/swarm/tasks/PHOTOTEX2.md`): tiles `paintCreamBrick`, `paintPeelBrick`, `walkAggregate` (made, placed nowhere) from his photos; `owner-tex-5.jpg` is a picture of him, not a texture (unused; the second pavement photo is missing: ask him); the church's walls and patches redone (soft ragged edges, real brick; the lead's eye: the patches are now small even blotches, the old large shapes are gone: before and after sent to him, HIS CHOICE which stays or a mix); name board still St. Osric's (asked); J is a rebindable action, in help and the rebinding screen. Low, church front 351k triangles and 127 draws by the seat. Not seen: medium, high, night, phone, J pressed in the game. Machine restarted a fourth time 20:21 UTC.
- REVIEW10 done 1 Jan 16:55 UTC (`docs/swarm/tasks/REVIEW10.md`): fixed a throw mid-film that left input shut; cutscene voices now follow the Voices volume (main.ts); the film's speaker label is 'Berserker' (was his first name). OPEN, low: radio and ambience not ducked under the lines; `public/voice/scenes/dropoff/README.md` ships with voice ids and notes (trim before release); after his pick delete the two unpicked variant files; no cause found in code for the 7 GB page. Machine restarted a third time 16:21 UTC. Next review about 2 Jan 05:00 UTC.
- CUTPREP done 1 Jan 13:25 UTC (NOT released; `docs/swarm/tasks/CUTPREP.md`): `DROP_CUT_ID` in `src/game/npc/dropCut.ts` is the ONE line to set to his pick (now `dropoff-c`); the film plays once in place of Berserker's first street ask (real map, not phone tier, skippable, never in a mission, car, indoors or wanted; "seen" is per device, New game resets); ElevenLabs credit is in `docs/CREDITS.md` and `src/ui/creditsData.ts`; single file 10,977,641 bytes by the seat. NOT VERIFIED: sound, the full film from the trigger (a page left playing it under software rendering reached 7 GB: try on real hardware), touch and gamepad skip. ElevenLabs terms: the pricing page shows a commercial licence only from the Starter plan; the help page with the exact attribution wording refused us (403), so the wording is not confirmed; whether the library voice "Edgars" is a consented clone of a real person is unknown (rule: no real person's voice): ASK him to look at the voice's page. Machine restarted again 12:21 UTC; autosave restarted.
- CUTSCENE PICKER created 1 Jan 01:47 UTC: https://claude.ai/artifact/NzUxFCPAvebzVc6y5wXYUQ (slug `b2168878-6afc-4a0e-9b8f-afda4a21d7a1`, version `1798778881-ba10` since 04:48 UTC; files index.html, a.mp4 (second take), b.mp4, c.mp4 (second take, neck fixed); all three seats done; WAITING for his and Berk's pick; disk was full at 04:45 (626 MB): the voice-model cache in the scratch folder was deleted, fetch again when VOICES starts; the import cycle in `dropSceneB.ts` is fixed (stage and shots built on first use; all five scene test files pass, tsc clean, 1 Jan 08:40 UTC); machine restarted about 08:21 UTC, autosave restarted). Private to him until he shares it.
- HIS DECK VOTES: read with `db_query` on slug `27d89129-72c2-40b4-9a41-ffb807b769f5`, collection `marks` (306 on 31 Dec 20:25 UTC, none new since the snapshot).
- LIVE since 22:21 UTC, 31 Dec: `183b2a90`, round 45 (Vercel READY; tree of `166f077c`, release check CLEAN, four boots, desktop real 429k triangles and 201 draws, single file 10,973,157 bytes): SIDEJOBS (J in an ambulance or a cab: paramedic levels, taxi fares; `VITE_SIDEJOBS=0`; J is not in the rebinding screen or the help; only seen with the car placed beside targets), THROOP2 (his church in place of St. Osric's on Gates Avenue, name board still the old invented name; Throop houses 100 to 200 m north of DeKalb; `VITE_THROOP2=0`; brick patches look cut out: redo), REVIEW9's fixes (`docs/swarm/tasks/REVIEW9.md`: ITALO kept across a save, people and dogs in Coyotto push you off, `cameo-check` demands the body files, `nodsTo` names out of the build). ASKED him: is Gates right for the church. NEXT: FIGHT2, PHOTOTEX2, the club restroom mission, VOICES, Los's loading picture, the transcript. Next review about 1 Jan 10:00 UTC.
- WAS LIVE since 19:56 UTC, 31 Dec: `494d51f3`, round 44 (Vercel READY, read after the push; its tree is `3506f77b`, release check CLEAN: every folder, four boots, desktop real 435k triangles and 203 draws, phone real 281k and 102, single file 10,972,412 bytes; made with `git commit-tree`): COYOTTOIN (walk into Coyotto 15 to 4: curved bar with decks, booths, photobooth, three bathrooms, Lalila; `VITE_COYOTTOIN=0`), Los Fiesta's face LOSFIESTA10 and FRIENDS4 (moustache or clean, black outfit, grey cap, heavier days from day 10, loitering, buying a record, karate idle; Berserker's shout and the drop-off job), ITALOCAR (on the open Eighties sedan; maker VELLORA), AMBULANCE (Stoopside Volunteer Ambulance Crew, station at Marcus Garvey and Greene; `VITE_AMBULANCE=0`), DEKALB3 with Petiski's side door (`VITE_DEKALB3=0`), CARS6 (26 of the 35 voted-down cars on 14 open models by Daniel Zhabotinsky, CC BY 4.0, medium and high only; `VITE_CARS6=0`; none found for city bus, rear-engine coupe, convertible, wedge truck, limousine, hearse, tow truck, sweeper, bucket truck), POSTERS (five posters, three open his apps; 20 parody sleeves; `VITE_POSTERS=0`), CLUB4 (crowd, drunks, couple, restroom `club:wc`; no Settings switch on his word), ARCADE4, VFIX (V cycles views on foot). Notes per seat in `docs/swarm/tasks/`. NOT SEEN BY ANYONE: sound (siren), hand play, phone, a real graphics card, the app links opening. OPEN: a save made inside ITALO reloads as an old sedan; ITALO's grey reads silver; the sold-back crate; `cameo-check.mjs` should demand the .glb files; you walk through people in Coyotto; ragged open doors on two open models; DeKalb fruit wall and strip-window block not built; asked him about the powder lines on the comic poster. NEXT: SIDEJOBS (ambulance and taxi jobs), FIGHT2, THROOP2 (church), PHOTOTEX2, the club restroom mission (blur plus easter egg, clothed only), VOICES (Buck on ElevenLabs once his credit count is known; a free engine beside it), REVIEW9, loading picture of Los with the new face, transcript.
- WAS LIVE since 16:26 UTC, 31 Dec: `f3a1ab36`, round 43 (Vercel READY; its tree is `79e20598`, which passed the release check; the deploy commit was made with `git commit-tree` because the checked commit carried a WIP message, then merged back into the branch): CLUB3 (darker club, wall clutter, sofas, tall tables, 3 m speakers that daze: `src/world/interiors/speakerDaze.ts`, `src/core/playerDaze.ts`), ARCADE2 (TADPOLE DASH, GET TERRY with a DRAWN head, two laserdisc machines that stream YouTube's own player; PHONYIX starts fresh), ARCADE3 (a louder shopfront, a grubbier room, smoke, Lil Dee who talks trash), STREET2 (taco truck always beside Coyotto, Augie who asks again, the neon coyote in the window, PRETZEL PLUMBING SUPPLY). Single file 10,946,749 bytes. HELD BACK: NOTMSPACMAN (it is the original game's character, ghosts and maze: rule 1; told him); Get Terry's real photo head (a real person, heads burst: asked him who Terry is and whether he agrees; `scripts/dev/arcade-ports/get-terry.py <repo> --photo` restores it); Los Fiesta's face (version 4 of 31 Dec waits in `scripts/dev/losfiesta-next/`, sent 16:55 UTC; a grey cap some days is promised after his yes). Laserdisc uploads are fans' (Dragon's Lair, Space Ace): rights not confirmed, told him. IN THE WORKS: ARCADE4 (crooked signs, wider uneven room, four laserdiscs), CLUB4 (more patrons, drunk people, a couple kissing, the restroom `club:wc`), then a mission seat (the dancer, the restroom, the picked pocket, the chase for the keys; kissing shown, the rest a cut-away).
- WAS LIVE since 13:25 UTC, 31 Dec: `a95d7aca`, round 42 (Vercel READY): REVIEW8's fixes (`docs/swarm/tasks/REVIEW8.md`): a prompt at the taco window (F), no sale after 4, no black screen when an arcade game fails to load, a lighter arcade front. Release check CLEAN with the deploy-source build, single file 10,931,249 bytes. OPEN from it: the Coyotto corner on low is 260 draws at night (220 allowed; round 41's pieces are about 3 of them: the corner itself is heavy), PHONYIX resumes an abandoned game, a taco bought mid-mission shows no line. Next review about 1 Jan 01:00 UTC if new code lands. STILL WAITING for the owner: his yes on Los Fiesta's new face (then the loading picture), the taco truck's full name.
- WAS LIVE since 10:28 UTC, 31 Dec: `b875c69d`, round 41 (Vercel state READY, read after the push). Before it `44c41fd8` passed the release check but its build FAILED ON VERCEL (`.vercelignore` left out `arcade/`, which the game now imports); fixed, and the release check now also builds from the tree as Vercel gets it (`scripts/dev/deploy-source.py`, step "deploy-source build"). LESSON: after every deploy read the deployment's STATE, not only that one exists. Round 41 is: LOST QUARTER, the arcade you walk into (Throop west, lot 3017910048; `VITE_ARCADE=0`; hosted and native only; `docs/swarm/tasks/ARCADEIN.md`), Coyotto's outside from his photos (`VITE_COYOTTO2=0`), DRIPP & SONS PLUMBING SUPPLY next to the arcade (`VITE_PLUMBING=0`), the taco truck over the Van Buren corner, 18 to 4 (`VITE_TACO=0`; name in `TACO_TRUCK_NAME`, now "TACO FOR", his words as they arrived: ASKED him for the full name). Release check CLEAN, four boots, single file 10,931,156 bytes. NOT in it: Los Fiesta's NEW FACE (LOSFIESTA2 in `scripts/rocketbox-losfiesta.mjs`, `hairAt`; baked files wait in `scripts/dev/losfiesta-next/`; picture sent 31 Dec; goes in only on his yes, THEN the loading picture `p3_los.py` is rendered again). The avatar sources (Male_Adult_08, 10, 20 from microsoft/Microsoft-Rocketbox) live only in the scratch folder: fetch again after a restart. Low setting at the Coyotto corner is over budget (245 to 294 draws at night; it was 263 before). Weak: quarters are an item ($1 buys four), games ignore the volume setting, no prompt at the taco window.
- WAS LIVE since 03:03 UTC, 28 Dec: `7aa445fd`, round 40: REVIEW7's fixes (`docs/swarm/tasks/REVIEW7.md`; next review about 14:00 UTC). Release check CLEAN, four boots, single file 10,930,261 bytes. The lead told the owner: no new feature until he picks (waiting ideas: outfits for Los, the Tadpole Dash machine, the arcade inside the game, walking into Coyotto).
- WAS LIVE since 02:10 UTC, 28 Dec: `a52ca932`, round 39: realistic club crowd, bartender behind the bar, DJ Sloth on the stage, the Golden Hour print in the pause menu under Stats (CLUB2). Release check CLEAN, four boots, single file 10,930,261 bytes.
- WAS LIVE since 00:46 UTC, 28 Dec: `c7c4f725`, round 38: Golden Hour (Berserker's photo shoot, `src/game/npc/friendsShoot.ts`), seven painted loading pictures on loading, title and credits (old posters and shots deleted; the cameos' pictures live in `cameo/<folder>/painted/`), Los Fiesta in The Wax Museum (13 to 15) and on the decks (Monday, Friday, Saturday, 22 to 2; the club opens at 23 behind its password), the club room rebuilt (`clubDress.ts`). Release check CLEAN first time, four boots, single file 10,927,287 bytes. Next: the 12-hour review (REVIEW7, overdue), dead scripts of the old posters (`scripts/dev/posters/`, `title-art-shots.mjs`, `title-art-grade.py`, `shots-plan.mjs`).
- WAS LIVE since 22:41 UTC, 27 Dec: `b20b2425`, round 37: Los Fiesta and Berserker Berkshire on the street (`VITE_FRIENDS=0` leaves them out), the cart on Monday, Wednesday and Saturday, 10 to 17, east Throop. Release check CLEAN, four boots, single file 10,913,609 bytes.
- WAS LIVE since 16:39 UTC, 27 Dec: `997cb191`, round 36, on the owner's "Yes, go live": Coyotto (Throop at Van Buren, z 147, outside only; `VITE_CROWD=0` leaves it out) with its evening crowd, five regulars asking for change, the Hasidic men, women and boys, people in twos and threes (`PEDS_TOGETHER`), street jobs offered sooner. Release check CLEAN, four boots, single file 10,913,472 bytes; every people file loads from the live site. REVIEW6 done 27 Dec 09:00 UTC (`docs/swarm/tasks/REVIEW6.md`), next about 21:00 UTC. OPEN from it: Reset (not New game) keeps the regulars' grudges until a reload; the weekday is not saved (every reload is Monday); `bodyFor` may pin a body per regular on low machines. Offered to him, not answered: buses and cyclists on DeKalb; walking into Coyotto. NEXT PHOTOS WANTED: DeKalb between Tompkins and Throop, both sides.
- WAS LIVE since 09:36 UTC, 27 Dec: `d9f5fd93`, round 35: traffic that does not jam (TRAFFIC3: ten seeds a map, no jam, red run, knock-down or car in a building; long vehicles go straight where they can; a car with a driver is passed after 12 s of standing), and people in groups follow the player (REFILL). Release check CLEAN on the third try, four boots, single file 10,907,422 bytes.
- WAS LIVE since 01:37 UTC, 27 Dec: `de5f0f83`, round 34: DeKalb and Throop houses from his photos (`VITE_DEKALB2=0` off), DeKalb's bus and bike lanes (`VITE_LANES=0` off), the Wax Museum's record and room, street trash (level per neighbourhood in `src/world/data/litterLevels.ts`, Bed-Stuy 0.65, real map only, bags out Monday and Thursday evenings), the tyre shop sign. Release check CLEAN, four boots, single file 10,904,830 bytes.
- WAS LIVE since 22:06 UTC, 26 Dec: `6f705988`, round 33: twelve kinds of shop sign, The Wax Museum's name, the rival delis. Release check CLEAN, four boots.
- WAS LIVE since 20:56 UTC, 26 Dec: `2f224aef`, round 32: McBibbims and the Afterloft (two outfits), hands that hold things, New game and Reset start clean, Mission passed banner. Release check CLEAN, four boots, single file 10,849,971 bytes.
- WAS LIVE since 17:57 UTC, 26 Dec: `9ceff372`, round 31: no grey band across close walls (HAZEBAND). Release check CLEAN, four boots. Asked him to look at medium or high on his Mac.
- WAS LIVE since 14:28 UTC, 26 Dec: `c8ce5325`, round 30: every new game starts as Pedro. Release check CLEAN, four boots, single file 10,841,664 bytes. McBibbims joined (squashed): 9 p.m. to 4 a.m. with flyers by WAX DELI and the club, host at the Afterloft door 4 to 10 a.m., job "Doors at Four", never hurt; on in hosted builds, `VITE_MCBIBBIMS=0` leaves no trace (`scripts/dev/cameo-check.mjs`); files in `cameo/rocket/`, notes `docs/swarm/tasks/MCBIBBIMS4.md`. HAZEBAND joined: AO, haze and depth of field read the colour render's own depth (`src/render/SceneDepth.ts`), not a stand-in scene built at boot; the band across close walls is gone and medium draws about 10 percent fewer triangles; never seen on a real graphics card. The cameo's CLOTHES, owner 26 Dec: "Yellow absolutely and at night let's go with all black except the shirt" (the end of the line was unclear, asked him about the shirt): light yellow coat and hat at the Afterloft door 4 to 10 a.m., all black at night (MCBIBBIMS5, joined, plaid shirt in both, pictures sent); the navy version does NOT ship. No tattoos on his hands (neck stays). HANDS, owner the same evening: no finger bones, "playmobil or lego kind of situation, thumb vs everything else", for flyers and for guns: seat HANDS2 (baked shapes open, fist, grip, gun; the gun one was never used; a pinch for flat things is new; HANDS3 fixed pistol, phone, brick; hand places are stored per body in the index rows, `hold`, or loading freezes 1.3 s a person: after a bake run `WRITE_HAND_FIT=1` with `rocket-hand-fit.test.ts`).
- WAS LIVE since 13:27 UTC, 26 Dec: `84819934`, round 29: shop mirrors, no elevated line indoors, Kosciuszko dishes and signs (BUGS26). Release check CLEAN, four boots, single file 10,824,686 bytes.
- WAS LIVE since 12:10 UTC, 26 Dec: `2d5a4961`, round 28: Lana again, the red car and Margo on the loading screen, FOUR pictures in all (the commit message says five: wrong). Release check CLEAN, four boots (desktop real 446k triangles, 227 draws; grid 422k, 215; phone real 271k, 92; phone grid 190k, 93), single file 10,824,305 bytes.
- WAS LIVE since 11:47 UTC, 26 Dec: `a01681ce`, round 27: Kosciuszko from the residence to Marcus Garvey rebuilt with front.ts (KOSC2, `KOSC_EAST_ON`), night windows that differ there and on Throop. Release check CLEAN: every folder, four boots (desktop real 446k triangles, 227 draws; grid 398k, 215; phone real 271k, 92; phone grid 191k, 93), single file 10,823,848 bytes. Weak: two signs behind trees, dishes like cones, few panes in the Gothic windows.
- WAS LIVE since 11:02 UTC, 26 Dec: `37959e25`, round 26, EVERYTHING FROM THE NIGHT, on the owner's word of 09:40 UTC ("merge everything go live and deploy and then we continue working after updating all Md files"; the lead read it as a yes to the
  loading pictures and the four faces too). Release check CLEAN: every folder, four boots (desktop real 447k triangles, 221 draws; grid 454k, 215; phone real 272k, 94; phone grid 191k, 93), single file 10,823,848 bytes. All on: realistic people on low, medium and high
  (`ROCKET_DEFAULT`, Settings "People: New / Classic", `?rocket=0` off), faces of Odette, Clem, Akira, Adele, Pedro and Lana on the loading screen, six DeKalb shops, Throop as it is today (`FACADE_KIT_ON`), street life (`NPC_LIFE_ON`).
  Before it: round 25 `8a145f5b` (09:34 UTC, show music, street surfaces), round 24 `6f5de515` (07:52 UTC, the radio). Always check `git log origin/master -1`.
- PHONE LINK sent to him: https://gta-bedstuy.vercel.app/?rocket=1&debug=mem . CLOTHESOPT is done (`docs/swarm/tasks/CLOTHESOPT.md`, prototype only, nothing in the game): the lead recommends A, a person's own head on another realistic body's whole outfit (about 18 for Pedro, 11 for a woman; shops would sell whole looks). WAITING FOR HIS CHOICE before anything is built.
- OFF ON PURPOSE: realistic people on phones until his own test (`?rocket=1&debug=mem`); venues; Pedro's story.
- MEASURED on 26 Dec with everything on, real map, software box: low 414k triangles, 201 draws, about 44 MB of people pictures; medium 940k, 351, 131 MB; high 1,131k, 461, 195 MB. No page errors. No real graphics card, no real phone.
- OPEN:
  - REVIEW5 (`docs/swarm/tasks/REVIEW5.md`, 26 Dec 20:30 UTC): the AO half of `AoProxy.ts` is dead code; the cameo's body stays loaded once met. 
  - The play script (`npcmind-play.mjs`) runs the page out of memory (5.6 GB with our OLD people too) because it holds the page for a minute at a time and the browser never collects; `scripts/dev/rocket-leak.mjs` lets it breathe: flat at 1.3 GB for 5.5 minutes with new people and street life. Not a leak. 18 game minutes played with the old people: a job done, failed, withdrawn and saved over, doors clear, no errors.
  - Try-on in shops has long steps under the test tool (`SHOPLOOK2.md`). Shop mirrors, the elevated line indoors, Kosciuszko's dishes and two signs: fixed by BUGS26 (`docs/swarm/tasks/BUGS26.md`).
  - Clothes on realistic bodies are part of the body: only colours and hats change. Bring him options with pictures. Teenagers and the Hasidic neighbours keep our old bodies. No heavy woman and no older Black face in the source set (two are aged by us).
  - Loading pictures of Stavros, Odette and the elevated-train corner not made. SCENES2 waits as `docs/swarm/tasks/SCENES2.patch` (staging unseen, mouths only on old bodies).
  - His M4 Mac: speed never measured there. Ask for the `?debug=perf` text.
- WAITING FOR HIM: which Buck and Flip version he likes (`docs/swarm/voice-samples/2026-12-26-human/`, sent 09:53 UTC; the player cannot yet play per-line level, breaths and overlaps); CULL's safe list (`docs/swarm/tasks/CULL.md`: nothing deleted);
  the phone test; votes on the review deck and radio page; three ElevenLabs demo voices; native download up to about 500 MB; phone jobs of 60 to 90 seconds in landscape; Higgsfield credits; Remote Control for his Mac; LinkedIn address (`OWNER.linkedin`); SUV heights; more parked cars.
- REVIEW PAGES: deck https://claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA, radio https://claude.ai/artifact/1E949jgsj5ebvtHaYrHwxZ, street checklist https://claude.ai/artifact/2685uj7tfTSvzccQQMCtEe. Read his votes at EVERY check-in: on 26 Dec four votes waited six hours.
- SETTLED, do not ask again: title track A; the look of the realistic people, their knees, this Pedro; painted loading style; keep the real brick; potholes 1.75; tutorial short; aiming as it is; 60 a second; loudness cut; fights quick; people at 100 percent.
- LESSONS of 27 Dec: a test that "fails now and then" on several seats is a fault until the cause is known (the soak test counted half-built tiles; street jobs dried up at kerbs; two traffic seeds were lucky); a seat that changes driving must run `tests/unit/entities` too; a test that sets a private clock by hand hides that the clock never gets there; this machine is restarted now and then (check `uptime`), and the autosave loop dies with it.
- LESSONS of 24 to 26 Dec: a shot script that stands the player at the camera must hide him (the "black oval over Throop" was his own hair in the lens); a test that waits for a timing changes when a rule adds time (story bulletin); skin weights in 255ths must be made to add to one or vertices fly off; a bake that decimates must be checked for limb girth;
  the box is shared: give build folders the seat's name, a release check wants a quiet box; unmerged seat branches live only here, so join them (off) or keep a patch in `docs/swarm/tasks/`.
- Older releases, numbers and lessons in full: `docs/swarm/history/memory-2026-12.md`; November: `docs/swarm/history/memory-2026-11.md`.
