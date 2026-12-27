/**
 * FACADEKIT builder: draws resolved facade records (record.ts) with the Kit and the existing sheet materials. REAL PATH ONLY
 * (reached through the landmarks layer). Local frame as kit.ts: x along the frontage, z into the site, the street faces [0, -1].
 *   detail 0 (phone) : box, panes, one cornice band, sign
 *   detail 1 (low)   : + flat heads and sills, awning, door, stoop
 *   detail 2 (medium, high): + window reveals (jambs, proud sills and lintels), brackets, railings, fire escape, AC units, roof items
 * A site row of kind 'facade' names its run in `look.run`; the run's lots are laid left to right along the frontage.
 */
import { satelliteDish } from './yard';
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
import { buildFlank, buildFront, gapGate, paneSeed, photoMat, type FrontSpec } from './front';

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
      k.quad(m('window', (b * 7 + f * 3) % 4), [a, sillY, -(bayOut + (detail > 1 ? 0.02 : 0.05))], [c, sillY, -(bayOut + (detail > 1 ? 0.02 : 0.05))], [c, top, -(bayOut + (detail > 1 ? 0.02 : 0.05))], [a, top, -(bayOut + (detail > 1 ? 0.02 : 0.05))], { hint: HINT, ru: 1, rv: 1, seed: paneSeed(new Fac(k, 0, 0, 1, 0, 0, -1), { a: cx, y: sillY }) });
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
    else if (it === 'dish' && detail > 1) { k.bar(dark, [rx, H, rz], [rx, H + 0.9, rz], 0.05); satelliteDish(k, k.flatM, [rx, H + 0.95, rz - 0.08], [0, -1], 0.4, false); }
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
  const x1 = x0 + r.width, H = r.height + r.parapet, s = r.front!, [key, v] = WALL_KEY[r.levels[0].mat], wall = s.photo ? photoMat(k, s.photo) : r.levels[0].mat === 'stucco' ? koscMats(k.lib).stucco : k.m(key, v), // smooth render for 'stucco' fronts
     tint = s.photo ? (s.photoTint ? Number.parseInt(s.photoTint.slice(1), 16) : undefined) : shade(r.levels[0].colour, r.wear.soot);
  // the viewer's right is x0: a flank with a full front (`flank.right.front`) replaces the plain wall there, `cut` takes the corner off
  const y0 = s.from ?? 0, cut = s.cut?.size ?? 0, fr = s.flank?.right?.front, fl = s.flank?.left?.front;
  if (!fr) k.wall(wall, x0, cut, x0, r.depth, y0, H, [-1, 0], { color: tint });
  if (!fl) k.wall(wall, x1, 0, x1, r.depth, y0, H, [1, 0], { color: tint });
  k.wall(wall, x0, r.depth, x1, r.depth, y0, H, [0, 1], { color: tint });
  if (k.far || detail < 2) k.wall(wall, x0 + cut, 0, x1, 0, y0, H, [0, -1], { color: tint });
  else k.wall(wall, x0 + cut, 0.22, x1, 0.22, r.height, H, [0, 1], { color: tint }); // the back of the parapet
  if (k.far) { if (fr) k.wall(wall, x0, cut, x0, r.depth, y0, H, [-1, 0], { color: tint }); if (fl) k.wall(wall, x1, 0, x1, r.depth, y0, H, [1, 0], { color: tint }); }
  const plan: [number, number][] = cut ? [[x0 + cut, 0], [x1, 0], [x1, r.depth], [x0, r.depth], [x0, cut]] : [[x0, 0], [x1, 0], [x1, r.depth], [x0, r.depth]];
  const paint = s.plain && !k.far ? koscMats(k.lib).stucco : null;
  k.floor(paint ?? m2(k), plan, r.height, paint ? { color: 0x2c2b29 } : undefined);
  k.solidPoly(plan);
  buildFront(new Fac(k, x1, 0, -1, 0, 0, -1), s, { width: r.width - cut, height: H, detail, wall, wallColour: tint });
  const stone = s.stone ?? '#cdc4b0';
  const side = (spec: NonNullable<NonNullable<FrontSpec['flank']>['left']>, f: Fac, w: number): void => {
    if (spec.front) { if (!k.far) { if (detail < 2) f.wall(wall, 0, w, 0, H, [], tint); buildFront(f, { ...spec.front, plain: s.plain }, { width: w, height: H, detail, wall, wallColour: tint }); } return; }
    buildFlank(f, spec, { from: s.from, width: w, height: H, detail, stone, wall, wallColour: tint });
  };
  if (s.flank?.left) side(s.flank.left, new Fac(k, x1, r.depth, 0, -1, 1, 0), r.depth);
  if (s.flank?.right) side(s.flank.right, new Fac(k, x0, cut, 0, 1, -1, 0), r.depth - cut);
  if (s.flank?.back) side(s.flank.back, new Fac(k, x0, r.depth, 1, 0, 0, 1), r.width);
  if (cut && s.cut) cutCorner(k, x0, cut, H, detail, wall, tint, s);
  if (!k.far && detail > 0) for (let i = 0; i < r.roof.length; i++) { const x = x0 + r.width * (0.2 + 0.6 * ((i * 0.618) % 1)), z = r.depth * (0.4 + 0.3 * ((i * 0.382) % 1)); if (r.roof[i] === 'vent') k.cyl(paint ?? k.m('metalDark'), x, z, 0.2, r.height, H + 0.7, 6, paint ? { color: 0x3a3b3d } : undefined); else k.box(r.roof[i] === 'chimney' ? k.m('brickRed') : wall, x - 0.5, r.height, z - 0.5, x + 0.5, H + 1.3, z + 0.5, { color: r.roof[i] === 'chimney' ? undefined : tint }); }
}
const m2 = (k: Kit): THREE.Material => k.m('tarRoof', 1);

/** the face across a cut corner: the wall, the corner door, a window a floor, and the cornice carried round */
function cutCorner(k: Kit, x0: number, cut: number, H: number, detail: number, wall: THREE.Material, tint: number | undefined, s: FrontSpec): void {
  const L = Math.hypot(cut, cut), q = Math.SQRT1_2, f = new Fac(k, x0 + cut, 0, -q, q, -q, -q); // from the front's end to the flank's start
  f.wall(wall, 0, L, 0, H, [], tint);
  if (k.far) return;
  const spec: FrontSpec = {
    stone: s.stone, frame: s.frame, plain: s.plain, cornice: s.cornice && { ...s.cornice, big: undefined, garland: false },
    openings: [{ a: L / 2, y: 0.02, w: Math.min(1.3, L - 0.5), h: 2.6, fill: 'door', colour: s.cut!.door ?? '#141416' }, ...(s.cut!.windows ?? []).map((y) => ({ a: L / 2, y, w: L - 0.9, h: 1.8, head: 'flat' as const }))],
    strips: s.strips?.filter((p) => p.a0 === undefined && p.a1 === undefined),
  };
  buildFront(f.shift(0.012), spec, { width: L, height: H, detail: Math.min(detail, 1), wall, wallColour: tint });
}

export interface FacadeRunEntry { rec: FacadeRecord; lot: LotFacts; /** metres the front stands behind the building line (a front yard) */ setback?: number; yard?: Yard }

/** resolved lots of a run (in the run's order: left to right as seen from the street), scaled so their widths fill `siteW` exactly */
export function resolveRun(entries: readonly FacadeRunEntry[], siteW: number): ResolvedFacade[] {
  const rs = entries.map((e) => resolveFacade(e.rec, e.lot));
  const total = rs.reduce((s, r) => s + r.width + (r.gap?.w ?? 0), 0);
  if (Math.abs(total - siteW) > Math.max(1.5, siteW * 0.08)) throw new Error(`facade run: the lots are ${total.toFixed(1)} m wide, the site is ${siteW.toFixed(1)} m`);
  const f = siteW / total;
  return Math.abs(f - 1) < 1e-3 ? rs : rs.map((r) => ({ ...r, width: r.width * f, gap: r.gap ? { ...r.gap, w: r.gap.w * f } : null }));
}

/**
 * The same kit seen through a turned and moved frame: the child's (x, z) is (ox + ux x - uz z, oz + uz x + ux z) of the parent.
 * A pure rotation, so winding holds. Used for a front set back behind the building line.
 */
export function turned(k: Kit, ox: number, oz: number, ux = 1, uz = 0): Kit {
  const p = (v: V3): V3 => [ox + ux * v[0] - uz * v[2], v[1], oz + uz * v[0] + ux * v[2]];
  const p2 = (x: number, z: number): [number, number] => [ox + ux * x - uz * z, oz + uz * x + ux * z];
  const c = Object.create(k) as Kit;
  c.tri = (mat, a, b, d, o) => k.tri(mat, p(a), p(b), p(d), o?.hint ? { ...o, hint: [ux * o.hint[0] - uz * o.hint[2], o.hint[1], uz * o.hint[0] + ux * o.hint[2]] } : o);
  c.solidPoly = (pts) => k.solidPoly(pts.map((q) => p2(q[0], q[1])));
  c.solidSeg = (a, b, d, e) => k.solidSeg(...p2(a, b), ...p2(d, e));
  c.solidCircle = (x, z, r) => k.solidCircle(...p2(x, z), r);
  c.solidRect = (a, b, d, e) => c.solidPoly([[a, b], [d, b], [d, e], [a, e]]);
  c.toWorld = (x, z) => k.toWorld(...p2(x, z));
  return c;
}

export interface Yard {
  paving?: string;
  /** the fence at the pavement line: iron pickets (with sunburst panels), pale slats, or none; `gap` = an open gate, metres from the viewer's left */
  fence: { kind: 'iron' | 'sun' | 'slats' | 'boards' | 'hslats' | 'none'; h: number; colour?: string };
  /** DEKALB3: the fence turns back along this end of the lot (the viewer's) */ side?: 'left';
  /** a wide bare tree in the yard: `a` metres from the viewer's left, `off` behind the fence line, `h` tall */ tree?: { a: number; off: number; h: number };
  /** a looping red tag on the fence, this far from the viewer's left */ tag?: number;
}

/** the paved yard between the building line and a set-back front, and its fence along the pavement */
function frontYard(k: Kit, y: Yard, x0: number, w: number, depth: number, detail: number): void {
  if (k.far) return;
  const mat = koscMats(k.lib).stucco;
  k.floor(mat, [[x0, 0], [x0 + w, 0], [x0 + w, depth], [x0, depth]], 0.02, { color: colorOf(y.paving ?? '#77746d') });
  const { kind, h } = y.fence;
  if (kind === 'none') return;
  const z = 0.12, col = { color: colorOf(y.fence.colour ?? (kind === 'slats' ? '#cfc8b8' : '#141516')) }, x1 = x0 + w;
  k.solidSeg(x0, z, x1, z);
  if (detail === 0) return;
  const bar = (a: V3, b: V3, t: number): void => k.bar(mat, a, b, t, col);
  if (y.tree && detail > 0) bareTree(k, mat, x1 - y.tree.a, z + y.tree.off, y.tree.h, detail);
  if (kind === 'hslats') { // DEKALB3: level white boards with the light between them
    const runs: Array<[V3, V3]> = [[[x0, 0, z], [x1, 0, z]]];
    if (y.side === 'left') { runs.push([[x1, 0, z], [x1, 0, depth]]); k.solidSeg(x1, z, x1, depth); }
    for (const [p, q] of runs) {
      const len = Math.hypot(q[0] - p[0], q[2] - p[2]), at = (t: number, yy: number): V3 => [p[0] + ((q[0] - p[0]) * t) / len, yy, p[2] + ((q[2] - p[2]) * t) / len];
      const n = detail > 1 ? 11 : 6, pitch = (h - 0.1) / n;
      for (let i = 0; i < n; i++) k.bar(mat, at(0, 0.1 + i * pitch + pitch * 0.36), at(len, 0.1 + i * pitch + pitch * 0.36), pitch * 0.7, col);
      for (let t = 0; t <= len + 0.01; t += len / Math.ceil(len / 2)) k.bar(mat, at(t, 0), at(t, h + 0.04), 0.09, { color: 0xb9b7ae });
    }
    if (y.tag !== undefined && detail > 1) {
      const red = { color: 0x9c2a2a }, cx = x1 - y.tag;
      const pts: Array<[number, number]> = [[-0.75, 0.7], [-0.45, 1.45], [-0.2, 0.8], [0.1, 1.3], [0.3, 0.65], [0.65, 1.2], [0.8, 0.9], [0.2, 0.55], [-0.6, 0.5]];
      for (let j = 1; j < pts.length; j++) k.bar(mat, [cx + pts[j - 1][0], pts[j - 1][1], z - 0.085], [cx + pts[j][0], pts[j][1], z - 0.085], 0.045, red);
    }
    return;
  }
  if (kind === 'boards') { // DEKALB2: a closed white board fence, posts and joints
    k.box(mat, x0, 0.08, z - 0.04, x1, h, z + 0.04, col);
    if (detail > 1) for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.2) k.bar(mat, [x, 0.08, z - 0.045], [x, h, z - 0.045], 0.012, { color: 0x9d9b93 });
    for (let x = x0 + 0.05; x < x1; x += 1.95) k.box(mat, x, 0, z - 0.07, x + 0.1, h + 0.08, z + 0.02, col);
    return;
  }
  if (kind === 'slats') { for (let x = x0 + 0.1; x < x1 - 0.1; x += detail > 1 ? 0.22 : 0.6) k.box(mat, x, 0.1, z - 0.03, x + 0.14, h, z + 0.03, col); return; }
  bar([x0, h, z], [x1, h, z], 0.05); bar([x0, 0.2, z], [x1, 0.2, z], 0.05);
  const step = detail > 1 ? 0.26 : 0.75;
  for (let x = x0 + step / 2; x < x1; x += step) bar([x, 0, z], [x, h + (detail > 1 ? 0.14 : 0), z], 0.028);
  for (const x of [x0 + 0.05, x1 - 0.05]) bar([x, 0, z], [x, h + 0.2, z], 0.09);
  if (kind === 'sun' && detail > 1) for (let cx = x0 + 1; cx < x1 - 0.5; cx += 1.8) for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + i * 0.175); bar([cx, 0.25, z - 0.03], [cx + Math.cos(a) * 0.75, 0.25 + Math.sin(a) * 0.75, z - 0.03], 0.035); }
}

/** a wide leafless tree: a short trunk forking again and again into thinner wood (the same tree every time) */
function bareTree(k: Kit, mat: THREE.Material, x: number, z: number, h: number, detail: number): void {
  let seed = 7919;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bark = { color: 0x7a6b5d };
  const limb = (p: V3, dir: V3, len: number, t: number, level: number): void => {
    const q: V3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
    k.bar(mat, p, q, t, bark);
    if (level >= (detail > 1 ? 4 : 3)) return;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3 + rnd() * 0.3 + level * 0.17) * Math.PI * 2, spread = 0.55 + rnd() * 0.5;
      const d: V3 = [dir[0] * 0.55 + Math.cos(a) * spread, dir[1] * 0.55 + 0.25 + rnd() * 0.45, (dir[2] * 0.55 + Math.sin(a) * spread) * 0.45];
      const L = Math.hypot(d[0], d[1], d[2]), s = 0.45 + rnd() * 0.55;
      limb([p[0] + dir[0] * len * (i ? s : 1), p[1] + dir[1] * len * (i ? s : 1), p[2] + dir[2] * len * (i ? s : 1)], [d[0] / L, d[1] / L, d[2] / L], len * 0.8, t * 0.62, level + 1);
    }
  };
  limb([x, 0, z], [0.04, 1, 0], h * 0.27, 0.28, 0);
  for (const s of [-1, 1]) limb([x, h * 0.16, z], [s * 0.5, 0.86, 0.05 * s], h * 0.27, 0.2, 1);
  k.solidCircle(x, z, 0.2);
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
    const e = entries[rs.indexOf(r)], sb = e.setback ?? 0, ky = sb ? turned(k, 0, sb) : k;
    buildFacadeLot(ky, { ...r, depth: Math.min(r.depth, row.site.d - 0.3 - sb) }, bx, detail);
    if (sb && e.yard) frontYard(k, e.yard, bx, r.width, sb, detail);
    if (g) { const gx = g.side === 'right' ? x : x + r.width; gapGate(new Fac(k, gx + g.w, 0, -1, 0, 0, -1), 0, g.w, g.gate, detail); }
    x += r.width + (g?.w ?? 0);
    yield;
  }
}
