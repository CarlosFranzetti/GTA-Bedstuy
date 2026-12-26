# RADIOSTART (26 Dec 2026): the music really starts, then the announcer

Lane RADIOSTART (Rosa Delgado). Owner: "make sure the streaming Soundcloud starts [playing] and then the announcer". Nothing here is heard by anyone.

## Status (kept current)
- [ ] failing tests (tests/unit/audio/radiostart.test.ts)  - [ ] shared rule  - [ ] screen text  - [ ] real-network times
- Shared rule (one place, used by the game and /radio through RadioDirector): music seen MOVING (media position, not a PLAY event), 5 s of it
  alone, then dip and voice; music stops > 1.5 s while a line is read: the voice is dropped; blocked / loading / paused: quiet.
- Files: src/audio/announcer/{musicGate(new),Announcer,LiveHost}.ts, src/audio/sc/ScStation.ts, src/audio/live/LiveStation.ts, src/audio/RadioDirector.ts, src/radio/engine.ts.
