// @vitest-environment jsdom
/** CUTSCENE: a scene shuts the game's input out, never sends the lens to NaN, and leaves player, camera, people and cars as they were, watched or skipped anywhere. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera } from 'three';
import { Cutscenes, SKIP_AFTER, throopAnchor, type SceneCar, type SceneHost, type ScenePed } from '@/game/cutscene/Cutscenes';
import { CutsceneView } from '@/game/cutscene/view';
import { SCENES } from '@/game/cutscene/scenes';
import { eased, lensAt, sceneSeconds } from '@/game/cutscene/camera';
import { cutsceneRows, newGameScenes, resetCutsceneCache, setCutscenes, takeOpeningDue } from '@/game/cutscene/settings';
import type { MapName } from '@/game/cutscene/types';
import type { Body2D } from '@/world/types';
import { Input } from '@/core/Input';
import { PanelManager } from '@/ui/PanelManager';
import { PED_SPECS } from '@/textures/painters/ped';
import { CAST } from '@/game/story/cast';

const DT = 1 / 60;
const body = (id: string, x: number, z: number): Body2D => ({ id, kind: 'pedestrian', shape: { kind: 'circle', r: 0.35 }, pos: { x, z }, vel: { x: 0, z: 0 }, heading: 0.4, mass: 70 }) as unknown as Body2D;

function world(map: MapName = 'real', extra: Partial<SceneHost> = {}) {
  const home = map === 'real' ? { x: -8.4, z: -97 } : { x: 9, z: 20 };
  const inWorld = new Set<string>();
  const peds = Array.from({ length: 8 }, (_, i) => {
    const p = {
      body: body(`p${i}`, 20 + i * 5, 40), state: 'walking', person: { id: `p${i}`, sex: i % 2 ? 'm' : 'f', age: i < 2 ? 'teen' : 'adult' }, isMinor: i < 2, isFree: true, npcBusy: false, script: null as ScenePed['script'],
      holdAt(x: number, z: number, h: number) { p.body.pos.x = x; p.body.pos.z = z; p.body.heading = h; p.state = 'sitting'; }, releaseHold() { p.state = 'walking'; },
    };
    inWorld.add(p.body.id);
    return p;
  });
  const cars: SceneCar[] = [0, 1, 2].map((i) => { inWorld.add(`c${i}`); return { body: body(`c${i}`, 30, 30 + i * 9), driver: i === 0 ? 'traffic' : null, speed: 0, damage: 0, spec: { length: 5, type: 'sedan' } }; });
  const player = {
    body: body('player', home.x, home.z), prevPos: { ...home }, prevHeading: 0.4, inVehicle: false, isEntering: false, isVaulting: false, isDown: false, orders: 0,
    control(input: Input, yaw: number) { const go = input.axis(['KeyS'], ['KeyW']); if (go) player.orders++; player.body.vel.x = Math.sin(yaw) * go * 1.6; player.body.vel.z = -Math.cos(yaw) * go * 1.6; },
  };
  inWorld.add('player');
  const camera = new PerspectiveCamera(62, 16 / 9, 0.1, 900);
  camera.position.set(home.x + 0.3, 3.5, home.z + 5.4); camera.lookAt(home.x, 1.6, home.z); camera.updateMatrixWorld();
  const gate = { closed: false }, ends: string[] = [];
  const host: SceneHost = {
    player, camera, map, physics: { addBody: (b) => { inWorld.add(b.id); }, removeBody: (id) => { inWorld.delete(id); } },
    peds: () => peds as unknown as ScenePed[], cars: () => cars, gate: (c) => { gate.closed = c; }, onEnd: (id, s) => { ends.push(`${id}:${s}`); },
    anchor: (id) => (id === 'junction' ? { x: 0, z: 0, outX: 1 } : throopAnchor(id === 'home' ? home : id === 'deli' ? { x: 9, z: -60 } : { x: -9, z: 40 })), ...extra,
  };
  const cs = new Cutscenes(host);
  const step = (): void => { if (cs.active) cs.control(); player.body.pos.x += player.body.vel.x * DT; player.body.pos.z += player.body.vel.z * DT; cs.step(DT); };
  const state = (): string => JSON.stringify([player.body, player.prevPos, camera.position.toArray(), camera.quaternion.toArray(), camera.fov, peds.map((p) => [p.body, p.state, p.script]), cars.map((c) => c.body), [...inWorld].sort()]);
  return { cs, step, state, camera, gate, ends, peds, cars, player, inWorld };
}
const finite = (c: PerspectiveCamera): boolean => [...c.position.toArray(), ...c.quaternion.toArray(), c.fov].every(Number.isFinite);

beforeEach(() => { localStorage.clear(); resetCutsceneCache(); document.body.innerHTML = ''; document.body.className = ''; });

describe('a scene that cannot start', () => {
  it('leaves the game as it was: input open, player on the street', () => {
    const w = world('real', { anchor: () => { throw new Error('no anchor'); } }), before = w.state();
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(w.cs.opening()).toBe(false);
    vi.runAllTimers();
    expect(w.cs.active).toBe(false);
    expect(w.gate.closed).toBe(false);
    expect(w.inWorld.has('player')).toBe(true);
    expect(w.state()).toBe(before);
    warn.mockRestore(); vi.useRealTimers();
  });
});

describe('playing a scene', () => {
  for (const map of ['real', 'grid'] as const) for (const scene of SCENES) {
    it(`${scene.id} on the ${map} map: watched to the end, the lens is always a number and everything is put back`, () => {
      const w = world(map), before = w.state(), focus = { x: 0, z: 0 };
      expect(w.cs.play(scene.id)).toBe(true);
      expect(w.gate.closed).toBe(true);
      expect(w.inWorld.has('player')).toBe(false); // nothing can run him over meanwhile
      let n = 0;
      while (w.cs.active && n++ < 4000) { w.step(); if (w.cs.active) { w.cs.camera(focus, (n % 4) / 3); expect(finite(w.camera)).toBe(true); expect(Number.isFinite(focus.x + focus.z)).toBe(true); expect(w.camera.position.y).toBeGreaterThan(0.5); } }
      expect(n * DT).toBeCloseTo(sceneSeconds(scene.shots.filter((s) => !s.map || s.map === map)), 0);
      expect(w.state()).toBe(before);
      expect(w.ends).toEqual([`${scene.id}:false`]);
    });
    it(`${scene.id} on the ${map} map: skipped at every shot, the end state is the same`, () => {
      const n = scene.shots.filter((s) => !s.map || s.map === map).length;
      for (let i = 0; i < n; i++) {
        const w = world(map), before = w.state();
        w.cs.play(scene.id);
        const ids = scene.shots.filter((s) => !s.map || s.map === map).map((s) => s.id);
        while (w.cs.shot!.id !== ids[i] || w.cs.time < SKIP_AFTER) { w.step(); w.cs.camera({ x: 0, z: 0 }); }
        for (let k = 0; k < 20; k++) w.step();
        w.cs.skip();
        expect(w.cs.active).toBe(false);
        expect(w.state(), `${ids[i]}`).toBe(before);
      }
    });
  }

  it('the opening ends on exactly the view the game had', () => {
    const w = world(), q = w.camera.quaternion.toArray(), p = w.camera.position.toArray(), fov = w.camera.fov;
    w.cs.opening();
    let last: number[] = [];
    while (w.cs.active) { w.step(); if (w.cs.active) { w.cs.camera({ x: 0, z: 0 }); last = [...w.camera.position.toArray(), ...w.camera.quaternion.toArray(), w.camera.fov]; } }
    [...p, ...q, fov].forEach((v, i) => expect(last[i]).toBeCloseTo(v, 2));
  });
  it('the player has walked home before the last shot of the opening', () => {
    const w = world(); w.cs.opening();
    while (w.cs.active && w.cs.shot!.id !== 'home') w.step();
    expect(w.player.orders).toBeGreaterThan(60);
    expect(Math.hypot(w.player.body.pos.x + 8.4, w.player.body.pos.z + 97)).toBeLessThan(0.35);
  });
  it('borrows adults and parked cars only, and plays without them when the street is empty', () => {
    const w = world(); const kids = JSON.stringify(w.peds.slice(0, 2)), moving = JSON.stringify(w.cars[0]);
    w.cs.play('opening');
    while (w.cs.active) { w.step(); expect(JSON.stringify(w.peds.slice(0, 2))).toBe(kids); expect(JSON.stringify(w.cars[0])).toBe(moving); }
    const e = world('real', { peds: () => [], cars: () => [] });
    e.cs.play('bodega-run'); let n = 0; while (e.cs.active && n++ < 4000) e.step();
    expect(e.cs.active).toBe(false);
  });
  it('nobody in religious dress is given a part, and a named person is taken from his own group when he can be', () => {
    const w = world(); for (const p of w.peds) Object.assign(p.person, { id: 'hj-man', sex: 'm' });
    const id = (g: string): string => PED_SPECS.find((q) => q.group === g && q.sex === 'm' && q.age === 'adult')!.id;
    Object.assign(w.peds[3].person, { id: id('ba') }); Object.assign(w.peds[5].person, { id: id('sa') }); Object.assign(w.peds[7].person, { id: 'sa-hijabi' });
    w.cs.play('bodega-run'); w.step();
    expect(w.peds.map((p) => !!p.script)).toEqual([false, false, false, false, false, true, false, false]);
  });
  it('a person the crowd retired during the scene does not come back as a ghost', () => {
    const w = world(); w.cs.play('bodega-run'); w.step();
    const used = w.peds.find((p) => p.script)!; w.peds.splice(w.peds.indexOf(used), 1);
    while (w.cs.active) w.step();
    expect(w.inWorld.has(used.body.id)).toBe(false);
  });
  it('a player in a car keeps his seat and his place', () => {
    const w = world(); Object.assign(w.player, { inVehicle: true }); const before = JSON.stringify(w.player.body);
    w.cs.play('bodega-run'); expect(w.inWorld.has('player')).toBe(true);
    while (w.cs.active) w.cs.step(DT);
    expect(JSON.stringify(w.player.body)).toBe(before);
  });
  it('a mission scene plays once, not on a retry; off means none; a new game owes the opening once', () => {
    const w = world();
    expect(w.cs.mission('block-party')).toBe(false);
    expect(w.cs.mission('bodega-run')).toBe(true); while (w.cs.active) w.step();
    expect(w.cs.mission('bodega-run')).toBe(false);
    newGameScenes(); expect(takeOpeningDue()).toBe(true); expect(takeOpeningDue()).toBe(false);
    setCutscenes(false); expect(w.cs.mission('bodega-run')).toBe(false); expect(w.cs.opening()).toBe(false);
    resetCutsceneCache(); expect(cutsceneRows()[0].get!()).toBe(false); // remembered
  });
  it('a stalled, zero or absurd clock never breaks the lens', () => {
    const g = { pos: { x: 1, y: 2, z: 3 }, look: { x: 1, y: 2, z: 3 }, fov: 60 };
    for (const s of SCENES.flatMap((x) => x.shots)) for (const t of [0, -1, 1e9, NaN]) { const v = lensAt(s, t, { x: 0, z: 0, outX: -1 }, g); expect(Object.values(v.pos).concat(Object.values(v.look), v.fov).every(Number.isFinite)).toBe(true); }
    expect(eased(0.5)).toBe(0.5);
    const w = world(); w.cs.opening(); w.cs.step(0); w.cs.step(NaN); expect(w.cs.shot!.id).toBe('junction'); w.cs.step(500); expect(w.cs.active).toBe(false);
  });
});

describe('input and screen', () => {
  const press = (code: string, init: KeyboardEventInit = {}): void => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Escape' ? 'Escape' : code, bubbles: true, cancelable: true, ...init })); };
  let open: { dispose(): void }[] = [];
  afterEach(() => { for (const p of open) p.dispose(); open = []; });
  function real(viewFirst = false) {
    
    const early = viewFirst ? new CutsceneView(document.body, () => 'keyboard') : null;
    const input = new Input(document.body);
    const panels = new PanelManager(document), pauses = vi.fn();
    open.push(panels);
    const view = early ?? new CutsceneView(document.body, () => input.mode);
    const w = world('real', { view, gate: (c) => { input.blocked = c || panels.anyOpen; } });
    panels.configure({ input, openPause: pauses, canOpenPause: () => !w.cs.active });
    return { ...w, input, pauses };
  }
  for (const code of ['Space', 'Enter', 'Escape']) it(`${code} skips, opens no menu and is not also a move in the game`, () => {
    vi.useFakeTimers();
    try {
      const w = real(); w.cs.opening();
      press('KeyW'); press('KeyF'); expect(w.input.isDown('KeyW')).toBe(false); expect(w.input.consume('KeyF')).toBe(false); expect(w.input.blocked).toBe(true);
      press(code); expect(w.cs.active).toBe(true); // too early: the key that started the game
      for (let i = 0; i < 40; i++) w.step();
      press(code, { repeat: true }); expect(w.cs.active).toBe(true);
      press('KeyW'); expect(w.cs.active).toBe(true);
      press(code); expect(w.cs.active).toBe(false); expect(w.pauses).not.toHaveBeenCalled(); expect(w.input.pressed('Space')).toBe(false);
      vi.runAllTimers(); expect(w.input.blocked).toBe(false);
      press(code, { repeat: true }); expect(w.input.isDown('Space')).toBe(false);
    } finally { vi.useRealTimers(); }
  });
  it('Escape opens no menu whichever listener came first', () => {
    const w = real(true); w.cs.opening(); for (let i = 0; i < 40; i++) w.step();
    press('Escape'); expect(w.cs.active).toBe(false); expect(w.pauses).not.toHaveBeenCalled();
  });
  it('a browser that eats Escape and lets the pointer go skips too, without pausing', () => {
    vi.useFakeTimers();
    try {
      for (const first of [false, true]) {
        const w = real(first), lock = (el: Element | null): void => { Object.defineProperty(document, 'pointerLockElement', { value: el, configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); };
        lock(document.body); w.cs.opening(); for (let i = 0; i < 40; i++) w.step();
        lock(null); vi.runAllTimers(); expect(w.cs.active).toBe(false); expect(w.pauses).not.toHaveBeenCalled();
      }
    } finally { vi.useRealTimers(); }
  });
  it('a tap skips, a mouse click does not; the caption shows, then the screen is clean', () => {
    const w = real(); w.cs.opening(); for (let i = 0; i < 40; i++) w.step();
    const root = document.querySelector<HTMLElement>('.cs-root')!;
    expect(root.textContent).toContain('dollar slice'); expect(document.body.classList.contains('cutscene-up')).toBe(true);
    const tap = (pointerType: string): void => { const e = new Event('pointerdown', { bubbles: true }); Object.assign(e, { pointerType }); root.dispatchEvent(e); };
    tap('mouse'); expect(w.cs.active).toBe(true); tap('touch'); expect(w.cs.active).toBe(false);
    expect(document.body.classList.contains('cutscene-up')).toBe(false); expect(document.querySelector('.cs-line')!.textContent).toBe('');
  });
});

describe('the words', () => {
  const names = new Set(CAST.map((c) => c.name));
  it('are short enough to read, dry, and say nothing they must not', () => {
    for (const map of ['real', 'grid']) { const s = sceneSeconds(SCENES[0].shots.filter((x) => !x.map || x.map === map)); expect(s).toBeGreaterThanOrEqual(25); expect(s).toBeLessThanOrEqual(35); }
    for (const sc of SCENES.slice(1)) { expect(sceneSeconds(sc.shots)).toBeGreaterThanOrEqual(8); expect(sceneSeconds(sc.shots)).toBeLessThanOrEqual(12); }
    for (const s of SCENES.flatMap((x) => x.shots)) {
      const l = s.line ?? '';
      expect(l.length, l).toBeLessThanOrEqual(90); expect(l.length / s.seconds, `${l}: characters a second`).toBeLessThanOrEqual(20);
      expect(l).not.toMatch(/[\u2013\u2014]|Pistachio|Pedro|\b3[0-9]{2}\b/);
      if (s.who) expect(names.has(s.who), s.who).toBe(true);
    }
  });
});
