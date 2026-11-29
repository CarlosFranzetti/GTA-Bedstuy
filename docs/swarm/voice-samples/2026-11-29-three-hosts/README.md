# Three hosts as they will sound in the game (29 Nov 2026, lane VOICEBAKE)

Open `index.html` (works from disk, no network) and press play. Nobody on the team has heard these; everything below that sounds like a judgement is a measurement.

## What you are hearing

Ten finished clips per host, picked evenly through their show lines. Each is the game's own baked clip (the MP3 in the voice pack) played through the game's new radio polish chain, rendered offline in Chromium with the game's real code, then saved as mono 24 kHz MP3 at 64 kbit/s (a little higher than the game's 48) so the folder is small. This is what the hosted and desktop builds play.

| Host | Voice | Settings (the ones you heard on 27 Nov) |
| --- | --- | --- |
| Buck Mercer | Chatterbox, its one built-in voice. No reference recording, nobody cloned. | exaggeration 0.45, cfg 0.4, seed 11 |
| Mr. Abernathy | Kokoro blend: 60 percent `bm_fable` + 40 percent `bm_lewis` | speed 0.88, British English |
| Candace Prowse | Kokoro `af_alloy`, her current voice | speed 1.08 |

## What is recorded

Every sentence of their lines in the seven bundled shows, the bundled ads and the TALK3 shows and ads (counted by the same code the game uses):

| Host | Script lines | Clips | Speech recorded |
| --- | --- | --- | --- |
| Buck Mercer | 55 | 159 | 248.8 s |
| Mr. Abernathy | 8 | 13 | 25.5 s |
| Candace Prowse | 17 | 33 | 68.4 s |

Sentences are kept whole, one clip each. Two lines are NOT recorded because they say the street the player is on (`{street}`): the browser voice reads those two lines. Callers, producers and co-hosts (Boards, Lorraine, Hakim, Tanya, Kiki, Trent and the others) are not recorded: you asked for three hosts. On a phone or a slow machine they are read by the browser voice, line by line, between the recorded lines.

## Size

Added to the hosted download, fetched only when a talk station is tuned or an ad break with Buck is about to play: `manifest-talk.json` 36 kB, `talk-buck.mp3` 1.50 MB, `talk-abernathy.mp3` 153 kB, `talk-candace.mp3` 412 kB; 2.10 MB in all, each bank only when one of its hosts first speaks. The single-file build carries none of it. This folder: under 1 MB.

## Licences

- Kokoro-82M: Apache-2.0 (as in `docs/CREDITS.md`).
- Chatterbox: the installed `chatterbox-tts` 0.1.7 ships a LICENSE file with the MIT licence, "Copyright (c) 2025 Resemble AI", granting permission "to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software". That text covers the software and its documentation files; it has no sentence about audio the software generates. The weights' MIT licence is what the Hugging Face model metadata of `ResembleAI/chatterbox` says; the downloaded snapshot holds no licence file. So: the software is clearly MIT; that generated audio may be used freely is the normal reading of MIT for output, but no line says so.
- Chatterbox marks everything it generates with Resemble's Perth watermark, an inaudible mark its README says survives MP3 compression. Buck's clips carry it. It does not change how they sound.

## Not verified

Nobody listened. Not heard on a real phone or in the running game. Several Buck sentences run fast (up to about 5 words a second: for example "I will tell you what it is, after I finish telling you what it is not."): listen for rushed or dropped words there. The polished voices are about 3 dB quieter than the DJ and host voices were before (the old chain added 3 dB and touched 0 dBFS); if they sound too soft that is one number (`RADIO_TRIM`).
