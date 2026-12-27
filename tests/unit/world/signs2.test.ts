/**
 * SIGNS2: the New Fresh Deli family stands where the owner asked, neighbouring shops never wear the same kind of sign, and no
 * lettering runs off its board.
 */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/Rng';
import { FIXED, LETTERINGS, PALETTES, PHONES, SHADE, SIGN_KINDS, TUBE_CHARS, layRun, layoutOf, letteringOf, paintShopSign, type SignKind } from '@/textures/painters/signKinds';
import { FACES, SIGN_FONT_FILES, type Lettering } from '@/textures/painters/signFonts';
import { buildGrid, loadBedstuyData } from '@/world/Grid';
import { subdivideLots } from '@/world/LotSubdivider';
import { getBedstuyFaces } from '@/world/data/faces';
import { dressSigns, resolveStorefront } from '@/world/buildings/mixeduse';
import { FACING_PAIR, FAMILY, FAMILY_SHOPS, HOME_CORNER, RUN_OF_THREE } from '@/world/shops/familyShops';
import { OWNED_BBLS } from '@/world/landmarks/landmarks';
import type { RealLot } from '@/world/roadnet/lotsReal';
import { DEKALB_SIGNS } from '@/world/landmarks/buildDekalb';
import { DEKALB_BUILDINGS } from '@/world/landmarks/landmarks7';
import type { Lot } from '@/world/types';
import { gameRealLots } from './helpers/realLots';
import { DEKALB2_ON } from '@/world/landmarks/facadeKit/runs';
import { DEKALB3_SITES } from '@/world/landmarks/facadeKit/dekalb3';
import { DEKALB2_SIGNS } from '@/world/landmarks/facadeKit/dekalbSigns';

const game = await gameRealLots(); // placed as the game places them
const real: Lot[] = game.lots;
const data = loadBedstuyData();
const grid: Lot[] = subdivideLots(buildGrid(data), data.pois, new Rng(data.seed).fork('lots'), getBedstuyFaces());
/** what each lot is built from: the real map derives it (as the streamer does), the grid map carries it */
const specOf = (l: Lot) => ('bbl' in l ? game.specOf(l as RealLot) : (l as { spec?: never }).spec);
dressSigns(real, specOf);
dressSigns(grid, specOf);

const FIXED_DELI = 'The Fresh New New York Deli';
const spec = (l: Lot) => resolveStorefront(l, specOf(l));
const main = (l: Lot): string => spec(l).name.split('  ·')[0];
const mid = (l: Lot) => ({ x: (l.frontA.x + l.frontB.x) / 2, z: (l.frontA.z + l.frontB.z) / 2 });
const MAPS = [['real', real], ['grid', grid]] as const;

describe('the New Fresh Deli family', () => {
  for (const [map, lots] of MAPS) {
    const shops = lots.filter((l) => l.type === 'mixeduse');
    const byId = new Map(shops.map((l) => [l.id, l]));
    const get = (id: string): Lot => { const l = byId.get(id); if (!l) throw new Error(`${map}: no shopfront ${id}`); return l; };

    it(`${map}: all six names trade, once each, on lots no landmark or place of the owner's covers`, () => {
      const names = shops.filter((l) => !(map === 'real' && OWNED_BBLS.has(l.id))).map(main);
      // DEKALB4: on the real map the corner deli's lot is the grocery corner's, and its name is painted on that building's two bands
      const onFacade = map === 'real' && DEKALB2_ON;
      if (onFacade) {
        expect(DEKALB3_SITES.find((r) => r.id === 'dekalb3-grocery')!.lots).toContain(HOME_CORNER.real);
        expect(DEKALB2_SIGNS.filter((b) => b.name === FIXED_DELI).map((b) => `${b.run}/${b.face}`)).toEqual(['dekalb3-grocery/front', 'dekalb3-grocery/right']);
        expect(FAMILY.newYork.name).toBe(FIXED_DELI.toUpperCase());
      }
      for (const f of Object.values(FAMILY)) expect(names.filter((n) => n === f.name).length, f.name).toBe(onFacade && f === FAMILY.newYork ? 0 : 1);
      for (const id of Object.keys(FAMILY_SHOPS)) {
        const l = byId.get(id);
        if (!l) continue; // the other map's key
        if (onFacade && id === HOME_CORNER.real) continue;
        expect(OWNED_BBLS.has(id), id).toBe(false);
        expect(l.poi, id).toBeUndefined();
        expect(spec(l).shuttered, id).toBe(false);
        expect(main(l)).toBe(FAMILY_SHOPS[id].name);
      }
      get(HOME_CORNER[map]);
    });

    it(`${map}: two face each other across a street`, () => {
      const [a, b] = FACING_PAIR[map].map(get);
      const d = { x: mid(b).x - mid(a).x, z: mid(b).z - mid(a).z };
      const len = Math.hypot(d.x, d.z);
      expect(len).toBeLessThan(34);
      expect(a.outward.x * b.outward.x + a.outward.z * b.outward.z).toBeLessThan(-0.9); // fronts opposed
      expect((d.x * a.outward.x + d.z * a.outward.z) / len).toBeGreaterThan(0.75); // and toward each other
      expect(spec(a).signKind).not.toBe(spec(b).signKind);
    });

    it(`${map}: three stand in a run down one block`, () => {
      const run = RUN_OF_THREE[map].map(get);
      expect(new Set(run.map((l) => `${l.blockId}|${l.side}`)).size).toBe(1);
      const span = Math.hypot(mid(run[2]).x - mid(run[0]).x, mid(run[2]).z - mid(run[0]).z);
      expect(span).toBeLessThan(55);
      if (map === 'real') expect(span).toBeLessThan(12); // SIGNS3: the three real fronts stand wall to wall, none between
      expect(new Set(run.map((l) => spec(l).signKind)).size).toBe(3);
    });

    it(`${map}: two shops next to each other along a face never wear the same kind of sign`, () => {
      const faces = new Map<string, Lot[]>();
      for (const l of shops) { const k = `${l.blockId}|${l.side}`; const a = faces.get(k); if (a) a.push(l); else faces.set(k, [l]); }
      let pairs = 0;
      const clashes: string[] = [];
      for (const list of faces.values()) {
        const dx = list[0].frontB.x - list[0].frontA.x, dz = list[0].frontB.z - list[0].frontA.z;
        list.sort((a, b) => a.frontA.x * dx + a.frontA.z * dz - (b.frontA.x * dx + b.frontA.z * dz));
        for (let i = 1; i < list.length; i++) {
          const a = spec(list[i - 1]), b = spec(list[i]);
          if (a.shuttered || b.shuttered || list[i].poi || list[i - 1].poi) continue; // a closed shop keeps its old board
          pairs++;
          if ((a.signKind ?? 'lightbox') === (b.signKind ?? 'lightbox')) clashes.push(`${list[i - 1].id} ${list[i].id} ${a.signKind}`);
        }
      }
      expect(pairs).toBeGreaterThan(50);
      expect(clashes).toEqual([]);
      // SIGNS3: nor the same kind AND the same letters (implied by the above; kept as its own promise), and about half have awnings
      const open = shops.filter((l) => !l.poi && !spec(l).shuttered);
      const share = open.filter((l) => spec(l).signAwning).length / open.length;
      expect(share).toBeGreaterThan(0.38);
      expect(share).toBeLessThan(0.62);
      const used = new Set(open.map((l) => letteringOf(spec(l).signKind!, spec(l).signPal!, main(l))));
      expect(used.size).toBeGreaterThanOrEqual(9);
      const kinds = new Set(shops.map((l) => spec(l).signKind));
      for (const k of SIGN_KINDS) expect(kinds.has(k), k).toBe(true);
    });
  }

  it('the places the owner named keep their names', () => {
    const all = [...DEKALB_BUILDINGS.values()].flat().flatMap((b) => [...b.shops, ...(b.side ? [b.side.shop] : [])]).map((s) => s.name);
    for (const n of ['DeKale Market', 'Bravado Market', 'Petiski Brasiski', 'Handy Kush Tush']) expect(all).toContain(n);
  });

  it('every DeKalb front has a sign kind and no two side by side share one', () => {
    for (const list of DEKALB_BUILDINGS.values()) {
      const row = list.flatMap((b) => b.shops);
      row.forEach((s, i) => {
        expect(DEKALB_SIGNS[s.id], s.id).toBeDefined();
        if (i) expect(DEKALB_SIGNS[s.id][0], `${row[i - 1].id} / ${s.id}`).not.toBe(DEKALB_SIGNS[row[i - 1].id][0]);
      });
    }
  });
});

// ---------------------------------------------------------------------------------------------- lettering

/** a context that measures type by its size and notes where every string lands */
function recorder(w: number, h: number, strokes = false): { g: CanvasRenderingContext2D; bad: string[]; words: string[] } {
  const bad: string[] = [], words: string[] = [];
  let tx = 0, ty = 0, px = 10, align = 'start';
  const stack: Array<[number, number, number, string]> = [];
  const width = (t: string): number => t.length * px * 0.5;
  const text = (t: string, x: number, y: number): void => {
    words.push(t);
    const tw = width(t), x0 = tx + x - (align === 'center' ? tw / 2 : align === 'right' ? tw : 0);
    if (x0 < -1.5 || x0 + tw > w + 1.5 || ty + y - px * 0.5 < -h * 0.12 || ty + y + px * 0.5 > h * 1.12) bad.push(`"${t}" ${px}px at ${x0.toFixed(0)},${(ty + y).toFixed(0)} in ${w}x${h}`);
  };
  const point = (x: number, y: number): void => { if (tx + x < -2 || tx + x > w + 2 || ty + y < -h * 0.12 || ty + y > h * 1.12) bad.push(`stroke ${(tx + x).toFixed(0)},${(ty + y).toFixed(0)} in ${w}x${h}`); };
  const own: Record<string, unknown> = {
    measureText: (t: string) => ({ width: width(t) }), fillText: text, strokeText: text,
    save: () => stack.push([tx, ty, px, align]), restore: () => { [tx, ty, px, align] = stack.pop()!; },
    translate: (x: number, y: number) => { tx += x; ty += y; },
    ...(strokes ? { moveTo: point, lineTo: point } : {}), // only the neon tubes are letters made of lines
    createLinearGradient: () => ({ addColorStop: () => undefined }),
  };
  const g = new Proxy(own, {
    get: (o, k: string) => (k in o ? o[k] : () => undefined),
    set: (o, k: string, v) => {
      if (k === 'font') px = Number(/(\d+(\.\d+)?)px/.exec(String(v))![1]);
      else if (k === 'textAlign') align = String(v);
      else o[k] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { g, bad, words };
}

describe('sign lettering', () => {
  const names = ['BODEGA KING II', 'KING II BODEGA QUEENS ORGANIC', 'THE FRESH NEW NEW YORK DELI', 'MR. NEE FRESH DELI III', 'CAT', 'THE NUMBER YOU TOOK IS NOT YOURS PHARMACY'];
  // pixels as the sheets paint them: a 2.4 m face to an 11.4 m one, the DeKalb rows; the narrow one is the projecting face
  const sizes: Array<[number, number]> = [[190, 64], [376, 72], [912, 70], [512, 56], [1024, 128], [512, 128]];
  for (const kind of SIGN_KINDS as readonly SignKind[]) {
    it(`${kind}: the name is painted and nothing leaves the board, at any width`, () => {
      for (const name of names) for (const [w, h] of (kind === 'blade' ? [...sizes, [90, 62] as [number, number]] : sizes)) for (let pal = 0; pal < PALETTES[kind].length; pal++) {
        const r = recorder(w, h, kind === 'neon');
        paintShopSign(r.g, w, h, kind, { name, tag: 'WALK-INS WELCOME, PATIENCE REQUIRED', trade: 'bodega', pal }, pal * 101 + w);
        expect(r.bad, `${kind} ${name} ${w}x${h}`).toEqual([]);
        const all = r.words.join('').replace(/\s/g, '');
        // neon is bent from our own tubes, not set in type: every character of the name must have a tube
        if (kind === 'neon') expect([...name.replace(/ /g, '')].filter((c) => !TUBE_CHARS.has(c)), name).toEqual([]);
        else expect(all.length, `${kind} ${name}`).toBeGreaterThanOrEqual(name.replace(/\s/g, '').length);
      }
    });
  }

  it('letters set one by one stand apart at the sheet resolution, the drop shade inside the gap', () => {
    // the narrowest painted, stencil and block boards the game paints: 80 px a metre, 3 m and 6 m of front, 0.96 m high
    const { g } = recorder(1, 1);
    for (const l of Object.keys(FACES) as Lettering[]) {
      if (FACES[l].joined) continue;
      for (const w of [226, 452]) {
        const run = layRun(g, 'CORNED DEKALB HEROES DELI', l, w, 48);
        const gap = Math.min(...run.glyphs.map((c, i) => run.widths[i] - g.measureText(c).width));
        expect(gap, `${l} ${w}`).toBeGreaterThanOrEqual(w > 300 ? 2 : 1);
        expect(gap, `${l} ${w}`).toBeGreaterThan(run.px * SHADE * 1.5);
      }
    }
  });

  it('the kinds have different letters and layouts; the narrow condensed face is not one of them', () => {
    const faces = new Set(SIGN_KINDS.flatMap((k) => LETTERINGS[k]));
    expect(faces.size).toBeGreaterThanOrEqual(10);
    for (const l of faces) expect(FACES[l].family.startsWith('"Anton"'), l).toBe(false);
    expect(SIGN_FONT_FILES.length).toBeLessThanOrEqual(8);
    const layouts = new Set(['A B DELI', 'SILVER GROCERY', 'LEWIS WINE & LIQUOR', 'MANGO PRODUCE', 'CROWN CORNER', 'HANDY SPOT', 'PULASKI DELI', 'MYRTLE MART', 'TOMPKINS FOOD', 'ELLERY EATS']
      .flatMap((n) => SIGN_KINDS.map((k) => layoutOf(k, n, 6))));
    for (const l of ['center', 'side', 'two', 'arch', 'slant', 'under'] as const) expect(layouts.has(l), l).toBe(true);
    for (const p of PHONES) expect(/\d/.test(p), p).toBe(false);
    expect(FIXED['KING II BODEGA QUEENS ORGANIC'].top).toBe('KING II');
    for (const k of Object.values(FAMILY)) expect(k.name in FIXED, k.name).toBe(true);
    const three = [FAMILY.newFresh, FAMILY.afresh, FAMILY.mrIII].map((f) => letteringOf(f.sign, f.pal, f.name));
    expect(new Set(three).size).toBe(3);
  });

  it('the old record shop name is gone from what a player reads', () => {
    const files = import.meta.glob('/src/**/*.{ts,css,html,md}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    for (const [f, text] of Object.entries(files)) expect(/wax[ -]deli|<b>WAX<\/b><b>DELI/i.test(text.replace(/'wax-deli'|"wax-deli"/g, '')), f).toBe(false);
  });
});

describe('the huge word belongs to the trade', () => {
  it('no landmark shop is given the word of another trade: a tyre shop once read DELI', async () => {
    const { BIG_WORD } = await import('@/textures/painters/signKinds');
    const deli = new Set(['bodega', 'deli']);
    expect([...DEKALB_BUILDINGS].flatMap(([, row]) => row.flatMap((b) => b.shops ?? [])).length).toBeGreaterThan(10);
    for (const [, row] of DEKALB_BUILDINGS) for (const b of row) for (const s of b.shops ?? []) if (!deli.has(s.trade)) expect(BIG_WORD[s.trade] ?? '', `${s.name} (${s.trade})`).not.toBe('DELI');
    expect(BIG_WORD.garage).toBe('BRAKES');
  });
});
