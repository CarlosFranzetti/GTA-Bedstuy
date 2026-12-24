# CREDITS2: the credits screen (24 Dec 2026, seat Lou Marchbank)

Status: DONE in the tree. tsc clean, 21 credits tests green, seen in a real browser (standalone page, not inside the game).

- Files: `src/ui/{Credits.ts,creditsData.ts,creditsBadges.ts (new),credits.css}`, `tests/unit/ui/credits*.test.ts`,
  `docs/CREDITS.md` (Studio section only: a test requires the same names there), `scripts/dev/credits-shoot.mjs` (new).
- Roll: one Web Animations transform; wheel, touch, press, key or pad hands over to a plain list. rAF transform fallback.
- Measured (headless Chromium, desktop and emulated iPhone 13): 46 px/s, one animation, on schedule after a 1.5 s busy
  main thread, hand-over jump under 1 px, GitHub link opens a new tab by click, tap and Tab + Enter.
  "On schedule after a block" shows the clock is right; it does NOT prove frames were drawn during the block.
- Owner: "Los Fiesta Los" / "Carlos Franzetti" / GitHub. LinkedIn: fill `OWNER.linkedin` when he gives the address.
- Added the December seats. Many seats of 13 to 30 Nov are still not listed (not asked for).
- Pictures: `docs/swarm/teams/sheets/credits2-{desktop,phone}-{owner,team}.png`.
- For the lead (src/main.ts, drawFrame): `if (recompiling || (window.__gtaReady && credits.isOpen)) return;`
