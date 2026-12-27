/** NPCMIND: every street job can be found, played to its end by walking (or driving) and leaves the mission list as it was. Real streets, no GPU. */
import { describe, expect, it } from 'vitest';
import { JOB_KINDS, type JobKind } from '@/game/npc/jobs';
import { DT } from '../../sim/harness';
import { realStreet } from './realstreet';

function setup(seed = 21) {
  const st = realStreet({ seed });
  return { traffic: st.traffic, npc: st.npc!, missions: st.missions, player: st.player, purse: st.purse, step: (car = false, speed = 0): void => { st.s.car = car; st.s.speed = speed; st.step(); } };
}

/** Moves the player in a straight line at `v` m/s (the test is about the jobs, not about walls). Returns the distance that was left. */
function toward(p: { x: number; z: number }, t: { x: number; z: number }, v: number): number {
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), k = Math.min(1, (v * DT) / (d || 1));
  p.x += dx * k; p.z += dz * k;
  return d;
}

/** A street warmed up and asked for `kind` once a second, up to 300 s: the world with the offer standing, or null if nobody could be cast. */
function cast(kind: JobKind, seed: number) {
  const w = setup(seed), jobs = w.npc.jobs!;
  for (let i = 0; i < 60 * 45; i++) w.step();
  let wait = 0;
  // (an offer of another kind may already be standing: it is withdrawn by `force`, not played in this one's name)
  while (jobs.current?.phase !== 'offered' || jobs.current.kind !== kind) {
    if (jobs.current?.kind !== kind && Math.round(wait / DT) % 60 === 0) jobs.force(kind);
    w.step(); wait += DT;
    if (wait > 300) { w.traffic.dispose(); return null; }
  }
  return { w, wait };
}

function play(kind: JobKind, made = cast(kind, 21)) {
  if (!made) throw new Error('no ' + kind + ' offered');
  const { w, wait } = made, jobs = w.npc.jobs!;
  expect(jobs.current!.kind).toBe(kind);
  const waving = (x: number, z: number, r: number): boolean => w.traffic.peds.some((p) => p.currentReaction === 'wave' && Math.hypot(p.body.pos.x - x, p.body.pos.z - z) < r);
  const giver = jobs.current!.giver!;
  for (let i = 0; i < 3600 && !w.missions.hud.prompt; i++) { toward(w.player, giver, 5); w.step(); }
  expect(w.missions.hud.prompt).toContain('F  ');
  expect(w.missions.interact(w.player)).toBe(true);
  const before = w.purse.cash, car = kind === 'late', v = car ? 9 : kind === 'eggs' ? 3 : kind === 'hat' ? 6 : 4.5;
  let secs = 0, nextPress = 0;
  while (w.missions.isActive && secs < 160) {
    const ms = w.missions.markers, asking = kind === 'phone' && w.missions.objectiveIndex === 2;
    let goal = ms[0];
    if (asking) goal = ms.find((m) => waving(m.x, m.z, 1.5)) ?? ms[Math.floor(secs / 8) % ms.length];
    if (kind === 'table') goal = ms.find((m) => m.id.endsWith(':cust')) ?? ms[0];
    const d = goal ? toward(w.player, goal, v) : 0;
    w.step(car, d > 0.2 ? v : 0); secs += DT; nextPress -= DT;
    if (w.missions.hud.prompt && nextPress <= 0 && d < 1.2 && (!asking || waving(w.player.x, w.player.z, 3))) { w.missions.interact(w.player); nextPress = 1; }
  }
  expect(w.missions.isFailed ? w.missions.failReason : null).toBeNull();
  for (let i = 0; i < 90; i++) w.step(car);
  return { secs, wait, cash: w.purse.cash - before, w };
}

describe('street jobs', () => {
  // HASIDIC3: the phone job needs a giver and three more stoop or shop people standing near each other, so it does not come up on every
  // street at every time. What is true: standing on one spot and asking, most streets offer it within 300 s (measured 27 Dec: 7 of seeds
  // 21 to 28, 12 of 21 to 36; which ones changes with who is in the crowd). It is then played on the first of them, with the same checks.
  let phone: ReturnType<typeof cast> = null;
  it('phone: most streets offer it', () => {
    let offered = 0;
    for (let seed = 21; seed <= 28; seed++) {
      const made = cast('phone', seed);
      if (!made) continue;
      offered++;
      if (phone) made.w.traffic.dispose(); else phone = made;
    }
    console.log(`JOB phone: offered on ${offered} of 8 streets`);
    expect(offered).toBeGreaterThanOrEqual(5);
  }, 900000);

  for (const kind of JOB_KINDS) it(kind + ': found, played, paid, gone', () => {
    const r = kind === 'phone' && phone ? play(kind, phone) : play(kind);
    console.log(`JOB ${kind}: cast in ${r.wait.toFixed(0)} s, played in ${r.secs.toFixed(0)} s, paid ${r.cash}`);
    expect(r.cash).toBeGreaterThan(0);
    expect(r.w.npc.jobs!.tally.done).toBe(1);
    expect(r.w.npc.jobs!.current).toBeNull();
    expect(r.w.missions.serialize().completed).toEqual([]);
    expect(r.w.missions.markers.length).toBe(0);
    r.w.traffic.dispose();
  }, 900000);

  it('taken and left to run out: it fails and goes; a save in the middle of one carries nothing of it', () => {
    const w = setup(), jobs = w.npc.jobs!;
    for (let i = 0; i < 60 * 45; i++) w.step();
    const take = (): void => {
      for (let i = 0; jobs.current?.phase !== 'offered'; i++) { if (i % 180 === 0 && jobs.current?.kind !== 'hat') jobs.force('hat'); w.step(); expect(i).toBeLessThan(60 * 300); }
      const g = jobs.current!.giver!;
      for (let i = 0; i < 3600 && !w.missions.hud.prompt; i++) { toward(w.player, g, 5); w.step(); }
      expect(w.missions.interact(w.player)).toBe(true);
    };
    take();
    for (let i = 0; i < 60 * 200 && w.missions.isActive; i++) w.step();
    expect(['timeUp', 'lostTarget']).toContain(w.missions.failReason); // the hat blows out of reach first
    for (let i = 0; i < 60 * 12; i++) w.step();
    expect(jobs.tally.failed).toBe(1);
    expect(jobs.current).toBeNull();
    expect(w.missions.markers.length).toBe(0);
    take();
    for (let i = 0; i < 120; i++) w.step();
    const save = JSON.stringify(w.missions.serialize());
    expect(save).not.toContain('street');
    expect(w.missions.restore(JSON.parse(save))).toBe(true);
    for (let i = 0; i < 60 * 8; i++) w.step();
    expect(w.missions.isActive).toBe(false);
    expect(jobs.current?.phase).not.toBe('active');
    expect(w.missions.markers.filter((m) => m.id.startsWith('street:') && !jobs.current).length).toBe(0);
    w.traffic.dispose();
  }, 900000);

  it('nobody under age is cast, and a job left alone is withdrawn', () => {
    const w = setup(), jobs = w.npc.jobs!;
    for (let i = 0; i < 60 * 260 && jobs.tally.withdrawn === 0; i++) {
      w.step();
      const g = jobs.current?.giver;
      if (g) expect(w.traffic.peds.find((q) => q.body.pos === g)?.isMinor ?? false).toBe(false);
    }
    expect(jobs.tally.offered).toBeGreaterThan(0);
    expect(jobs.tally.withdrawn).toBeGreaterThan(0);
    w.traffic.dispose();
  }, 900000);
});
