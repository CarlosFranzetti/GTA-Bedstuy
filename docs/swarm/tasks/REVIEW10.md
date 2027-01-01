# REVIEW10: the cutscene work (183b2a90..HEAD)

Seat REVIEW10, "Rosalind Achebe". 1 Jan 2027. Status: DONE. tsc clean; tests 24 files, 180 pass (npc, cutscene, cutscene-stage). One main.ts line for the lead.

## Fixed
- A throw inside `Cutscenes.step` after the first shot left the input shut and the player off the street. It now ends the
  scene as a skip does. Test in `cutscene-stage.test.ts`.

## main.ts (lead)
- Cutscene voices ignore Settings volume (Master and Voices, also zero). In `new Cutscenes({ ... })`, after the `view:` line, add
      volume: () => audio.mixer.level('voices'),

## Open, ranked (not fixed)
1. Medium: the film's speaker label is "Berk" (`friendsScene.ts:89`, `dropSceneA/B/C`), the street's is "Berserker"
   (`friends.ts:253`). "Berk" is the friend's first name (as in the STAB credit). Ask the owner which he wants.
2. Low: radio and ambience are not ducked under the voice lines (`voice.ts`); lines keep playing if the tab is hidden.
3. Low: `public/voice/scenes/dropoff/README.md` is deployed (voice ids, plan and owner notes, no names). Stale lines in it.
4. Low: three copies of "Los bends over" (`dropSceneA.ts:111-141`, `dropSceneB.ts:41-70`, `dropSceneC.ts:106-139`) plus the
   base one that leans back (`friendsScene.ts:77-84`); `installDropScene` (friendsScene.ts:208) is used by tests and film only.
   After the pick: delete the two unpicked files and keep one stage.
5. Low: after `stageEnd` the two can turn up again at once where nobody looks, cart included (`friends.ts:485`).

## Memory (the 7 GB page)
No cause found in the cutscene code: actors, cart (geometries, materials, canvas texture), pose hooks, cast and voice
elements are all released; `said` is small. NOT measured. Guess only: the film moves the hidden player to four far places,
so the world streams in around each, in a software renderer whose page already grows when stepped.

## Checked
- Trigger: not in a car, indoors, wanted, mid-mission, grid map, phone tier, cutscenes off; once; New game owes it again
  (read, and `drop-film.test.ts`). Skip restores player, camera, HUD class, input gate, friends, cart, voices (read and tests).
  The scene changes no time of day.
- Cycles: no top-level use of a cycle partner's value found.
- Hosted build: `friends` chunk has only version C's shots (A and B shaken out); no http address in it; voice paths relative.
- `cameo-check.mjs`: all ok.
- Not verified: sound, play by hand, touch and pad skip, real hardware.
