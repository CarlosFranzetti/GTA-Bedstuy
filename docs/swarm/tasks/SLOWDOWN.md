# SLOWDOWN (seat Ines), 24 Dec 2026: "framerate goes to crap, starts to get very very slow"

Status (start, about 16:00 UTC): reading code; nothing changed yet. Takes over from SPEED2 (GpuWarm and its edits are in the tree, never run in the game).

## Plan
1. Find what grows with play time or distance (long scripted route, there and back; samples of counts and per-subsystem cost).
2. Fix the cause, each with a test that fails before.
3. A governor that protects the frame time; pixel-ratio cap; hard caps on lists.
4. `?debug=perf` text the owner can copy and send back.

## Findings
(none yet)

## Changed files
(none yet)

## Not verified
Everything on a real graphics card.
