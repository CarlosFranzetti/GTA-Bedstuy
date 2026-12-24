# WRITERS: the writers' room (24 Dec 2026, Dorothea "Dot" Mazursky)

Status: DONE as text. Nothing here has been heard by anyone. Nothing deployed.

## What exists
- `docs/story/COMEDY.md` (157 lines): house rules, a page per main host, the callers, long gags, delivery notes for casting.
- `scripts/dev/writers/shows.txt`, `peds.txt`: the source. `x ` lines were written and cut. `python3 scripts/dev/writers/build.py` makes the three files below.
- `src/audio/voice/shows/writers-shows.json` (hosted and native builds only): 8 shows, 6 adverts, 5 station breaks, 10 new cast members.
- `src/audio/voice/peds/blockBarks.ts`: 123 street lines (75 single lines and 24 two-person exchanges), joined to the bark tables in `peds/lines.ts`.
- `docs/swarm/tasks/WRITERS-READY.md`: the recording list for CASTING. `docs/swarm/tasks/WRITERS-SAMPLES.md`: thirty lines and two sketches for the owner.
- `tests/unit/audio/writers-content.test.ts`.

## Counts
Talk: 430 lines written, 70 cut (16 percent), 360 kept. Street: 224 written, 101 cut (45 percent), 123 kept. Together 654, 171 cut (26 percent), 483 kept.

## On and off
- On now, hosted and native (browser voice, like every unrecorded speaker): On Hold, Last Stop, the Petiski Brasiski and Pretzel Pipe Shop adverts.
- On now everywhere: the street lines.
- Off: 6 shows, 4 adverts, 5 breaks, because a recorded host speaks in them. Switch: `WRITERS_RECORDED` in `src/audio/voice/shows/extra.ts`; add a show's id once
  every recorded host in it has clips. No shipped line was changed.
- Street lines are not recorded either. Measured in the shipped pack: of the older street lines only greetings (82 of 96 clips) and chats (147 of 456) are
  recorded at all; every other kind has none and already uses the browser voice.

## For CASTING (files not mine)
`scripts/voice/hosts-entry.ts` after line 12, and `scripts/voice/count-entry.ts` after line 11:
```ts
  const writers = parseExtraShows(JSON.parse(readFileSync(join(root, 'src/audio/voice/shows/writers-shows.json'), 'utf8')));
  registerShowCast(writers.cast);
```
and on the next line of both add `...writers.shows, ...writers.ads` to the `shows` array. `planBarks()` already includes the street lines, so the next pack bake picks them up.

## Twenty shipped lines, judged
| | Line | Where | Lands? |
|---|---|---|---|
| 1 | Watch where you are going, madman! | street | No. Stock shout, belongs to no street and nobody; no contraction, so not even a shout. |
| 2 | Run, Forrest, run! | street | No. Same fault, older. |
| 3 | Another day, another rent increase. | street | No. Tote-bag line: topic without a person. Replaced in kind by: They raised my rent and sent me a tote bag. |
| 4 | The bus is a rumour. | street | Half. Good image, but the same joke was told of the hour, the weather and a dog; the fourth rumour is a tic. |
| 5 | Rain on the scaffolding. Poetic. | street | No. The writer admiring the writer. |
| 6 | The scaffolding has its own mailbox now. | street | Yes. Specific, visual, one step past true, no wink. |
| 7 | Hey. Have you seen my landlord? Neither have I. | street | Half. Honest, but answers itself; nobody else is needed. He should ask you to look. |
| 8 | Is that dancing or an emergency? | street | Half. A fair heckle, a familiar shape. |
| 9 | Mama, I am thirty-two. | street chat | Yes. Want against want in five words. Would be better still as: Mama, I'm thirty-two. |
| 10 | So is my back pain. | street chat | No. The reply only caps the joke; the person is not answering anybody. |
| 11 | It is a lifestyle with a cap table. | advert | No. The house shape, an X is a Y with a Z, found all over the scripts. Clever, and anyone could say it. |
| 12 | We contain a sourdough starter in your fridge that pays no rent. | Group Chat | Half. Good specific, bent to reach the word rent, our reflex punchline. |
| 13 | You would not know pacing. You work the mute button. | Buck | Half. In character, but an insult he had ready; he wants nothing in the scene. |
| 14 | Do you sell shade? | Buck | Half. The best idea in that show, dropped after one line. The Spot is that idea followed to the end. |
| 15 | There is a pigeon on my agenda. | Abernathy | Yes. The procedure is his, the pigeon is a real problem, and he follows it (The pigeon has not been sworn in). |
| 16 | That is the most honest thing anyone has said... tonight. | Abernathy | No. He is praising the script. A character telling us a line was good is the script clapping. |
| 17 | You cannot pour a new foundation on a person. | Garrett | Yes. He believes it. The horror is ours, not his. |
| 18 | That was the oven. | Hakim | Yes. Three plain words, a fact, and a neighbourhood falls out of it. |
| 19 | Here stood a neighborhood. | talk show | Yes. A joke that stops being one. |
| 20 | Four means four. Four means four-thirty. | overheard | Yes. One person, one contradiction, no gag. Nobody has ever heard it: see Not wired. |

What the twenty say together:
- One voice. Almost nobody uses contractions: 1.8 per hundred words in the bundled shows (4.8 in the new ones), so every speaker sounds like the same careful narrator.
- One shape. "An X is a Y with a Z", or a question that answers itself.
- One target. Rent, landlords and pigeons close jokes that were about something else.
- No wants and no escalation. Callers make a remark, the host caps it, next caller. Shows can be shuffled without damage, which is the fault.
- The best lines are plain facts said by somebody who does not know they are funny. The new material starts from there.

## Not done, and found on the way
- NOT HEARD. Timing is computed (`lineSeconds`), not listened to.
- Not wired: `src/game/story/overheard.ts` (180 lines plus reactive ones, some of the best in the game) is imported only by its test. No player has heard them.
- A two-person chat with no recorded pair picks any pair, whatever the speakers' ages (`BarkDirector`, the `pool` fallback in the exchange code): a child may get a
  grown-up's half. So no chat pair mentions the dispensary. A persona filter there would be the real cure.
- The shop is "Pretzel Pipe Shop" and the apartments "Pistachio Arms" to match HERO's painted signs.
- Names searched on the web: SpotSitter and Tri-Borough Cable, no match found. Yolk Folk belongs to real businesses and was removed. Not searched: Fairly, and the people's names.
- The shipped lines judged "No" were left in: several are recorded, and replacing them was not asked for.
