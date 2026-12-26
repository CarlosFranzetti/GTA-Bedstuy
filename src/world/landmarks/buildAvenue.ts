/**
 * REALBLOCKS2 builder: a run of shopfronts on a commercial avenue, laid out from the REAL lot widths and floor counts of the face
 * (NYC Open Data: MapPLUTO frontage, floors, class). `look.run` is "width:floors:shop;width:floors:shop;..." (metres, storeys,
 * 1 when the lot is a store), `look.shops` the invented shop names on the awnings ("A|B|C"), `look.awn` the awning colours.
 * Each building is its own box with a cornice and its own storefront (glass, door, awning, or a rolled-down gate), tenement
 * windows above; one building carries a sidewalk shed; a bus shelter, tree pits and a lamp stand on the pavement. Draw calls are
 * kept low by cycling three awnings and a single window variant. Local frame as kit.ts: x along the frontage, z into the site, the
 * street faces [0, -1].
 */
import type { BuildCtx } from './buildPark';
import { colorOf } from './kit';
import { band, bench, lampPost, signBoard, tree, windowBand } from './parts';

interface Seg { w: number; floors: number; shop: boolean }
/** SIGNS2: the boards along a run take turns (unlit kinds only: these boards have no lamp) */
const RUN_KINDS = ['painted', 'blade', 'banner', 'gold', 'letters'] as const;

function parseRun(s: string): Seg[] {
  return s.split(';').map((p) => {
    const [w, f, sh] = p.split(':').map(Number);
    return { w: Math.max(3, w || 6), floors: Math.max(1, Math.min(7, Math.round(f || 3))), shop: sh === 1 };
  });
}

export function* buildShopRun(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const W = row.site.w, D = row.site.d;
  const look = row.look;
  const segs = parseRun(String(look.run ?? '6:3:1;6:3:1;6:3:1'));
  const total = segs.reduce((a, s) => a + s.w, 0);
  const scale = W / total;
  const names = String(look.shops ?? 'Corner Market|Fresh Fade Barbers|Moonrise Laundromat').split('|');
  const awnCols = String(look.awn ?? '#2f6b4f|#a63d2f|#2c4a7a').split('|');
  const brick = k.m('brickRed', 0), painted = k.m('brickPainted', 0), cornice = k.m('cornice'), roof = k.m('tarRoof', 1);
  const glass = k.m('storefrontGlass'), gate = k.m('rollGate'), dark = k.m('metalDark');
  // REALBLOCKS3: `look.tints` "#hex|#hex|..." gives every building of the run its own wall colour (the real rows are not one colour)
  const tints = typeof look.tints === 'string' ? look.tints.split('|').map(colorOf) : [];
  const GH = 4.2, FH = 3.2;
  yield;
  const shedAt = Number(look.shed ?? 2);
  let x = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const x0 = x, x1 = x + s.w * scale;
    x = x1;
    const bw = x1 - x0;
    const H = s.floors <= 1 ? 4.6 : GH + (s.floors - 1) * FH + 0.6;
    const depth = Math.min(D - 0.5, s.floors <= 1 ? 22 : 15);
    const wallM = s.floors <= 1 || i % 3 === 1 ? painted : brick;
    k.box(wallM, x0, 0, 0, x1, H, depth, { top: roof, color: tints.length ? tints[(i * 5 + 1) % tints.length] : undefined });
    k.solidRect(x0, 0, x1, depth);
    band(k, cornice, x0, 0, x1, 0, H - 0.7, 0.7, s.floors <= 1 ? 0.25 : 0.5, [0, -1]);
    if (s.floors > 1) band(k, cornice, x0, 0, x1, 0, GH - 0.15, 0.3, 0.2, [0, -1]);
    // upper windows: tenement rhythm, one pane per 2.2 m of frontage
    if (s.floors > 1) windowBand(k, { x0, z0: 0, dx: 1, dz: 0, len: bw, out: [0, -1], y0: GH + 0.7, floors: s.floors - 1, floorH: FH, w: 1.1, h: 1.9, pitch: Math.max(1.9, bw / Math.max(2, Math.round(bw / 2.3))), margin: 0.5, trim: null, detail, variant: () => 0 });
    // storefront
    const closed = !s.shop || (i % 4 === 3);
    const sx0 = x0 + 0.35, sx1 = x1 - 0.35;
    if (closed && s.shop) {
      k.quad(gate, [sx0, 0, -0.06], [sx1, 0, -0.06], [sx1, 3.1, -0.06], [sx0, 3.1, -0.06], { hint: [0, 0, -1], ru: (sx1 - sx0) / 2, rv: 1.3 });
    } else if (s.shop) {
      // glazed shopfront: a low dark kick plate, a big window and a GLAZED door (glass in a thin metal frame), not a solid slab
      k.quad(glass, [sx0, 0.55, -0.06], [sx1, 0.55, -0.06], [sx1, 2.7, -0.06], [sx0, 2.7, -0.06], { hint: [0, 0, -1], ru: (sx1 - sx0) / 3, rv: 1 });
      k.quad(dark, [sx0, 0, -0.07], [sx1, 0, -0.07], [sx1, 0.55, -0.07], [sx0, 0.55, -0.07], { hint: [0, 0, -1] });
      const dx = i % 2 ? sx1 - 1.7 : sx0 + 0.25, dw = 1.3, dh = 2.5, fr = 0.07;
      k.quad(glass, [dx, 0, -0.1], [dx + dw, 0, -0.1], [dx + dw, dh, -0.1], [dx, dh, -0.1], { hint: [0, 0, -1], ru: 0.5, rv: 1 });
      for (const [a0, a1, b0, b1] of [[dx, dx + fr, 0, dh], [dx + dw - fr, dx + dw, 0, dh], [dx, dx + dw, dh - fr, dh], [dx, dx + dw, 1.0, 1.0 + fr], [dx + dw / 2 - fr / 2, dx + dw / 2 + fr / 2, 0, dh]])
        k.quad(dark, [a0, b0, -0.11], [a1, b0, -0.11], [a1, b1, -0.11], [a0, b1, -0.11], { hint: [0, 0, -1] });
    } else {
      // a plain residential ground floor: a framed glazed door and a window beside it
      const dx = x0 + bw * 0.2, dw = 1.2, dh = 2.4, fr = 0.08;
      k.quad(glass, [dx, 0, -0.06], [dx + dw, 0, -0.06], [dx + dw, dh, -0.06], [dx, dh, -0.06], { hint: [0, 0, -1], ru: 0.5, rv: 1 });
      for (const [a0, a1, b0, b1] of [[dx, dx + fr, 0, dh], [dx + dw - fr, dx + dw, 0, dh], [dx, dx + dw, dh - fr, dh]])
        k.quad(dark, [a0, b0, -0.07], [a1, b0, -0.07], [a1, b1, -0.07], [a0, b1, -0.07], { hint: [0, 0, -1] });
    }
    // shop name: a fascia board over the awning-less top of the shopfront, big simple lettering (legible at street distance)
    if (s.shop && !closed && !k.far) {
      const nm = names[i % names.length].toUpperCase();
      const w = Math.max(2.6, Math.min(4.4, bw - 0.8));
      signBoard(k, nm, (x0 + x1) / 2, 3.1, -0.06, [0, -1], w, awnCols[i % awnCols.length], '#fff6dc', 0.1, RUN_KINDS[i % RUN_KINDS.length]);
    }
    // awning over a shop: a short plain fabric canopy under the fascia board (the name is on the board, not on the fabric)
    if (s.shop && !closed && detail >= 0 && !k.far) {
      const mat = k.lib.awning(awnCols[i % Math.min(2, awnCols.length)], '');
      const ax0 = sx0 + 0.1, ax1 = sx1 - 0.1;
      k.quad(mat, [ax0, 3.05, -0.1], [ax1, 3.05, -0.1], [ax1, 2.65, -1.25], [ax0, 2.65, -1.25], { hint: [0, 0.6, -0.8], ru: 1, rv: 1 });
    }
    if (i % 3 === 2) yield;
  }
  yield;
  // a sidewalk shed (scaffold) over one stretch of pavement, as on many real blocks
  if (detail > 0 && !k.far && segs.length > 3) {
    let sx = 0;
    for (let i = 0; i < Math.min(shedAt, segs.length - 1); i++) sx += segs[i].w * scale;
    const sw = Math.min(14, segs[shedAt].w * scale + segs[Math.min(segs.length - 1, shedAt + 1)].w * scale);
    const sm = k.m('scaffold');
    // REALBLOCKS3: the deck was a one-sided scaffold quad that showed as a black blob from the street: a thin closed slab of dark metal with a lighter underside rail instead
    void sm; k.box(dark, sx, 3.62, -3.6, sx + sw, 3.78, 0, { bottom: true });
    for (let px = 0; px <= sw + 0.01; px += sw / Math.max(2, Math.round(sw / 3))) k.bar(dark, [sx + px, 0.05, -3.6], [sx + px, 3.7, -3.6], 0.07);
  }
  // street furniture: a bus shelter near one end, tree pits between, a lamp
  if (!k.far) {
    const bx = Math.max(3, W - 7);
    if (detail > 0) {
      k.quad(dark, [bx - 2, 2.5, -3.7], [bx + 2, 2.5, -3.7], [bx + 2, 2.5, -2.2], [bx - 2, 2.5, -2.2], { hint: [0, 1, 0] });
      for (const dx of [-2, 2]) k.bar(dark, [bx + dx, 0.05, -3.5], [bx + dx, 2.5, -3.5], 0.07);
      bench(k, bx, -3.1, [0, 1], 1.6);
    }
    if (detail > 0) for (let tx = 6; tx < W - 9; tx += 15) tree(k, tx, -3.4, rng, 0.55, false);
    lampPost(k, 1.2, -3.8, 5);
    // REALBLOCKS3 street feel: a hydrant every ~35 m at the kerb, a parking-rule pole between them and a bus-stop pole at the shelter
    if (detail > 0) {
      for (let hx = 9; hx < W - 4; hx += 35) { k.cyl(k.flatM, hx, -4.0, 0.17, 0, 0.75, 6, { color: 0xb3262a }); k.cyl(k.flatM, hx, -4.0, 0.13, 0.75, 0.95, 6, { color: 0xb3262a }); }
      const px = Math.min(W - 3, 17);
      k.bar(dark, [px, 0.05, -4.1], [px, 2.9, -4.1], 0.05);
      signBoard(k, 'NO PARKING', px, 2.3, -4.1, [0, -1], 0.8, '#1d5a3a', '#ffffff', 0.04);
      signBoard(k, 'BUS STOP', bx + 3.2, 2.3, -3.6, [0, -1], 0.8, '#1f4f8f', '#ffffff', 0.04);
      k.bar(dark, [bx + 3.2, 0.05, -3.6], [bx + 3.2, 2.9, -3.6], 0.05);
    }
  }
  yield;
}
