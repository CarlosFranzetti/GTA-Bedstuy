# FEEL: small feel changes (Theo Marchetti, 24 Dec 2026)

Status: in progress. Source: section B of `docs/reference/playfeel2-dec24.md`. Rows 3, 5, 6, 8, 10 on by default; rows 1 and 7 off by default. Rows 2, 4, 9 not done, by the lead's order.

## Findings
- The nudge values in the source table are guesses and too small: `addShake(s)` is eased by s*s*(3-2s), so 0.06 moves the lens about 4 mm and 0.10 about 1 cm.
  Row 3 is therefore its own upward tilt (`cam.addKick`), with no sideways part, not a shake.
- The view alone was not enough for row 1: with a shoulder offset the screen centre and a shot along `cam.yaw` run parallel 0.45 m apart. `cam.aimYaw(from, world)` turns the
  shot to the point under the reticle; with the view Off it returns `cam.yaw` unchanged.
