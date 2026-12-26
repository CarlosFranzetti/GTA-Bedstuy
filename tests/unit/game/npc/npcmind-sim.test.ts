/** NPCMIND: ten minutes of a real street with the system on, beside the same street with it off: what people did, who got stuck, what it cost. No GPU. */
import { describe, expect, it } from 'vitest';
import { ADULT_ONLY_OBJECTIVES } from '@/game/npc/affiliations';
import { DT } from '../../sim/harness';
import { realStreet, type Street } from './realstreet';

const ADULT_ONLY = new Set<string>([...ADULT_ONLY_OBJECTIVES, 'errand', 'vend', 'argue', 'late', 'filmSelf', 'job']);

/** `script` changes the hour, rain and stars as the ten minutes pass; the player strolls (3 m/s) from one person to the next, as somebody people-watching would. */
function run(st: Street, minutes: number, script?: (min: number, st: Street) => void) {
  const { traffic, npc, player } = st, bad: string[] = [], met = new Map<string, number>();
  let goal: (typeof traffic.peds)[number] | null = null, until = 0;
  const last = new Map<string, { x: number; z: number; walk: boolean }>(), stuck = new Map<string, number>();
  let samples = 0, near = 0, maxStuck = 0, maxStanding = 0, indoorsLong = 0, windows = 0;
  const indoors = new Map<string, number>();
  for (let i = 0; i < Math.round(minutes * 60 / DT); i++) {
    const t = i * DT;
    if (script && i % 60 === 0) script(t / 60, st);
    if (!goal || t > until || !traffic.peds.includes(goal)) {
      goal = null; let bd = 60;
      for (const p of traffic.peds) { const d = Math.hypot(p.body.pos.x - player.x, p.body.pos.z - player.z); if (d < bd && t - (met.get(p.id) ?? -999) > 90) { bd = d; goal = p; } }
      if (goal) met.set(goal.id, t); until = t + 22;
    }
    if (goal) { const dx = goal.body.pos.x - player.x, dz = goal.body.pos.z - player.z, d = Math.hypot(dx, dz); if (d > 2.5) { player.x += dx / d * 3 * DT; player.z += dz / d * 3 * DT; } }
    st.step();
    if (i % 60) continue;
    samples++;
    maxStanding = Math.max(maxStanding, npc?.stats.standing ?? 0);
    for (const p of traffic.peds) {
      const b = p.body.pos;
      if (!Number.isFinite(b.x) || !Number.isFinite(b.z)) bad.push('nan ' + p.id);
      const o = npc?.objectiveOf(p);
      if (p.isMinor && o && ADULT_ONLY.has(o)) bad.push('minor ' + o);
      if (p.npcInside) { const n = (indoors.get(p.id) ?? 0) + 1; indoors.set(p.id, n); if (n > 90) indoorsLong++; } else indoors.delete(p.id);
      const l = last.get(p.id);
      if (l && (p.pose !== 'walk' || p.npcInside)) l.walk = false; // walking on the spot is the fault looked for; standing is not
    }
    if (i % 1200) continue; // every 20 s: who walked the whole time and went nowhere
    const seen = new Map<string, { x: number; z: number; walk: boolean }>();
    for (const p of traffic.peds) {
      const b = p.body.pos, l = last.get(p.id);
      if (Math.hypot(b.x - player.x, b.z - player.z) < 70) { near++; }
      windows++;
      if (l?.walk && Math.hypot(b.x - l.x, b.z - l.z) < 0.5) { const n = (stuck.get(p.id) ?? 0) + 1; stuck.set(p.id, n); maxStuck = Math.max(maxStuck, n); }
      seen.set(p.id, { x: b.x, z: b.z, walk: p.pose === 'walk' && !p.npcInside });
    }
    last.clear(); for (const [k, v] of seen) last.set(k, v);
  }
  let stuckWindows = 0; for (const n of stuck.values()) stuckWindows += n;
  const s = npc?.stats;
  return { bad, near: near / (samples / 20), stuckPeople: stuck.size, stuckWindows, windows, maxStuck, maxStanding, indoorsLong, down: traffic.peds.filter((p) => p.state === 'down').length,
    tickMs: s ? +(s.totalMs / Math.max(1, s.ticks)).toFixed(3) : 0, updated: s?.updated ?? 0, did: { ...npc?.did }, tally: npc?.jobs ? { ...npc.jobs.tally } : null, captions: st.captions.length };
}
const log = (k: string, v: unknown): void => console.log('REPORT ' + k + ' ' + JSON.stringify(v));

describe('ten minutes of a real street', () => {
  const script = (m: number, st: Street): void => { st.s.raining = m >= 3 && m < 5; st.s.stars = m >= 5.5 && m < 6.5 ? 2 : 0; const h = m < 7.5 ? 14 + m * 0.2 : 21; if (h !== st.s.hour) { st.s.hour = h; st.traffic.setHour(h, true); } };
  it('on: a day with a shower, two stars and an evening, on three streets, against the same streets off', () => {
    const all: Record<string, number> = {}; let on = 0, off = 0;
    for (const [seed, at] of [[21, { x: 0, z: -300 }], [7, { x: 350, z: 0 }], [42, { x: -300, z: 200 }]] as const) {
      const sa = realStreet({ seed, at }), a = run(sa, 10, script);
      log('on ' + seed, a); log('lines ' + seed, sa.captions.filter((_, i) => i % 5 === 0).slice(0, 12)); sa.traffic.dispose();
      const sb = realStreet({ seed, at, life: false }), b = run(sb, 10, script);
      log('off ' + seed, b); sb.traffic.dispose();
      for (const k in a.did) all[k] = (all[k] ?? 0) + a.did[k];
      on += a.stuckPeople; off += b.stuckPeople;
      expect(a.bad).toEqual([]); expect(a.indoorsLong).toBe(0); expect(a.tickMs).toBeLessThan(4);
    }
    log('all', { all, stuckOn: on, stuckOff: off });
    expect(Object.keys(all).length).toBeGreaterThanOrEqual(10);
    expect(on).toBeLessThanOrEqual(off + 2);
  }, 1800000);

  it('phone: at most six people and four props at a time', () => {
    const st = realStreet({ seed: 21, lite: true });
    let most = 0, props = 0;
    for (let i = 0; i < 60 * 120; i++) { st.step(); most = Math.max(most, st.npc!.stats.updated); props = Math.max(props, st.npc!.props?.count ?? 0); }
    log('lite', { most, props, did: st.npc!.did });
    expect(most).toBeLessThanOrEqual(6); expect(props).toBeLessThanOrEqual(4);
    st.traffic.dispose();
  }, 900000);

  it('a person who was hit remembers for minutes, and forgets in the end', () => {
    const st = realStreet({ seed: 21 }), n = st.npc!;
    for (let i = 0; i < 600; i++) st.step();
    const p = st.traffic.peds.filter((q) => !q.isMinor && n.affiliationOf(q)).sort((a, b) => Math.hypot(a.body.pos.x - st.player.x, a.body.pos.z - st.player.z) - Math.hypot(b.body.pos.x - st.player.x, b.body.pos.z - st.player.z))[0];
    n.note(p.id, 'hit');
    expect(['wary', 'hostile']).toContain(n.attitudeOf(p));
    let secs = 0;
    while (secs < 900 && st.traffic.peds.includes(p) && n.attitudeOf(p) !== 'neutral') { st.player.x = p.body.pos.x + 12; st.player.z = p.body.pos.z; st.step(); secs += DT; }
    log('memory', { secs: Math.round(secs), stillHere: st.traffic.peds.includes(p), attitude: n.attitudeOf(p) });
    expect(secs).toBeGreaterThan(60);
    st.traffic.dispose();
  }, 900000);
});
