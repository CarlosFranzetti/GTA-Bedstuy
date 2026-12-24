#!/usr/bin/env bash
# BODY6: skirts, dresses and long coats in a walk. Usage: scripts/dev/body6-shoot.sh <outDir> <tag> [hi|mid]
set -e
OUT=$1; TAG=$2; LOD=${3:-hi}
cd "$(dirname "$0")/../.."
export NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules
P='f:avg:adult,f:avg:adult,f:pear:adult,f:pear:adult,f:heavy:adult,f:heavy:adult,f:obese:adult,f:slim:adult,m:heavy:adult,m:heavy:adult,f:elder:old,f:elder:old'
B='skirt:pencil,skirt:pencil,skirt:pleated,skirt:pleated,skirt:wrap,skirt:wrap,skirt:mini,skirt:mini,jeans:straight,jeans:straight,skirt:pencil,skirt:pencil'
SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/base-sheet.mjs "$OUT" --tag "$TAG" --query "lod=$LOD&people=$P&bots=$B&dresses=1&col=8a5ac0&longs=0,0,0,0,0,0,0,0,1,1,0,0&walk=0.25,0.55&sp=0.75&w=2560&h=640&vh=2.02" --views "front~yaw=0;side~yaw=1.5708;back~yaw=3.1416"
