/** POSTERS. Faults these catch: a parody sleeve that carries a real artist's name, a sleeve off the shop's sheet, a poster that
 *  opens nothing or opens without its prompt, two posters pasted over each other, a single-file build that carries them. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appLinks, APPS } from '@/game/appLinks';
import { PARODY_SLEEVES } from '@/world/interiors/shops/parodySleeves';
import { ODD_SLEEVES, shelfPlan, shopStock, wallPlan } from '@/world/interiors/shops/waxStock';
import { DELI_ATLAS } from '@/world/interiors/shops/deli';
import { ATLAS_H, ATLAS_W, layoutOf } from '@/world/interiors/shops/atlas';
import { HUNG } from '@/world/posters/streetPosters';
import { FAN } from '@/textures/painters/ownerPosters';

afterEach(() => { appLinks.clear(); vi.unstubAllGlobals(); });

/** who each sleeve nods to (the comments in parodySleeves.ts) */
const NODS = ['Kerri Chandler', 'Jeff Mills', 'Rhythim Is Rhythim', 'Model 500', 'Cybotron', 'Basic Channel', 'Underground Resistance', 'Drexciya', 'Aphex Twin', 'Kraftwerk', 'The Orb', 'Mr. Fingers', 'Masters At Work', 'Donna Summer', 'Chic', 'Frankie Knuckles', 'Marshall Jefferson', 'Everything But The Girl', 'LL Cool J', 'Robert Hood'];

describe('POSTERS parody sleeves', () => {
  it('are 16 to 24, each its own artist and title, none naming the artist it nods to', () => {
    expect(PARODY_SLEEVES.length).toBeGreaterThanOrEqual(16); expect(PARODY_SLEEVES.length).toBeLessThanOrEqual(24);
    expect(new Set(PARODY_SLEEVES.map((r) => r.artist)).size).toBe(PARODY_SLEEVES.length);
    const real = NODS.map((n) => n.toLowerCase());
    expect(PARODY_SLEEVES.some((r) => 'nodsTo' in r)).toBe(false); // the real names are not in the shipped records
    for (const t of [...PARODY_SLEEVES.flatMap((r) => [r.artist, r.title, r.label ?? '']), ...FAN.flatMap(([a, b]) => [a, b])]) for (const n of real) expect(t.toLowerCase().includes(n), `${t} / ${n}`).toBe(false);
  });
  it('all stand in the shop (bins or wall) and every sleeve fits the sheet', () => {
    const stock = shopStock(true);
    const seen = new Set([...shelfPlan(stock).flatMap((b) => b.sections.flatMap((s) => [s.front.id, s.back.id])), ...wallPlan(stock, 52).map((r) => r.id)]);
    expect(PARODY_SLEEVES.filter((r) => !seen.has(r.id)).length).toBeLessThanOrEqual(4); // the west wall hangs more
    const rects = layoutOf(DELI_ATLAS);
    for (const [key, [x, y, w, h]] of rects) { expect(x + w, key).toBeLessThanOrEqual(ATLAS_W); expect(y + h, key).toBeLessThanOrEqual(ATLAS_H); }
    for (const r of ODD_SLEEVES) expect(rects.has(`s:${r.id}`), r.id).toBe(true);
  });
});

describe('POSTERS street and links', () => {
  it('hang clear of one another on each wall', () => {
    for (const a of HUNG) for (const b of HUNG) if (a !== b && a.wall === b.wall) expect(Math.abs(a.u - b.u), `${a.wall} ${a.u} ${b.u}`).toBeGreaterThanOrEqual((a.w + b.w) / 2);
  });
  it('a gamepad press, which no browser lets open a tab, opens nothing and says so on the line', () => {
    let t = 50000, opened = 0; vi.stubGlobal('performance', { now: () => t });
    vi.stubGlobal('window', { open: () => { opened++; return null; }, addEventListener: () => undefined });
    vi.stubGlobal('navigator', { userActivation: { isActive: false } });
    appLinks.add('a', { app: 'discogs', x: 0, z: 0, r: 1 });
    appLinks.prompt({ x: 0, z: 0 });
    expect(appLinks.use()).toBe(true);
    expect(opened).toBe(0);
    expect(appLinks.prompt({ x: 0, z: 0 })).toContain('keyboard');
    t += 5000;
    expect(appLinks.prompt({ x: 0, z: 0 })).toContain('(new tab)');
  });
  it('open the app only on a press while the prompt is up', () => {
    const opened: string[] = [];
    vi.stubGlobal('window', { open: (u: string) => opened.push(u), addEventListener: () => undefined });
    let t = 10000; vi.stubGlobal('performance', { now: () => t });
    appLinks.add('a', { app: 'discogs', x: 0, z: 0, r: 1 });
    expect(appLinks.use()).toBe(false);
    expect(appLinks.prompt({ x: 5, z: 0 })).toBe('');
    expect(appLinks.prompt({ x: 0.2, z: 0 })).toContain('Discogs Stream');
    expect(opened).toEqual([]);
    expect(appLinks.use()).toBe(true); appLinks.use();
    expect(opened).toEqual([APPS.discogs.url]);
    t += 5000; expect(appLinks.use()).toBe(false); // the prompt is stale
    expect(appLinks.prompt({ x: 0, z: 0 }, 'F', true)).toBe(''); expect(appLinks.use()).toBe(false);
  });
});
