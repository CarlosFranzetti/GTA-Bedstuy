import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  BAR, BAR_R, BOOTHS, COYOTTO_ID, DISCOGS_STREAM_URL, LALILA_HOME, PHOTO_SPOT, RA_NYC_URL, ROOM, SPAWN, STOOLS, WC1_ID, WC_ID, barSolids, bendPoints, coyottoOpenAt, insideCount,
  openApp, secondDogIn, singleFree,
} from '@/world/interiors/coyotto/config';
import { installCoyottoIn, removeCoyottoIn } from '@/world/interiors/coyotto/install';
import { buildCoyottoRoom, DECK_LINES } from '@/world/interiors/coyotto/room';
import { buildCoyottoWc, buildCoyottoWc1 } from '@/world/interiors/coyotto/wc';
import { COYOTTO_ATLAS } from '@/world/interiors/coyotto/art';
import { layoutOf, ATLAS_H, ATLAS_W } from '@/world/interiors/shops/atlas';
import { EVENT_ID, INTERIORS, INTERIOR_IDS, inDoorBand } from '@/world/interiors/defs';
import type { SpotApi } from '@/world/interiors/rooms';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;
const deps = (hour = 22) => ({ world: new World2D(), materials, getHour: () => hour });
const tris = (g: THREE.Object3D): number => { let n = 0; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3 * ((m as unknown as THREE.InstancedMesh).count ?? 1); }); return n; };
const meshes = (g: THREE.Object3D): number => { let n = 0; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) n++; }); return n; };

describe('Coyotto inside: the facts', () => {
  it('opens at three in the afternoon and shuts at four in the morning', () => {
    for (const h of [15, 18, 23.9, 0, 3.9]) expect(coyottoOpenAt(h), String(h)).toBe(true);
    for (const h of [4, 9, 14.9]) expect(coyottoOpenAt(h), String(h)).toBe(false);
    expect(insideCount(10, 9)).toBe(0); expect(insideCount(16, 9)).toBeGreaterThanOrEqual(3); expect(insideCount(23, 9)).toBe(9); expect(insideCount(16, 9)).toBeLessThan(insideCount(23, 9));
  });
  it('has the two addresses of the owner\'s apps and opens nothing else', () => {
    expect(RA_NYC_URL).toBe('https://ra-nyc.vercel.app'); expect(DISCOGS_STREAM_URL).toBe('https://discogs-stream.vercel.app');
    expect(openApp(RA_NYC_URL)).toBe(false); // no window here
    const opened: string[][] = [];
    (globalThis as { window?: unknown }).window = { open: (...a: string[]) => { opened.push(a); return null; } };
    try {
      expect(openApp(DISCOGS_STREAM_URL)).toBe(true);
      expect(openApp('https://example.com' as never)).toBe(false);
    } finally { delete (globalThis as { window?: unknown }).window; }
    expect(opened).toEqual([[DISCOGS_STREAM_URL, '_blank', 'noopener,noreferrer']]);
  });
  it('has a bar that runs straight and then bends round to the east wall', () => {
    const p = bendPoints(8);
    expect(p[0].x).toBeCloseTo(BAR.x0); expect(p[0].z).toBeCloseTo(BAR.z1);
    expect(p[8].x).toBeCloseTo(ROOM.w / 2); expect(p[8].z).toBeCloseTo(BAR.z1 - BAR_R);
    for (const q of p) expect(Math.hypot(q.x - BAR.cx, q.z - BAR.z1)).toBeCloseTo(BAR_R);
    expect(BAR.z0 - BAR.z1).toBeGreaterThan(6); // long
    expect(ROOM.d / ROOM.w).toBeGreaterThan(2); // long and narrow
    expect(BOOTHS.length).toBeGreaterThanOrEqual(3); expect(STOOLS.length).toBeGreaterThanOrEqual(5);
  });
  it('has a single bathroom free now and then, and a second dog in the evening', () => {
    let free = 0, n = 0;
    for (let h = 15; h < 28; h += 1 / 6) for (const d of [0, 1] as const) { n++; if (singleFree(d, h)) free++; }
    expect(free / n).toBeGreaterThan(0.15); expect(free / n).toBeLessThan(0.6);
    expect(secondDogIn(21)).toBe(true); expect(secondDogIn(16)).toBe(false);
  });
  it('fits its painting on one sheet', () => {
    for (const [, [x, y, w, h]] of layoutOf(COYOTTO_ATLAS)) { expect(x + w).toBeLessThanOrEqual(ATLAS_W); expect(y + h).toBeLessThanOrEqual(ATLAS_H); }
    for (const k of ['banner', 'poster', 'neon', 'photo']) expect(COYOTTO_ATLAS.panels[k]).toBeTruthy();
  });
});

describe('Coyotto inside: the rooms', () => {
  it('builds the bar room in a handful of meshes with every spot the owner asked for', () => {
    const d = deps(), room = buildCoyottoRoom(d);
    expect(room.id).toBe(COYOTTO_ID);
    expect(meshes(room.group)).toBeLessThanOrEqual(7); // solid, art, glass, platters, meters, mirror ball
    expect(tris(room.group)).toBeLessThan(30000);
    const ids = room.spots.map((s) => s.id);
    for (const id of ['exit', 'bar', 'decks', 'booth', 'ra-nyc', 'discogs-stream', 'photobooth', 'wc-a', 'wc-b', 'wc-big']) expect(ids).toContain(id);
    expect(room.spots.find((s) => s.id === 'bar')!.kind).toBe('bar');
    expect(room.spots.find((s) => s.id === 'wc-big')).toMatchObject({ kind: 'go', to: WC_ID });
    // nothing to use is inside something solid, and the door is not blocked
    const solids = barSolids();
    for (const s of [...room.spots, { id: 'spawn', ...SPAWN }, { id: 'lalila', ...LALILA_HOME }, { id: 'photo', ...PHOTO_SPOT }])
      expect(solids.some(([x, z, w, dd]) => Math.abs(s.x - x) < w / 2 + 0.2 && Math.abs(s.z - z) < dd / 2 + 0.2), s.id).toBe(false);
    // no DJ booth: the decks are on the counter, reachable from both sides, nothing between them and the room
    expect(DECK_LINES.front).toMatch(/wrong side/);
    const said: string[] = [];
    room.spots.find((s) => s.id === 'decks')!.use!({ say: (t: string) => said.push(t) } as unknown as SpotApi);
    expect(said[0]).toBe(DECK_LINES.none);
    // the links: without a window nothing opens, and the line says only what hangs there
    room.spots.find((s) => s.id === 'ra-nyc')!.use!({ say: (t: string) => said.push(t) } as unknown as SpotApi);
    expect(said[1]).toMatch(/RA-NYC/);
    room.enter?.(); for (let t = 0; t < 3; t += 0.05) room.update(t, { phase: (t * 2) % 1, bpm: 124, level: 0.7, index: 0 });
    expect(room.busy?.()).toBe(false);
    room.leave?.();
  });

  it('lets you into a single bathroom only when it is free', () => {
    let hour = 15; const d = { world: new World2D(), materials, getHour: () => hour }, room = buildCoyottoRoom(d);
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) { hour = 15 + i / 6; for (let k = 0; k < 31; k++) room.update(i * 2 + k * 0.05, { phase: 0, bpm: 124, level: 0.7, index: 0 });
      for (const [j, id] of (['wc-a', 'wc-b'] as const).entries()) { const s = room.spots.find((x) => x.id === id)!; seen.add(s.kind); expect(s.kind === 'go').toBe(singleFree(j as 0 | 1, hour)); if (s.kind === 'go') expect(s.to).toBe(WC1_ID); else expect(s.say).toBeTruthy(); } }
    expect([...seen].sort()).toEqual(['go', 'mark']);
  });

  it('builds the two bathrooms, each with a way back to the bar', () => {
    for (const build of [buildCoyottoWc, buildCoyottoWc1]) {
      const room = build(deps());
      expect(meshes(room.group)).toBeLessThanOrEqual(3);
      expect(room.spots.find((s) => s.kind === 'go')).toMatchObject({ to: COYOTTO_ID });
      room.enter?.(); room.update(0, { phase: 0, bpm: 124, level: 0.7, index: 0 }); room.leave?.();
    }
  });

  it('goes on the door list when the front is up, with hours, and comes off again', () => {
    expect(INTERIOR_IDS).not.toContain(COYOTTO_ID);
    installCoyottoIn({ x: 10.1, z: 147, outX: -1, outZ: 0 });
    try {
      expect(INTERIOR_IDS).toContain(COYOTTO_ID); expect(INTERIOR_IDS).not.toContain(WC_ID);
      const def = INTERIORS[COYOTTO_ID];
      expect(def.hours!(16)).toBe(true); expect(def.hours!(10)).toBe(false); expect(def.shut).toMatch(/3 PM to 4 AM/);
      expect(def.build).toBeTruthy(); expect(def.front).toBeUndefined(); // the street front is the crowd's
      expect(inDoorBand(def, 9.0, 147)).toBe(true); expect(inDoorBand(def, 9.0, 151)).toBe(false);
      expect(INTERIORS[WC_ID].inner).toBe(true); expect(INTERIORS[WC1_ID].inner).toBe(true);
      expect(EVENT_ID[COYOTTO_ID]).toBe('coyotto');
      // far from every other room
      for (const id of Object.keys(INTERIORS) as Array<keyof typeof INTERIORS>) if (!String(id).startsWith('coyotto')) expect(Math.hypot(INTERIORS[id].origin.x - def.origin.x, INTERIORS[id].origin.z - def.origin.z), String(id)).toBeGreaterThan(100);
    } finally { removeCoyottoIn(); }
    expect(INTERIOR_IDS).not.toContain(COYOTTO_ID);
  });
});
