# RADIOLAB (24 Dec 2026): Voice Lab, votes and notes on /radio

Seat Ines Baptiste. Status: DONE in the tree. NOTHING HERE IS HEARD.
- New: src/radio/{notes,labItems,lab}.ts; tests/unit/radio/radiolab.test.ts
- Opt-in "recorded only" talk (src/audio/voice: Scheduler.keep, TalkStation env.recordedOnly, SpeechPlayer): default off, game unchanged.
  On /radio: unrecorded lines skipped, shows under 60% recorded not scheduled (parody shows need 100%, so the framing lines stay),
  The Group Chat (browser voice only) off.
- Voice Lab: last tile in the station list; Next past the last station opens it too.

## Results (24 Dec)
- tsc clean. tests/unit/radio 43 green, tests/unit/audio run after the last change (see transcript).
- Voice Lab from the real banks: 22 radio hosts, 12 street voices, 16 story characters, 52 skits and ads. Not recorded: 540 lines,
  25 shows or ads left out, 26 cast members silent.
- /radio WBSY Talk under the skip rule (writers' shows counted): 10 of 24 shows and 41 of 53 ads can air.
- Headless (scripts/dev/radiolab-shoot.mjs), desktop and 390 px: clips decode and the state reads Playing, 0 browser-voice calls while
  WBSY Talk and the lab played, no sideways scroll, no control under 44 px in the lab, no page errors.
  Pictures: docs/swarm/teams/sheets/radiolab-{desktop,phone}.jpg (taken before two small fixes: stage directions removed from the
  caption; the rate box moved below the SoundCloud player).
- To turn recorded-only on in the game: src/audio/AudioSystem.ts, inside `new TalkStation({`, add
  `recordedOnly: import.meta.env.VITE_HOSTED === '1',` (not applied).
- Still the browser's voice on /radio: SoundCloud announcers, live-station hosts, DJ mentions and the crate intro, for lines with no clip.
- Not verified: anything heard, a real phone, Save .md download in a real browser, clipboard on iOS.
