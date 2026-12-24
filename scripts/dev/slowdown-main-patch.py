import sys
p=sys.argv[1]
s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1, (s.count(a), a[:70])
    s=s.replace(a,b)
rep("import { gfxDebugRequested, mountGfxDebug, flagToggle } from '@/render/GfxDebug';",
"import { gfxDebugRequested, mountGfxDebug, flagToggle } from '@/render/GfxDebug';\nimport { FrameGovernor, GOVERNOR_LEVELS, type GovernorLevel } from '@/render/Governor';\nimport { PerfRecorder, mountPerfOverlay, perfDebugRequested } from '@/render/PerfRecord';\nimport { storefrontSheetStats } from '@/world/buildings/mixeduse';")
rep("const ratioFor = (q: Quality): number => profilePixelRatio(deriveNow(q).pixelRatio, gpu, window.innerWidth);",
"""// SLOWDOWN: the frame governor's current rung (Governor.ts); the pixel ratio never goes under 0.75 because of it
let govLevel: GovernorLevel = GOVERNOR_LEVELS[0];
const ratioFor = (q: Quality): number => { const base = profilePixelRatio(deriveNow(q).pixelRatio, gpu, window.innerWidth); return Math.max(Math.min(base, 0.75), base * govLevel.pixelScale); };""")
rep("""  culler.setMaxDist(gfx.cullDistance); chunkCuller.setMaxDist(chunkRangeFor(quality) * gfx.chunkScale); instanceCuller?.setRange(gfx.instanceDistance);
  traffic.setDensity(rt ? rt.density(gfx.traffic) : gfx.traffic); cops.setPatrolCount(gfx.traffic.cops); blobs.setEnabled(gfx.blobs);""",
"""  applyGovernorRanges();
  cops.setPatrolCount(gfx.traffic.cops); blobs.setEnabled(gfx.blobs);""")
rep("  pipeline.setPostOptions(gfx.post); cam.fovOffset = gfx.fovOffset; game.maxFps = gfx.maxFps;\n}",
"""  pipeline.setPostOptions({ ...gfx.post, ao: gfx.post.ao && govLevel.ao, dof: gfx.post.dof && govLevel.dof, bloom: gfx.post.bloom && govLevel.bloom }); cam.fovOffset = gfx.fovOffset; game.maxFps = gfx.maxFps;
  governor.setFrameCap(gfx.maxFps);
}
/** SLOWDOWN: view distance and crowd of the current settings, times the governor's rung */
function applyGovernorRanges(): void {
  const v = govLevel.view, c = govLevel.crowd;
  culler.setMaxDist(gfx.cullDistance * v); chunkCuller.setMaxDist(chunkRangeFor(quality) * gfx.chunkScale * v); instanceCuller?.setRange(gfx.instanceDistance * v);
  const tr = c === 1 ? gfx.traffic : { ...gfx.traffic, maxMoving: Math.round(gfx.traffic.maxMoving * c), peds: Math.round(gfx.traffic.peds * c) };
  traffic.setDensity(rt ? rt.density(tr) : tr);
}
/** SLOWDOWN: the governor moved a rung. Only what changed is touched; none of it rebuilds a shader. */
function applyGovernor(l: GovernorLevel): void {
  const prev = govLevel;
  govLevel = l;
  if (l.pixelScale !== prev.pixelScale) { renderer.setPixelRatio(ratioFor(quality)); renderer.setSize(window.innerWidth, window.innerHeight); pipeline.setSize(window.innerWidth, window.innerHeight); }
  if (l.ao !== prev.ao || l.dof !== prev.dof || l.bloom !== prev.bloom) pipeline.setPostOptions({ ao: gfx.post.ao && l.ao, dof: gfx.post.dof && l.dof, bloom: gfx.post.bloom && l.bloom });
  if (l.view !== prev.view || l.crowd !== prev.crowd) applyGovernorRanges();
  if (l.shadowEvery === 1) renderer.shadowMap.autoUpdate = true;
}
// on unless a tier was asked for in the URL (review scripts) or ?perf=0; ?governor=1 forces it on, ?governor=0 off
const governor = new FrameGovernor({ apply: applyGovernor, enabled: params.get('governor') === '1' || (!params.has('q') && params.get('perf') !== '0' && params.get('governor') !== '0'), log: (m) => console.info(m) });
let shadowTick = 0, lastFrameAt = 0;
let perfRec: PerfRecorder | null = null;""")
rep("const setTier = (q: Quality): void => { if (blinkProbe) blinkProbe.tierSwitches++; applyQuality(q); applyGraphics(); };",
"const setTier = (q: Quality): void => { if (blinkProbe) blinkProbe.tierSwitches++; applyQuality(q); applyGraphics(); governor.restartWindow(3000); };")
rep("  const pedRange = gfx.pedDistance;","  const pedRange = gfx.pedDistance * govLevel.view;")
rep("    passes.beginFrame();\n    if (!contextGuard.isLost) {",
"""    passes.beginFrame();
    // SLOWDOWN: on the governor's lower rungs the sun shadow map is redrawn every n-th frame (the map and its matrix stay a pair)
    if (govLevel.shadowEvery > 1) { renderer.shadowMap.autoUpdate = false; if (++shadowTick % govLevel.shadowEvery === 0) renderer.shadowMap.needsUpdate = true; }
    if (!contextGuard.isLost) {""")
rep("    perf.frame(frameDt);\n",
"""    perf.frame(frameDt);
    { // SLOWDOWN: real time between frames (frameDt is clamped at 50 ms) for the governor and the ?debug=perf record
      const nowMs = performance.now(), realMs = lastFrameAt ? nowMs - lastFrameAt : 0;
      lastFrameAt = nowMs;
      if (window.__gtaReady && !splashUp && !recompiling && !document.hidden) { governor.frame(realMs); perfRec?.frame(realMs); } else governor.restartWindow();
    }
""")
rep("  onAuto: (a) => perf.setAutoDrop(a),","  onAuto: (a) => { perf.setAutoDrop(a); if (params.get('governor') !== '1') governor.setEnabled(a && !params.has('q') && params.get('perf') !== '0' && params.get('governor') !== '0'); },")
rep("// ?debug=gfx: overlay with the renderer string,",
"""// ?debug=perf: a short text the player can copy and send back (PerfRecord.ts). Nothing leaves the page.
perfRec = perfDebugRequested(location.search) ? new PerfRecorder(() => ({
  draws: stats.drawCalls, triangles: stats.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs?.length ?? 0,
  heapMB: ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? -1048576) / 1048576,
  extra: { level: governor.index, ratio: renderer.getPixelRatio(), people: traffic.peds.length, cars: traffic.vehicles.length, sheets: storefrontSheetStats().live },
})) : null;
if (perfRec) { const rec = perfRec; mountPerfOverlay(() => rec.text(
  [`tier ${quality} (device profile: ${gpu.tier}, ${gpu.reason}) on the ${mapName} map`, `pixel ratio ${renderer.getPixelRatio().toFixed(2)} of the screen's ${window.devicePixelRatio}, picture ${renderer.domElement.width} x ${renderer.domElement.height}`, `graphics: ${gpuInfo.renderer || '(not told)'}`],
  [`governor ${governor.enabled ? 'on' : 'off'}: rung ${governor.index} of ${GOVERNOR_LEVELS.length - 1}, stepped down ${governor.downs} times and up ${governor.ups}, last median ${governor.lastMedian.toFixed(1)} ms`, ...governor.history],
)); }
// ?debug=gfx: overlay with the renderer string,""")
open(p,'w').write(s)
print('ok')
