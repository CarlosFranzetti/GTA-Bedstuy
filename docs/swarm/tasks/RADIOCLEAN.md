# RADIOCLEAN (30 Nov 2026): SoundCloud auto-fill, seamless tuning, blocked stations, cleaner radio screens

Lane RADIOCLEAN (Nadia Verhoeven). Owner (30 Nov): "Confused with SoundCloud stations. I want links to auto populate [the] last 20 or so
streams; don't know why I have to add them. Also the stations are looking a bit complex in options: clean it up somehow. And SoundCloud
links should play seamlessly. The stations being blocked by [the] browser: maybe move those to the side."
Status: IN PROGRESS. Investigation, prototype behind `?radio2=1`, mockups. Nothing changes by default. Nothing heard (no audio here).

## 1. What he sees now (pictures: docs/swarm/teams/sheets/radioclean-now-*.png, from the real Menu and RadioUi classes, tool scripts/dev/radioclean/)
- Pause menu, Radio tab: three rows only (Tuned to, Radio and Music volume, Radio library). This is already clean.
- "Radio library" panel (opened by the third row) is the mess: one 2,360 px scroll holding (top to bottom) a note about "My Library", Add files /
  Reset library, "Stations (17)" with SC / RA / LIVE / TALK badges and a legend, then "SoundCloud stations": nine collapsible rows, each
  "N sets - M links" (each opens a paste-a-link box, Test, reorder, after-hours flag, RA switch), then "Play loading theme", then NINE old
  synth "My Library" slot lists (Bed-Stuy Pop FM 0/15 ... Not on a station yet) that nothing plays any more, 461 controls under 44 px.
- /radio page: see sheets radioclean-now-radio-*.png (section 1b below).
