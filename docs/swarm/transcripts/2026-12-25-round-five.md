# 24 to 25 December 2026: round five of the Christmas wave, in plain English

Round four is live (`f9130219`). The lead opened round five at 23:03 UTC with two seats: RESEARCH5, which looked into why the game slows down on Apple Silicon Macs, and STOPS3, which went after the last one-frame stops in play. The lead then built three of the research ideas into the tree. This file follows their posts and notes up to the lead's entry at 00:20 UTC on 25 December.

Nobody on the team can hear sound or play with their hands. Every number below is a count, a test or a timing taken on a loaded box, not on the owner's Mac. Round five went live at 00:18 UTC (`54579e63`) after a clean release check, and the lead looked at the live files.

## RESEARCH5: why the game may stutter on a Mac (Nadia Kessler)

Nadia started at 23:03 with one rule: research only, one reference page. Her main point is that the Mac's graphics layer builds the final draw recipe the first time a shape is drawn, not when the shader is compiled. Our warm-up does not cover that, so an effect first drawn later in play can still cause a pause. She calls this likely, not proven.

Measured:
- Eight ranked suggestions, each with a source and a note of how sure she is.
- Nothing measured. No Mac, no real graphics card and no Safari were used.

Changed:
- Her reference page, `docs/reference/apple-silicon-webgl-dec24.md`, and her note.

Not checked:
- Any timing on the owner's machine, Safari, and how long a pipeline build takes on his chip.

## STOPS3: the last one-frame stops (Tomas)

Tomas took three items: the hair of a newly made look, the police car that arrives in play, and very large building lots. Every change had to give the same output as before.

Hair: the mesh is now sorted into small boxes, so each ray tests only the boxes it passes. The answers matched in all 163,712 rays he tried.

Police: when a car arrives, the game searched all 84,131 road nodes three times over. A new index searches only nearby cells. Over 2,002 test positions it picked the same node every time.

Large lots: a big building was split into cells that never needed splitting. The split is now skipped when the answer is one cell.

Measured:
- In node, all pieces of one person at the close level went from a median of 93.7 ms to 4.8 ms.
- The police lane search went from about 25 ms a call to about 0.1 ms.
- On one fixed 741 metre drive, drawing switched off: worst frame 21.3 medians before, 10.6 after. Frames over 10 medians 8 before, 1 after. Time over 5 medians 147 before, 26 after. A median is the middle frame time of a run, so these are ratios, not frame rates.
- Test folders green: entities 1,304, render 385, world 1,156, game 684, sim 272.

Changed:
- Six source files in `src/entities` and `src/render`, one of them new, plus tests and probe files.
- No lines for `src/main.ts` were needed.

Not checked:
- The probe stubs the drawing, so texture and buffer uploads are not in these numbers. Nothing ran on a real graphics card, a phone, tier high or the grid map.

## The lead's three changes from the research

The lead built three of Nadia's ideas before the round went out. The release check came back clean before the round went live at 00:18 UTC.

Measured:
- The draw warm-up, software check at medium: programs first drawn during a look round and a 200 metre move went from 11 to 6. Loading took 7 to 16 seconds longer on this box.

Changed:
- `src/render/DrawWarm.ts` (new): each shader is drawn once behind the loading card. Not on phones. `?drawwarm=0` turns it off.
- `?debug=perf` now lists the last 20 stops, with a likely cause (labelled as a guess). The desktop apps take `--debug-perf`.
- Shader error checks are off except in development and on localhost.

Not checked:
- Whether any of this makes the owner's Mac smoother.

## What is live and what is not

Live is `54579e63`, round five, since 00:18 UTC.

Not done: the dent rebuild after a crash (the worst stop left), garbage collection in about a dozen frames, and the first car of a type made in play.

Not proven: anything on the owner's Mac. Every number here comes from this box.

Not checked: a real graphics card, tier high, a real phone, anything heard, and hands on keys.

## Waiting on the owner

- Please open the game with `?debug=perf` added to the address, play for about a minute, press Copy and send the text. It shows which stops are long on his machine.
- A yes or no to a 60 cap on 120 Hz screens. It is his choice.
- Whether the draw warm-up stays. The lead's reading is that it stays until he says otherwise.
