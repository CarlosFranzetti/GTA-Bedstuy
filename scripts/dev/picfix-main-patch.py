#!/usr/bin/env python3
"""PICFIX: the src/main.ts lines, applied to the file given (the lead runs it on src/main.ts; the seat ran it on a scratch copy).
   python3 scripts/dev/picfix-main-patch.py <path to main.ts>     every anchor is asserted; nothing is written if one is missing."""
import sys
p = sys.argv[1]; s = open(p).read()
E = [
 # 1. near people go into the AO depth buffer as themselves (crisp outline under depth of field)
 ("  for (const p of traffic.peds) { const b = placeInterpolated(p, alpha); if (!culler.applyTo(p.object3D, b.x, b.z, refX, refZ, 1, pedRange)) { proxies.addPed(b.x, b.z); blobs.addPed(b.x, b.z); } }",
  "  for (const p of traffic.peds) { const b = placeInterpolated(p, alpha); if (!culler.applyTo(p.object3D, b.x, b.z, refX, refZ, 1, pedRange)) { proxies.addPerson(p.object3D, b.x, b.z, refX, refZ); blobs.addPed(b.x, b.z); } }"),
 ("    proxies.addPed(b.x, b.z);\n    blobs.addPed(b.x, b.z, player.shadowScale);",
  "    proxies.addPerson(player.object3D, b.x, b.z, refX, refZ);\n    blobs.addPed(b.x, b.z, player.shadowScale);"),
 # 2. new looks of people are made while the title is up or the game is paused
 ("import { RenderProxies, personProxy } from '@/render/AoProxy';",
  "import { RenderProxies, personProxy } from '@/render/AoProxy';\nimport { PeoplePrewarm } from '@/entities/models/pedPrewarm';"),
 ("const game = new Game(\n  (alpha, frameDt) => {\n    const pos = player.body.pos;\n    drawFrame(alpha, frameDt);",
  "const peoplePrewarm = new PeoplePrewarm(materials);\nconst game = new Game(\n  (alpha, frameDt) => {\n    const pos = player.body.pos;\n    drawFrame(alpha, frameDt);\n    if (window.__gtaReady && (splashUp || game.paused)) peoplePrewarm.step(); // PICFIX: the first person of a look costs a long frame; make them while nobody plays"),
 ("  player, cops, police, bustCard, traffic, wanted,", "  peoplePrewarm, player, cops, police, bustCard, traffic, wanted,"),
]
for a, b in E:
    assert s.count(a) == 1, 'anchor not found once: ' + a[:70]
for a, b in E: s = s.replace(a, b)
open(p, 'w').write(s); print('patched', p, len(E), 'edits')
