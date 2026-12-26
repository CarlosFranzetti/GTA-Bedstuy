# RP-LITE (Nadia Okoro): the realistic people in a browser and on a phone

Status: first phone-safe version being checked (26 Dec, 01:40 UTC). Compressed pictures (KTX2) not started.

- `src/entities/models/rocketStock.ts` (new): bodies held by tier (phone 8, low 12, medium 20, high all), low set on phone and low,
  one body changed now and then and freed when nobody wears it, our own people until a body is there or when a download fails.
- Guard: a rocket run with no `pagehide` (page killed) keeps the next start on our people and says so.
- `?rocket=1&debug=mem`: numbers with a Copy button.
