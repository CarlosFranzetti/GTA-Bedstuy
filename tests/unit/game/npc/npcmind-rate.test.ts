/** COMPANY2: street jobs keep coming. Somebody cast for a job gets to their spot: they do not cross a street for it or stop to chat on the way. Real streets, no GPU. */
import { describe, expect, it } from 'vitest';
import { JOB_KINDS } from '@/game/npc/jobs';
import type { Graph } from '@/world/types';
import { DT } from '../../sim/harness';
import { realStreet, type Street } from './realstreet';

interface Running { phase: string; cast: Array<{ who: { phase: string; ped: { waitingForWalk: boolean; isTalking: boolean } } }> }

/** Ask for a job of each kind in turn; how long the cast spent at a kerb or in a chat, and how many castings ended in an offer. */
function casts(st: Street, rounds: number) {
  const jobs = st.npc!.jobs!;
  let kerb = 0, chat = 0, begun = 0, offered = 0;
  for (let k = 0; k < rounds; k++) {
    if (!jobs.force(JOB_KINDS[k % JOB_KINDS.length])) { for (let i = 0; i < 300; i++) st.step(); continue; }
    begun++;
    const run = (jobs as unknown as { run: Running }).run;
    for (let i = 0; i < 60 * 85 && jobs.current && run.phase === 'casting'; i++) {
      st.step();
      for (const c of run.cast) if (c.who.phase === 'going') { if (c.who.ped.waitingForWalk) kerb += DT; if (c.who.ped.isTalking) chat += DT; }
    }
    if (run.phase === 'offered') offered++;
  }
  return { kerb, chat, begun, offered };
}

describe('street jobs keep coming', () => {
  it('somebody cast for a job walks straight there: no kerb, no chat, and they arrive', () => {
    let kerb = 0, chat = 0, begun = 0, offered = 0;
    for (const seed of [21, 22, 23]) {
      const st = realStreet({ seed });
      for (let i = 0; i < 60 * 30; i++) st.step();
      const r = casts(st, 6);
      kerb += r.kerb; chat += r.chat; begun += r.begun; offered += r.offered;
      st.traffic.dispose();
    }
    console.log(`CAST ${offered} of ${begun} offered, ${kerb.toFixed(0)} s at a kerb, ${chat.toFixed(0)} s chatting`);
    expect(begun).toBeGreaterThanOrEqual(9);
    expect(kerb).toBe(0);
    expect(chat).toBe(0);
    expect(offered / begun).toBeGreaterThanOrEqual(0.85);
  }, 900000);

  it('over an hour of play the offers do not dry up', () => {
    const st = realStreet({ seed: 21 }), jobs = st.npc!.jobs!, g = (st.npc as unknown as { o: { sidewalks: Graph } }).o.sidewalks;
    let at = '', prev = '', last = 0, best = Infinity;
    for (const id in g.nodes) { const p = g.nodes[id].pos, d = Math.hypot(p.x - st.player.x, p.z - st.player.z); if (d < best) { best = d; at = id; } }
    const per = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 60 * 3600; i++) {
      // a stroll: two minutes walking, two standing
      if (Math.floor(i / 7200) % 2 === 0) {
        const t = g.nodes[at].pos, dx = t.x - st.player.x, dz = t.z - st.player.z, d = Math.hypot(dx, dz);
        if (d < 0.5) { const nx = (g.adjacency[at] ?? []).map((e) => g.edges[e].to), on = nx.filter((x) => x !== prev); prev = at; at = on.length ? on[(i * 7) % on.length] : nx[0]; }
        else { st.player.x += (dx / d) * 1.3 * DT; st.player.z += (dz / d) * 1.3 * DT; }
      }
      st.step();
      if (jobs.tally.offered > last) { last = jobs.tally.offered; per[Math.floor(i / 36000)]++; }
    }
    console.log(`HOUR offers per 10 minutes: ${per.join(' ')}`);
    for (const n of per) expect(n).toBeGreaterThanOrEqual(2);
    expect(per[3] + per[4] + per[5]).toBeGreaterThanOrEqual(0.8 * (per[0] + per[1] + per[2]));
    st.traffic.dispose();
  }, 900000);
});
