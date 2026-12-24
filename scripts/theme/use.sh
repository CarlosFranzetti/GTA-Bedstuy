#!/usr/bin/env bash
# Pick the title track: scripts/theme/use.sh a|b|c|synth. Copies the mp3 into public/theme/ (only the chosen one ships) and sets TITLE_TRACK.
set -e; cd "$(dirname "$0")/../.."; case "$1" in a|b|c|synth) ;; *) echo "a, b, c or synth"; exit 1;; esac
mkdir -p public/theme; rm -f public/theme/title-*.mp3
[ "$1" = synth ] || cp "docs/swarm/theme/2026-12-24/title-$1.mp3" public/theme/
sed -i "s/^export const TITLE_TRACK: TitleTrackId = '.*';/export const TITLE_TRACK: TitleTrackId = '$1';/" src/audio/titleTrack.ts
grep -n "^export const TITLE_TRACK:" src/audio/titleTrack.ts; ls -la public/theme
