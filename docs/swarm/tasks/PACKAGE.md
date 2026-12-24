# PACKAGE (Nadia Ferreira), 24 Dec 2026

Status: done. Nothing run on GitHub, no tag, no release touched.

## Run 51566310320 (cf6d6bd)
- smoke: failed only on KEXP's 502. build win: succeeded. build mac: cancelled by GitHub ("not acquired by Runner", macOS arm64
  capacity). The build jobs do not depend on smoke, so smoke hid nothing.
- createPattern: not from src/ (no createPattern call there). It is SoundCloud's waveform code (widget chunk 0) in the 1x1 iframe the
  smoke test made. Reproduced in headless Chromium: throws at 1x1, not at 320x120 (the game's own player size). Probe resized.
- 404 app://bedstuy/art/: the smoke test's own `head('./art/')` probe. Removed, with its exemption.

## Changed
- native/scripts/smokeFilter.mjs + native/test/smokeFilter.test.ts; smoke.mjs uses it (report field `outside`), and reports
  unfinished policy probes instead of crashing. main.ts (native) logs file and line for page errors.
- Linux x64: AppImage (static runtime, toolset 1.0.3) and deb; package.json homepage, desktopName, dist:linux; workflow matrix row.
- docs/NATIVE.md: per-system download/open, signing costs, Intel Mac.

## Measured here
- AppImage 174,957,889 bytes, deb 158,308,068, unpacked 338 MB. verify-package ok.
- smoke.mjs --exe: unpacked app and AppImage (APPIMAGE_EXTRACT_AND_RUN=1) both exit 0 with a real KEXP 502 listed under `outside`.
  Root, --no-sandbox, software GL.
- Rebuild: `VITE_HOSTED=1 npx vite build`, then `npm --prefix native run dist:linux`.

## Not verified
The deb installed; AppImage mounting through FUSE; Linux sandbox behaviour; a real GPU, sound, gamepad; the CI Linux job.
