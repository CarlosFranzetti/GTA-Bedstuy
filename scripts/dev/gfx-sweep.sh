#!/usr/bin/env bash
# Runs gfx-sweep.mjs through the render queue and retries (it resumes: finished frames are kept) when the page is killed for memory.
#   scripts/dev/gfx-sweep.sh <outDir> --dist <dist> --map real --tier low [other gfx-sweep.mjs flags]
for i in 1 2 3 4 5 6; do
  scripts/swarm-render.sh node scripts/dev/gfx-sweep.mjs "$@"; rc=$?
  [ $rc -ne 3 ] && exit $rc
  echo "gfx-sweep: page crashed (attempt $i), resuming" >&2
done
exit 3
