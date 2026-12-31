/** STREET2: Augie asks, takes a dollar or an empty pocket, tries somebody else and comes back; never at the door, never mid-job. */
import { describe, expect, it } from 'vitest';
import { Asker, ASKER_POST, BEAT, DOOR_KEEP, keep, lastHour, onBeat } from '@/game/npc/asker';
import { ABOUT, ALL_GOOD, OPENINGS, THANKS, TO_NOBODY, NOT_TODAY, OBJECT_LINES, SORE, LAST_HOUR_LINE } from '@/game/npc/askerLines';
import type { CameoHost } from '@/game/npc/mcbibbims';

function walker(id: string, at: { x: number; z: number }) {
  const p: any = {
    id, body: { id, pos: { ...at }, heading: 0 }, state: 'sitting', isHeld: true, isMinor: false, isFree: true, regular: false, script: null, reacts: [] as string[],
    holdAt(x: number, z: number) { this.body.pos = { x, z }; }, react(k: string) { this.reacts.push(k); },
  };
  return p;
}
function world() {
  const peds: any[] = [];
  const host: CameoHost = { add: (at) => { const p = walker(`p${peds.length}`, at); peds.push(p); return p; }, remove: (p) => { peds.splice(peds.indexOf(p as any), 1); }, peds: () => peds, solidAt: () => false, seen: () => false };
  const lines: Array<[string, string]> = [], bag: string[] = [];
  let cash = 3;
  const a = new Asker({ host });
  const missions = { isActive: false, say: (w: string, t: string) => { lines.push([w, t]); } };
  a.connect(missions as never, { spend: (n: number) => (cash >= n ? (cash -= n, true) : false), giveItem: (k: string) => bag.push(k) });
  const pos = { x: 7.6, z: 149 };
  const run = (seconds: number, extra: { hour?: number; inVehicle?: boolean } = {}) => {
    for (let t = 0; t < seconds; t += 0.25) {
      a.update(0.25, { pos, hour: extra.hour ?? 22, inVehicle: extra.inVehicle });
      // the walk itself is the game's: here they go straight to where they are sent
      for (const p of peds) if (p.script) { const dx = p.script.x - p.body.pos.x, dz = p.script.z - p.body.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, p.script.speed * 0.25); if (d > 0) { p.body.pos.x += dx / d * s; p.body.pos.z += dz / d * s; } }
    }
  };
  const until = (state: string, max = 60) => { for (let i = 0; i < max * 4 && a.state !== state; i++) run(0.25); expect(a.state).toBe(state); };
  return { a, peds, lines, bag, pos, run, until, missions, cash: () => cash };
}

describe('the man who says sorry to bother you', () => {
  it('has at least sixteen openings and ten replies, all different, and no line that names a drug or use', () => {
    expect(new Set(OPENINGS).size).toBeGreaterThanOrEqual(16);
    expect(new Set(ALL_GOOD).size).toBeGreaterThanOrEqual(10);
    for (const l of [...OPENINGS, ...ALL_GOOD, ...THANKS, ...ABOUT, ...TO_NOBODY, ...NOT_TODAY, ...OBJECT_LINES, SORE, LAST_HOUR_LINE])
      expect(l).not.toMatch(/\b(high|stoned|weed|dope|smack|crack|pills?|needle|drugs?|drunk|booze|beer|liquor|fix|score|hit)\b/i);
  });
  it('walks up, is told there is no money, tries somebody else, and asks again with a new opening', () => {
    const w = world();
    w.run(1);
    const augie = w.a.ped!;
    expect(augie.regular).toBe(true);
    const stranger = walker('stranger', { x: 8.6, z: 139 });
    w.peds.push(stranger);
    w.until('asking');
    const first = w.lines.at(-1)![1];
    expect(OPENINGS).toContain(first);
    expect(w.a.answer(w.pos)).toBe(true);
    expect(ALL_GOOD).toContain(w.lines.at(-1)![1]);
    w.until('after');
    expect(stranger.reacts).toContain('nod');
    expect(w.a.tally.others).toBe(1);
    w.until('asking');
    const again = w.lines.at(-1)![1];
    expect(OPENINGS).toContain(again);
    expect(again).not.toBe(first);
    expect(w.lines.some(([who]) => who === 'Neighbour')).toBe(true);
    expect(w.cash()).toBe(3);
  });
  it('takes a dollar, keeps the gift with the regulars\', and wanders off a while', () => {
    const w = world();
    w.until('asking');
    w.a.give();
    expect([w.cash(), w.bag, w.a.state]).toEqual([2, ['crowd-gave:augie'], 'walkoff']);
    expect(THANKS).toContain(w.lines.at(-1)![1]);
    w.run(40);
    expect(w.a.tally.asked).toBe(1);
  });
  it('leaves you alone in a job, in a car, off his pavement and in the last hour', () => {
    const w = world();
    w.missions.isActive = true;
    w.run(30);
    expect(w.a.tally.asked).toBe(0);
    w.missions.isActive = false;
    w.run(30, { inVehicle: true });
    w.run(30, { hour: 4.5 });
    expect(w.a.tally.asked).toBe(0);
    w.pos.x = 0;
    w.run(30);
    expect(w.a.tally.asked).toBe(0);
    expect(lastHour(4.5)).toBe(true);
    expect(lastHour(5)).toBe(false);
  });
  it('stays on the pavement and clear of the door', () => {
    for (const p of [{ x: 10.2, z: 147 }, { x: 2, z: 120 }, { x: 30, z: 200 }, DOOR_KEEP]) {
      const k = keep(p);
      expect(onBeat(k)).toBe(true);
      expect(k.x).toBeGreaterThanOrEqual(BEAT.x0);
      expect(Math.hypot(k.x - DOOR_KEEP.x, k.z - DOOR_KEEP.z)).toBeGreaterThanOrEqual(DOOR_KEEP.r - 0.01);
    }
    expect(onBeat(ASKER_POST)).toBe(true);
  });
  it('gives nothing when hit: the block objects', () => {
    const w = world();
    w.run(1);
    const stranger = walker('s', { x: 8, z: 143 });
    w.peds.push(stranger);
    (w.a as any).onHit(w.a.ped!.id);
    expect([w.a.sore, w.a.tally.objected, stranger.reacts[0], w.cash(), w.bag.length]).toEqual([true, 1, 'shout', 3, 0]);
  });
});
