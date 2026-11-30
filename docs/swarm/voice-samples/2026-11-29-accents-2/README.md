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
- `phonemes`: Kokoro (Apache-2.0) fed an English phoneme string after a documented substitution set (below), voice presets am_liam (Boris), ef_dora (Marisol), em_santa (Lucho), em_alex (Rico), pm_alex (Luiz). Level 1 is lighter, level 2 adds more rules; the clips use the strongest level whose word error stayed near 0.3 or lower (Boris 1, Luiz 1, the others 2).

## Does the language setting accent English?
Yes. The engine does not garble English; it reads English words with the sounds of the set language. Evidence (recogniser
transcripts of the same idle-box run): Russian setting on "Phones are open ... callers" gave "Bones are open ... collars"
(English setting on the same line: "Phones ... callers"). Spanish setting gave "Cenator" for Senator, "me amor", "Gracias"
heard as "Grazias"; Portuguese gave "Bed Stai Haggio" for "Bed-Stuy Radio" and "height" for "right". Word error (polished MP3) 0.0 to 0.1 for Russian
(lightly coloured), 0.28 to 0.46 for Spanish and Portuguese (strongly coloured; names and invented words suffer most).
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

## Phoneme route: the substitution sets (`phon.py` in scratch; all are "common description, not sourced")
- Russian-accented English: th -> s and z; r tapped (trilled at word start); final b d g v z devoiced; vowels tensed and pure (i for ih, u for uh-oo, e for ae, a for uh); level 2 adds monophthongs (o, e), w -> v-like, h -> kh, reduced schwa -> a.
- Spanish-accented (Marisol, Lucho, Rico): r tapped or trilled; five pure vowels (ih -> i, ae and uh -> a, schwa -> e at level 2); v -> b (soft b between vowels at level 2); z -> s; zh -> sh; an "e" before word-initial s plus consonant ("estreet"); th -> s for Latin American, kept for Rico (Castilian); h -> kh for Rico at level 2; Marisol only: word-final tap -> l (a described Puerto Rican trait), at level 2.
- Brazilian-Portuguese-accented (Luiz): th -> t, dh -> d; word-initial r -> uvular r, medial r tapped; l at syllable end -> w; t and d before i -> ch and j; level 2 adds nasal vowels before n/m and a short i after final stops (not used in the chosen clips: the recogniser lost the line).
Checked with the recogniser (word error below about 0.3 for most lines; Lucho and Luiz line 1 sit above because of invented names: "Bed-Stuy", "parce", "tipo"). Every substituted symbol was in Kokoro's input alphabet (no symbol dropped in any run).

## Honest view by the measures I have (I cannot hear)
- Engine route: real accent (the recogniser's mistakes move toward the accent's sounds), but it also garbles names and loses 30 to 45 percent of Spanish and Portuguese words for a plain-English recogniser. Russian is the mildest.
- Phoneme route: very controlled and fast (about 1.3 to 1.4 s per s here on a busy box, measured), more understandable (word error 0.04 to 0.3 for most lines), but it is a rule set on a foreign-language voice preset, so its accent is as natural as those rules, not a real speaker.
- Both routes use ONE voice per route per character family; neither makes the voices individual. Owner's ears decide.

## Recording a whole show
Engine route: about 3.0 to 3.6 s of compute per second of speech on the idle 4-core box (about 4 to 5 s per s with other jobs running; short lines of 6 to 12 s only: long lines were not tried). A 10-minute show of speech is about 30 to 36 minutes of render per character. Phoneme route: about 1.3 s per s measured on a busy box (the earlier Kokoro runs on a quieter box were 0.3 to 1.2), so a 10-minute show in roughly 13 minutes plus text work.

## What did not work
- Boris stays the mildest on the engine route: even exaggeration 1.1 with cfg 0.2 only moved "babushka" in the transcript. Two further tries were stopped: Russian with exaggeration 1.0 and cfg_weight 0.0 and the Polish setting (an Eastern European alternative) both failed to finish (generation ran past 240 of 1000 steps for minutes, runaway), so there is no Polish clip. For a clearly Eastern European Boris the phoneme version (Kokoro, Russian rule set) is the stronger sample here; the owner's ears decide.
- Lines 2 and 3 on the engine route exist only for Boris and Marisol (the box became busy with other jobs); Luiz, Lucho and Rico have line 1 engine versions only.
