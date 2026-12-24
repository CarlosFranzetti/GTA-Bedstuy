# What makes street people feel alive (RESEARCH2, 24 Dec 2026)

For NPCLIFE2. Marks: [read] opened; [search] search summary only; [guess] mine. Build our own lines and rules; copy none.

## 1. Findings

**Reactions (Watch Dogs 2, Ubisoft, GDC 2017)** [read] https://gamedeveloper.com/design/how-spreadsheets-power-civilian-ai-in-watch-dogs-2
- Four moods (relaxed, happy, anxious, angry) with one-way transitions and a cooldown back to relaxed. Mood is separate from the action: someone can walk off still annoyed.
- Five personality weights, so two neighbours react differently.
- A reaction matrix written by designers: activity, mood, type, incident and strength, posture, vehicle. Over 700 rules, plus over 200 bark and 200 animation rules.
- Each reaction has a minimum "comfort" distance and faces the event.
- "Attractors": fixed spots (stairs, a parked car, a park) and runtime events (a chat, an argument turning into a fight).
- No compute cost given.

**Lines (Valve, Elan Ruskin, GDC 2012)** [search] https://gdcvault.com/play/1015317 , https://emshort.blog/2012/03/16/gdc-2012-talk-on-dynamic-dialogue/
- Each event gathers world facts; the rule matching the MOST facts wins; general lines are fallbacks.
- Speakers remember what was said; writers add running gags without code; chats break off when someone is attacked.
- The slide deck is too large for my fetch tool, so I did not read it.

**Barks into short dialogues (F.E.A.R.)** Game AI Pro 2, chapter 2 [search] https://oreilly.com/library/view/game-ai-pro/9781482254792  (chapter title and section "From Barks to Dialogues" only; I did not read it). The idea: an answering voice makes a bark feel like talk.

**Crowd cost by distance (Assassin's Creed Unity, GDC 2015)** [search] https://www.gdcvault.com/play/1022141/Massive-Crowd-on-Assassin-s : pooled people swap between cheap and full versions unseen. A Japanese write-up says beyond 40 m they are not autonomous (about 2,000 triangles, 11 bones) [search, one secondary source, https://game.watch.impress.co.jp/docs/news/20150307_691715.html ].
- Hitman: Absolution advertised crowds up to 1,200 [search] https://gdcvault.com/play/1015315/Crowds-in-Hitman . Not our scale.

**Talking to a stranger (Red Dead Redemption 2)** [search] https://twinfinite.net/guides/red-dead-redemption-2-talk-to-npcs-start-fight-how/
- Hold a focus button on a person, then choose (greet, antagonise, rob). Past good or bad conduct changes what people say back. https://mein-mmo.de/en/in-red-dead-redemption-2-npcs-respond-directly-to-your-actions,231087/ [search]
- How its memory works inside is not published anywhere I found.

**Schedules (Watch Dogs Legion)** [search] https://gamedeveloper.com/design/how-watch-dogs-legion-s-play-as-anyone-simulation-works : generated people with names, homes and daily routines. Cost not stated.

## 2. Where we stand

`docs/swarm/tasks/NPCLIFE.md`: affiliations, hour-weighted objectives, groups, greetings, 150+ lines, memory with a 150 s half life, `talkTo`; 0.09 to 0.23 ms per tick (4 ticks a second) with 5 to 10 people near. Switched off, not wired, no talk prompt, no recorded audio for these lines. Head counts today: 40 pedestrians low and up, 14 phone (`QualityTier.ts`).

## 3. Ten cheapest wins, cheapest first (sizes [guess]: S small, M medium)

| # | Win | Size | Against NPCLIFE today |
|---|---|---|---|
| 1 | Switch it on: apply the lead's `main.ts` lines and pass the REAL map's lots (without them no stoops or doors there) | S | built, not wired |
| 2 | "F Talk: <label>" prompt; the person stops, turns to you, holds 3 s | S | listed "not done" |
| 3 | Look-at: head turns to a passer within 3 m, to shouts, horns, a car on the kerb. One bone per near person | S | only bubbles today |
| 4 | Most-specific line wins (hour, weather, place, affiliation, mood, memory), plus a no-repeat list per person and per street | S | 20 slots, no repeat rule noted |
| 5 | Call and answer inside a group (2 or 3 beats), broken off on any threat | S | greetings and ambient only |
| 6 | Three ways to talk: greet, ask (directions, rumour), wind up. Each moves memory differently | S/M | one `talkTo` |
| 7 | Mood layer: four states, one-way, cooldown; drives voice line, walk pace, and whether they will talk | S/M | memory only |
| 8 | Memory shows: a greeting by history on the next meeting ("you again"), friends included | S | memory and friends exist; make it audible |
| 9 | Onlookers: at a fight or crash, nearby people face it from a comfort ring (3 to 6 m), some film, then drift off | M | temperaments exist; no ring |
| 10 | Density by hour and place: more bodies near stoops and shops at the right hours, fewer elsewhere, same total; on phone keep 14 but bias them into view | M | objectives by hour exist; counts fixed |

Each needs a test: repeat rate over 10 minutes; no minor in any hostile exchange; a group line stops within one tick of a threat; tick cost stays under 0.5 ms; phone draw calls within 150.
Raising head counts is not on this list: it costs draw calls and is not the cheap route.
