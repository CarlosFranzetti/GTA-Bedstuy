# POSTERS (seat Dana Whitlock, 31 Dec): street posters and record sleeves

Status: IN PROGRESS. Not committed by this seat, not deployed.

## Plan
1. App posters (Repartee, Discogs Stream, RA-NYC), drawn by us: `src/textures/painters/ownerPosters.ts`; placed by
   `src/world/posters/`; F opens the app (`src/game/appLinks.ts`). Addresses from the READMEs of his repositories:
   repartee-umber.vercel.app, discogs-stream.vercel.app, ra-nyc.vercel.app.
2. His two night posters redrawn (film one, comic one) with the limits in MEMORY.md, 31 Dec.
3. 20 parody sleeves for The Wax Museum (`shops/parodySleeves.ts`), nodding to artists in Repartee's record catalogue.
Switch: `VITE_POSTERS=0`. Posters on hosted and native builds only.
