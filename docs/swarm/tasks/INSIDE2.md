# INSIDE2: walking into Pistachio Arms (Nadia Ferro, 25 Dec)

Status: IN PROGRESS. Real map only. Invented name only; no house number, no names, no flat numbers.

Design:
- `src/world/interiors/arms/`: lobby (3 km off, street door on the middle trio house), stair (a flight you really walk up, drawn height
  via `setGroundOver`), roof (the REAL roof of the built landmark, at 14.15 m; the trio's footprint collider is swapped for its outline
  while up there and put back on leaving), back yard (the real yard, through the lobby's back door).
- Room hooks `enter`/`leave`, spot kinds `go` and `wait`, `abandon()` calls `leave`, so a bust, knock-out or load never strands anyone.

Profiling of the 1.1 s first-room step: (to fill)
