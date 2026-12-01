import { it } from 'vitest';
import { EventBus, World2D, fakeInput, fakePlayer, makePed } from './helpers';
import { Combat } from '@/game/combat/Combat';
import type { Pedestrian } from '@/entities/Pedestrian';
const DT = 1 / 60;
function rig() {
  const events = new EventBus(), world = new World2D(), player = fakePlayer(0, 0, 0), peds: Pedestrian[] = [], input = fakeInput();
  const combat = new Combat({ events, world, peds: () => peds, player });
  return { events, world, player, peds, input, combat };
}
it('baseline numbers', () => {
  const out: string[] = [];
  // time from press to first hit; at which off-line angles does a ped at 1.0 m get hit
  for (const deg of [0, 30, 45, 60, 75, 90, 120]) {
    const r = rig();
    const a = deg * Math.PI / 180;
    const p = makePed(r.world, r.events, 'x' + deg, Math.sin(a) * 1.0, -Math.cos(a) * 1.0); r.peds.push(p);
    let hitAt = -1; r.events.on('pedHit', () => { if (hitAt < 0) hitAt = t; });
    let t = 0; r.input.press();
    for (let i = 0; i < 60; i++) { r.combat.update(DT, { viewYaw: 0, blocked: false, input: r.input }); r.input.edge = false; t += DT; }
    out.push(`off-line ${deg} deg at 1.0 m: hit=${hitAt >= 0} t=${hitAt.toFixed(3)} headingNow=${r.player.body.heading.toFixed(2)}`);
  }
  // distance
  for (const d of [1.0, 1.2, 1.5, 1.7, 2.0]) {
    const r = rig(); const p = makePed(r.world, r.events, 'd', 0, -d); r.peds.push(p);
    let hit = false; r.events.on('pedHit', () => { hit = true; });
    r.input.press();
    for (let i = 0; i < 40; i++) { r.combat.update(DT, { viewYaw: 0, blocked: false, input: r.input }); r.input.edge = false; }
    out.push(`distance ${d}: hit=${hit}`);
  }
  // fight length: mash at 0.3 s intervals until first knocked down / out
  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) {
    const r = rig(); const p = makePed(r.world, r.events, id, 0, -1.0); r.peds.push(p);
    let t = 0, down = -1, outAt = -1, presses = 0;
    for (let i = 0; i < 60 * 40; i++) {
      if (i % 18 === 0 && t < 30) { r.input.press(); presses++; }
      p.update(DT); p.body.pos.x = 0; p.body.pos.z = -1.0; if (p.state === 'walking' || p.state === 'fleeing') { /* stand still */ }
      r.combat.update(DT, { viewYaw: 0, blocked: false, input: r.input }); r.input.edge = false; t += DT;
      if (down < 0 && p.state === 'down') down = t; if (outAt < 0 && p.vitals.out) outAt = t;
    }
    out.push(`mash ${id}: build=${p.vitals.build} temper=${p.vitals.temper} health=${p.vitals.max} firstDown=${down.toFixed(2)}s out=${outAt.toFixed(2)}s presses=${presses}`);
  }
  console.log(out.join('\n'));
});
