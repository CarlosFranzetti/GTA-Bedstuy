/** CLUB4: the patrons, the drunk ones, the couple and the restroom. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom } from '@/world/interiors/rooms';
import { COUPLE, COUPLE_LINE, DRUNK_LINES, EXTRAS } from '@/world/interiors/clubLife';
import { WC, WC_ARRIVE, WC_BACK, WC_ID, WC_SPOTS } from '@/world/interiors/clubRestroom';
import { WC_DOOR } from '@/world/interiors/clubDress';
import { DAZE, speakerDistance, speakerSound } from '@/world/interiors/speakerDaze';
import { resetIntimateCache, setIntimate } from '@/ui/story/storySettings';
import { playerDaze } from '@/core/playerDaze';
import { World2D } from '@/physics/World2D';

const m = new THREE.MeshBasicMaterial();
const materials = { get: () => m, awning: () => m, sign: () => m, carPaint: () => m, setNight: () => undefined } as never;
const beat = (i: number) => ({ phase: (i % 30) / 30, bpm: 124, level: 0.8, index: Math.floor(i / 30) });
const origin = INTERIORS.club.origin;

describe('the life of the club', () => {
  speakerSound.host = () => null;
  const said: string[] = [];
  const world = new World2D();
  const room = buildRoom('club', { world, materials, fx: { say: (t) => said.push(t), fade: () => undefined, wait: () => undefined } });
  const people = () => room.group.children.filter((c) => c.name === 'human');
  const run = (from: number, n: number) => { for (let i = from; i < from + n; i++) room.update(i / 30, beat(i)); };
  const walk = (x: number, z: number) => playerDaze.tick!(1 / 30, { pos: { x: origin.x + x, z: origin.z + z }, vel: { x: 0, z: 0 }, heading: 0 });
  const at = (role: string) => { const p = EXTRAS.find((e) => e.role === role)!; return people().find((c) => Math.abs(c.position.x - p.x) < 0.3 && Math.abs(c.position.z - p.z) < 0.3)!; };

  it('brings eleven more in, one a frame, and lets them all go', () => {
    room.enter!();
    const before = people().length;
    run(0, 3); expect(people().length).toBe(before + 3);
    run(3, 20); expect(people().length).toBe(before + EXTRAS.length);
    expect(EXTRAS.length).toBe(11);
    room.leave!(); expect(people().length).toBe(before);
    room.enter!(); run(23, 20); expect(people().length).toBe(before + EXTRAS.length);
  });
  it('keeps them clear of the speakers', () => {
    for (const p of EXTRAS) expect(speakerDistance(p.x, p.z), p.role).toBeGreaterThan(DAZE.near);
  });
  it('seats the couple close, heads near, and apart when intimate scenes are off', () => {
    setIntimate(true); run(50, 2);
    const two = () => people().filter((c) => Math.abs(c.position.z - COUPLE.z) < 0.01).sort((a, b) => a.position.x - b.position.x);
    expect(two().length).toBe(2);
    expect(two()[1].position.x - two()[0].position.x).toBeCloseTo(COUPLE.close * 2);
    setIntimate(false); run(52, 2);
    expect(two()[1].position.x - two()[0].position.x).toBeCloseTo(COUPLE.apart * 2);
    setIntimate(true); resetIntimateCache();
  });
  it('says one thing when walked into: the couple mind, the drunk ones have a pool of twelve', () => {
    expect(DRUNK_LINES.length).toBe(12);
    run(100, 2); walk(COUPLE.x, 5.6); run(102, 1);
    expect(said).toContain(`"${COUPLE_LINE}"`);
    const n = said.length; run(103, 5); expect(said.length).toBe(n);
    const sway = at('sway') ?? people()[0];
    walk(sway.position.x, sway.position.z - 0.5); run(300, 1);
    expect(DRUNK_LINES.map((l) => `"${l}"`)).toContain(said[said.length - 1]);
  });
  it('has a door to the restroom, which is a room of its own with its spots', () => {
    const door = room.spots.find((s) => s.id === 'wc-door')!;
    expect(door).toMatchObject({ kind: 'go', to: WC_ID, at: WC_ARRIVE, x: WC_DOOR.x });
    expect(INTERIORS[WC_ID].inner).toBe(true);
    const wc = buildRoom(WC_ID, { world: new World2D(), materials });
    expect(wc.spots.map((s) => s.id)).toEqual(['wc-exit', 'stall-1', 'stall-2', 'mirror', 'sink']);
    expect(wc.spots[0]).toMatchObject({ kind: 'go', to: 'club', at: WC_BACK });
    for (const s of WC_SPOTS) { expect(Math.abs(s.x)).toBeLessThan(WC.w / 2); expect(Math.abs(s.z)).toBeLessThan(WC.d / 2); }
    let meshes = 0, tris = 0;
    wc.group.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh) { meshes++; const g = x.geometry; tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3; for (const v of g.getAttribute('position').array) if (!Number.isFinite(v)) throw new Error(x.name); } });
    expect(meshes).toBeLessThanOrEqual(6); expect(tris).toBeLessThan(15_000);
    // somebody at the sink the first time, nobody the second
    const folk = () => wc.group.children.filter((c) => c.name === 'human').length;
    wc.enter!(); wc.update(0.1, beat(3)); expect(folk()).toBe(1);
    wc.leave!(); expect(folk()).toBe(0);
    wc.enter!(); wc.update(0.2, beat(6)); expect(folk()).toBe(0); wc.leave!();
  });
});
