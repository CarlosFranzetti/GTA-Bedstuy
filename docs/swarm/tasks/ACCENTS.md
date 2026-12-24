# ACCENTS lane (Nadia Okonkwo, 29 Nov 2026)

Status: PAUSED by the owner, PARTIAL (29 Nov). Samples and a proposal only. Nothing under `src/` or `public/` is changed. Output folder:
`docs/swarm/voice-samples/2026-11-29-accents/` (filled at the end). Scratch: `.../scratchpad/accents`.

The owner's ask (29 Nov): the added hosts get more individuality: French, a deep-voiced African American man, an Asian
accent, Russian, Middle Eastern, Spaniards, Puerto Rican and other South Americans, and a Canadian with "eh" and
"whereaboots". The lead's frame: each is an invented Brooklyn radio character with a home town, a history and a manner;
the accent is part of who they are, never the punchline. The Canadian's "eh" and "aboot" are the one place the accent
itself is played up, lightly and fondly.

## Routes tried (filled in as they finish; see the folder README for the final table)

| Route | Licence as read | Status |
| --- | --- | --- |
| Kokoro-82M foreign presets (ff, ef, em, if, im, jf, jm, pf, pm, zf, zm, hf, hm) reading ENGLISH phonemes | Apache-2.0 (already our choice) | testing |
| Chatterbox MULTILINGUAL (`ResembleAI/chatterbox`, `language_id`, built-in voice, no reference clip) | MIT (Hub card). Not gated: same repo as the English model. Output carries an inaudible Perth watermark | running in background |
| Piper en_US-arctic (speaker jmk is Canadian; ksp Indian) | CMU licence, "any use, commercial or otherwise" (card); the 11 extra speakers have NO licence statement: do not use | to test |
| Piper en_US-reza_ibrahim (Persian-accented English) | CC0 (card) | to test |
| Piper en_GB-vctk, en_GB-aru (12 and 109 speakers, many regional accents) | CC BY 4.0 (card) | to test |
| Piper en_US-l2arctic (24 non-native speakers: Arabic, Mandarin, Hindi, Korean, Spanish, Vietnamese) | CC BY-NC 4.0 (card): fails rule 3, NOT usable | read only |
| Writing (word choice, rhythm, a home-language phrase) over a neutral voice | n/a | fallback |

## Recogniser

openai/whisper-base.en (MIT), local, CPU. Word error rate against the written line after lower-casing and stripping
punctuation. An English-only model, so it is a fair "does a New York listener get the words" test, but it also tends to
"fix" accents into plausible English: a low error is necessary, not proof of a good accent.

## Casting (draft, final in the folder README and `proposal.json`)

French: Cass Meridian. African American deep: Mo Clement. East Asian: Kenji from Nostrand (Japanese). Russian: Boards
(Boris). Middle Eastern: Hakim, Troop Deli (Yemeni). Spaniard: Rico Valdez. Puerto Rican: Marisol Quinones. Colombian:
Lucho Ventura. Brazilian: Velvet Lou (Luiz). Canadian: Tommy Tapedeck.

## Done / not done / next step (paused)

Done: Whisper base.en checker; Kokoro foreign-preset probe (16 presets); Piper jmk (Canadian), reza_ibrahim (Persian),
l2arctic measured in scratch only (CC BY-NC, not in the repo); 16 radio-polished clips for 10 characters, proposal.json,
index.html, README in `docs/swarm/voice-samples/2026-11-29-accents/` (812 kB).
Not done: Chatterbox multilingual renders (loaded and ran; 3 to 6 s per token on the busy box, stopped before the first
line finished); vctk/aru accents; a Puerto Rican route; any listening.
Next step: when the box is quiet, run `scratchpad/accents/cbm_batch.py` (ru, ar, fr, es, ja, pt lines; about 15 min each),
add them to the folder via `finish.py`; ask the owner whether CC BY-NC L2-ARCTIC voices are acceptable.
