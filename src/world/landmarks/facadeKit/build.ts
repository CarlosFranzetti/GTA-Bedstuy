/**
 * FACADEKIT builder: draws resolved facade records (record.ts) with the Kit and the existing sheet materials. REAL PATH ONLY
 * (reached through the landmarks layer). Local frame as kit.ts: x along the frontage, z into the site, the street faces [0, -1].
 *   detail 0 (phone) : box, panes, one cornice band, sign
 *   detail 1 (low)   : + flat heads and sills, awning, door, stoop
 *   detail 2 (medium, high): + window reveals (jambs, proud sills and lintels), brackets, railings, fire escape, AC units, roof items
 * A site row of kind 'facade' names its run in `look.run`; the run's lots are laid left to right along the frontage.
 */
import type * as THREE from 'three';
import type { MaterialKey } from '@/world/types';
import type { BuildCtx } from '../buildPark';
import type { Kit, V3 } from '../kit';
import { colorOf } from '../kit';
import { band, signBoard, steps } from '../parts';
import { resolveFacade, type FacadeRecord, type LotFacts, type ResolvedFacade, type WallMat } from './record';
import { FACADE_RUNS } from './runs';
import { Fac } from '../koscKit';
import { koscMats } from '../koscArt';
import { buildFlank, buildFront, gapGate } from './front';

const OUT: [number, number] = [0, -1];
const HINT: V3 = [0, 0, -1];
const WALL_KEY: Record<WallMat, [MaterialKey, number]> = {
  brick: ['brickRed', 0], paintedBrick: ['brickPainted', 0], brownstone: ['brownstone', 0], limestone: ['limestone', 0], stucco: ['brickPainted', 1], siding: ['brickPainted', 2],
};

function shade(hex: string | null, soot: number): number | undefined {
  if (!hex) return soot > 0.3 ? shadeNum(0xffffff, soot) : undefined;
  return shadeNum(colorOf(hex), soot);
}
function shadeNum(c: number, soot: number): number {
  const f = 1 - soot * 0.35;
  const ch = (s: number): number => Math.max(0, Math.min(254, Math.round(((c >> s) & 255) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** one lot's building with its front on z = 0 from x0 to x0 + r.width. Returns nothing; colliders go to the kit. */
export function buildFacadeLot(k: Kit, r: ResolvedFacade, x0: number, detail: number): void {
  if (r.front) { buildFrontLot(k, r, x0, detail); return; }
  const x1 = x0 + r.width, H = r.height, pitch = r.width / r.bays;
  const m = (key: MaterialKey, v = 0): THREE.Material => k.m(key, v);
  const trim = m('limestone'), dark = m('metalDark'), cornM = m('cornice'), stoopM = m('stoop');
  // records count bays (and runs count lots) from the LEFT as seen from the street; the kit's local x runs the other way
  const bayL = (b: number): number => x0 + (r.bays - 1 - b) * pitch;
  const bayX = (b: number): number => bayL(b) + pitch / 2;
  // ---- massing: one wall box per run of floors of the same material and colour (so a band costs four walls, not a material)
  const wallOf = (f: number): THREE.Material => { const [key, v] = WALL_KEY[r.levels[f].mat]; return m(key, v); };
  const tintOf = (f: number): number | undefined => shade(r.levels[f].colour, r.wear.soot);
  if (r.baseH > 0) k.box(wallOf(0), x0, 0, 0, x1, r.baseH, r.depth, { noTop: true, color: tintOf(0) });
  for (let f = 0; f < r.floors;) {
    let g = f;
    while (g + 1 < r.floors && r.levels[g + 1].mat === r.levels[f].mat && r.levels[g + 1].colour === r.levels[f].colour) g++;
    const top = g === r.floors - 1;
    k.box(wallOf(f), x0, r.levels[f].y0, 0, x1, r.levels[g].y0 + r.levels[g].h + (top ? r.parapet : 0), r.depth, { noTop: true, color: tintOf(f) });
    f = g + 1;
  }
  k.floor(m('tarRoof', 1), [[x0, 0], [x1, 0], [x1, r.depth], [x0, r.depth]], H);
  k.solidRect(x0, 0, x1, r.depth);
  if (k.far) return;

  const quadAt = (mat: THREE.Material, xa: number, xb: number, ya: number, yb: number, proud: number, color?: number): void =>
    k.quad(mat, [xa, ya, -proud], [xb, ya, -proud], [xb, yb, -proud], [xa, yb, -proud], { hint: HINT, color, ru: 1, rv: 1 });

  // ---- shopfront on the street floor
  const sf = r.shopfront;
  const shopTop = sf ? r.levels[0].y0 + Math.min(r.levels[0].h - 0.9, 3.0) : 0;
  if (sf) {
    const frame = colorOf(sf.frame);
    const flat = k.flatM;
    quadAt(flat, x0 + 0.15, x1 - 0.15, 0, shopTop + 0.1, 0.04, frame);
    for (let b = 0; b < r.bays; b++) {
      const a = bayL(b) + 0.25, c = bayL(b) + pitch - 0.25;
      if (sf.gate) quadAt(m('metalDark'), a, c, 0.05, shopTop - 0.1, 0.07);
      else if (b === sf.doorBay) quadAt(m('window', 1), (a + c) / 2 - 0.5, (a + c) / 2 + 0.5, 0.05, 2.25, 0.07);
      else quadAt(m('window', 2), a, c, 0.55, shopTop - 0.15, 0.07);
    }
    signBoard(k, sf.sign, (x0 + x1) / 2, shopTop + 0.55, 0, OUT, Math.min(r.width - 0.6, Math.max(2.4, sf.sign.length * 0.42)), sf.signBg, sf.signFg, detail > 1 ? 0.14 : 0.08);
    if (sf.awning && detail > 0) {
      const aw = k.lib.awning(sf.awning, '');
      k.quad(aw, [x0 + 0.2, shopTop - 0.45, -1.1], [x1 - 0.2, shopTop - 0.45, -1.1], [x1 - 0.2, shopTop + 0.1, -0.05], [x0 + 0.2, shopTop + 0.1, -0.05], { hint: [0, 1, -1], ru: 1, rv: 1 });
      if (detail > 1) quadAt(aw, x0 + 0.2, x1 - 0.2, shopTop - 0.7, shopTop - 0.45, 1.1);
    }
  }

  // ---- door and stoop
  const d = r.door;
  if (d) {
    const cx = bayX(d.bay);
    quadAt(d.colour ? k.flatM : dark, cx - d.w / 2, cx + d.w / 2, r.baseH, r.baseH + d.h, 0.05, d.colour ? colorOf(d.colour) : undefined);
    if (detail > 0) quadAt(trim, cx - d.w / 2 - 0.15, cx + d.w / 2 + 0.15, r.baseH + d.h, r.baseH + d.h + 0.3, 0.07);
    if (r.stoop && detail > 0) {
      const n = r.stoop.steps, rise = r.baseH / n;
      steps(k, stoopM, cx, 0, r.stoop.w, n, rise, 0.3, OUT);
      if (r.stoop.railing && detail > 1) for (const s of [-1, 1]) {
        const rx = cx + s * (r.stoop.w / 2 - 0.05);
        k.bar(dark, [rx, r.baseH + 0.9, 0], [rx, 0.9, -n * 0.3], 0.06);
        k.bar(dark, [rx, 0, -n * 0.3], [rx, 0.95, -n * 0.3], 0.07);
      }
    }
  }

  // ---- windows, floor by floor
  for (let f = 0; f < r.floors; f++) {
    const L = r.levels[f], w = L.win;
    if (f === 0 && sf) continue;
    if (w.type === 'blocked') continue;
    const sillY = L.y0 + Math.max(0.5, (L.h - w.h) * 0.42);
    for (let b = 0; b < r.bays; b++) {
      if (w.skip.includes(b)) continue;
      if (f === 0 && d && d.bay === b) continue;
      const cx = bayX(b), a = cx - w.w / 2, c = cx + w.w / 2, top = sillY + w.h;
      const bayOut = w.type === 'bay' && detail > 0 ? 0.55 : 0;
      if (bayOut) k.box(wallOf(f), a - 0.25, L.y0, -bayOut, c + 0.25, L.y0 + L.h, 0, { color: tintOf(f) });
      quadAt(m('window', (b * 7 + f * 3) % 4), a, c, sillY, top, bayOut + (detail > 1 ? 0.02 : 0.05));
      if (w.type === 'arched' || w.type === 'segmental') {
        // the head: a fan of the pane material over the flat pane (arched = half round, segmental = a shallow curve)
        const rise = w.type === 'arched' ? w.w / 2 : w.w * 0.16, n = detail > 1 ? 6 : 3;
        for (let i = 0; i < n; i++) {
          const t0 = Math.PI * (i / n), t1 = Math.PI * ((i + 1) / n), p = bayOut + 0.05;
          k.tri(m('window', 0), [cx, top, -p], [cx - Math.cos(t1) * w.w / 2, top + Math.sin(t1) * rise, -p], [cx - Math.cos(t0) * w.w / 2, top + Math.sin(t0) * rise, -p], { hint: HINT });
        }
      }
      if (detail === 0) continue;
      const headY = top + (w.type === 'arched' ? w.w / 2 : w.type === 'segmental' ? w.w * 0.16 : 0);
      if (detail === 1) {
        if (w.lintel !== 'none') quadAt(w.lintel === 'hood' ? cornM : trim, a - 0.12, c + 0.12, headY, headY + 0.26, bayOut + 0.08);
        if (w.sill) quadAt(trim, a - 0.12, c + 0.12, sillY - 0.15, sillY, bayOut + 0.08);
        continue;
      }
      // detail 2: real depth. The pane sits 2 cm proud; jambs, lintel and sill are boxes 9 to 22 cm proud, so the window reads as set in.
      const z = -bayOut;
      const jm = wallOf(f), jc = tintOf(f);
      k.box(jm, a - 0.1, sillY, z - 0.09, a, headY, z, { color: jc, noTop: true });
      k.box(jm, c, sillY, z - 0.09, c + 0.1, headY, z, { color: jc, noTop: true });
      if (w.sill) k.box(trim, a - 0.16, sillY - 0.14, z - 0.18, c + 0.16, sillY, z);
      if (w.lintel === 'stone') k.box(trim, a - 0.16, headY, z - 0.12, c + 0.16, headY + 0.28, z);
      else if (w.lintel === 'brick') k.box(jm, a - 0.12, headY, z - 0.1, c + 0.12, headY + 0.24, z, { color: jc });
      else if (w.lintel === 'hood') {
        k.box(cornM, a - 0.22, headY + 0.05, z - 0.22, c + 0.22, headY + 0.3, z);
        for (const bx of [a - 0.16, c + 0.04]) k.box(cornM, bx, headY - 0.3, z - 0.14, bx + 0.12, headY + 0.05, z, { noTop: true });
      }
      // a meeting rail across the sash
      k.bar(dark, [a, sillY + w.h * 0.5, z - 0.04], [c, sillY + w.h * 0.5, z - 0.04], 0.04);
    }
  }

  // ---- AC units (medium and high)
  if (detail > 1) for (const [f, b] of r.ac) {
    const L = r.levels[f], cx = bayX(b), sillY = L.y0 + Math.max(0.5, (L.h - L.win.h) * 0.42);
    k.box(k.flatM, cx - 0.3, sillY, -0.42, cx + 0.3, sillY + 0.4, -0.02, { color: 0xb9b6ae, bottom: true });
  }

  // ---- cornice and parapet
  const cn = r.cornice;
  if (cn.type !== 'none') {
    const cy = H - cn.h + Math.min(r.parapet, 0.3);
    const cc = cn.colour ? colorOf(cn.colour) : undefined;
    if (cc !== undefined) k.box(k.flatM, x0, cy, -cn.proud, x1, cy + cn.h, 0, { color: cc, bottom: true });
    else band(k, cornM, x0, 0, x1, 0, cy, cn.h, cn.proud, OUT);
    if (detail > 1 && cn.type === 'bracketed') for (let bx = x0 + 0.3; bx < x1 - 0.3; bx += 0.85) k.box(cc !== undefined ? k.flatM : cornM, bx, cy - 0.55, -cn.proud * 0.6, bx + 0.2, cy, 0, { color: cc, noTop: true, bottom: true });
    if (detail > 1 && cn.type === 'corbel') for (let i = 0; i < 3; i++) band(k, wallOf(r.floors - 1), x0, 0, x1, 0, cy - 0.18 * (i + 1), 0.18, 0.05 * (3 - i), OUT);
  }

  // ---- fire escape (medium and high): a balcony per floor with a rail, ladders between
  const fe = r.fireEscape;
  if (fe && detail > 1) {
    const fa = bayL(fe.toBay) + 0.15, fb = bayL(fe.fromBay) + pitch - 0.15;
    for (let f = fe.fromFloor; f < r.floors; f++) {
      const y = r.levels[f].y0 + 0.25;
      k.box(dark, fa, y - 0.06, -1.0, fb, y, 0, { bottom: true });
      k.bar(dark, [fa, y + 0.95, -1.0], [fb, y + 0.95, -1.0], 0.05);
      k.bar(dark, [fa, y + 0.5, -1.0], [fb, y + 0.5, -1.0], 0.04);
      for (const px of [fa, fb]) { k.bar(dark, [px, y, -1.0], [px, y + 0.95, -1.0], 0.05); k.bar(dark, [px, y + 0.95, -1.0], [px, y + 0.95, 0], 0.04); }
      if (f + 1 < r.floors) { const lx = f % 2 ? fa + 0.5 : fb - 0.5; k.bar(dark, [lx, y, -0.8], [lx + (f % 2 ? 0.7 : -0.7), r.levels[f + 1].y0 + 0.25, -0.3], 0.07); }
    }
    const yl = r.levels[fe.fromFloor].y0 + 0.25;
    k.bar(dark, [fa + 0.4, yl, -0.95], [fa + 0.4, yl - 1.6, -0.95], 0.06);
  }

  // ---- wear: tags along the base, as flat dull blocks of colour (original shapes, no lettering)
  if (r.wear.graffiti > 0 && detail > 0 && !sf) {
    const n = Math.round(r.wear.graffiti * r.width / 1.6);
    const cols = [0x4f5d6b, 0x7a3f4a, 0x3d5a4a, 0x8a8170];
    for (let i = 0; i < n; i++) { const gx = x0 + 0.4 + ((i * 2.618) % 1) * (r.width - 1.6); quadAt(k.flatM, gx, gx + 0.9 + (i % 3) * 0.3, 0.35 + (i % 2) * 0.25, 1.1 + (i % 3) * 0.2, 0.03, cols[i % cols.length]); }
  }

  // ---- roof items
  if (detail > 0) r.roof.forEach((it, i) => {
    const rx = x0 + r.width * (0.25 + 0.5 * ((i * 0.618) % 1)), rz = r.depth * (0.35 + 0.4 * ((i * 0.382) % 1));
    if (it === 'tank') { k.cyl(m('treeTrunk'), rx, rz, 1.3, H + 1.6, H + 4.4, 8); k.cone(dark, rx, rz, 1.45, H + 4.4, H + 5.2, 8); for (const s of [-0.9, 0.9]) k.bar(dark, [rx + s, H, rz + s], [rx + s, H + 1.6, rz + s], 0.12); }
    else if (it === 'bulkhead') k.box(wallOf(r.floors - 1), rx - 1.2, H, rz - 1.6, rx + 1.2, H + 2.4, rz + 1.6, { top: m('tarRoof', 1) });
    else if (it === 'chimney') k.box(m('brickRed'), rx - 0.35, H, rz - 0.35, rx + 0.35, H + 1.5, rz + 0.35);
    else if (it === 'dish' && detail > 1) { k.bar(dark, [rx, H, rz], [rx, H + 0.9, rz], 0.05); k.cone(k.flatM, rx, rz - 0.1, 0.4, H + 0.7, H + 1.1, 8, { color: 0xb5b5b0 }); }
    else if (it === 'vent' && detail > 1) k.cyl(dark, rx, rz, 0.22, H, H + 0.8, 6);
  });

  // ---- side walls that show: windows on an exposed flank
  for (const [side, kind] of [['left', r.side.left], ['right', r.side.right]] as const) {
    if (kind !== 'windows') continue;
    const sx = side === 'right' ? x0 - 0.05 : x1 + 0.05, nx = side === 'right' ? -1 : 1;
    for (let f = 0; f < r.floors; f++) {
      const L = r.levels[f], y = L.y0 + Math.max(0.5, (L.h - L.win.h) * 0.42);
      for (let z = 2.2; z + 1 < r.depth - 1; z += 3.4) k.quad(m('window', (f + Math.round(z)) % 4), [sx, y, z], [sx, y, z + L.win.w], [sx, y + L.win.h, z + L.win.w], [sx, y + L.win.h, z], { hint: [nx, 0, 0], ru: 1, rv: 1 });
    }
  }
}

/** THROOP1: a building whose front is written in metres (front.ts). Viewer coordinates: a = 0 is the viewer's left, i.e. local x1. */
function buildFrontLot(k: Kit, r: ResolvedFacade, x0: number, detail: number): void {
  const x1 = x0 + r.width, H = r.height + r.parapet, s = r.front!, [key, v] = WALL_KEY[r.levels[0].mat], wall = r.levels[0].mat === 'stucco' ? koscMats(k.lib).stucco : k.m(key, v), // smooth render for 'stucco' fronts
     tint = shade(r.levels[0].colour, r.wear.soot);
  k.wall(wall, x0, 0, x0, r.depth, 0, H, [-1, 0], { color: tint });
  k.wall(wall, x1, 0, x1, r.depth, 0, H, [1, 0], { color: tint });
  k.wall(wall, x0, r.depth, x1, r.depth, 0, H, [0, 1], { color: tint });
  if (k.far || detail < 2) k.wall(wall, x0, 0, x1, 0, 0, H, [0, -1], { color: tint });
  else k.wall(wall, x0, 0.22, x1, 0.22, r.height, H, [0, 1], { color: tint }); // the back of the parapet
  k.floor(m2(k), [[x0, 0], [x1, 0], [x1, r.depth], [x0, r.depth]], r.height);
  k.solidRect(x0, 0, x1, r.depth);
  buildFront(new Fac(k, x1, 0, -1, 0, 0, -1), s, { width: r.width, height: H, detail, wall, wallColour: tint });
  const stone = s.stone ?? '#cdc4b0';
  if (s.flank?.left) buildFlank(new Fac(k, x1, r.depth, 0, -1, 1, 0), s.flank.left, { width: r.depth, height: H, detail, stone, wall, wallColour: tint });
  if (s.flank?.right) buildFlank(new Fac(k, x0, 0, 0, 1, -1, 0), s.flank.right, { width: r.depth, height: H, detail, stone, wall, wallColour: tint });
  if (!k.far && detail > 0) for (let i = 0; i < r.roof.length; i++) { const x = x0 + r.width * (0.2 + 0.6 * ((i * 0.618) % 1)), z = r.depth * (0.4 + 0.3 * ((i * 0.382) % 1)); if (r.roof[i] === 'vent') k.cyl(k.m('metalDark'), x, z, 0.2, r.height, H + 0.7, 6); else k.box(r.roof[i] === 'chimney' ? k.m('brickRed') : wall, x - 0.5, r.height, z - 0.5, x + 0.5, H + 1.3, z + 0.5, { color: r.roof[i] === 'chimney' ? undefined : tint }); }
}
const m2 = (k: Kit): THREE.Material => k.m('tarRoof', 1);

export interface FacadeRunEntry { rec: FacadeRecord; lot: LotFacts }

/** resolved lots of a run (in the run's order: left to right as seen from the street), scaled so their widths fill `siteW` exactly */
export function resolveRun(entries: readonly FacadeRunEntry[], siteW: number): ResolvedFacade[] {
  const rs = entries.map((e) => resolveFacade(e.rec, e.lot));
  const total = rs.reduce((s, r) => s + r.width + (r.gap?.w ?? 0), 0);
  if (Math.abs(total - siteW) > Math.max(1.5, siteW * 0.08)) throw new Error(`facade run: the lots are ${total.toFixed(1)} m wide, the site is ${siteW.toFixed(1)} m`);
  const f = siteW / total;
  return Math.abs(f - 1) < 1e-3 ? rs : rs.map((r) => ({ ...r, width: r.width * f, gap: r.gap ? { ...r.gap, w: r.gap.w * f } : null }));
}

/** the builder of a 'facade' site (layer.ts): `look.run` names the run in runs.ts */
export function* buildFacadeRun(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c;
  const entries = FACADE_RUNS[String(row.look.run ?? row.id)];
  if (!entries) return;
  const rs = resolveRun(entries, row.site.w);
  let x = 0;
  for (const r of rs.slice().reverse()) { // the run lists lots left to right as seen from the street: local x runs right to left
    const g = r.gap, bx = x + (g?.side === 'right' ? g.w : 0); // the viewer's right is the lower local x
    buildFacadeLot(k, { ...r, depth: Math.min(r.depth, row.site.d - 0.3) }, bx, detail);
    if (g) { const gx = g.side === 'right' ? x : x + r.width; gapGate(new Fac(k, gx + g.w, 0, -1, 0, 0, -1), 0, g.w, g.gate, detail); }
    x += r.width + (g?.w ?? 0);
    yield;
  }
}
