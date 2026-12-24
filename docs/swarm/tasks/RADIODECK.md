# RADIODECK: the radio as a review page (Noor Haddad, 24 Dec)

Owner: "i want the radio thing as a review artifact as well and save my options and reviews". The lead publishes; this seat builds.

Status: started. Code in `scripts/dev/radiodeck/`. Uses the sound packs of the review deck (`scripts/dev/review/build.py` output).
No `src/` edits.

## Plan
- build.py (deck out dir -> radiodeck folder): data from the game's own station list, emblems and dial; samples from docs/swarm/voice-samples.
- index.html: dial with 15 stations, player, Shows, Voices, Mix (options), Your choices (copy as text). db collections `marks` and `options`.
- check.mjs: desktop and phone, stub database, reload.
