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

## 3. Design (what changed in the game)

- `src/audio/voice/bakedHosts.ts`: the three hosts, their pack voice names (`cb:buck`, `blend:abernathy`, `af_alloy`), recording settings. Active in the hosted and native builds only (`import.meta.env.VITE_HOSTED`); in the single-file build it is empty.
- Clip key = the pack's usual `clipKey(text, voice, speed)` with the host's own voice name, so Gerald and Trent (same Kokoro preset as Abernathy) can never get his clips.
- The three hosts' sentences are played WHOLE (no phrase splitting): their voices were chosen reading whole sentences, and Chatterbox does better with a full sentence. `expand()` passes `whole` for them. The generic pack plan (`packPlan.ts`) skips them, so `bake-pack.mjs` will not waste time rendering them with Kokoro.
- `public/voice/manifest-talk.json` (same entry shape as `manifest.json`) and banks `public/voice/banks/talk-buck.mp3`, `talk-abernathy.mp3`, `talk-candace.mp3`. `BakedPackSource.ensureTalk()` fetches the talk manifest once, after the main one, the first time a line of one of the three is about to play (`SpeechPlayer.play`, also `prefetch`). Not at boot, not at the first gesture. A bank is fetched when its first clip is needed, as before.
- Playback on every device: a segment that holds a recorded host's line plays that line from the pack even with no live engine (phone, slow machine). Before, one missing sentence sent the WHOLE segment to the browser voice. Now only the lines the pack lacks (callers, co-hosts, a line with `{street}`) are spoken by the browser voice, line by line, in time with the recorded lines (`runNeural` waits for the audio already scheduled, speaks, and carries on). Without any recorded host line in the segment the old rule stands (whole segment in one browser voice, so one character never swaps voices).
- No pitch offset for the three (`tune.ts`): the owner heard them unshifted (Abernathy had -90 cents, Candace +40 before).
- Package-side: `scripts/voice/bake-hosts.mjs` (plan, post), `scripts/voice/render-hosts.py` (Chatterbox and Kokoro render, resumable), `scripts/voice/hosts-entry.ts`; `bake-pack.mjs` now bundles its plan with `VITE_HOSTED=1`.

## 4. Radio polish (every voice on the `studio` preset)

`src/audio/voice/fx.ts`: `radioChain()` replaces the old `studio` chain for DJs, hosts and guests (23 cast members use `studio`): high-pass 90 Hz (Q 0.7), low shelf +2 dB at 170 Hz, presence +2.5 dB at 3.2 kHz (Q 1), de-esser, compressor -24 dB 3:1 with 8 ms and 120 ms, a 0.28 s synthetic room (noise, 70 ms decay, low-passed at 4.5 kHz, 4 ms fade-in, built in code) at 10 percent wet. The old +2 dB shelf at 9 kHz is gone from this chain. Hosted and native builds only; the single-file build keeps the old chain (size). `?voicefx=off` brings the old chain back for comparison. No Settings row (nothing free to add one without touching the menus).

- De-esser in Web Audio: the band above 5.5 kHz is split off, compressed (-32 dB, 6:1, 2 ms and 40 ms) and the difference is added to the dry path (dry + compressed - band). Chrome, Safari and Firefox put an automatic makeup gain after every compressor (the loss of the static curve at 0 dB to the power 0.6); measured in Chromium: 6.31 for -32 dB 6:1 and 3.02 for -24 dB 3:1, exactly the formula. The de-esser takes it out again (`compressorMakeup`). The dry and subtraction paths carry the compressor's 6 ms pre-delay so the band lines up.
- Not reached by the polish (the browser's speech voice cannot pass through Web Audio): the old WBSY Talk / The Group Chat player (`TalkPlayer`, `script*.json`), live-stream station hosts (`LiveHost`), every line spoken by the browser voice as a fallback (callers and co-hosts on a device without the live engine, the two Buck lines with `{street}`, and any show when the pack is missing), and the single-file build. Callers, ads and machines keep their own chains (`phone`, `ad`, `tinny`) on purpose; pedestrians and story characters use other presets.
- Measured offline in Chromium's OfflineAudioContext with the game's real chain (`scripts/voice/voicefx-render.mjs`, `voicefx-compare.py`), on the nine sample lines the owner heard (`*-current.mp3`, dry), against the ffmpeg chain of the samples after matching loudness:

| octave band (Hz) | 90-180 | 180-355 | 355-710 | 710-1400 | 1400-2800 | 2800-5600 | 5600-11200 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| web minus ffmpeg, mean dB | +0.36 | +0.06 | -0.82 | -1.00 | -0.99 | +0.81 | -0.90 |
| largest single clip, dB | 0.72 | 0.49 | 1.16 | 1.39 | 1.70 | 1.26 | 3.06 |

  Mean differences are within 1.0 dB in every band; single clips reach 1.7 dB in the mids and 3.1 dB in the top band (the de-esser's behaviour differs from ffmpeg's `deesser`). No clip clips: peaks of the polished clips -2.0 to -3.8 dBFS.
- Level against the dry clip (BS.1770 on the 9 clips): +0.26 dB on average (-0.7 to +0.9). The OLD studio chain was +3.05 dB on average (+3.3 to +3.6 for Candace) with peaks to 0.0 dBFS. So the talk and DJ voices are about 3 dB quieter than before relative to the music and effects, but no longer at the edge of clipping. If the owner finds them too soft: `RADIO_TRIM` in `fx.ts` (1 = no change against the dry clip; 1.4 would match the old loudness but peaks reach 0 dBFS).

