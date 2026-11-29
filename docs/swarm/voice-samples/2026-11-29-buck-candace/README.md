# Voice options for Candace, Buck and Abernathy (29 Nov 2026, lane VOICETUNE, PAUSED: partial)

Samples only; `src/` and `public/` untouched. Open `index.html` (works from disk). Files `<host>-<line>-<option>.mp3`; `now` is today's recording through the same polish. Settings to re-make each option are in `options.json`; method and costs in `docs/swarm/tasks/VOICETUNE.md`. Nobody here can hear: measures only. Accent (Abernathy) is described by recipe, not measured.

Not made: B3 line c (Chatterbox too slow here, stopped on the owner's pause); B3 therefore has lines a and b only.
### Candace Prowse (house-flipping show)

| option | what it is | median pitch Hz | brightness Hz | words/s |
|---|---|---|---|---|
| Now | Today's recording: Kokoro af_alloy, speed 1.08. | 140 | 720 | 3.69 |
| C1 Brighter single preset | One lighter, brighter American woman (Kokoro af_heart), same quick pace. | 192 | 895 | 3.44 |
| C2 Bright blend | Three bright American presets mixed (af_heart, af_sarah, af_jessica), quick, a little higher than today. | 195 | 986 | 3.59 |
| C3 Today, nudged up | Today's voice (af_alloy, speed 1.08), pitch raised 1.5 semitones with the vocal-tract tone kept natural. Mildest change. | 152 | 712 | 3.73 |
| C4 Warm and smiling | A softer, warmer blend (af_bella, af_heart, af_sarah) a touch slower (speed 1.0), plus a 0.5 semitone lift, for a smiling host. | 203 | 867 | 3.39 |

### Buck Mercer (loud morning host)

| option | what it is | median pitch Hz | brightness Hz | words/s |
|---|---|---|---|---|
| Now | Today's recording: Chatterbox built-in voice, exaggeration 0.45, guidance 0.4, seed 11. | 140 | 630 | 2.91 |
| B1 Deepest preset | Kokoro am_onyx, the deepest male preset (his voice before Chatterbox), at speed 1.0 for a blunt pace. | 82 | 540 | 2.96 |
| B2 Low chesty blend | am_onyx, am_adam and am_michael mixed: low, chesty, a bit more bite in the consonants than onyx alone. Speed 1.0. | 97 | 739 | 2.91 |
| B3 Chatterbox, calmer and lower | His current Chatterbox voice, re-recorded flatter and less excited (exaggeration 0.25, guidance 0.25, temperature 0.7), then lowered 2 semitones with the vocal-tract tone kept natural. | 114 | 606 | 2.56 |
| B4 Heavy and slow | The B2 blend slower (speed 0.94) with extra low shelf (+4.5 dB at 150 Hz) in the polish. | 96 | 638 | 2.82 |

### Mr. Abernathy (community board)

| option | what it is | median pitch Hz | brightness Hz | words/s |
|---|---|---|---|---|
| Now | Today's recording: Kokoro blend 0.6 bm_fable + 0.4 bm_lewis, speed 0.88, British speech sounds (en-gb). | 109 | 896 | 3.44 |
| A1 Half American | Half British, half American low male presets (bm_fable .2, bm_lewis .3, am_onyx .3, am_adam .2), same slow pace (0.88), British speech sounds kept. | 100 | 728 | 3.63 |
| A2 Mostly American | Low American blend (am_onyx .45, am_adam .4) with a trace of British (bm_lewis .15), American speech sounds, speed 0.88. | 100 | 659 | 3.56 |
| A3 Today, lowered | Today's voice (bm_fable .6 + bm_lewis .4, speed 0.88) lowered 1.5 semitones with the vocal-tract tone kept natural. Mildest change. | 105 | 893 | 3.44 |
| A4 American with edge | Fully American: am_onyx .5, am_michael .3, am_echo .2, speed 0.9, American speech sounds; a little more consonant clarity than A2. | 98 | 567 | 3.49 |
