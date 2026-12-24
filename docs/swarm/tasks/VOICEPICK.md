# VOICEPICK: the voices picked for the owner, recorded and measured (15 Dec 2026)

Owner, 15 Dec: "You pick for me." Nobody here can hear. Every pick below is made from signal measures against his notes; his ears can
overrule any of them afterwards on the page `docs/swarm/voice-samples/2026-12-15-picks/index.html`.

STATUS: DONE 16 Dec (recorded, switched on, tests green; nothing heard). Scratch (not in the repository): `<S>/vp/` where `<S>` is the session
scratch folder (`measure.py`, `pick.py`, `work/` = jobs and raw clips, `accwork/` = accent level test).

## Method
- Measures (`measure.py`, librosa pyin, 24 kHz): median pitch (Hz), spectral centroid of the loud frames (brightness), F1 to F3 median from
  12th-order LPC on voiced loud frames at 10 kHz (rough: trust differences, not values), flatness (high = noisy or buzzy), longest silent gap inside
  the clip (dropout check), clipped samples, peak. Words per second from the earlier lanes' metrics.
- Artefact rules: reject an option with any clipped sample, a silent gap over 0.9 s, flatness over 2.5e-3, or a median pitch outside the character's
  sex band (women at least 150 Hz, men at most 160 Hz). Only Deja A fails them (1.24 s gap, flatness 4.8e-3, 149 Hz) and Cass A (flatness 2.7e-3).
- Individuality (the 27 other hosts): choose A or B per host so that every host sits as far as possible from the nearest host of the same sex in a
  space of pitch, brightness, F2 and pace (`pick.py`: coordinate ascent on the sum of nearest-neighbour distances, a penalty when two hosts share
  the same Kokoro preset). Chatterbox (option C) was not considered: 40 to 120 s of compute per second of speech here.
- The accent hosts use the phoneme route of ACCENTS2 (stronger than the engine route for Spanish and clearer; the engine route for Russian
  barely moves English). The level is the strongest one whose mean word error (whisper base.en, local) stays at or under 0.30 on ten real sentences.

## Picks (the table)
Candace C4 (warm bright blend, lifted 0.5 st), Buck B1 (Kokoro am_onyx, the deepest preset), Abernathy A2 (mostly American low blend). Accents: Boards Russian
level 2, Marisol Puerto Rican level 2, Rico Spaniard level 2 (level test on ten real sentences each, mean word error level 1 / 2: Boards 0.26 / 0.30,
Marisol 0.00 / 0.00, Rico 0.03 / 0.10; ceiling 0.30; Marisol's lines are short and the recogniser is forgiving, so her 0.00 proves little). Lou (Brazilian, pm_alex
level 1) and Lucho (Colombian, em_santa level 2) are picked as accents but NOT recorded (below). Two overrides of the greedy search, both stated in the table: Trent B, Lorraine B.

### Retakes

| host | option | pitch Hz | brightness Hz | F1 / F2 / F3 Hz | flatness x1e-3 | words/s | clipped samples | peak dBFS | longest silent gap s | lines |
|---|---|---|---|---|---|---|---|---|---|---|
| abernathy | now | 111 | 2447 | 504 / 1762 / 2678 | 1.11 | 3.44 | 0 | -2.8 | 0.40 | 3 |
| abernathy | A1 | 100 | 2127 | 475 / 1519 / 2514 | 0.75 | 3.63 | 0 | -2.9 | 0.45 | 3 |
| abernathy | **A2 (picked)** | 97 | 1943 | 447 / 1500 / 2504 | 0.61 | 3.56 | 0 | -3.0 | 0.52 | 3 |
| abernathy | A3 | 104 | 2313 | 454 / 1545 / 2712 | 0.46 | 3.44 | 0 | -2.6 | 0.41 | 3 |
| abernathy | A4 | 96 | 1908 | 453 / 1449 / 2538 | 0.43 | 3.49 | 0 | -2.6 | 0.44 | 3 |
| buck | now | 143 | 2251 | 538 / 1748 / 2587 | 0.76 | 2.91 | 0 | -2.7 | 0.20 | 3 |
| buck | **B1 (picked)** | 81 | 1614 | 454 / 1262 / 2489 | 0.11 | 2.96 | 0 | -2.8 | 0.21 | 3 |
| buck | B2 | 95 | 1948 | 460 / 1422 / 2485 | 0.53 | 2.91 | 0 | -2.8 | 0.41 | 3 |
| buck | B3 | 107 | 1743 | 468 / 1514 / 2425 | 0.12 | 2.56 | 0 | -3.2 | 0.26 | 2 |
| buck | B4 | 96 | 1883 | 455 / 1479 / 2484 | 0.42 | 2.82 | 0 | -2.7 | 0.43 | 3 |
| candace | now | 139 | 2038 | 505 / 1737 / 2725 | 0.19 | 3.69 | 0 | -2.1 | 0.48 | 3 |
| candace | C1 | 195 | 2657 | 623 / 2014 / 3311 | 1.40 | 3.44 | 0 | -2.6 | 0.56 | 3 |
| candace | C2 | 197 | 2601 | 570 / 2043 / 3115 | 1.10 | 3.59 | 0 | -2.7 | 0.53 | 3 |
| candace | C3 | 152 | 2048 | 518 / 1796 / 2847 | 0.16 | 3.73 | 0 | -2.8 | 0.48 | 3 |
| candace | **C4 (picked)** | 203 | 2680 | 548 / 2138 / 3392 | 1.02 | 3.39 | 0 | -2.3 | 0.63 | 3 |

### The other hosts

| host | pick | recorded in the game | A: Hz / bright / words/s | B: Hz / bright / words/s | why |
|---|---|---|---|---|---|
| ambrose | B | no | 110 / 2212 / 3.44 | 124 / 2159 / 3.68 | distance to the nearest M host 1.8 (to declan) against 0.4 for A; lead preset bm_daniel shared with 0 other picked host(s), the alternative's bm_fable with 0 |
| birdie | A | no | 155 / 2489 / 3.02 | 168 / 2407 / 3.32 | distance to the nearest F host 1.2 (to pearl) against 1.1 for B; lead preset af_kore shared with 1 other picked host(s), the alternative's af_kore with 1 |
| boards | P-ru2 | yes | 126 / 2412 / 3.92 | 127 / 2234 / 3.84 | Russian: phoneme route, Kokoro am_liam, level 2 (mean word error 0.30, ceiling 0.30); level 1 was 0.26 (owner: stronger accents; chosen over A and B, which are the same voices as today) |
| cass | B | no | 179 / 3207 / 4.23  FAILS noisy/buzzy (flatness 2.7e-3) | 190 / 2856 / 3.95 | the other option fails the artefact check: noisy/buzzy (flatness 2.7e-3) |
| dana | B | yes | 185 / 2860 / 3.35 | 175 / 2747 / 3.51 | distance to the nearest F host 1.6 (to juniper) against 1.7 for A; lead preset af_sarah shared with 1 other picked host(s), the alternative's af_sarah with 1 |
| declan | B | yes | 108 / 2058 / 3.08 | 120 / 2049 / 3.19 | distance to the nearest M host 1.8 (to ambrose) against 1.5 for A; lead preset am_echo shared with 1 other picked host(s), the alternative's am_echo with 1 |
| deja | B | no | 149 / 2915 / 2.17  FAILS dropout 1.24s; noisy/buzzy (flatness 4.8e-3); pitch outside character band | 168 / 2683 / 2.47 | the other option fails the artefact check: dropout 1.24s, noisy/buzzy (flatness 4.8e-3), pitch outside character band |
| garrett | A | yes | 155 / 1791 / 4.12 | 132 / 1952 / 3.82 | distance to the nearest M host 2.9 (to lucho) against 1.6 for B; lead preset am_eric shared with 1 other picked host(s), the alternative's am_eric with 1 |
| gcvoice | A | no | 155 / 1802 / 3.83 | 160 / 1916 / 3.89 | distance to the nearest F host 2.3 (to jess) against 1.7 for B; lead preset af_nova shared with 0 other picked host(s), the alternative's af_nova with 0 |
| harriet | B | no | 201 / 2641 / 3.34 | 190 / 2628 / 3.35 | distance to the nearest F host 1.6 (to odessap) against 0.8 for A; lead preset bf_isabella shared with 0 other picked host(s), the alternative's bf_isabella with 0 |
| jess | B | no | 152 / 2096 / 4.02 | 157 / 2240 / 3.87 | distance to the nearest F host 2.3 (to gcvoice) against 1.8 for A; lead preset af_sky shared with 0 other picked host(s), the alternative's af_sky with 0 |
| juniper | B | yes | 202 / 2705 / 3.48 | 182 / 2429 / 3.39 | distance to the nearest F host 1.5 (to pat) against 0.8 for A; lead preset af_heart shared with 1 other picked host(s), the alternative's af_heart with 1 |
| linden | B | no | 108 / 2142 / 3.21 | 118 / 2227 / 3.24 | distance to the nearest M host 1.5 (to trent) against 1.3 for A; lead preset am_echo shared with 1 other picked host(s), the alternative's am_echo with 1 |
| lorraine | B | yes | 198 / 2641 / 3.0 | 189 / 2423 / 3.13 | override: written 'warm, sharp, tired'; B is darker (centroid 2423 against 2641 Hz) and quicker, and keeps clear of Candace C4 (203 Hz) and Noelle (200 Hz), where A at 198 Hz would crowd |
| lou | P-pt1 | no | 109 / 2535 / 2.76 | 105 / 2204 / 3.01 | Brazilian: phoneme route, Kokoro pm_alex, level 1 (ACCENTS2: level 2 lost the line, word error 0.45) (owner: stronger accents; chosen over A and B, which are the same voices as today) |
| lucho | P-es2 | no | 156 / 1956 / 3.26 | 135 / 2086 / 2.99 | Colombian: phoneme route, Kokoro em_santa, level 2 (owner: stronger accents; chosen over A and B, which are the same voices as today) |
| mo | A | no | 112 / 2268 / 3.5 | 117 / 2287 / 3.35 | distance to the nearest M host 1.9 (to ambrose) against 1.6 for B; lead preset am_adam shared with 0 other picked host(s), the alternative's am_adam with 0 |
| noelle | B | yes | 203 / 2662 / 3.63 | 199 / 2507 / 3.56 | distance to the nearest F host 1.3 (to candace) against 1.3 for A; lead preset af_heart shared with 1 other picked host(s), the alternative's af_heart with 1 |
| odell | A | no | 136 / 2351 / 2.71 | 110 / 2017 / 2.8 | distance to the nearest M host 2.9 (to tayo) against 1.1 for B; lead preset bm_george shared with 0 other picked host(s), the alternative's bm_george with 0 |
| odessap | A | no | 208 / 2521 / 3.41 | 199 / 2483 / 3.25 | distance to the nearest F host 1.4 (to candace) against 1.2 for B; lead preset af_jessica shared with 0 other picked host(s), the alternative's af_jessica with 0 |
| pat | B | no | 192 / 2683 / 3.19 | 173 / 2347 / 3.29 | distance to the nearest F host 1.5 (to juniper) against 1.2 for A; lead preset af_sarah shared with 1 other picked host(s), the alternative's af_sarah with 1 |
| pearl | B | no | 157 / 2473 / 2.83 | 162 / 2298 / 3.07 | distance to the nearest F host 1.2 (to birdie) against 0.7 for A; lead preset af_kore shared with 1 other picked host(s), the alternative's af_kore with 1 |
| rick | A | no | 132 / 2268 / 4.46 | 123 / 2336 / 4.02 | distance to the nearest M host 1.9 (to boards) against 1.3 for B; lead preset am_liam shared with 1 other picked host(s), the alternative's am_liam with 1 |
| tayo | B | no | 114 / 2508 / 3.29 | 124 / 2465 / 3.46 | distance to the nearest M host 1.8 (to ambrose) against 1.5 for A; lead preset am_puck shared with 0 other picked host(s), the alternative's am_puck with 0 |
| tommy | A | no | 144 / 2434 / 3.55 | 132 / 2277 / 3.58 | distance to the nearest M host 2.9 (to boards) against 1.3 for B; lead preset am_fenrir shared with 0 other picked host(s), the alternative's am_fenrir with 0 |
| trent | B | yes | 90 / 2367 / 2.92 | 114 / 2204 / 2.88 | override: A (bm_lewis, 90 Hz, 2.9 words a second) is too slow and sits 9 Hz from Buck B1 and Abernathy A2; he is written 'big, bright, fast'. B is 114 Hz at the same pace and a distinct mix |
| wren | A | no | 177 / 2108 / 2.83 | 179 / 2232 / 2.85 | distance to the nearest F host 1.9 (to pat) against 1.6 for B; lead preset af_aoede shared with 0 other picked host(s), the alternative's af_aoede with 0 |

Not picked by number, only by the earlier lanes' routes (no clip of their own lines exists, not recorded): Cass French (Kokoro ff_siwis), Mo (deep, A), Tommy
Canadian (Piper jmk, CMU licence), Kenji Japanese (Kokoro jm_kumo), Hakim Middle Eastern (needs rewritten lines; the Persian-accent Piper voice is CC0). Hakim speaks lines
that are in the shows, so a later seat can record him; the accent lines of ACCENTS.md want written changes to the scripts.

## What was recorded (13 hosts, all through SpeechPlayer)
1,154 sentences, 13 banks `public/voice/banks/talk-<host>.mp3` + `manifest-talk.json`: 13,095,018 bytes of clips (13.3 MB with the manifest) against the 25 MB limit.
They load lazily from the hosted build; the single-file build has no recorded hosts: built with the hosted flag off, the single file is 10,984,727 bytes with and without
this lane's `src/audio/voice` changes (0 bytes difference, measured on one tree with only those three files swapped). Render scripts: `scripts/voice/render-picks.py` (Kokoro, shardable),
`accent_rules.py`, `bake-hosts.mjs plan|post`. Re-record: `node scripts/voice/bake-hosts.mjs plan --work W`, then `SHARD=i/n S/voices/v1/bin/python scripts/voice/render-picks.py W host...` (skips finished clips),
then `node scripts/voice/bake-hosts.mjs post --work W --out public/voice` (W = a work folder, S = the scratch folder with the Kokoro models). Clips are -16 LUFS, peak at most -1.63 dBFS after encoding (manifest).
NOT recorded because the line path is not the show path: the nine DJs (their clips are in the main pack under the preset names; marking a DJ as baked would lose them, and the DJ copy is RADIOAIR's area),
the Group Chat voices and the live-station hosts (they speak with the browser's own voice, TalkPlayer and LiveHost, which cannot play a recording today), and the followers (Odessa Whitlock, Mrs. Delacroix, the callers, the extra-show guests).

## Loudness
`radioChain` now ends in a fast compressor used as a limiter (-6 dB, 20:1, 1 ms / 60 ms) and a ceiling gain 0.94 (`RADIO_LEVEL` in `fx.ts`; the browser's automatic makeup gain after that compressor
lifts the level by itself, so trim stays 1). Measured offline in Chromium (`scripts/voice/voicefx-level.mjs`) on 123 shipped clips (90 talk-host clips including each host's loudest, 33 DJ, ad and bark clips from the main pack):
level against the OLD studio chain on the same clip: mean -0.13 LU, range -0.82 to +0.40; loudest sample peak -1.52 dBFS (with ceiling 1 it was +0.28 LU and -0.98 dBFS, so the ceiling was needed).
The old chain is the stand-in for "the current hosts": the browser's own speech voice cannot be measured here. Sample peak, not true peak. Chromium only.
Switches now: `BAKED_HOSTS_ON = true` (`bakedHosts.ts`) and `RADIO_POLISH_DEFAULT = true` (`fx.ts`; `?voicefx=off` brings the old chain back), both effective in hosted and native builds only.

## Checks
`npx tsc --noEmit` clean. `npx vitest run tests/unit/audio tests/unit/radio --maxWorkers=1`: 45 files, 768 passed, 2 skipped. `voice-bakedhosts.test.ts` updated (13 hosts, every planned sentence of every host has a clip, limiter in the chain, polish on by default).
Listening page: `docs/swarm/voice-samples/2026-12-15-picks/index.html` (32 clips, 1.3 MB). NOTHING HEARD by anyone.

## Log
- Measured, picked, rendered (resumable; two container restarts on the way), baked, loudness set, switches on.
