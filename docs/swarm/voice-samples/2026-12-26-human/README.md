# Human performances, 26 Dec 2026 (VOICEHUMAN)

Samples only; nothing in the game changed. **Nobody has listened to any of these.** Numbers are signal measures.
The same excerpt per show, with today's theme and effects, mono mp3, about -17 LUFS.

| file | what it is |
|---|---|
| mercer-now.mp3 | today: the game's own schedule of recorded lines (the caller Hakim is not recorded, so he is missing) |
| mercer-A.mp3 | today's voices (Kokoro), performed: uneven speed, re-recorded short phrases, made breaths, grunts, an interruption; Hakim added in his cast voice |
| mercer-B.mp3 | Buck by Chatterbox Turbo (his own Kokoro recordings as the voice reference), script words unchanged; Boards and Hakim as in A |
| mercer-C.mp3 | both engines for Buck, with script EDITS: chuckle before "Good morning", "Uh,", "Now. Now listen.", "Boards. Boards!" over him, "And the topic is" held and a sigh, "Hakim! That is... that is outrageous.", "See that? See that?"; ends at "shade permit" |
| flip-now.mp3 | today |
| flip-A.mp3 | today's voices, performed (words unchanged) |
| flip-B.mp3 | Candace and Garrett by Chatterbox Turbo (their own Kokoro recordings as reference), words unchanged |
| flip-C.mp3 | today's voices with script EDITS: "Today's guest is, oh, he is a visionary", "Forty one!", "as, um, as a listener. First.", "and ideally, well, gone by closing", "We prefer to, we like to say", "Aww." (Kokoro only, made before the Turbo takes of Flip existed) |

| file | sec | breaks/min | break median / sd / max s | turn gap mean / sd s | overlaps | breaths, laughs added | host: pitch range st | line-to-line pitch st | words/s (sd) | line loudness sd dB |
|---|---|---|---|---|---|---|---|---|---|---|
| mercer-now | 73.1 | 25.4 | 0.68 / 0.31 / 1.64 | 0.53 / 0.46 | 0 | 0 | buck 7.8 | 1.08 | 2.49 (0.7) | 0.6 |
| mercer-A | 82.9 | 31.1 | 0.5 / 0.26 / 1.5 | 0.34 / 0.54 | 1 | 6 | buck 7.8 | 1.07 | 3.0 (0.81) | 0.9 |
| mercer-B | 75.5 | 33.4 | 0.28 / 0.33 / 1.9 | 0.49 / 0.58 | 1 | 2 | buck 5.4 | 1.19 | 2.84 (0.65) | 0.9 |
| mercer-C | 82.6 | 35.6 | 0.36 / 0.29 / 1.54 | 0.36 / 0.65 | 1 | 3 | buck 7.5 | 1.46 | 2.68 (0.89) | 1.0 |
| flip-now | 74.0 | 28.4 | 0.46 / 0.41 / 2.62 | 0.32 / 0.18 | 0 | 0 | candace 7.1; garrett 11.7 | 0.92; 0.93 | 3.53 (0.91); 2.91 (0.97) | 0.2; 0.2 |
| flip-A | 83.6 | 33.0 | 0.4 / 0.21 / 1.06 | 0.25 / 0.3 | 3 | 5 | candace 7.1; garrett 12.2 | 1.03; 0.42 | 3.67 (1.1); 3.09 (0.88) | 0.7; 0.5 |
| flip-B | 68.1 | 30.8 | 0.38 / 0.17 / 0.86 | 0.38 / 0.31 | 2 | 2 | candace 9.4; garrett 10.4 | 1.3; 0.79 | 3.53 (0.67); 3.12 (0.7) | 0.6; 0.5 |
| flip-C | 83.3 | 34.6 | 0.38 / 0.12 / 0.64 | 0.23 / 0.26 | 3 | 5 | candace 7.1; garrett 12.3 | 1.01; 0.46 | 3.58 (1.06); 3.08 (0.87) | 0.6; 0.5 |

A "break" is 0.15 s or more under -42 dBFS on the voices alone. Pitch range: 10th to 90th percentile within the excerpt.
Performances are written in `scripts/dev/voicehuman/scripts.py`.
