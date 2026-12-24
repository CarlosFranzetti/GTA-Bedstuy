#!/usr/bin/env bash
# BODY7: the player looks and dressed people, heads and backs close. Usage: scripts/dev/body7-shoot.sh <outDir> <tag> [hi|mid|far] [a|b|c] [views]
# set a = five player looks, Pedro and three men; set b = women, skirts and coats; views default: whole back, front, side and a close back of the shoulders
set -e
OUT=$1; TAG=$2; LOD=${3:-hi}; SET=${4:-a}
cd "$(dirname "$0")/../.."
export NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules
X=''
if [ "$SET" = a ]; then P='id:player-ba-0,id:player-la-1,id:player-wh-2,id:player-ba-3,id:player-mx-4,cast:pedro:day,m:broad:adult:ba,m:heavy:adult,m:slim:adult:ea'; X='&tops=,,,,,,tee,cardigan,jersey'
else P='f:avg:adult:ba,f:pear:adult,f:obese:adult:la,f:heavy:adult,f:slim:adult:ea,f:avg:adult:mx,f:soft:adult:ca,f:elder:old,m:avg:adult'; X='&bots=jeans:slim,jeans:straight,trousers:straight,skirt:pencil,skirt:wrap,skirt:pleated,skirt:mini,skirt:pencil,jeans:straight&tops=blouse,tee,cardigan,,,,,,&longs=0,0,0,0,0,0,0,1,1&walk=0,0,0,.4,.4,.4,.4,.4,.4'; fi
V=${5:-"back~yaw=3.1416;front~yaw=0;side~yaw=1.2;nape~yaw=3.1416~zoom=0,1.42,0.82~h=310;face~yaw=0.25~zoom=0,1.5,0.82~h=310"}
SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/base-sheet.mjs "$OUT" --tag "$TAG-$SET-$LOD" --query "lod=$LOD&people=$P&sp=0.72&w=2560&h=760&vh=2.0$X" --views "$V"
