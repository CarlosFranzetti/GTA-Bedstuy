import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { armGuard, fitPerson, GUARD_KEY, RocketStock, shrinkPicture, STOCK, stockOrder } from '@/entities/models/rocketStock';
import { byNameOnly, type RocketEntry, type RocketTemplate } from '@/entities/models/rocketPeople';
import type { PedModel } from '@/entities/models/pedBody';

const index = JSON.parse(readFileSync('public/rocket/low/index.json', 'utf8')) as RocketEntry[];
const person = (name: string, scene: THREE.Object3D): THREE.Object3D => { const g = new THREE.Group(); g.userData.rocket = name; scene.add(g); return g; };

describe('the few bodies held at once', () => {
  it('serves the whole street in any cut: women and men, an old man and a boy, no girl', () => {
    const o = stockOrder(index), first = o.slice(0, STOCK.phone.bodies);
    expect(first.filter((e) => e.sex === 'f')).toHaveLength(3);
    expect(first.some((e) => e.age === 'elder')).toBe(true);
    expect(first.some((e) => e.age === 'child')).toBe(true);
    expect(o.some((e) => e.age === 'child' && e.sex === 'f')).toBe(false);
    expect(new Set(o.map((e) => e.name)).size).toBe(o.length);
  });

  it('fills to the tier, leaves a failed download out and tries another', async () => {
    const bad = stockOrder(index)[0].name;
    const s = new RocketStock(STOCK.phone, stockOrder(index), async (e) => e.name !== bad, () => null, () => undefined);
    await s.fill();
    expect(s.size).toBe(8);
    expect(s.names).not.toContain(bad);
    expect(s.failed).toBeGreaterThan(0);
  });

  it('frees a body only when nobody wears it, and never holds more than the tier allows', async () => {
    const freed: string[] = [], scene = new THREE.Group();
    let held = 0, peak = 0;
    const s = new RocketStock(STOCK.phone, stockOrder(index), async () => { peak = Math.max(peak, ++held); return true; },
      (name) => ({ entry: { name } }) as unknown as RocketTemplate, (t) => { held--; freed.push(t.entry.name); });
    await s.fill();
    const first = s.names[0], g = person(first, scene);
    s.wore(g);
    s.step(100);
    expect(s.names).not.toContain(first);
    for (let t = 102; t < 200; t += 2) s.step(t);
    expect(freed).toEqual([]);
    scene.remove(g);
    s.step(200);
    await new Promise((r) => setTimeout(r, 0));
    expect(freed).toEqual([first]);
    expect(s.people).toBe(0);
    for (let t = 202; t < 2000; t += 2) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(freed.length).toBeGreaterThan(5);
    expect(peak).toBeLessThanOrEqual(8);
    expect(s.size).toBe(8);
  });
});

describe('bodies that must never be missing', () => {
  it('are fetched first, held on top of the tier, and never changed for others', async () => {
    const freed: string[] = [], got: string[] = [];
    const s = new RocketStock(STOCK.phone, stockOrder(index), async (e) => { got.push(e.name); return true; },
      (name) => ({ entry: { name } }) as unknown as RocketTemplate, (t) => { freed.push(t.entry.name); });
    const pins = ['Male_Adult_12', 'Male_Adult_04', 'Male_Adult_08'];
    s.pin(pins);
    await s.fillPinned();
    expect(got).toEqual(pins);
    await s.fill();
    expect(s.size).toBe(STOCK.phone.bodies + pins.length);
    expect(s.target).toBe(STOCK.phone.bodies + pins.length);
    for (let t = 100; t < 4000; t += 2) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(freed.length).toBeGreaterThan(10);
    for (const n of pins) { expect(s.names).toContain(n); expect(freed).not.toContain(n); }
    expect(s.size).toBeLessThanOrEqual(STOCK.phone.bodies + pins.length);
  });
  it('one asked for while playing is fetched and then kept', async () => {
    const s = new RocketStock(STOCK.phone, stockOrder(index), async () => true, (name) => ({ entry: { name } }) as unknown as RocketTemplate, () => undefined);
    await s.fill();
    const missing = index.find((e) => !s.names.includes(e.name))!.name;
    s.want(missing);
    await new Promise((r) => setTimeout(r, 0));
    expect(s.names).toContain(missing);
    for (let t = 100; t < 2000; t += 2) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(s.names).toContain(missing);
  });
});

describe('REVIEW7: a by-name body asked for and let go while it is still on the way', () => {
  it('is not kept for the session', async () => {
    let arrive: (ok: boolean) => void = () => undefined;
    const painted = index.find((e) => byNameOnly(e))!.name;
    const s = new RocketStock(STOCK.phone, stockOrder(index), (e) => (e.name === painted ? new Promise<boolean>((r) => { arrive = r; }) : Promise.resolve(true)),
      (name) => ({ entry: { name } }) as unknown as RocketTemplate, () => undefined);
    await s.fill();
    s.want(painted);
    s.unwant(painted);      // the player left the club before the file came
    expect(s.isPinned(painted)).toBe(false);
    arrive(true);
    for (let t = 100; t < 120; t += 2) { await new Promise((r) => setTimeout(r, 0)); s.step(t); }
    expect(s.names).not.toContain(painted);
  });
});

describe('a person who came and went between two looks', () => {
  it('does not hold the rotation up for good', async () => {
    const freed: string[] = [], scene = new THREE.Group();
    const s = new RocketStock(STOCK.phone, stockOrder(index), async () => true, (name) => ({ entry: { name } }) as unknown as RocketTemplate, (t) => { freed.push(t.entry.name); });
    await s.fill();
    const first = s.names[0], g = person(first, scene);
    s.wore(g);
    scene.remove(g);      // gone before the stock ever saw them
    for (let t = 100; t < 600; t += 2) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(freed).toContain(first);
    expect(freed.length).toBeGreaterThan(3);
    expect(s.people).toBe(0);
  });
});

describe('the crowd pictures on medium', () => {
  it('come down to the tier width once, keep their shape, and the full one is closed', async () => {
    let closed = 0;
    vi.stubGlobal('createImageBitmap', async (_i: unknown, o: { resizeWidth: number; resizeHeight: number }) => ({ width: o.resizeWidth, height: o.resizeHeight }));
    const map = new THREE.Texture({ width: 1024, height: 1792, close: () => { closed++; } } as unknown as HTMLImageElement);
    await shrinkPicture(map, STOCK.medium.picture);
    await shrinkPicture(map, STOCK.medium.picture);
    expect(map.image).toMatchObject({ width: 576, height: 1008 });
    expect(closed).toBe(1);
    await shrinkPicture(map, STOCK.high.picture);      // 0: as it comes
    expect(map.image).toMatchObject({ width: 576 });
    vi.unstubAllGlobals();
  });
});

describe('the guard against a page that dies', () => {
  const store = (): { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void } => {
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  };
  it('starts, keeps the next start off when the page never left, then allows it again', () => {
    const s = store();
    expect(armGuard(s, null, null)).toBe(true);
    expect(armGuard(s, null, null)).toBe(false);
    expect(armGuard(s, null, null)).toBe(true);
  });
  it('a page left properly, or put in the background, is not a failure', () => {
    const s = store(), on: Record<string, () => void> = {};
    const win = { addEventListener: (k: string, f: () => void) => { on[k] = f; } } as unknown as Window;
    const doc = { visibilityState: 'visible' as DocumentVisibilityState, addEventListener: (k: string, f: () => void) => { on[k] = f; } };
    armGuard(s, win, doc as unknown as Document);
    on.pagehide();
    expect(s.getItem(GUARD_KEY)).toBeNull();
    on.pageshow();
    expect(s.getItem(GUARD_KEY)).toBe('1');
    doc.visibilityState = 'hidden'; on.visibilitychange();
    expect(s.getItem(GUARD_KEY)).toBeNull();
  });
});

describe('one person on a tier', () => {
  it('gets the tier distances and is skipped outside the view on a phone', () => {
    const group = new THREE.Group(), lod = new THREE.LOD();
    lod.name = 'pedLod';
    const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    mesh.frustumCulled = false;
    lod.addLevel(mesh, 0); lod.addLevel(new THREE.Group(), 12); lod.addLevel(new THREE.Group(), 40);
    group.add(lod);
    fitPerson({ group } as unknown as PedModel, STOCK.phone);
    expect(lod.levels.map((l) => l.distance)).toEqual([0, 1, 14]);
    expect(mesh.frustumCulled).toBe(true);
    expect(mesh.boundingSphere!.radius).toBeGreaterThan(2);
  });
});
