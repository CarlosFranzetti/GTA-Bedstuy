# VOICEPICK: the voices picked for the owner, recorded and measured (15 Dec 2026)

Owner, 15 Dec: "You pick for me." Nobody here can hear. Every pick below is made from signal measures against his notes; his ears can
overrule any of them afterwards on the page `docs/swarm/voice-samples/2026-12-15-picks/index.html`.

STATUS (updated as the lane goes): see the bottom section "Log". Scratch (not in the repository): `<S>/vp/` where `<S>` is the session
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

## The three retakes (VOICETUNE)
(table filled below from `m_retakes.json`)

## Log
- Started. Measures of all retakes and of the 27 sample voices done; recipes in `src/audio/voice/bakedHosts.ts`; render started.
