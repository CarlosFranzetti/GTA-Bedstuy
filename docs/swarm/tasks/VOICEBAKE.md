# VOICEBAKE: record the three chosen talk hosts and put radio polish on every voice (29 Nov 2026, lane Mara Quill)

Owner's choice after listening (29 Nov): Buck Mercer = Chatterbox's built-in voice, Mr. Abernathy = blend of two Kokoro presets,
Candace Prowse = her current Kokoro preset. "Just these three hosts first." Nobody here can hear: everything below is measured, not heard.

## 1. What these hosts say (counted from the code, `scripts/voice/bake-hosts.mjs plan`)

Sources: the seven bundled shows, the bundled ads, and TALK3's `extra-shows.json` (9 shows, 16 ads). The existing pack plan
(`packPlan.ts`) did NOT include the TALK3 shows at all, so none of these lines had a clip. Sentences are kept whole (see "Design").

| Host | Script lines | Clips (sentences) | Speech seconds at the plan's rate | Characters |
| --- | --- | --- | --- | --- |
| Buck Mercer (Chatterbox) | see total | 159 | 322.5 | 4,094 |
| Mr. Abernathy (Kokoro blend) | see total | 13 | 34.2 | 329 |
| Candace Prowse (Kokoro af_alloy) | see total | 33 | 74.9 | 1,095 |
| Total | 80 | 205 | 431.6 | 5,518 |

- Buck also speaks 10 ad lines inside the TALK3 ads (counted above); he has no station idents.
- Two lines cannot be baked because a sentence holds an open slot (`{street}`): they play in the browser voice, line by line.
  Their text is in the work folder's `unbaked.json`. All other slots (neighbourhood, weather, daypart, stars) are finite and baked.
- Callers and co-hosts in the same shows (Boards, Lorraine, Hakim, Tanya, Trent and the rest) have NO clips: the owner asked for three hosts.
  Where they speak they are spoken by the live neural voice (desktop, HD on) or the browser voice, line by line (see "Design").

## 2. How they are recorded

- Settings are the ones the owner heard (samples lane scripts, `voices/render_kokoro.py` and `cb3.py`):
  - Buck: Chatterbox default voice, no reference recording, exaggeration 0.45, cfg 0.4, torch seed 11 per clip.
  - Abernathy: Kokoro int8, style vectors 0.6 `bm_fable` + 0.4 `bm_lewis`, speed 0.88, en-gb.
  - Candace: Kokoro int8 `af_alloy`, speed 1.08, en-us.
- Then: edges trimmed to 30 ms, normalised to -16 LUFS with the pack's own `loudness.mjs` (peak at most -3 dBFS before encoding, measured again on the decoded MP3), mono 24 kHz MP3 at 48 kbit/s. Same code path as `bake-pack.mjs`.
- Resume Buck (skips clips that exist): see "Resume" at the end.

## Design (what changed in the game)

(filled in as the work lands; see the sections below)
