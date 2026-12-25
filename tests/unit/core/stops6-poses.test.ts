// STOPS6: `PoseSnapshots.endCapture` skips its walk when every snapshot was stamped this step. Against a copy of the old rule
// (drop whatever was not captured this step), over a made-up crowd that comes, goes, comes back and is captured twice.
import { describe, it, expect } from 'vitest';
import { PoseSnapshots, type BlendedPose } from '@/core/Game';
import type { Body2D } from '@/world/types';

const body = (id: string, x: number, z: number, heading = 0): Body2D => ({ id, kind: 'vehicle', shape: { kind: 'circle', r: 1 }, pos: { x, z }, vel: { x: 0, z: 0 }, heading, mass: 1 });

describe('STOPS6: pose snapshots', () => {
  it('keep exactly the bodies captured this step, whatever came and went', () => {
    const p = new PoseSnapshots(), all = Array.from({ length: 40 }, (_, i) => body('b' + i, i, -i, i * 0.1));
    const old = new Map<string, { x: number; z: number; h: number }>(); // the old rule, kept apart
    let seed = 7; const rnd = (): number => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
    const out: BlendedPose = { x: 0, z: 0, h: 0 };
    for (let step = 0; step < 400; step++) {
      const here = step % 9 === 0 ? all : all.filter(() => rnd() < 0.8);
      for (const b of all) { b.pos.x += 0.25; b.heading += 0.01; }
      p.beginCapture();
      const seen = new Set<string>();
      for (const b of here) { p.capture(b); if (rnd() < 0.1) p.capture(b); seen.add(b.id); old.set(b.id, { x: b.pos.x, z: b.pos.z, h: b.heading }); }
      p.endCapture();
      for (const id of [...old.keys()]) if (!seen.has(id)) old.delete(id);
      expect(p.size).toBe(old.size);
      for (const b of all) {
        // a body with a snapshot blends from it; one without gives its current pose
        const o = old.get(b.id), cx = b.pos.x;
        b.pos.x = cx + 1;
        p.blend(b, 0, out);
        expect(out.x).toBe(o ? o.x : cx + 1);
        b.pos.x = cx;
      }
    }
  });
});
