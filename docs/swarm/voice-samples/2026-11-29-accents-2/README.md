# Accent samples, round 2 (ACCENTS2, Dana, 29 to 30 Nov 2026)

Samples only. Nothing under `src/` or `public/` changed. Open `index.html` (plain audio players, no external requests).
Five characters: Boris "Boards" (Russian), Marisol Quinones (Puerto Rican), Luiz "Velvet Lou" (Brazilian), Lucho Ventura
(Colombian), Rico Valdez (Spaniard). Every clip: radio polish chain of the 27 Nov samples, -16 LUFS, mono 24 kHz, MP3 48 kbit/s.
Nobody has listened. Numbers are the recogniser's (whisper base.en, local, word error against the written line, scored on the
polished MP3): a low error means the words are understood, not that the accent is good.

## Versions
- `first-try`: the clip the owner heard (Kokoro foreign preset). It reads an OLDER line, so it is not the same words.
- `engine`: Chatterbox multilingual, built-in voice, language set to ru / es / pt, reading the new English line. `engine-strong`
  is the same line with exaggeration 0.8 and cfg_weight 0.2 (the engine's own strength controls).
- `phonemes`: added in a later step (see below, if present).

## Does the language setting accent English?
Yes. The engine does not garble English; it reads English words with the sounds of the set language. Evidence (recogniser
transcripts of the same idle-box run): Russian setting on "Phones are open ... callers" gave "Bones are open ... collars"
(English setting on the same line: "Phones ... callers"). Spanish setting gave "Cenator" for Senator, "me amor", "Gracias"
heard as "Grazias"; Portuguese gave "Bed Stai Haggio" for "Bed-Stuy Radio" and "height" for "right". Word error 0.1 for Russian
(lightly coloured), 0.28 to 0.41 for Spanish and Portuguese (strongly coloured, names and invented words suffer most).
So: Russian is the mildest result; Spanish and Portuguese are the strongest. Russian is the one that may still not be Eastern
European enough for the owner: only his ears can say.

## Compute (idle 4-core box, 4 threads)
About 3.0 to 3.6 s of compute per second of speech (24 to 32 s for a 7 to 9 s line) plus about 30 s model load. Two Marisol line 1
clips show 115 and 299 s because another job ran at the same time.

## Weak or missing
- One built-in voice for all five: it is not clearly male or female (median pitch 156 to 175 Hz); the male characters are shifted
  down 2 to 3.5 semitones with rubberband (formants move too), which can add an artificial tone.
- Written lines carry the home-language words (babushka, gracias, mi amor, ay bendito, pois e, tipo, mira, parce, oye, vale);
  the multilingual model reads them with the right sounds, English-only recogniser does not.
