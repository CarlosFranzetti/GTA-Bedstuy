# HOSTSAMPLES lane: voice samples for every other host (29 Nov 2026)

Status: DONE on 29 Nov: 27 voices sampled (A and B for all, C for four). Files and measures in the output folder README.


Samples only. Nothing under `src/` or `public/` is changed. Output folder: `docs/swarm/voice-samples/2026-11-29-other-hosts/`.

Left out on purpose (the owner chose, another lane records them): Buck Mercer (Chatterbox), Mr. Abernathy (Blend), Candace Prowse (Current). Mr. Abernathy from Macon (a Group Chat caller) follows the owner's Abernathy choice.

## How the voices were counted

- Voice = one character. A character who speaks in several shows (Lorraine, Boards, Trent, Dana) is one voice; lines are summed over `voice/shows/*.ts`, `shows/extra-shows.json`, `talk/script*.json` (including the Group Chat bits), `announcer/scripts.ts`, `sc/djLines.ts`, `voice/shows/djs.ts` and `announcer/stationHosts.ts`. Counts are line counts of the written scripts, not minutes.
- About 75 distinct speaking voices exist on the dial (35 in the cast outside the three chosen, about 25 Group Chat callers and ad voices, the Group Chat's own cast of 4, 6 live-station hosts). The brief says sample the 24 with the most lines. Top 22 by lines are below; the other 5 live-station hosts (20 to 21 lines each) tie at the cut-off and are added because the live-station hosts are the voices that today have no recording at all, so 27 are sampled. Everyone else follows a group, below.
- "Today" means what the code does now: Kokoro (live in the browser only on a fast device, baked clips for the DJ copy) or the browser's own speech voice with a pitch and rate per role (`TalkPlayer.PROFILE`, `cast.ts` fallback, `stationHosts.ts`, `personas.ts`). Voices with no recording get their Option A from the nearest fitting Kokoro preset (chosen from the character description, stated per voice).

## WBSY Talk and its ads (talk-show cast)

| Voice | Character (as written) | Today | Lines | Option A | Option B (blend) | C |
|---|---|---|---|---|---|---|
| `lorraine` Lorraine Static | Late-night host of The Late Shift. Learned everything at the barbershop and on the church steps. Warm, sharp, tired. Woman, middle-aged. | Kokoro af_bella x0.98 when the live engine runs; otherwise the browser speech voice (role host, pitch 0.95, rate 0.98); WBSY Talk's own script (script.json) is browser speech voice only (host, pitch 0.82, rate 0.98) | 94 | af_bella x0.98 | af_bella 50 + af_river 30 + af_sarah 20 x0.94 |  |
| `trent` Trent Voiceover | Commercial and station announcer. Every product is life-changing and the disclaimer is a blur. Big, bright, fast. Man. | Kokoro bm_lewis x1.08 when the live engine runs; otherwise the browser speech voice (role announcer, pitch 1.05, rate 1.2); WBSY jingle and announcer segments in script.json: browser speech voice only (announcer, pitch 1.05, rate 1.2) | 77 | bm_lewis x1.08 | am_michael 50 + am_adam 30 + bm_george 20 x1.1 | Chatterbox |
| `dana` Dana Okafor | WBSY news anchor. Reads the blotter in a voice that has seen it all and filed it. Woman, dry, even. | Kokoro af_sarah x1.04 when the live engine runs; otherwise the browser speech voice (role announcer, pitch 1.0, rate 1.12); the News Desk in script.json: browser speech voice only (announcer) | 54 | af_sarah x1.04 | af_sarah 50 + af_nova 30 + bf_emma 20 x1.02 |  |
| `boards` Boards | The producer and sidekick. Knows where the mute button is. Reads the fine print nobody asked for. Man, quick, dry. | Kokoro am_liam x1.08 when the live engine runs; otherwise the browser speech voice (role sidekick, pitch 1.18, rate 1.04); in script.json: browser speech voice only (sidekick, pitch 1.18, rate 1.04) | 42 | am_liam x1.08 | am_liam 50 + am_echo 30 + am_eric 20 x1.06 |  |
| `noelle` Noelle Voiceover | Second commercial voice: silky, reassuring, slightly sinister. Woman. | Kokoro af_heart x1.04 when the live engine runs; otherwise the browser speech voice (role announcer, pitch 1.2, rate 1.14) | 39 | af_heart x1.04 | af_heart 50 + af_jessica 30 + bf_lily 20 x0.98 |  |
| `juniper` Juniper Vale | Wellness podcaster, six months in the neighbourhood. Speaks in gentle imperatives. Woman, 30s, soft. | Kokoro af_heart x1.0 when the live engine runs; otherwise the browser speech voice (role sidekick, pitch 1.25, rate 0.94) | 30 | af_heart x1.0 | af_heart 45 + af_aoede 35 + af_sky 20 x0.94 |  |
| `declan` Declan Frye | Startup co-host. Turns every feeling into a pivot. Man, 30s, upbeat, earnest. | Kokoro am_echo x1.0 when the live engine runs; otherwise the browser speech voice (role host, pitch 0.95, rate 1.0) | 29 | am_echo x1.0 | am_echo 50 + am_eric 30 + am_puck 20 x1.04 |  |
| `garrett` Garrett Lyle-Voss | Developer guest in a fleece vest. Calls evictions "transitions" and gentrification "curation". Man, smooth, 40s. | Kokoro am_eric x1.0 when the live engine runs; otherwise the browser speech voice (role host, pitch 0.9, rate 1.0) | 24 | am_eric x1.0 | am_eric 45 + am_adam 35 + am_michael 20 x0.96 |  |

## The Group Chat 99.9

| Voice | Character (as written) | Today | Lines | Option A | Option B (blend) | C |
|---|---|---|---|---|---|---|
| `odessap` Odessa Pruitt | Host of The Group Chat, born on Hancock Street. Quick, funny, a little exasperated, the one who says no. Woman, 40s. | Browser speech voice only (role host, pitch 0.82, rate 0.98); no recording | 204 | af_jessica x1.02 | af_jessica 40 + af_bella 35 + af_river 25 x1.0 |  |
| `linden` Linden Aldous | Co-host, four years in the neighbourhood and sure it counts. Earnest, gently pompous, makes the daft suggestions. Man, 30s. | Browser speech voice only (role sidekick, pitch 1.18, rate 1.04); no recording | 147 | am_echo x1.02 | am_echo 40 + am_liam 35 + bm_daniel 25 x1.0 |  |
| `pat` Pat, the producer | In the booth. Insists, calmly and in every way, that Pat is a person. Customer-service calm. Gender not stated. | Browser speech voice only (role announcer, pitch 1.05, rate 1.2); no recording | 34 | af_sarah x0.96 | af_sarah 50 + af_sky 30 + af_nova 20 x0.96 |  |
| `gcvoice` Group Chat station voice (jingle, time check, parody notice) | The station's own voice: chipper jingle, deadpan time checks, the parody notice. Woman or neutral, bright. | Browser speech voice only (role announcer, pitch 1.05, rate 1.2); no recording | 61 | af_nova x1.06 | af_nova 50 + af_alloy 30 + af_jessica 20 x1.06 |  |

## Live-station hosts (real public streams)

| Voice | Character (as written) | Today | Lines | Option A | Option B (blend) | C |
|---|---|---|---|---|---|---|
| `mo` Mo Clement | Unhurried night-shift hip hop and R and B host, voice like a low bass line, leaning on a car outside the bodega. Man, 30s. | Browser speech voice only (role caller, pitch 0.88, rate 1.0); no recording | 23 | am_adam x0.92 | am_adam 50 + am_michael 30 + bm_george 20 x0.9 |  |
| `birdie` Birdie Lowe | Retired record-store clerk who filed every soul record under "love". Sweet, unhurried, a little scandalised, calls you sugar. Older woman. | Browser speech voice only (role sidekick, pitch 1.12, rate 0.94); no recording | 21 | af_kore x0.9 | af_kore 50 + af_river 30 + af_bella 20 x0.88 | Chatterbox |
| `ambrose` Ambrose Fitch | Free-form-radio host who has lost track of the day and is delighted. Dry, wry, a little academic. Older man. | Browser speech voice only (role host, pitch 0.8, rate 0.9); no recording | 21 | bm_fable x0.92 | bm_daniel 50 + bm_george 30 + bm_fable 20 x0.9 | Chatterbox |
| `jess` Jess Varga | Indie and rock host who talks from the back of the room. Keeps it short, like a punk song. Woman, 30s, relaxed. | Browser speech voice only (role sidekick, pitch 1.0, rate 1.06); no recording | 21 | af_sky x1.04 | af_sky 40 + af_nicole 35 + af_aoede 25 x1.04 |  |
| `rick` Rick Marquee | 80s radio host, all synths and hair, rewinds your heart with a pencil. Man, 40s, bright. | Browser speech voice only (role announcer, pitch 0.95, rate 1.14); no recording | 21 | am_liam x1.1 | am_liam 40 + am_puck 35 + am_fenrir 25 x1.1 |  |
| `harriet` Harriet Moss | Calm, precise public-radio dial host. Quiet complete sentences, never a joke over the newsroom. Woman, 50s. | Browser speech voice only (role announcer, pitch 1.0, rate 0.96); no recording | 20 | bf_isabella x0.94 | bf_isabella 50 + bf_emma 30 + bf_lily 20 x0.94 |  |

## Music-station DJs and announcers (SoundCloud stations)

| Voice | Character (as written) | Today | Lines | Option A | Option B (blend) | C |
|---|---|---|---|---|---|---|
| `deja` Deja Fontaine | Warm late-night house host, talks from the edge of the dance floor, calls everybody family. Woman. | Kokoro af_nicole x0.95 (baked clips for DJ copy); announcer scripts: browser speech voice (role sidekick, pitch 1.08, rate 0.98) | 75 | af_nicole x0.95 | af_nicole 50 + af_heart 30 + af_river 20 x0.92 |  |
| `odell` Odell Reverb | Slow deadpan dub selector. Bass is weather, the speaker stack is a roommate. Man. | Kokoro bm_george x0.85 (baked clips for DJ copy); announcer scripts: browser speech voice (role host, pitch 0.7, rate 0.84) | 75 | bm_george x0.85 | bm_george 50 + am_onyx 35 + am_michael 15 x0.82 |  |
| `tayo` Big Tayo | Hyped stoop-side MC who never met a pause he did not fill. Man. | Kokoro am_puck x1.12 (baked clips for DJ copy); announcer scripts: browser speech voice (role caller, pitch 0.92, rate 1.16) | 75 | am_puck x1.12 | am_puck 50 + am_fenrir 30 + am_echo 20 x1.1 |  |
| `lou` Velvet Lou | Smooth after-hours disco host in a very good jacket. The mirror ball is a co-host. Man. | Kokoro am_michael x0.92 (baked clips for DJ copy); announcer scripts: browser speech voice (role announcer, pitch 0.86, rate 0.92); also guest in the Block Talk interview | 79 | am_michael x0.92 | am_michael 60 + am_adam 25 + am_onyx 15 x0.9 | Chatterbox |
| `wren` Wren Calloway | Dreamy and a little lost on purpose. Mentions the time only to say it does not matter. Woman. | Kokoro af_aoede x0.9 (baked clips for DJ copy); announcer scripts: browser speech voice (role sidekick, pitch 1.3, rate 0.88) | 75 | af_aoede x0.9 | af_aoede 50 + af_heart 30 + af_sky 20 x0.88 |  |
| `pearl` Auntie Pearl | Teasing auntie who runs the sound system and the cookout. Eat something, turn it up, call your mother. Woman. | Kokoro af_kore x1.05 (baked clips for DJ copy); announcer scripts: browser speech voice (role sidekick, pitch 1.0, rate 1.06) | 75 | af_kore x1.05 | af_kore 45 + af_alloy 30 + af_jessica 25 x1.04 |  |
| `tommy` Tommy Tapedeck | Overexcited 1980s morning-zoo DJ with a rewind button for a heart. Man. | Kokoro am_fenrir x1.14 (baked clips for DJ copy); announcer scripts: browser speech voice (role host, pitch 1.0, rate 1.12) | 75 | am_fenrir x1.14 | am_fenrir 50 + am_puck 30 + am_eric 20 x1.12 |  |
| `lucho` Lucho Ventura | Warm fast-talking dance-floor commentator who counts everybody into the clave. Man. | Kokoro am_eric x1.08 (baked clips for DJ copy); announcer scripts: browser speech voice (role caller, pitch 0.95, rate 1.1) | 75 | am_eric x1.08 | am_eric 50 + am_puck 25 + am_adam 25 x1.06 |  |
| `cass` Cass Meridian | Crisp, curious music nerd who reads the title and DJ credit like liner notes. Woman. | Kokoro bf_emma x1.02 (baked clips for DJ copy); announcer scripts: browser speech voice (role announcer, pitch 1.04, rate 1.04) | 75 | bf_emma x1.02 | bf_emma 50 + bf_isabella 30 + bf_alice 20 x1.0 |  |

## Not sampled: follows a group

Each follows the choice the owner makes for the group it is listed under (A or B or C). Once he picks, the lane that bakes them makes each one a recipe of its own by the same method as Option B (a preset mix and a speed per character), so they stay distinct from one another.

- **Follows "WBSY Talk and its ads"** (cast in `cast.ts` and `extra-shows.json`): Chair Odessa Whitlock (17 lines), Mrs. Delacroix (11), Hollis Crane (9), Mr. Winston Pruitt (5), Marisol Quiñones (7), Dana's News Desk lines in script.json, Sheldon the smart speaker (1). Callers on the phone effect: Hakim (9), Tanya (10), Kiki (13), Gerald Pemberton (12), Gus (15), Reverend Tillman (3), Rosa (9), Dev (12). Extra shows: Marty Kessler (12), Dr. Penelope Thrum (12), Rico Valdez (11), Vinnie Impressions (10; an in-world impressionist sending up a real investor, framed as parody on air).
- **Follows "The Group Chat 99.9"**: Cal Merriweather (15), Ash Coldwater (14), Reggie Sutphin (13), Tasha from Lewis (13), Prof. Hollis Wexley (13), Gloria Fenn (13), Tiny News Desk (21), Bunny Castellano (12), Sunbeam Willow (11), Marisol Gale (9), Rudy Falco (7; an in-world impressionist, parody of a real film-maker, parody framed on air), Wendell (6), Tamika, Brianna, Dale, Mr. Abernathy from Macon (5 each; Macon follows the owner's Abernathy), Priya, Desiree, Mina, Dex, Joelle, Kenji (4 each), Big Reuben, Rowan, Mr. Fairweather, the Door Person (2 each), Miss Clarice, Teddy (1 each), and 15 ad voices (shop and service ads, 1 to 4 lines each).
- **Follows "Music-station DJs"**: none (all nine sampled). Cass Meridian and Velvet Lou also speak in other shows; they use the same choice.

Parody impressions (Vinnie Impressions, Rudy Falco): no cloned or sampled voice and no preset named after or tuned to a real person. They stay ordinary invented voices; the impression lives in the written lines and the on-air framing, as the owner's rule 4 says. They are not sampled for that reason.

## What was rendered

See `docs/swarm/voice-samples/2026-11-29-other-hosts/README.md` (settings, measures, where neither option fits) and `choices.json`.
