#!/usr/bin/env bash
# BODY5: twelve adults, front / back / side. Usage: scripts/dev/body5-shoot.sh <outDir> <tag> [hi|mid]
set -e
OUT=$1; TAG=$2; LOD=${3:-hi}
P='m:avg:adult,m:slim:adult,m:heavy:adult,m:broad:adult,m:obese:adult,m:elder:old,f:avg:adult,f:slim:adult,f:pear:adult,f:heavy:adult,f:obese:adult,f:soft:adult'
B='jeans:straight,jeans:slim,trousers:straight,cargo:pocket,sweats:cuffed,trousers:straight,jeans:slim,trousers:flare,jeans:straight,jeans:baggy,sweats:stripe,trousers:slim'
T='tee,tee,,tee,,,tee,blouse,tee,hoodie,tee,blouse'
cd "$(dirname "$0")/../.."
export NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules
SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/base-sheet.mjs "$OUT" --tag "$TAG" --query "lod=$LOD&people=$P&bots=$B&tops=$T&sp=0.66&w=2560&h=640&vh=2.02" --views "front~yaw=0;back~yaw=3.1416;side~yaw=1.5708"
