# CASTING: free, directable voices for more personality (24 Dec 2026, lane Ida Kowalczyk)

STATUS: STOPPED on the lead's order (about 12:55 UTC). Samples only; nothing in `public/voice`, `bakedHosts.ts` or `WRITERS_RECORDED` changed. Nothing heard.

## Done
- `docs/swarm/voice-samples/2026-12-24-writers/`: 32 Kokoro clips and `clips.json` (see its README for measures and faults).
- `docs/swarm/voice-samples/2026-12-24-casting/`: three test renders from Qwen3-TTS and Chatterbox Turbo.
- Credits entry. Scripts copied to `scripts/dev/casting/`.

## Not done
Takes for Buck, Candace and Abernathy; scenes in a new engine; comparison page; word check of The Open House; line 9 re-render (Boards at accent level 1).

## Survey (licences from Hub model cards and code LICENSE files, 24 Dec)
Allowed: Qwen3-TTS VoiceDesign and CustomVoice (Apache-2.0; directed by written instruction; designs a voice from a description), Chatterbox and Chatterbox Turbo (MIT; Turbo has [laugh], [chuckle], [sigh] tags, ignores exaggeration), VoxCPM2, maya1, Dia, Parler-TTS (Apache-2.0 per cards; not run). Orpheus is a Llama fine-tune (licence needs care). Out: F5-TTS, Fish, XTTS (non-commercial or custom terms).

## Traps
- The hosted Space `ResembleAI/Chatterbox` could not be called (`dynamic_space` invoke is disabled, gradio=none). Its DEFAULT reference voice is a clip named after a game character: never leave the reference at default.
- Speed on the shared box (load 15 to 25): Qwen about 50 s per second of speech, Turbo about 36. Kokoro about 4.

## Resume
Models and venvs: `/tmp/claude-0/s/790617274491/scratchpad/voices` (about 11 GB; lost with the container). `queue.sh` there runs Qwen takes then Turbo scenes from those designed voices, under `heavy.lock` with a 5 GB memory check.
