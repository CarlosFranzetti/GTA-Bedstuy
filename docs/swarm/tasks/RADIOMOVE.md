# RADIOMOVE (26 Dec 2026): real music plays, or the dial moves on

Lane RADIOMOVE (Nadia Brooks). Owner: "make sure the stream works or [move] to other station". Status: DONE on the branch. Nothing heard.

## The rule (RadioDirector, game and /radio; numbers in src/audio/startRule.ts)
1. Plays = the media position moves. Silent 6 s: one more play(). Silent 12 s: the mix that has played here before, else the next.
2. Silent 30 s on a station: the next one (played here before first; after two of one kind, the other kind), "X is not answering. Playing Y instead."
3. After 2 moves without a note: stop. Our own records (crate) over the station, or WBSY Talk where there is no crate (single file).
4. Not counted: pause, hidden tab, waiting for a tap. No internet: straight to 3, one line; the station is retried when the net returns.
5. Picked by hand: full chance. A given-up station is skipped by automatic moves for 5 minutes only.

"Waiting for a tap" = the player never sent PLAY, nobody has tapped for it, and no sound has played on this page (on touch screens: only a tap
for that player counts). So on a fresh page a dead first mix asks "Tap to start" first; the next key or click starts the counting.

Replaced: the 20 s retry and 40 s tune-on; in the game the station's own stall and tap-skip timers are off (`ownWatch`). The crate still covers
a connecting station after 0.6 s, and now also one that has stood still for 5 s. The /radio page now moves on too (it used to stay).

## Real network, /radio of the hosted build (scripts/dev/radiopage-live.mjs --times; seconds from tune to position moving)
bkhouse 3.6, hiphop 2.2, dublab 2.3, sc 2.7, flashback 2.8, boogie 2.8, rnsoul 0.9, yard 3.9, latin 3.5, weird 3.5, wfmu 5.5, kexp 1.1,
u80s 2.7, wnyc 2.0. WBSY Talk not timed (no stream). One run, this box.
Blocked wfmu.org: moved to Indie & Rock Live at 0.3 s (the streams error at once), playing 2.1 s later.
Blocked SoundCloud's media hosts on Boiler Room: moved to Stoop Hip Hop Radio at 30.2 s, playing 3.0 s later.

## Tests
tests/unit/audio/radiomove.test.ts (19), one new page test. Changed for the new behaviour: radio-start (20/40 s test is now 30 s and the new words),
live-station (words), radiopage (the page now moves on; the DJ-name test sets autoSkip false). audio 797 + 2 skipped, radio 44, ui 521. tsc clean.
Single file 11,330,689 bytes (+4,691 on aaf6051e).

## Not verified
Nothing heard. No real phone (iOS tap behaviour is the biggest unknown), no Safari, no real browser block. The new rule not run inside the game
(tests and the /radio page only). Offline tried only with fakes: in a browser the crate's and talk's files may not be fetched yet.
No src/main.ts lines needed.
