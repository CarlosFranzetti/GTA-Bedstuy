# Accent samples, 29 Nov 2026 (lane ACCENTS): PAUSED, PARTIAL

Samples and a proposal only; nothing in `src/` or `public/` changed. Open `index.html` (no external requests). Same radio polish as the 27 Nov samples, -16 LUFS, MP3 48 kbit/s. I cannot hear: everything below is a measure; the owner's ears decide. Recogniser: openai/whisper-base.en (MIT), local. WER = word error against the written line (Canadian line scored with eh=a, aboot=about). A low WER is necessary, not proof of a good accent: the recogniser tends to repair accents into plain English.

## Routes tried

| Route | Licence as read | Ran? | Compute s per s of speech (shared, loaded box) | Result |
| --- | --- | --- | --- | --- |
| Kokoro foreign presets (ff, ef, em, im, jf, jm, pf, pm, zf, zm, hf, hm) with ENGLISH phonemes | Apache-2.0 | yes, 16 presets probed, 9 rendered | 1.0 to 2.5 | Words intact (probe WER 0.0 to 0.31; one miss on "bodega" for most). Gives a foreign VOICE and rhythm, but the phonemes are English, so whether it reads as an accent is for the ears. |
| Kokoro French preset with FRENCH phonemes on English text | same | yes | n/a | Garbled (WER 0.88). Do not use. |
| Chatterbox MULTILINGUAL, `language_id`, built-in voice | MIT; same Hub repo as the English model, not gated; output carries an inaudible Perth watermark | loaded and started (ru), then stopped on the owner's pause | 3 to 6 s PER TOKEN under load, about 15 min per 8 s line | NOT RENDERED. Untested for sound. Needed for Russian, Arabic, French, Spanish, Japanese, Portuguese, Korean, Hebrew accents. |
| Piper arctic, speaker jmk (Canadian man) | CMU licence, any use (jmk is among the seven original speakers; the 11 extra speakers have no licence statement: do not use). Engine GPL-3.0: bake offline only | yes | 0.3 | A real Canadian voice reading the eh/aboot line; WER 0.18 (eh and "whereaboots" are the misses). |
| Piper reza_ibrahim | CC0 (card); trained on Quran-reading audio, so the delivery may be recitative | yes | 0.3 | Persian-accented English, WER 0.0. Iranian, not Arab. |
| Piper vctk (109 speakers) and aru (12), UK regional accents | CC BY 4.0 | downloaded, not rendered | | Not used: no needed accent identified without the speaker table. |
| Piper l2arctic (non-native English: Arabic, Mandarin, Hindi, Korean, Spanish, Vietnamese speakers) | CC BY-NC 4.0: fails rule 3 | rendered to scratch to measure only, NOT in this folder | 0.3 | Intelligible (WER 0.0 to 0.08). The best match for several of the asked accents, but non-commercial. NEEDS THE OWNER: his call whether NC is acceptable for a free game; I have not put its audio in the repository. |
| Writing (word choice, rhythm, a phrase of the home language) | n/a | yes | | Used for Russian, Arabic, Colombian, Puerto Rican and Canadian variants. |
| Whisper-style gated or account models | none needed | | | No key, account or gated click was needed anywhere. |

## Casting proposal (one line each; full text in `proposal.json`)

- French: Cass Meridian, from Lyon, liner-notes nerd. Route: Kokoro ff_siwis (WER 0.0).
- African American, deep voice: Mo Clement (already a bass-line voice). Route: Kokoro am_onyx or onyx/adam blend, pitch down 1.5 semitones (WER 0.0).
- East Asian: Kenji from Nostrand, Japanese-born. Route: Kokoro jm_kumo (WER 0.11); Mandarin alternative zm_yunxi (0.17). Chosen because Brooklyn's Group Chat already has him and Japanese dub, record and repair scenes are real.
- Russian: Boards, short for Boris, Brighton Beach. Route: writing over am_liam (0.06); Chatterbox ru needed.
- Middle Eastern: Hakim of Troop Deli, Yemeni (Yemeni bodega owners are a real part of the city). Writing over am_adam (0.06); Piper reza_ibrahim offered as an Iranian-accent alternative (0.0); Chatterbox ar needed.
- Spaniard: Rico Valdez, from Valencia. Kokoro em_alex (0.0).
- Puerto Rican: Marisol Quinones, from Bayamon. Kokoro ef_dora (0.0) or written variant (0.07). Not specifically Puerto Rican in sound.
- Colombian: Lucho Ventura, from Cali. Kokoro em_santa (0.23) or written "parce" over am_eric (0.15).
- Brazilian: Velvet Lou, Luiz from Sao Paulo. Kokoro pm_alex (0.0).
- Canadian: Tommy Tapedeck, from Hamilton, a morning-zoo veteran. Best route: Piper jmk, a real Canadian speaker (0.18); written variant over his current voice (0.15).
- Argentine and Peruvian: not cast; they would use the same Spanish routes.

## Honest view

- Convincing by the measures I have: nothing can be called a convincing accent without listening. Words survive on every clip.
- Most likely real: the Canadian (real speaker, only route with recorded accented speech under a usable licence).
- Weak: Kokoro foreign presets give voice colour on English phonemes, not a spoken accent; Puerto Rican has no route at all (neither Kokoro nor Chatterbox has one). Colombian WER 0.23 is the worst.
- Russian, Arabic and a true French or Spanish accent need Chatterbox multilingual (usable licence, free, but about 15 minutes per line on this box: render it when the box is quiet, one line at a time) or the NC L2-ARCTIC voices (owner decision).
