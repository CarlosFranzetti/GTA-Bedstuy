#!/usr/bin/env bash
# CLOTHES: eight whole outfits, front, back and a close look at the chest and the legs. Usage: scripts/dev/clothes-shoot.sh <outDir> <tag> [views]   (PEOPLE=... for others)
set -e
OUT=$1; TAG=$2
cd "$(dirname "$0")/../.."
export NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules
P=${PEOPLE:-$(cat scripts/dev/clothes-people.txt)}
V=${3:-"front~yaw=0;back~yaw=3.1416;chest~yaw=0.5~zoom=0,1.2,0.75~h=640;legs~yaw=0.5~zoom=0,0.5,1.0~h=640"}
SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/base-sheet.mjs "$OUT" --tag "$TAG" --query "lod=hi&people=$P&sp=0.72&w=2560&h=860&vh=2.0" --views "$V"
