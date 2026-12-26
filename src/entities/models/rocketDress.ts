/**
 * RP-LOOKS joined to RP-MOVE's hooks: `choose` picks the body that looks least like the people about, `dress` gives a new person their colours at once
 * and their build and hat a few frames later. The bending is done in small steps (`stepRocketLooks`, once a frame), so nobody's arrival stops a frame:
 * people appear far off, wear the plain body until then, and the swap changes geometry and joints only.
 * The host types are written structurally, so this file does not import rocketPeople.ts.
 */
import * as THREE from 'three';
import type { PedSpec } from '@/textures/painters/ped';
import { lookFor, LookPicker, loadLooks, lookMaterial, maskOf, metaOf, setLook, type RocketLook } from './rocketLooks';
import { forgetBakes, bakeKey, bakeRocketSteps, bodyFrom, buildShapeOf, dressBaked, isBaked, RK_BONES, shapeField, type BodySource, type LevelName, type RocketDress } from './rocketBuild';
import type { V3 } from './pedPiecesKit';

interface Shapes { open: THREE.BufferGeometry; get(l: never, r: never): THREE.BufferGeometry }
interface Template {
  entry: { name: string; file: string; height: number };
  bones: Array<{ name: string; parent: number; position: THREE.Vector3 }>;
  levels: Array<Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }>>;
  halfWidth: (y: number) => number;
}
interface Model { group: THREE.Group; triangles?: number; [k: string]: unknown }
interface Hooks { choose?: (spec: PedSpec, pool: readonly number[], id: string) => number; dress?: (m: never, spec: PedSpec, t: never, id: string) => void }

const NAMES: readonly LevelName[] = ['close', 'mid', 'far'];
const sources = new Map<string, BodySource>();
const picker = new LookPicker();
/** which day's clothes `choose` settled on, until `dress` reads it */
const turns = new Map<string, number>();
interface Job { model: Model; src: BodySource; look: RocketLook; spec: PedSpec; bones: THREE.Object3D[]; mats: THREE.Material[]; meshes: THREE.SkinnedMesh[][]; key: string; dead: boolean }
const queue: Job[] = [];
let run: { job: Job; it: Generator<void, string, void> } | null = null;

/** joints of a template in body space, by our bone order; elbows and knees go by their parent's side */
function sourceOf(t: Template): BodySource {
  const have = sources.get(t.entry.name); if (have) return have;
  const at = t.bones.map((b): V3 => [b.position.x, b.position.y, b.position.z]);
  t.bones.forEach((b, i) => { if (b.parent >= 0) { const p = at[b.parent]; at[i] = [at[i][0] + p[0], at[i][1] + p[1], at[i][2] + p[2]]; } });      // parents come first in the file
  const find = (n: string): number => t.bones.findIndex((b) => b.name === n || (/^(elbow|knee)[LR]$/.test(n) && b.name === n.slice(0, -1) && t.bones[b.parent]?.name.endsWith(n.slice(-1))));
  const joints = RK_BONES.map((n): V3 => at[find(n)] ?? [0, 0, 0]), levels = {} as BodySource['levels'];
  NAMES.forEach((l, i) => { levels[l] = t.levels[i].map((p) => ({ part: p.material.name || 'all', geo: p.geometry, mat: p.material as THREE.MeshStandardMaterial })); });
  const s = bodyFrom(t.entry.name, t.entry.height, joints, levels); sources.set(t.entry.name, s); return s;
}

/** RP-LITE: lets go of what is kept by body name */
export function forgetBody(name: string): void { sources.delete(name); forgetBakes(name); }

/** closed hands on a bent body: the open and closed hands of the plain body differ by a move that is added to the bent one */
class BentHands {
  private readonly made = new Map<string, THREE.BufferGeometry>();
  constructor(readonly open: THREE.BufferGeometry, private readonly plain: Shapes) {}
  get size(): number { return this.made.size; }
  get(l: never, r: never): THREE.BufferGeometry {
    const k = `${l as string}:${r as string}`; if (k === 'open:open') return this.open;
    const have = this.made.get(k); if (have) return have;
    const a = this.plain.open, b = this.plain.get(l, r), g = new THREE.BufferGeometry();
    for (const [name, at] of Object.entries(this.open.attributes)) g.setAttribute(name, name === 'position' || name === 'normal' ? at.clone() : at);
    g.setIndex(this.open.getIndex());
    for (const name of ['position', 'normal']) { const o = g.getAttribute(name), p = a.getAttribute(name), q = b.getAttribute(name); for (let i = 0; i < p.count; i++) o.setXYZ(i, o.getX(i) + q.getX(i) - p.getX(i), o.getY(i) + q.getY(i) - p.getY(i), o.getZ(i) + q.getZ(i) - p.getZ(i)); }
    this.made.set(k, g); return g;
  }
  dispose(): void { for (const g of this.made.values()) g.dispose(); this.made.clear(); }
}

function wear(j: Job): void {
  const d: RocketDress = dressBaked(j.src, j.look, j.key), was: V3[] = j.src.joints, u = j.model.group.userData, hands = u.hands as { meshes?: Array<{ mesh: THREE.Mesh; shapes: Shapes }>; pose?: string; set?: (l: string, r: string) => void } | undefined, bent: BentHands[] = [];
  j.meshes.forEach((level, i) => level.forEach((m, k) => {
    const g = d.levels[i].meshes[k].geometry, h = hands?.meshes?.find((x) => x.mesh === m);
    // the colours are already on: the baked set brings its own copies of the same look, which take over
    m.material = d.levels[i].meshes[k].material;
    if (h) { const b = new BentHands(g, h.shapes); bent.push(b); h.shapes = b; } m.geometry = g;
  }));
  // a hand that closed while the build was waiting closes again on the new skin
  if (hands?.set && hands.pose && hands.pose !== 'open:open') { const [l, r] = hands.pose.split(':'); hands.set('open', 'open'); hands.set(l, r); }
  for (const m of j.mats) m.dispose(); j.mats = [];
  // bones move by how far each joint moved more than its parent; skins are bound at the new rest
  const par = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 9, 11];
  j.bones.forEach((b, i) => { const p = par[i]; for (const [a, k] of [['x', 0], ['y', 1], ['z', 2]] as const) b.position[a] += (d.joints[i][k] - was[i][k]) - (p >= 0 ? d.joints[p][k] - was[p][k] : 0); });
  const sk = j.meshes[0][0].skeleton;
  RK_BONES.forEach((_n, i) => { const at = sk.bones.indexOf(j.bones[i] as THREE.Bone); if (at >= 0) sk.boneInverses[at].makeTranslation(-d.joints[i][0], -d.joints[i][1], -d.joints[i][2]); });
  j.model.triangles = d.triangles;
  u.lookRelease = () => { for (const b of bent) b.dispose(); d.release(); picker.remove(j.model); };
}

/** Puts the looks on RP-MOVE's hooks. Call once, after the people are loaded: `await installRocketLooks(rocketHooks, templates)`. */
export async function installRocketLooks(hooks: Hooks, templates: readonly Template[], base?: string): Promise<boolean> {
  const n = await loadLooks(templates.map((t) => t.entry.name), templates.map((t) => t.entry.file), base); if (!n) return false;
  joinRocketLooks(hooks, templates); return true;
}
/** the same without fetching (tests; masks registered by hand) */
export function joinRocketLooks(hooks: Hooks, templates: readonly Template[]): void {
  hooks.choose = (spec, pool, id) => {
    const at = [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % pool.length;
    const c = pool.map((_p, i) => pool[(at + i) % pool.length]).filter((i) => metaOf(templates[i].entry.name)).map((i) => ({ which: i })).flatMap((c) => [0, 1, 2].map((turn) => ({ ...c, turn, body: templates[c.which].entry.name, look: lookFor(metaOf(templates[c.which].entry.name)!, spec, id, turn) }))).sort((a, b) => a.turn - b.turn);
    if (!c.length) return pool[at];
    const w = picker.choose(c, 0, 0); turns.set(id, w.turn); return w.which;
  };
  hooks.dress = ((model: Model, spec: PedSpec, t: Template, id: string) => {
    const meta = metaOf(t.entry.name); if (!meta) return;
    const src = sourceOf(t), look = lookFor(meta, spec, id, turns.get(id) ?? 0), lod = model.group.getObjectByName('pedLod') as THREE.LOD, mats = new Map<string, THREE.MeshStandardMaterial>();
    const meshes = lod.levels.map((l) => { const a: THREE.SkinnedMesh[] = []; l.object.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) a.push(o as THREE.SkinnedMesh); }); return a; });
    for (const l of meshes) for (const m of l) { const b = m.material as THREE.MeshStandardMaterial, part = b.name || 'all'; let x = mats.get(part); if (!x) { x = lookMaterial(b, maskOf(src.name, part)); setLook(x, meta, look, part === 'head' ? 'head' : part === 'body' ? 'body' : 'all'); mats.set(part, x); } m.material = x; }
    // everyone keeps the small height jitter they came with, on top of their own stature
    model.group.scale.multiplyScalar(Math.min(1.08, Math.max(0.92, (look.build.statureM * 1.015) / t.entry.height)));
    const bones = RK_BONES.map((n) => { const side = n.slice(-1), up = n.startsWith('elbow') ? `arm${side}` : n.startsWith('knee') ? `leg${side}` : null; return (up ? model.group.getObjectByName(up)!.children.find((c) => c.name === n.slice(0, -1)) : model.group.getObjectByName(n)) as THREE.Object3D; });
    const job: Job = { model, src, look, spec, bones, meshes, mats: [...mats.values()], key: bakeKey(src, look, spec), dead: false };
    // what the walk reads when a person is made is told at once, before the skin follows
    const S = shapeField(src, buildShapeOf(look)), u = model.group.userData, half = t.halfWidth, g = model.group;
    u.splay = Math.max((u.splay as number | undefined) ?? 0, S.splay); u.halfWidth = (y: number): number => half(y / g.scale.y) * g.scale.x * (1 + S.fat);
    turns.delete(id); picker.add(model, src.name, look, 0, 0); model.group.userData.look = look;
    model.group.userData.lookRelease = () => { job.dead = true; for (const m of job.mats) m.dispose(); picker.remove(model); };
    if (isBaked(job.key)) wear(job); else queue.push(job);
  }) as unknown as Hooks['dress'];
}

/** once a frame: a little of the waiting work. Returns how many people still wait. */
export function stepRocketLooks(ms = 1.5): number {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    if (!run) { const job = queue.shift(); if (!job) break; if (job.dead) continue; if (isBaked(job.key)) { wear(job); continue; } run = { job, it: bakeRocketSteps(job.src, job.look, job.spec) }; }
    const r = run.it.next(); if (r.done) { const job = run.job; run = null; if (!job.dead) wear(job); }
  }
  return queue.length + (run ? 1 : 0);
}
/** a person is gone: lets their colours and their share of a build go */
export const releaseRocketLook = (group: THREE.Object3D): void => { (group.userData.lookRelease as (() => void) | undefined)?.(); group.userData.lookRelease = undefined; };
