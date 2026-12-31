#!/bin/bash
# The lead's full release check, run on a frozen copy of one commit so lanes can keep working.
#   scripts/dev/release-check.sh [commit]        (default HEAD)
# Writes <out>/summary.txt and prints it. When every step exits 0 it records the commit as checked in
# "$(git rev-parse --git-common-dir)/release-ok", which the deploy guard hook (.claude/hooks/guard-push.sh) reads.
# Run it in the background; it uses most of this box.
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
# VITE_VERCEL_CHECK stands in for the variables Vercel sets at build time: code that reads import.meta.env whole would carry them into the page
export VITE_VERCEL_CHECK=1
step "hosted build" sh -c "VITE_HOSTED=1 npx vite build --outDir $OUT/dist --emptyOutDir > $OUT/bh.log 2>&1"
step "single build" sh -c "npx vite build --outDir $OUT/dist-single --emptyOutDir > $OUT/bs.log 2>&1"
# What Vercel builds from: the tree WITHOUT the paths in .vercelignore. On 31 Dec a deploy failed there because the game imported from a
# folder that file left out, and the builds above, made from the whole tree, could not see it.
step "deploy-source build" sh -c "rm -rf $OUT/vsrc && python3 $ROOT/scripts/dev/deploy-source.py $OUT/vsrc && ln -s $ROOT/node_modules $OUT/vsrc/node_modules && cd $OUT/vsrc && VITE_HOSTED=1 npx vite build --outDir $OUT/vsrc-dist --emptyOutDir > $OUT/bv.log 2>&1; r=\$?; rm -rf $OUT/vsrc $OUT/vsrc-dist; exit \$r"
step "no build variables" sh -c "test -d $OUT/dist && test -f $OUT/dist-single/index.html && ! grep -rl VITE_VERCEL $OUT/dist $OUT/dist-single > $OUT/envleak.log"
BYTES=$(stat -c %s "$OUT/dist-single/index.html" 2>/dev/null || echo 0)
echo "single-file bytes $BYTES of 12000000" >> "$R"; [ "$BYTES" -gt 12000000 ] || [ "$BYTES" -eq 0 ] && FAIL=1
step webcheck sh -c "node -e \"import('./native/scripts/webcheck.mjs').then(m=>{const p=m.checkWeb('$OUT/dist');console.log(JSON.stringify(p));process.exit(p.length?1:0)})\" > $OUT/webcheck.log 2>&1"
# Independent steps run side by side (boots 2 at a time, test folders 3 at a time, one worker each: the box has 4 cores). Each writes its own
# result; collect() waits for the batch and copies the results into the summary in order. A step that leaves no result counts as failed.
bg() { local key=$1; shift; ( "$@"; echo $? > "$OUT/$key.rc" ) & }
throttle() { while [ "$(jobs -rp | wc -l)" -ge "$1" ]; do wait -n; done; }
collect() { local name=$1 key=$2 c; c=$(cat "$OUT/$key.rc" 2>/dev/null || echo missing); [ "$c" = 0 ] || FAIL=1; echo "$name exit $c" >> "$R"; }
BOOTS=("desktop real 4501" "desktop grid 4502" "phone real 4503" "phone grid 4504")
for b in "${BOOTS[@]}"; do
  set -- $b; throttle 2
  bg "boot-$1-$2" sh -c "scripts/swarm-render.sh node scripts/dev/boot-check.mjs $OUT/boot-$1-$2 --dist $OUT/dist --mode $1 --map $2 --port $3 --noframes > $OUT/boot-$1-$2.log 2>&1"
done
wait
for b in "${BOOTS[@]}"; do
  set -- $b; collect "boot $1 $2" "boot-$1-$2"
  echo "   $(grep -E '"(triangles|draws|of|moved2m)"' "$OUT/boot-$1-$2.log" | tr -d '\n ')" >> "$R"
done
TESTS="core ui audio radio render physics game transit world textures entities sim mods assets"
for d in entities sim world game textures audio ui render core physics radio transit mods assets; do # longest first
  [ -d "tests/unit/$d" ] || continue
  throttle 3
  skip=""; [ "$d" = sim ] && skip="--exclude '**/bench-sim.test.ts'" # a timing test: it runs alone below
  bg "t-$d" sh -c "npx vitest run tests/unit/$d $skip --maxWorkers=1 --testTimeout=900000 > $OUT/t-$d.log 2>&1"
done
wait
for t in "bench tests/unit/sim/bench-sim.test.ts" "rest tests/unit/harness tests/unit/math2.test.ts tests/unit/rng.test.ts" "native --root native"; do
  k=${t%% *}
  sh -c "npx vitest run ${t#* } --maxWorkers=1 --testTimeout=900000 > $OUT/t-$k.log 2>&1"; echo $? > "$OUT/t-$k.rc"
done
for d in $TESTS bench rest native; do
  [ -d "tests/unit/$d" ] || [ -f "$OUT/t-$d.rc" ] || continue
  collect "tests $d" "t-$d"
  echo "   $(grep -E '^\s+Tests ' "$OUT/t-$d.log" | tr -s ' ')" >> "$R"
done
cd "$ROOT"
if [ $FAIL -eq 0 ]; then echo "$SHA" > "$(git rev-parse --git-common-dir)/release-ok"; echo "RESULT: CLEAN, $SHA recorded as checked" >> "$R"
else echo "RESULT: NOT CLEAN" >> "$R"; fi
cat "$R"; [ $FAIL -eq 0 ]
