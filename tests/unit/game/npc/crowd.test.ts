/** CROWD: the regulars who ask for change and the people outside COYOTTO. Hours and days, places, that harming them is like harming anyone, giving, the words, and the switch. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Inventory } from '@/game/Inventory';
import { CROWD_ON } from '@/game/npc/loader';
import { Crowd, padAmount } from '@/game/npc/crowd/crowd';
import { CROWD, COUPLES, COYOTTO, DAY_PEOPLE, DOG_COUPLE, DOORMAN, REGULARS, crowdSize, outNow } from '@/game/npc/crowd/crowdData';
import { BAR_TALK, DAY_TALK, DOOR_LINES, DOOR_SORE, OBJECT_LINES, PASSER_LINES, REGULAR_LINES } from '@/game/npc/crowd/crowdLines';
import { PED_SPECS } from '@/textures/painters/ped';
import { DT } from '../../sim/harness';
import { realStreet, type Street } from './realstreet';

const LINES: string[] = [
  ...Object.values(REGULAR_LINES).flatMap((r) => [...r.pass, r.hello, r.back, r.sore, ...r.gave, r.short, r.thanks, ...r.chat]),
  ...PASSER_LINES, ...OBJECT_LINES, ...DOOR_LINES, DOOR_SORE, ...BAR_TALK.flat(), ...DAY_TALK.flat(),
];
/** words nobody on this street says: slurs and insults about who somebody is, their body or their money, and drugs */
const FORBIDDEN = /\b(fag\w*|dyke|trann\w*|queer\w*|homo\w*|shemale|bum|bums|hobo|wino|junkie|addict\w*|crack cocaine|meth|dope|weed|high as|drunk|crazy|psycho|lazy|dirty|filthy|smelly|fat|ugly|midget|cripple|retard\w*|illegal alien|ghetto|beggar|freak|sissy|butch)\b/i;

describe('the words', () => {
  it('has no slur, no insult and nothing about drugs, in short lines', () => {
    for (const l of LINES) { expect(l, l).not.toMatch(FORBIDDEN.source.includes('crack') ? new RegExp(FORBIDDEN.source.replace('|crack cocaine|', '|crack cocaine|'), 'i') : FORBIDDEN); expect(l.length, l).toBeLessThanOrEqual(120); }
  });
  it('gives each regular their own five to seven passing and greeting lines, and the friends 25 to 35', () => {
    for (const r of Object.values(REGULAR_LINES)) { const own = [...r.pass, r.hello, r.back, ...r.chat]; expect(own.length).toBeGreaterThanOrEqual(5); expect(own.length).toBeLessThanOrEqual(7); }
    const n = BAR_TALK.length * 2 + DAY_TALK.length * 2;
    expect(n).toBeGreaterThanOrEqual(25); expect(n).toBeLessThanOrEqual(35);
    expect(new Set(LINES).size).toBe(LINES.length);
  });
});

describe('the clothes (CROWD2)', () => {
  const index = JSON.parse(readFileSync('public/rocket/index.json', 'utf8')) as Array<{ name: string; bytes: number; tags: string[] }>;
  it('gives about two in three of the bar painted or smart clothes, on bodies the index has, and Miss Verna a body of her own', () => {
    const own = [...CROWD, ...REGULARS.map((r) => r.who)].filter((p) => p.dress).map((p) => p.dress!.body);
    expect(new Set(own).size).toBe(own.length);
    expect(own).toHaveLength(6);
    for (const b of own) { const row = index.find((r) => r.name === b)!; expect(row.tags, b).toContain('dressed'); expect(row.bytes, b).toBeLessThan(260_000); }
    expect(REGULARS.find((r) => r.key === 'verna')!.who.bodies).not.toContain('Elder_Female_02');
    expect(REGULARS.every((r) => r.who.worn)).toBe(true);
  });
  it('a tap on the pad gives $1, a hold $5, a longer one $20', () => {
    expect([0, 0.3, 0.45, 1, 1.2, 3].map(padAmount)).toEqual([1, 1, 5, 5, 20, 20]);
  });
});

describe('who and when', () => {
  it('everybody is a grown adult, and the faces are different people', () => {
    const all = [...CROWD, DOORMAN, ...REGULARS.map((r) => r.who)];
    for (const p of all) expect(['adult', 'old']).toContain(p.spec.age);
    expect(new Set(all.map((p) => p.spec.id)).size).toBe(all.length);
    expect(REGULARS.length).toBeGreaterThanOrEqual(4); expect(REGULARS.length).toBeLessThanOrEqual(5);
    expect(COUPLES.flat().every((i) => !!CROWD[i])).toBe(true);
  });
  it('nobody outside the bar by day; 6 to 14 from seven to three, most Thursday to Saturday', () => {
    for (let h = 3; h < 19; h += 0.5) expect(crowdSize(h, 4, 14), `hour ${h}`).toBe(0);
    for (const h of [19, 20, 22, 23.9, 0, 1, 2.9]) for (let day = 0; day < 7; day++) { const n = crowdSize(h, day, 14); expect(n).toBeGreaterThanOrEqual(6); expect(n).toBeLessThanOrEqual(14); }
    for (const busy of [3, 4, 5]) for (const quiet of [0, 1, 2, 6]) expect(crowdSize(22, busy, 14)).toBeGreaterThan(crowdSize(22, quiet, 14));
    expect(crowdSize(0.5, 6, 14), 'half past midnight on Sunday morning is still Saturday night').toBe(crowdSize(23, 5, 14));
    expect(crowdSize(22, 4, 6), 'phones').toBe(6);
  });
  it('keeps each regular to their hours', () => {
    const dell = REGULARS[0];
    expect(outNow(dell.hours, 9)).toBe(true); expect(outNow(dell.hours, 15)).toBe(false); expect(outNow(dell.hours, 2)).toBe(false);
  });
  it('puts every spot on a pavement people can walk to', () => {
    const st = realStreet({ seed: 3, life: false });
    const nodes = st.traffic.npcHost();
    const g = (st.traffic as unknown as { grid: { sidewalks: { nodes: Record<string, { pos: { x: number; z: number } }>; edges: Record<string, { from: string; to: string }> } } }).grid.sidewalks;
    void nodes;
    const toLine = (p: { x: number; z: number }): number => Math.min(...Object.values(g.edges).map((e) => {
      const a = g.nodes[e.from].pos, b = g.nodes[e.to].pos, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
    }));
    const spots = [...REGULARS.filter((r) => r.key !== 'june').map((r) => r.at), ...DAY_PEOPLE.map((d) => d.at), { x: DOG_COUPLE.x, z: DOG_COUPLE.z0 }, { x: DOG_COUPLE.x, z: DOG_COUPLE.z1 }, { x: COYOTTO.x, z: COYOTTO.z }];
    for (const s of spots) expect(toLine(s), JSON.stringify(s)).toBeLessThan(4);
    // June is by the Ferrier Cross stairs, beyond the two rings this headless street has: held to the stairs themselves
    const june = REGULARS.find((r) => r.key === 'june')!.at;
    expect(Math.hypot(june.x + 501, june.z + 505)).toBeLessThan(5);
    st.traffic.dispose();
  }, 900000);
});

/** the street with a wall along x = 11 for the bar to hang its front on, nobody watching, and the player a little way off */
function setup(at: { x: number; z: number }, hour: number, day = 4) {
  const st = realStreet({ seed: 7, hour, at });
  const inv = new Inventory([], null as never);
  const host = st.traffic.npcHost().cameo;
  const crowd = new Crowd({ host: { ...host, solidAt: (p) => p.x >= 11 && p.z > 130 && p.z < 165, seen: () => false }, events: st.events, scene: new THREE.Group(), props: st.npc!.props, most: 14 });
  st.npc!.crowd = crowd; crowd.connect(st.missions, inv);
  st.player.x = at.x; st.player.z = at.z;
  st.s.hour = hour;
  const run = (seconds: number): void => { for (let i = 0; i < seconds / DT; i++) { st.step(); crowd.update(0, { pos: st.player, hour: st.s.hour, day }); } };
  return { st, crowd, inv, run };
}

describe('outside COYOTTO', () => {
  it('fills on a Friday night inside the limit, pairs hand in hand, and empties by morning', () => {
    const { st, crowd, run } = setup({ x: -14, z: 147 }, 22);
    const before = st.traffic.peds.length, target = st.traffic.pedTarget;
    run(40);
    const bar = [...crowd.actors.values()].filter((a) => a.role === 'bar' || a.role === 'door');
    expect(crowd.wanted()).toBeGreaterThanOrEqual(6); expect(bar.length).toBeGreaterThanOrEqual(crowd.wanted() - 1); expect(bar.length).toBeLessThanOrEqual(crowd.wanted() + 1);
    expect(st.traffic.peds.length, 'in place of strangers, not on top of them').toBeLessThanOrEqual(Math.max(before, target) + 2);
    expect(bar.filter((a) => a.partner).length).toBeGreaterThanOrEqual(2);
    expect(bar.some((a) => a.ped.armPose)).toBe(true);
    for (const a of bar) { expect(st.npc!.affiliationOf(a.ped), 'not run by the street life').toBeNull(); expect(a.ped.isFree).toBe(false); expect(a.ped.unhurtable).toBe(false); }
    expect(crowd.front, 'the front is up').toBeTruthy();
    expect(crowd.front!.triangles).toBeLessThan(6000); expect(crowd.front!.group.children.length).toBe(2);
    st.s.hour = 9; run(3);
    expect([...crowd.actors.values()].filter((a) => a.role === 'bar' || a.role === 'door')).toHaveLength(0);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);

  it('the doorman says the door is not open', () => {
    const { st, crowd, run } = setup({ x: -14, z: 147 }, 22);
    run(20);
    const d = crowd.actors.get('door')!, p = d.ped.body.pos;
    expect(crowd.talk({ x: p.x - 1.2, z: p.z }, Math.PI / 2)).toBe(true);
    expect(DOOR_LINES).toContain(st.missions.hud.subText);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);
});

describe('the regulars', () => {
  it('takes $1, $5 or $20, answers as a person, keeps count, and gives nothing back', () => {
    const { st, crowd, inv, run } = setup({ x: 44, z: -84 }, 9);
    run(5);
    const a = crowd.actors.get('dell')!;
    expect(a, 'Dell is out at nine').toBeTruthy();
    expect(a.ped.pose).toBe('sit');
    const p = a.ped.body.pos, me = { x: p.x, z: p.z + 1.4 };
    inv.add(100);
    const before = inv.cash;
    expect(crowd.talk(me, 0)).toBe(true);
    expect(st.missions.hud.subText).toBe(REGULAR_LINES.dell.hello);
    expect(crowd.give(5)).toBe(true);
    expect(inv.cash).toBe(before - 5);
    expect(st.missions.hud.subText).toBe(REGULAR_LINES.dell.gave[1]);
    expect(crowd.gifts('dell')).toBe(1);
    crowd.talk(me, 0);
    expect(st.missions.hud.subText).toBe(REGULAR_LINES.dell.back);
    inv.spend(inv.cash);
    expect(crowd.give(20)).toBe(false);
    expect(st.missions.hud.subText).toBe(REGULAR_LINES.dell.short);
    expect(inv.cash).toBe(0);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);

  it('gives by the pad: B held a moment and let go is $5', () => {
    const { st, crowd, inv, run } = setup({ x: 58, z: -88 }, 9);
    run(5);
    inv.add(20);
    const before = inv.cash, a = crowd.actors.get('dell')!;
    crowd.talk({ x: a.ped.body.pos.x, z: a.ped.body.pos.z + 1.3 }, 0);
    let down = true;
    (crowd as unknown as { o: { pads: () => unknown[] } }).o.pads = () => [{ buttons: [{ pressed: false }, { pressed: down }] }];
    for (let i = 0; i < 42; i++) crowd.update(1 / 60, { pos: { x: 58, z: -90.9 }, hour: 9 });
    expect(inv.cash).toBe(before);
    down = false;
    crowd.update(1 / 60, { pos: { x: 58, z: -90.9 }, hour: 9 });
    expect(inv.cash).toBe(before - 5);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);

  it('is hurt like anybody: no shield, the blow lands, people object, they remember, and there is nothing to take', () => {
    const { st, crowd, inv, run } = setup({ x: 44, z: -84 }, 9);
    run(5);
    const a = crowd.actors.get('dell')!, p = a.ped, cash = inv.cash;
    const q = st.traffic.peds.find((x) => x !== p && !x.isMinor)!;
    q.body.pos.x = p.body.pos.x + 3; q.body.pos.z = p.body.pos.z;
    const full = p.vitals.health;
    expect(p.hitBy({ x: p.body.pos.x, z: p.body.pos.z + 1 }, 'heavy')).toBe('knockedDown');
    expect(p.vitals.health).toBeLessThan(full);
    st.events.emit('pedHit', { id: p.id, pos: p.body.pos, by: 'fist', down: true });
    expect(OBJECT_LINES).toContain(st.missions.hud.subText);
    expect(crowd.tally.objected).toBe(1);
    expect(inv.cash).toBe(cash);
    expect(inv.itemCount('crowd-gave:dell')).toBe(0);
    run(1);
    expect(a.state).toBe('gone');
    expect(a.props, 'the cup goes with them').toHaveLength(0);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);
});

describe('the switch', () => {
  it('is off, and with it off nothing loads the chunk', () => {
    expect(CROWD_ON).toBe(false);
    const loader = readFileSync('src/game/npc/loader.ts', 'utf8');
    expect(loader).toMatch(/if \(CROWD_ON && o\.real && o\.cameo\) \{\s*const \{ Crowd \} = await import\('\.\/crowd\/crowd'\)/);
    for (const f of ['src/game/npc/NpcLife.ts', 'src/game/TrafficSystem.ts', 'src/main.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/^import \{[^}]*\} from '.*crowd\/crowd/m);
    const st = realStreet({ seed: 3, hour: 22, at: { x: -14, z: 147 } });
    for (let i = 0; i < 100; i++) st.step();
    expect(st.npc!.crowd).toBeNull();
    expect(st.traffic.peds.some((p) => p.regular)).toBe(false);
    expect(PED_SPECS.some((s) => s.id.startsWith('crowd-') && st.traffic.peds.some((p) => p.object3D.userData.pedVariant === s.id))).toBe(false);
    st.traffic.dispose();
  }, 900000);
});

describe('REVIEW6: giving only while the game runs, and job people left alone', () => {
  const offering = (now: () => number, pressed: () => boolean) => {
    const made = setup({ x: 44, z: -84 }, 9);
    const o = (made.crowd as unknown as { o: { now?: () => number; pads?: () => unknown[] } }).o;
    o.now = now; o.pads = () => [{ buttons: [{ pressed: false }, { pressed: pressed() }] }];
    made.run(5);
    const p = made.crowd.actors.get('dell')!.ped.body.pos;
    made.inv.add(100);
    made.st.player.x = p.x; made.st.player.z = p.z + 1.4;     // the buttons close once the player is away
    expect(made.crowd.talk(made.st.player, 0)).toBe(true);
    const frame = (): void => made.crowd.update(DT, { pos: made.st.player, hour: 9, day: 4 });
    return { ...made, frame };
  };

  it('a number key does nothing while the game is stopped', () => {
    let t = 1000;
    const { st, crowd, inv, frame } = offering(() => t, () => false);
    frame();
    const before = inv.cash;
    t += 3000; crowd.key('Digit3');            // the pause menu: no frames, the listener still hears
    expect(inv.cash).toBe(before);
    frame(); frame(); crowd.key('Digit2');
    expect(inv.cash).toBe(before - 5);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);

  it('the pad press that closed a menu is not a gift; the next one is', () => {
    let t = 1000, down = false;
    const { st, crowd, inv, frame } = offering(() => t, () => down);
    frame(); frame();
    const before = inv.cash;
    t += 3000; down = true;                     // B closed the pause menu and is still held on the first frame back
    frame(); t += 16; down = false; frame();
    expect(inv.cash).toBe(before);
    t += 16; down = true; frame(); t += 16; down = false; frame();
    expect(inv.cash).toBe(before - 1);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);

  it('somebody cast for a job is not taken off to make room', () => {
    const { st, crowd } = setup({ x: -14, z: 147 }, 22);
    const host = (crowd as unknown as { o: { host: { limit?: () => number } } }).o.host;
    // over the limit by one, and everybody out there is wanted for a job: nobody goes; with nobody wanted, one goes
    for (const p of st.traffic.peds) p.npcOnJob = true;
    const before = st.traffic.peds.length;
    host.limit = () => before - 1;
    const room = (): void => (crowd as unknown as { makeRoom(n: number): void }).makeRoom(0);
    room();
    expect(st.traffic.peds.length).toBe(before);
    for (const p of st.traffic.peds) p.npcOnJob = false;
    room();
    expect(st.traffic.peds.length).toBe(before - 1);
    crowd.dispose(); st.traffic.dispose();
  }, 900000);
});
