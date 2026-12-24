# The writers' samples, spoken (CASTING, 24 Dec 2026)

32 files: two sketches and thirty lines from `docs/swarm/tasks/WRITERS-SAMPLES.md`; `clips.json` lists each with its voices. Samples only, nothing is switched on. Nobody has listened.

- Engine: Kokoro-82M (Apache-2.0), the same engine as the voices in the game. Recorded hosts use their 15 December recipes; the other characters are new blends.
- What is new is direction: each sentence has its own pace, pitch and level from the delivery notes, with beats, overlaps, breaths, phone, car and room sound (all made by code).
- Word check (whisper base.en), The Spot and the 30 lines: The Spot 0.10 word error; 23 lines at 0.00. Misses: line 9 "do not have a wife" heard as "those vibes" (NOT fixed); line 17 "something in there" 0.25; line 2 0.26 (the year); line 22 0.27 (the time, spoken as a number); line 1 0.18. The Open House was not checked (timed out).
- Median pitch by character, Hz: Buck 92, Abernathy 96, Cornell 105, Boards 119, Marty 119, Trent 122, Dev 122, Declan 126, Hollis 128, Gus 134, Gerald 140, Winston 140, Nettie 144, Hakim 148, Bev 172, Fairly 174, Denise 183, Juniper 189, Tanya 192, Candace 202. In The Spot, Trent and Boards, and Gerald and Hakim, are the closest pairs.
- Levels: -16 LUFS, peak -2 dBFS.
- Script: `scripts/dev/casting/kwriters.py` (needs `mix.py`, `scenes.py`; paths point at the session scratch folder).
