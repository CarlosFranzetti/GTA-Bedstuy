# ACCENTS2 lane (Dana, 29 Nov 2026)

Status: DONE (30 Nov): engine, phoneme and stronger-Boris samples in the output folder (1.95 MB), README, proposal.json, index.html. Nothing heard by anyone. Samples and a proposal only; nothing under `src/` or `public/` is changed. Output:
`docs/swarm/voice-samples/2026-11-29-accents-2/`. Scratch: `.../scratchpad/accents` (`lines2.py`, `cbm2.py`, `phon.py`).

Owner's note on the first accent clips (29 Nov): "Russian: Boards (Boris), producer: more Eastern European"; "the Puerto Rican
and Brazilian more pronounced; all the Latin American more pronounced." Five characters: Boris "Boards" (Russian), Marisol
Quinones (Puerto Rican), Luiz "Velvet Lou" (Brazilian), Lucho Ventura (Colombian), Rico Valdez (Spaniard).

## Routes
1. Chatterbox multilingual (`ResembleAI/chatterbox`, MIT per Hub card), built-in voice, no reference clip, `language_id`
   ru / es / pt, reading ENGLISH text. Controls (from the installed `generate`): exaggeration, cfg_weight, temperature,
   repetition_penalty (2.0), min_p (0.05), top_p (1.0). Seed 11. 4 threads, box idle.
2. Writing: new lines per character (see `lines2.py`, copied to the README).
3. Phonemes: Kokoro (Apache-2.0) fed substituted phoneme strings (`is_phonemes=True`).

## Log
- Probe: Boris line, `ru`, English text, exaggeration 0.5, cfg 0.4: 32 s compute for 8.9 s of audio (3.6 s per s, idle box,
  4 threads). Recogniser (whisper base.en): "Bones are open ... list of collars ... My Babishko would call this soup." WER 0.13.
  Control `en`: WER 0.10 ("Phones", "callers" right). So the ru setting reads English words but with shifted sounds
  (phone->bone, callers->collars): the engine does colour the English. Whether it sounds Russian is for the owner's ears.

- 30 Nov (after a container restart; scratch intact): all five characters rendered on line 1 (settings a: 0.5/0.4, b: 0.8/0.2) and lines 2 and 3 for Boris, Marisol; the rest queued. Idle box: 24 to 32 s per 7 to 9 s line. Recogniser word error: Russian 0.10 to 0.13 (mild shift: bones/collars), Spanish 0.28 to 0.41, Portuguese 0.35 to 0.39 (strong shift, names garbled). Step 1 delivered by `finish2.py` + `make.py`.
- Phonemes (`phon.py`, rule sets in the folder README): word error 0.04 to 0.32 on chosen levels (Boris 1, Luiz 1, others 2); line 1 of Lucho 0.43 and Luiz 0.29 (invented names). 1.3 s compute per s on a busy box.
- Stronger variants: Boris `ru` at exaggeration 0.8 and 1.1 (cfg 0.2) barely shifted; cfg 0.0 and `pl` ran away (killed). Engine lines 2 and 3 for Luiz, Lucho, Rico not rendered (box busy).
- Best by recogniser measure: engine for Spanish and Portuguese is the strongest accent but loses 30 to 45 percent of words; phonemes are clearer. Winner for "more pronounced" is the owner's ears.
