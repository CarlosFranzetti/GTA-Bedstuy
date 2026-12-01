#!/bin/bash
# The lead's full release check, run on a frozen copy of one commit so lanes can keep working.
#   scripts/dev/release-check.sh [commit]        (default HEAD)
# Writes <out>/summary.txt and prints it. When every step exits 0 it records the commit as checked in
# "$(git rev-parse --git-common-dir)/release-ok", which the deploy guard hook (.claude/hooks/guard-push.sh) reads.
# Takes 20 to 40 minutes on this box; run it in the background.
set -u
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
SHA=$(git rev-parse "${1:-HEAD}")
OUT=${RELEASE_OUT:-/tmp/release-check-$(echo "$SHA" | cut -c1-8)}
rm -rf "$OUT"; git worktree prune; mkdir -p "$OUT"
git worktree add -f --detach "$OUT/wt" "$SHA" >/dev/null 2>&1 || { echo "could not make a worktree of $SHA"; exit 2; }
ln -s "$ROOT/node_modules" "$OUT/wt/node_modules"
cd "$OUT/wt"; export NODE_PATH=/opt/node-tools/node_modules:$ROOT/node_modules
R=$OUT/summary.txt; echo "$SHA" > "$R"; FAIL=0
step() { local name=$1; shift; "$@"; local c=$?; [ $c -ne 0 ] && FAIL=1; echo "$name exit $c" >> "$R"; }
step tsc sh -c "npx tsc --noEmit > $OUT/tsc.log 2>&1"
step "hosted build" sh -c "VITE_HOSTED=1 npx vite build --outDir $OUT/dist --emptyOutDir > $OUT/bh.log 2>&1"
step "single build" sh -c "npx vite build --outDir $OUT/dist-single --emptyOutDir > $OUT/bs.log 2>&1"
BYTES=$(stat -c %s "$OUT/dist-single/index.html" 2>/dev/null || echo 0)
echo "single-file bytes $BYTES of 12000000" >> "$R"; [ "$BYTES" -gt 12000000 ] || [ "$BYTES" -eq 0 ] && FAIL=1
step webcheck sh -c "node -e \"import('./native/scripts/webcheck.mjs').then(m=>{const p=m.checkWeb('$OUT/dist');console.log(JSON.stringify(p));process.exit(p.length?1:0)})\" > $OUT/webcheck.log 2>&1"
for b in "desktop real 4501" "desktop grid 4502" "phone real 4503" "phone grid 4504"; do
  set -- $b
  step "boot $1 $2" sh -c "scripts/swarm-render.sh node scripts/dev/boot-check.mjs $OUT/boot --dist $OUT/dist --mode $1 --map $2 --port $3 --noframes > $OUT/boot-$1-$2.log 2>&1"
  echo "   $(grep -E '"(triangles|draws)"' "$OUT/boot-$1-$2.log" | tr -d '\n ')" >> "$R"
done
for d in core ui audio radio render physics game transit world textures entities sim mods assets; do
  [ -d "tests/unit/$d" ] || continue
  step "tests $d" sh -c "npx vitest run tests/unit/$d --maxWorkers=1 --testTimeout=900000 > $OUT/t-$d.log 2>&1"
  echo "   $(grep -E '^\s+Tests ' "$OUT/t-$d.log" | tr -s ' ')" >> "$R"
done
cd "$ROOT"
if [ $FAIL -eq 0 ]; then echo "$SHA" > "$(git rev-parse --git-common-dir)/release-ok"; echo "RESULT: CLEAN, $SHA recorded as checked" >> "$R"
else echo "RESULT: NOT CLEAN" >> "$R"; fi
cat "$R"; [ $FAIL -eq 0 ]
