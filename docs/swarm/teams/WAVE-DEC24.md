# WAVE of 24 Dec 2026: shared brief (read MEMORY.md, docs/swarm/RULES.md and docs/swarm/art/DIRECTION.md too)

## What the owner asked for (24 Dec, second message, condensed; his meaning kept)
- People: affiliations, hourly tasks, 150+ sayings, talk to a person, more interaction, more people.
- Menus smoother, "mimic the way GTA does it"; a sexier colour scheme and GUI; simple settings, "great gfx but not an overly confusing menu"; easy on AA and bloom.
- Load and splash screens in the spirit of the pictures he sent: "not identical, this is just what we're going for; have it related to the story".
- The story needs work and should grow to take in all areas.
- Interiors, enterable: the DeKalb venues, supermarkets, weed shop, Chinese food store, laundromat, the church on Throop, the 329 Kosciuszko building and its rooftop. He can supply pictures.
- New title music in the spirit of a track he supplied, from 1:05: chopped vocal, filtered disco loop.
- Always one seat on research, one on physics and game mechanics "more ala GTA", also camera and controls.
- Radio: about as many stations as GTA V; merge the talk stations; streams that work with the announcers on top; DJ mixes announced by DJ name; keep adding mixes (RA, Boiler Room, Lot Radio); a few openly licensed tracks and a mix or two bundled, so radio plays offline and there is no buffering at the start.
- Start fullscreen and hide the browser's bars where the platform allows. Graphics: modest on phone, rich on native, auto-detected in the browser, plus a draw distance setting.
- Free HD textures and models where the licence allows. Keep the mod system compatible with the old GTA file formats.
- Code review, security check and refactoring for reuse about every 12 hours.
- Deploy every checked update; saves every 30 minutes; a zip every 6 hours; plain-English transcripts; keep him involved with pictures and questions.

## Lines that do not move
- His pictures and track are STYLE references. They never enter the repository, a build, a prompt upload or an outside service. No tracing, no copied pose or composition, no lookalike lettering, no game character. No sample, melody, chord-for-chord copy or lyric from the track.
- SoundCloud plays only through its official player. Nothing from it is recorded, cached or saved.
- Third-party material: CC0, CC BY or CC BY-SA with credit in docs/CREDITS.md, checked at the source.
- ElevenLabs stays off ("Free voices first"). Spend no credits on any paid service.
- Nothing sent to an outside service carries the project's or the owner's name.
- 329 Kosciuszko gets an invented name and no house number; nothing says who lives there.
- Children and teenagers are never hurt and never in adult storylines.
- Nobody but the lead edits src/main.ts, commits, pushes or deploys.

## The box is shared (4 cores, about 14 seats)
Renders only through scripts/swarm-render.sh. Scoped tests only, --maxWorkers=1. Write your notes file early. Post to the transcript in plain conversational English: the owner reads it.

## Queue (lead): start each when what it waits for is in
| Seat | Job | Waits for |
|---|---|---|
| MENUS | GTA-style pause menu flow, new colours, simple graphics page with draw distance and auto-detect, fullscreen at the first key press or tap, install-to-home-screen for phones | SMOOTH, SCREENS |
| NPCLIFE2 | switch on affiliations, hourly tasks, talk to a person, 150+ sayings, more people | SMOOTH, BARKS |
| INSIDE1 | supermarket, natural market, Brazilian place, dispensary: rooms you can enter | DEKALB, RESEARCH |
| INSIDE2 | takeout, laundromat, church, Pistachio Arms lobby, stairs and roof | HERO, SCHOOLSIDE, RESEARCH, owner's pictures if he sends them |
| PLAYFEEL | physics, camera and controls | SMOOTH |
| RENDER | light, materials, open HD textures; dusk haze line | HERO, SCHOOLSIDE, DEKALB, RESEARCH |
| STORYBUILD | first five missions playable | STORY, INSIDE1 |
| AUDIT | code review, security, reuse; first about 12 hours in | first release |
