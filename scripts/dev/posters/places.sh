#!/bin/bash
# One browser per picture (a full-game page is killed for memory if it takes several large ones). Skips pictures already there.
# bash places.sh <out> <dist> <port> name[,name...]
H=$(cd "$(dirname "$0")" && pwd)
for n in ${4//,/ }; do
  [ -s "$1/$n.depth.png" ] && continue
  for i in $(seq 1 120); do [ "$(free -g | awk 'NR==2{print $7}')" -ge 4 ] && break; sleep 5; done
  node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1]));process.stdout.write(JSON.stringify(a.filter(s=>s[0]===process.argv[2])))' "$H/places.json" "$n" > "$1/$n.shot.json"
  timeout 420 node "$H/places.mjs" "$1" --dist "$2" --shots "$1/$n.shot.json" --port "$3" --w 1600 --h 900 || echo "$n failed"
done
