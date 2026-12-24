# BARKS (24 Dec 2026)

Status: DONE. Code and tests done. Nothing deployed, nothing heard.

## What a player gets for an unrecorded line
The browser's own speech voice (quieter with distance). NO caption: the director emits `speech:subtitle`, but nothing in `src/ui` or `src/main.ts` listens.
On a device with no speech voices: silence. All overheard lines are unrecorded.

## Overheard lines
`src/audio/voice/peds/overheardBarks.ts`: half of `chat` barks become one (`OVERHEARD_SHARE`). One group per person (children 'kids', teenagers 'young',
adults by voice persona). No repeat for 15 minutes. "After mission" lines: from `AudioSystem.setStoryProgress`, else what this session saw
(`mission:completed`, `mission:choice`), so a loaded save unlocks none until this line is in `src/main.ts` (after `const audio = new AudioSystem(events);`):

    audio.setStoryProgress({ isDone: (id) => missions.isCompleted(id), has: (f) => missions.story.has(f) });

No overheard line refers to Pedro's story or venues; the reactive ones name base-campaign missions only.

## Age filter
`src/audio/voice/peds/ageFilter.ts`, applied to single lines, emitter text, overheard and both halves of a chat. Minor = the pedestrian's own age.
A chat partner of unknown age gets a child-safe half (nothing emits `with` today).

## Tests
`tests/unit/audio/barks-overheard.test.ts`; audio and game folders 103 files green (1,398 passed, 9 skipped), tsc clean.

## Not done
- Adults' solo `chat` can still be a reply half from the old tables (older behaviour, not changed).
- Some general lines still sound grown-up in a child's mouth ("I have a family!"); only the asked topics and a few obvious ones are blocked.

## In the running game (hosted build, grid map, software rendering, speech voice replaced by a recorder)
15 street lines logged, 5 of them overheard lines, 11 texts handed to the speech voice, none of the 10 lines from the 6 child or teen speakers touched a blocked topic.
All came from the scripted trigger (the player stood at the start; the 90 s untriggered phase logged nothing). The page was killed for memory after
about 4 of the 5.5 minutes, with other lanes' browsers running. The long run that checks ages is the simulated one in the unit test.
