// @vitest-environment jsdom
/** CUTDROP: what a scene can do since "Drop Off": actors of its own on ways with speeds, carried over cuts; timed lines with files; fades with a hold; a lens that follows; the player undrawn; and everything put back. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { Cutscenes, headShake, type SceneHost } from '@/game/cutscene/Cutscenes';
import { addScene, extraSceneIds, removeScene } from '@/game/cutscene/extra';
import { CutsceneView } from '@/game/cutscene/view';
import { resetCutsceneCache } from '@/game/cutscene/settings';
import type { Scene, Stage, StageActor } from '@/game/cutscene/types';
import type { Body2D } from '@/world/types';
import type { Input } from '@/core/Input';

const DT = 1 / 60;
/** an actor that walks its script as a held person of the game does */
function actor(id: string): StageActor & { reacts: string[]; tick(dt: number): void } {
  const a = {
    body: { id, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0 }, script: null as StageActor['script'], reacts: [] as string[],
    holdAt(x: number, z: number, h: number) { a.body.pos.x = x; a.body.pos.z = z; a.body.heading = h; },
    react(kind: never) { a.reacts.push(kind as string); },
    tick(dt: number) { const s = a.script; if (!s) return; const dx = s.x - a.body.pos.x, dz = s.z - a.body.pos.z, d = Math.hypot(dx, dz), go = d > Math.max(0.05, s.speed * dt); a.body.vel.x = go ? (dx / d) * s.speed : 0; a.body.vel.z = go ? (dz / d) * s.speed : 0; a.body.pos.x += a.body.vel.x * dt; a.body.pos.z += a.body.vel.z * dt; if (!go && s.face !== null) a.body.heading = s.face; },
  };
  return a;
}
function world(scene: Omit<Scene, 'stage'>, ready = true) {
  const actors = new Map<string, ReturnType<typeof actor>>(), log: string[] = [], inWorld = new Set<string>(['player']);
  const stage: Stage = {
    ready: () => ready,
    actor: (who, at, h) => { const a = actors.get(who) ?? actor(who); actors.set(who, a); inWorld.add(who); a.holdAt(at.x, at.z, h); log.push(`take ${who}`); return a; },
    pose: (who, pose) => { log.push(`pose ${who} ${pose}`); }, step: () => { for (const a of actors.values()) a.tick(DT); }, end: () => { log.push('end'); actors.clear(); },
  };
  addScene({ ...scene, stage });
  const player = {
    body: { id: 'player', kind: 'pedestrian', shape: { kind: 'circle', r: 0.35 }, pos: { x: 5, z: 5 }, vel: { x: 0, z: 0 }, heading: 0.4, mass: 70 } as unknown as Body2D, prevPos: { x: 5, z: 5 }, prevHeading: 0.4,
    inVehicle: false, isEntering: false, isVaulting: false, isDown: false, object3D: { visible: true }, control(_i: Input, _y: number) { /* stands */ },
  };
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 900); camera.position.set(5, 3, 10); camera.lookAt(5, 1.5, 5); camera.updateMatrixWorld();
  const view = new CutsceneView(document.body);
  const host: SceneHost = { player, camera, map: 'real', physics: { addBody: (b) => { inWorld.add(b.id); }, removeBody: (id) => { inWorld.delete(id); } }, peds: () => [], cars: () => [], gate: () => undefined, anchor: () => ({ x: 0, z: 0, outX: 1 }), view };
  const cs = new Cutscenes(host);
  const run = (seconds: number): void => { for (let i = 0; i < Math.round(seconds / DT); i++) { if (cs.active) cs.control(); cs.step(DT); } };
  return { cs, run, actors, log, player, camera, inWorld };
}
const SCENE: Omit<Scene, 'stage'> = {
  id: 'test-stage', map: 'real', voice: 'voice/x', anchors: { here: { x: 100, z: 200, outX: 1 } },
  shots: [
    { id: 'a', anchor: 'here', from: [0, 2, -10], look: [0, 1, 0], seconds: 2, fadeIn: 0.5, hidePlayer: true, follow: { who: 'runner', mode: 'look' },
      actors: [{ who: 'player', at: [3, 3] }, { who: 'runner', cast: 'stage', at: [0, 0], wait: 0.5, path: [[4, 0, 2], [4, 6, 4], [-30, 6, 5]] }, { who: 'friend', cast: 'stage', at: [-2, 1], faceWho: 'runner' }],
      lines: [{ at: 0.5, who: 'R', line: 'one', audio: 'one.mp3', hold: 0.6, react: { who: 'runner', kind: 'shout' } }, { at: 1.5, who: 'F', line: 'two', gain: 0.5 }] },
    { id: 'b', anchor: 'here', from: [2, 1, -3], look: [0, 1, 0], seconds: 2, fadeOut: 0.5, hidePlayer: true, follow: { who: 'runner', mode: 'both' }, actors: [{ who: 'player', at: [3, 3] }, { who: 'runner', cast: 'stage' }, { who: 'friend', cast: 'stage', pose: 'pant', poseAt: 1 }] },
    { id: 'black', anchor: 'here', from: [2, 1, -3], look: [0, 1, 0], seconds: 1.2, black: true, hidePlayer: true, actors: [{ who: 'runner', cast: 'stage' }] },
    { id: 'c', anchor: 'here', from: [2, 1.5, 2], look: [0, 1.5, 0], seconds: 1, fadeIn: 0.5, actors: [{ who: 'player', at: [0, 0], pose: 'shake', poseAt: 0.2 }] },
  ],
};

beforeEach(() => { localStorage.clear(); resetCutsceneCache(); document.body.innerHTML = ''; document.body.className = ''; });
afterEach(() => { for (const id of extraSceneIds()) removeScene(id); });

describe('a scene with a stage of its own', () => {
  it('does not start while its actors are not ready, or on another map; an unknown scene has no plan', () => {
    const w = world(SCENE, false);
    expect(w.cs.play('test-stage')).toBe(false); expect(w.cs.active).toBe(false); expect(w.inWorld.has('player')).toBe(true);
    expect(w.cs.plan('nothing')).toEqual([]);
    expect(w.cs.plan('test-stage').map((s) => s.id)).toEqual(['a', 'b', 'black', 'c']);
    const g = world({ ...SCENE, map: 'grid' });
    expect(g.cs.play('test-stage')).toBe(false); expect(g.cs.plan('test-stage')).toEqual([]);
  });
  it('walks an actor down a way of marks at each leg\'s speed, after its wait, and carries it over a cut without a jump', () => {
    const w = world(SCENE);
    expect(w.cs.play('test-stage')).toBe(true);
    const r = w.actors.get('runner')!.body;
    expect([r.pos.x, r.pos.z]).toEqual([100, 200]);      // the scene's own anchor, not the host's
    w.run(0.45); expect(Math.hypot(r.pos.x - 100, r.pos.z - 200)).toBeLessThan(0.01);      // waiting
    w.run(1.0); expect(Math.hypot(r.vel.x, r.vel.z)).toBeCloseTo(2, 5);      // the first leg at 2 m/s
    w.run(0.5); const before = { ...r.pos };      // 1.95 s: just before the cut
    w.run(0.1); expect(w.cs.shot!.id).toBe('b');
    expect(Math.hypot(r.pos.x - before.x, r.pos.z - before.z)).toBeLessThan(4 * 0.1 + 0.01);      // no jump at the cut
    w.run(1.8); expect(Math.hypot(r.vel.x, r.vel.z)).toBeGreaterThan(3.9);      // later legs are faster, still on the old way
    expect(r.pos.x).toBeLessThan(104); expect(r.pos.z).toBeCloseTo(206, 0);
    expect(w.log.filter((l) => l === 'take runner')).toHaveLength(1);      // made once, the same man in every shot
  });
  it('says its lines at their moments, logs them with their files, and takes a caption away after its hold', () => {
    const w = world(SCENE);
    w.cs.play('test-stage');
    w.run(0.4); expect(w.cs.caption.line).toBe('');
    w.run(0.2); expect(w.cs.caption).toEqual({ line: 'one', who: 'R' }); expect(document.querySelector('.cs-line')!.textContent).toBe('one');
    expect(w.actors.get('runner')!.reacts).toEqual(['shout']);
    w.run(0.6); expect(w.cs.caption.line).toBe('');
    w.run(0.4); expect(w.cs.caption.line).toBe('two');
    expect(w.cs.said.map((l) => [l.shot, l.line, l.audio, l.gain])).toEqual([['a', 'one', 'one.mp3', 1], ['a', 'two', null, 0.5]]);
    expect(w.cs.said[0].t).toBeCloseTo(0.5, 2); expect(w.cs.said[1].t).toBeCloseTo(1.5, 2);
  });
  it('fades in, out, and holds black for the whole of a black shot', () => {
    const w = world(SCENE), fade = (): number => Number((document.querySelector('.cs-fade') as HTMLElement).style.opacity || 0);
    w.cs.play('test-stage');
    expect(w.cs.fade).toBe(1);
    w.run(0.25); expect(w.cs.fade).toBeCloseTo(0.5, 1); expect(fade()).toBeCloseTo(0.5, 1);
    w.run(0.5); expect(w.cs.fade).toBe(0);
    w.run(3.0); expect(w.cs.shot!.id).toBe('b'); expect(w.cs.fade).toBeCloseTo(0.5, 1);
    w.run(0.3); expect(w.cs.shot!.id).toBe('black');
    for (let i = 0; i < 11; i++) { expect(w.cs.fade).toBe(1); expect(fade()).toBe(1); w.run(0.1); }
    w.run(0.2); expect(w.cs.shot!.id).toBe('c'); expect(w.cs.fade).toBeLessThan(1);
    expect(w.cs.plan('test-stage')[2]).toEqual({ id: 'black', seconds: 1.2 });
  });
  it('turns the lens to an actor, or travels with one', () => {
    const w = world(SCENE), dir = new PerspectiveCamera().position;
    w.cs.play('test-stage'); w.run(1.5);
    const r = w.actors.get('runner')!.body.pos;
    w.cs.camera({ x: 0, z: 0 });
    expect(w.camera.position.toArray()).toEqual([100, 2, 190]);      // 'look': the lens stays
    w.camera.getWorldDirection(dir);
    const to = { x: r.x - 100, y: 1 - 2, z: r.z - 190 }, l = Math.hypot(to.x, to.y, to.z);
    expect(dir.x).toBeCloseTo(to.x / l, 3); expect(dir.z).toBeCloseTo(to.z / l, 3);
    w.run(1.0); w.cs.camera({ x: 0, z: 0 });      // shot b: 'both'
    expect(w.camera.position.x).toBeCloseTo(r.x + 2, 1); expect(w.camera.position.z).toBeCloseTo(r.z - 3, 1);
  });
  it('does not draw the player in shots he is not in, poses at their moments, and puts everything back, watched or skipped', () => {
    for (const skipAt of [null, 0.6, 2.5, 4.6]) {
      const w = world(SCENE), cam = [w.camera.position.toArray(), w.camera.quaternion.toArray(), w.camera.fov];
      w.cs.play('test-stage');
      expect(w.player.object3D.visible).toBe(false); expect(w.inWorld.has('player')).toBe(false); expect(w.inWorld.has('runner')).toBe(false);
      if (skipAt === null) {
        w.run(2.9); expect(w.log).not.toContain('pose friend pant'); w.run(0.2); expect(w.log).toContain('pose friend pant');
        w.run(2.2); expect(w.cs.shot!.id).toBe('c'); expect(w.player.object3D.visible).toBe(true);      // he is in the last shot
        w.run(1.0);
      } else { w.run(skipAt); w.cs.skip(); }
      expect(w.cs.active).toBe(false);
      expect(w.log[w.log.length - 1]).toBe('end');
      expect(w.player.object3D.visible).toBe(true); expect(w.inWorld.has('player')).toBe(true);
      expect([w.player.body.pos.x, w.player.body.pos.z, w.player.body.heading]).toEqual([5, 5, 0.4]);
      expect([w.camera.position.toArray(), w.camera.quaternion.toArray(), w.camera.fov]).toEqual(cam);
      expect(w.cs.fade).toBe(0); expect(w.cs.caption.line).toBe('');
      expect((document.querySelector('.cs-fade') as HTMLElement).style.opacity).toBe('0');
    }
  });
  it('a scene that throws part way ends, and everything is put back', () => {
    const w = world(SCENE);
    w.cs.play('test-stage'); w.run(0.3);
    const r = w.actors.get('runner')!;
    Object.defineProperty(r, 'react', { value: () => { throw new Error('broken'); } });
    const warn = console.warn; console.warn = () => undefined;
    try { w.run(0.5); } finally { console.warn = warn; }
    expect(w.cs.active).toBe(false);
    expect(w.log[w.log.length - 1]).toBe('end');
    expect(w.player.object3D.visible).toBe(true); expect(w.inWorld.has('player')).toBe(true);
    expect([w.player.body.pos.x, w.player.body.pos.z]).toEqual([5, 5]);
  });
  it('a shake of the head is small, both ways, and over in under two seconds', () => {
    let lo = 0, hi = 0;
    for (let t = -0.5; t < 3; t += 0.01) { const v = headShake(t); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    expect(hi).toBeGreaterThan(0.15); expect(hi).toBeLessThan(0.35); expect(lo).toBeLessThan(-0.15); expect(headShake(0)).toBe(0); expect(headShake(1.8)).toBe(0); expect(headShake(5)).toBe(0);
  });
});
