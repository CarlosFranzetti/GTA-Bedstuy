/** FEEL seat (24 Dec): the classic aim view, the gun kick and the landing dip (docs/swarm/tasks/FEEL.md). Real World2D, scripted body. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CAM_AIM, KICK_TILT, DIP_DEPTH, ThirdPersonCamera } from '@/core/Camera';
import { loadAimView, onAimViewChange, setAimView } from '@/core/CameraViews';
import { angleDiff } from '@/core/Math2';
import { resolveShot } from '@/game/combat/shot';
import { World2D } from '@/physics/World2D';
import { FakeInput } from '../entities/mechanics-measure';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); }, clear: () => { mem.clear(); } });
beforeEach(() => mem.clear());

function rig(on: boolean, style: 'classic' | 'modern' = 'classic', world: World2D | null = null) {
  const cam = new ThirdPersonCamera(); cam.setStyle(style); cam.aimView = on; cam.world = world;
  const input = new FakeInput(), pos = { x: 0, z: 0 };
  const run = (s: number, aim: boolean, fps = 60, mode: 'foot' | 'vehicle' = 'foot', each?: () => void) => {
    for (let i = 0, n = Math.round(s * fps); i < n; i++) { cam.holdView = aim; cam.aimBias = aim ? 1 : 0; cam.update(1 / fps, pos, 0, mode, input as never); input.mouseDX = 0; input.mouseDY = 0; each?.(); }
    cam.camera.updateMatrixWorld(true);
  };
  const dir = () => cam.camera.getWorldDirection(new THREE.Vector3());
  return { cam, input, pos, run, dir };
}
/** Height of the screen-centre ray, and its offset to the side of the line x = `x0` heading north, where it is `d` metres north of the body. */
function centreAt(r: ReturnType<typeof rig>, d: number): { x: number; y: number } {
  const p = r.cam.camera.position, v = r.dir(), t = (p.z + d) / -v.z;
  return { x: p.x + v.x * t, y: p.y + v.y * t };
}

describe('aim view: the choice', () => {
  it('is Off until chosen, is kept, and tells listeners', () => {
    expect(loadAimView()).toBe('off');
    expect(new ThirdPersonCamera().aimView).toBe(false);
    const f = vi.fn(); const off = onAimViewChange(f);
    setAimView('shoulder'); expect(loadAimView()).toBe('shoulder'); expect(f).toHaveBeenCalledWith('shoulder');
    off(); setAimView('off'); expect(f).toHaveBeenCalledTimes(1);
  });
  it('Off: aiming does not move the classic camera at all, and a shot goes along the view', () => {
    const w = new World2D(), a = rig(false, 'classic', w), b = rig(false, 'classic', w);
    a.run(1, false); b.run(1, true);
    expect(b.cam.camera.position.toArray()).toEqual(a.cam.camera.position.toArray());
    expect(b.cam.camera.fov).toBe(a.cam.camera.fov);
    expect(b.cam.aimYaw(b.pos)).toBe(b.cam.yaw);
  });
  it('the modern camera and a car ignore it', () => {
    const a = rig(false, 'modern'), b = rig(true, 'modern'); a.run(1, true); b.run(1, true);
    expect(b.cam.camera.position.toArray()).toEqual(a.cam.camera.position.toArray());
    const c = rig(true); c.run(1, true, 60, 'vehicle'); expect(c.cam.aimAmount).toBe(0);
  });
});

describe('aim view: over the shoulder', () => {
  it('comes in in 0.2 s, goes back to exactly the far view, and stays put between taps', () => {
    const r = rig(true), still = rig(true);
    r.run(1, false); const before = r.cam.camera.position.clone(), fov = r.cam.camera.fov;
    r.run(0.21, true);
    const p = r.cam.camera.position;
    expect(p.z).toBeCloseTo(CAM_AIM.distance, 3); expect(p.x).toBeCloseTo(CAM_AIM.shoulder, 3); expect(p.y).toBeCloseTo(CAM_AIM.height, 3);
    expect(r.cam.camera.fov).toBeCloseTo(CAM_AIM.fov, 3);
    r.run(0.3, false); expect(r.cam.aimAmount).toBe(1);
    r.run(0.5, false); still.run(2, false);
    expect(r.cam.aimAmount).toBe(0);
    expect(r.cam.camera.position.distanceTo(before)).toBeLessThan(1e-6); expect(Math.abs(r.cam.camera.fov - fov)).toBeLessThan(0.011);
  });
  it('goes out in 0.3 s in a world too: the wall trim does not hold the lens back', () => {
    const w = new World2D(), r = rig(true, 'classic', w); r.run(1, false); const z = r.cam.camera.position.z;
    r.run(1, true); r.run(CAM_AIM.linger + CAM_AIM.out + 0.05, false);
    expect(Math.abs(r.cam.camera.position.z - z)).toBeLessThan(0.02);
  });
  it('gives the same view at 30, 60 and 144 frames a second', () => {
    const at = [30, 60, 144].map((f) => { const r = rig(true); r.run(1, false, f); r.run(0.1, true, f); return r.cam.aimAmount; });
    expect(Math.max(...at) - Math.min(...at)).toBeLessThan(0.08);
  });
  it('the screen centre stays on a standing person from 3 to 35 m', () => {
    const r = rig(true); r.run(1, true);
    for (const d of [3, 5, 12, 25, 35]) { const y = centreAt(r, d).y; expect(y, `${d} m`).toBeGreaterThan(0.4); expect(y, `${d} m`).toBeLessThan(1.7); }
    // the owner's far view, for the record: its centre meets the ground close in front of the player
    const c = rig(false); c.run(1, true); expect(centreAt(c, 3).y).toBeLessThan(0.05);
  });
  it('a shot lands where the reticle points, at any distance and any pitch of the mouse', () => {
    for (const d of [2, 4, 8, 20, 45]) for (const look of [-200, 0, 200]) {
      const w = new World2D(); w.addStatic({ kind: 'segment', a: { x: -60, z: -d }, b: { x: 60, z: -d } }, { x: 0, z: 0 }, 'wall');
      const r = rig(true, 'classic', w); r.run(0.5, false); r.input.mouseDY = look; r.run(0.5, true);
      const shot = resolveShot(w, r.pos, r.cam.aimYaw(r.pos), 60);
      expect(Math.abs(shot.point.x - centreAt(r, d).x), `${d} m`).toBeLessThan(0.02);
      // and without the correction it would be the shoulder's width off
      expect(Math.abs(resolveShot(w, r.pos, r.cam.yaw, 60).point.x - centreAt(r, d).x)).toBeGreaterThan(0.4);
    }
  });
  it('is never inside or behind a wall, whichever way he turns beside one', () => {
    for (const gap of [0.4, 0.6, 1, 2]) {
      const w = new World2D(); w.addStatic({ kind: 'segment', a: { x: gap, z: -60 }, b: { x: gap, z: 60 } }, { x: 0, z: 0 }, 'side');
      w.addStatic({ kind: 'segment', a: { x: -60, z: 1.2 }, b: { x: 60, z: 1.2 } }, { x: 0, z: 0 }, 'behind');
      const r = rig(true, 'classic', w); let worst = 9;
      const each = (): void => { const p = r.cam.camera.position; worst = Math.min(worst, gap - p.x, 1.2 - p.z); };
      r.run(0.5, false);
      for (let turn = 0; turn < 24; turn++) { r.input.mouseDX = 105; r.run(0.15, turn % 6 !== 5, 60, 'foot', each); r.run(turn % 6 === 5 ? 0.7 : 0.05, turn % 6 !== 5, 60, 'foot', each); }
      expect(worst, `gap ${gap}`).toBeGreaterThan(0.1);
    }
  });
  it('with a wall right behind him the lens sees over his head, still on the target', () => {
    const w = new World2D(); w.addStatic({ kind: 'segment', a: { x: -60, z: 0.5 }, b: { x: 60, z: 0.5 } }, { x: 0, z: 0 }, 'behind');
    const r = rig(true, 'classic', w); r.run(1.5, true);
    expect(r.cam.camera.position.y).toBeGreaterThan(1.9);
    const y = centreAt(r, 8).y; expect(y).toBeGreaterThan(1); expect(y).toBeLessThan(1.8);
  });
});

describe('gun kick and landing dip', () => {
  it('a kick tilts the picture up and goes, and never touches the aim', () => {
    const w = new World2D(), r = rig(true, 'classic', w); r.run(1, true);
    const yaw = r.cam.yaw, pitch = r.cam.pitch, aim = r.cam.aimYaw(r.pos), d0 = r.dir();
    r.cam.addKick(1); r.run(1 / 60, true); const d1 = r.dir();
    expect(Math.asin(d1.y) - Math.asin(d0.y)).toBeCloseTo(KICK_TILT, 3);
    expect(Math.abs(Math.atan2(d1.x, -d1.z) - Math.atan2(d0.x, -d0.z))).toBeLessThan(1e-9);
    expect(angleDiff(yaw, r.cam.yaw)).toBe(0); expect(r.cam.pitch).toBe(pitch); expect(r.cam.aimYaw(r.pos)).toBe(aim);
    r.run(0.4, true); expect(r.cam.kickTilt).toBeLessThan(KICK_TILT * 0.01);
  });
  it('a landing sinks the lens by its strength and brings it back in half a second', () => {
    const r = rig(false); r.run(1, false); const y = r.cam.camera.position.y; let low = y;
    r.cam.addDip(0.5); r.run(0.7, false, 60, 'foot', () => { low = Math.min(low, r.cam.camera.position.y); });
    expect(y - low).toBeGreaterThan(DIP_DEPTH * 0.45); expect(y - low).toBeLessThanOrEqual(DIP_DEPTH * 0.5 + 1e-6);
    expect(r.cam.camera.position.y).toBeCloseTo(y, 6);
  });
});
