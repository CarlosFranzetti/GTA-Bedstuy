/**
 * FRIENDS2: Los Fiesta indoors (docs/swarm/tasks/FRIENDS2.md): at the decks in AFTERSLOTH on his nights, digging in a crate in The Wax
 * Museum after lunch. He is a figure of the room, not a person of the street, so nothing can hit him. Loaded only with friends.ts.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type { HumanModel } from '@/entities/models/humanModel';
import { buildPerson } from '@/entities/models/pedMesh';
import { friendVariant } from '@/textures/painters/pedFriends';
import type { Body2D, IMaterialLibrary } from '@/world/types';
import { INTERIORS, type InteriorId } from '@/world/interiors/defs';
import type { RoomGuest } from '@/world/interiors/guests';
import type { Beat, Room, Spot } from '@/world/interiors/rooms';
import { holdHand, type Friends } from './friends';
import { bagProp, dropProp } from './friendsMoves';

export const INSIDE_LINES = {
  club: [
    'Stay near the left speaker. The right one is shy.',
    'This one has no drop. Trust me anyway.',
    'I play what the floor asks for. Slowly.',
    'If the lights go, the record keeps turning. Mostly.',
    'Somebody asked for a request. Brave.',
    'Last record is a secret. Even from me.',
  ],
  shop: [
    'Two dollars. It has a sticker that says maybe.',
    'I only came to look. I said that yesterday.',
    'Smell this sleeve. Basement, good basement.',
    'The B-side is where people get honest.',
    'Alphabetical is a rumour in this crate.',
    'If it skips on the good part, I still want it.',
  ],
} as const;
type Place = keyof typeof INSIDE_LINES;

/** where he stands, in the room's own coordinates; `talk` is the spot the player uses to have a word */
export const AT = {
  /** behind the booth, on the stage, facing the floor */
  club: { x: 0, y: 0.35, z: -6.08, face: Math.PI, talk: { x: -2.3, z: -5.0, r: 1.25 } },
  /** at the south side of the second island's bins, facing them */
  shop: { x: -2.55, y: 0, z: 1.6, face: 0, talk: { x: -2.55, z: 1.95, r: 1.0 } },
} as const;
/** where he waits while the player has the booth */
export const ASIDE = { x: -2.05, z: -6.25 } as const;
/** the top of the decks, and how far a hand's middle stays above it */
export const DECK_TOP = 1.357;
const DECK = { x: 0.4, z: -5.62, y: DECK_TOP + 0.045 };
/**
 * FRIENDS4: he buys one. From the crate to the counter, a word and the money, then out of the door with a paper bag: [seconds from the
 * start, x, z] in the room's own coordinates (the counter's customer side is by the 'counter' spot of shops/deli.ts; the door is in the south wall).
 */
export const BUY_WAY: ReadonlyArray<readonly [number, number, number]> = [[0, -2.55, 1.6], [1.2, -2.3, 2.15], [4.4, 0.75, 2.0], [5.2, 0.95, 1.25], [9.2, 0.95, 1.25], [10, 0.6, 2.0], [12.4, 0, 3.35]];
export const BUY = { pays: 5.4, bag: 8.2, ends: 12.4, after: 22, line: 'This one. And the paper bag, not the plastic.', keeper: 'Six dollars. The sleeve alone is worth five.' } as const;
/** where he is on that way at `t`, and which way he faces (walking: where he goes; at the counter: the till, to the east) */
export function buyAt(t: number): { x: number; z: number; face: number; walking: boolean } {
  let i = 0; while (i < BUY_WAY.length - 2 && BUY_WAY[i + 1][0] <= t) i++;
  const a = BUY_WAY[i], b = BUY_WAY[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), walking = hyp(b[1] - a[1], b[2] - a[2]) > 0.05 && t < BUY.ends;
  return { x: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, face: walking ? Math.atan2(b[1] - a[1], -(b[2] - a[2])) : Math.PI / 2, walking };
}
const roomOf: Partial<Record<InteriorId, Place>> = { club: 'club', deli: 'shop' };
const smooth = (k: number): number => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

const T = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion();

/** a record sleeve of nobody's: a plain square, a ring and a bar */
function sleeve(): THREE.Group {
  const g = new THREE.Group(), flat = (c: string): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.31, 0.008), flat('#2e5f66')));
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.095, 24), flat('#d9a441')); ring.position.set(0.02, 0.025, 0.0046 * s); g.add(ring);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.028), flat('#e9e2cd')); bar.position.set(0, -0.11, 0.0046 * s); g.add(bar);
  }
  return g;
}

export class FriendsInside implements RoomGuest {
  model: HumanModel | null = null;
  private room: Room | null = null;
  private place: Place | null = null;
  private materials: IMaterialLibrary | null = null;
  private spot: Spot | null = null;
  private lp: THREE.Group | null = null;
  private body: Body2D | null = null;
  private joints: Array<{ o: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }> = [];
  private seq = 0;
  private built = 0;
  /** the player has the decks */
  private atBooth = false;
  /** 0 at the decks, 1 out of the way */
  aside = 0;
  private look = 0;
  private age = 0;
  /** FRIENDS4: seconds into buying a record (below 0: not), the bag in his hand, and that he has left for this visit */
  buyT = -1;
  private bag: THREE.Group | null = null;
  private left = false;
  private said = 0;

  constructor(private readonly friends: Friends, private readonly solid?: (b: Body2D, on: boolean) => void) {}

  private wanted(): boolean { return !!this.place && this.friends.los.want === this.place; }

  /** the player is getting near a door he is due behind: his body is asked for before it is needed */
  preload(player: Vec2): void {
    const d = this.friends.los.want === 'club' ? INTERIORS.club.door : INTERIORS.deli.door;
    if (hyp(player.x - d.x, player.z - d.z) < 60) this.friends.bodyReady(this.friends.los);
  }

  enter(id: InteriorId, room: Room, materials: IMaterialLibrary): void {
    this.leave();
    this.place = roomOf[id] ?? null; this.room = room; this.materials = materials; this.age = 0;
    if (this.wanted() && this.friends.bodyReady(this.friends.los)) this.put();
  }

  leave(): void {
    this.take();
    this.room = null; this.place = null; this.materials = null; this.atBooth = false; this.aside = 0; this.left = false;
  }

  booth(): void { if (this.model && this.place === 'club') this.atBooth = true; }

  private world(x: number, y: number, z: number, out = T): THREE.Vector3 { const o = this.room!.group.position; return out.set(o.x + x, y, o.z + z); }

  private put(): void {
    const at = AT[this.place!], room = this.room!;
    const f = this.friends.los;
    const m = buildPerson(this.materials!, new Rng(`inside-los-${this.built++}`), { variant: friendVariant(f.spec) });
    const lod = m.group.getObjectByName('pedLod') as THREE.LOD | undefined;
    if (lod?.levels.length) { lod.autoUpdate = false; lod.levels.forEach((l, i) => { l.object.visible = i === 0; }); }
    m.group.position.set(at.x, at.y, at.z); m.group.rotation.y = -at.face;
    room.group.add(m.group);
    this.model = m; this.aside = 0;
    this.joints = [m.rig, m.hips, m.torso, m.head, ...m.arms, ...m.elbows, ...m.legs, ...m.knees].map((o) => ({ o, q: o.quaternion.clone(), p: o.position.clone() }));
    const o = room.group.position;
    this.spot = { id: 'friend-los', kind: 'use', x: at.talk.x, z: at.talk.z, r: at.talk.r, label: `Talk to ${f.who}`, use: (api) => {
      const lines = INSIDE_LINES[this.place!];
      this.friends.tally.talked++; this.look = 3.5;
      api.say(`${f.who}: "${lines[this.seq++ % lines.length]}"`);
    } };
    room.spots.push(this.spot);
    if (this.place === 'club') room.makeWay?.(true);
    else { this.lp = sleeve(); this.lp.visible = false; room.group.add(this.lp); }
    this.body = { id: 'friend-los-room', kind: 'ped', shape: { kind: 'circle', r: 0.24 }, pos: { x: o.x + at.x, z: o.z + at.z }, vel: { x: 0, z: 0 }, heading: at.face, mass: 1e9 };
    this.solid?.(this.body, true);
    this.pose(0, { phase: 0, bpm: 124, level: 0.5, index: 0 }, 0);
  }

  private take(): void {
    const m = this.model, room = this.room;
    if (!m || !room) return;
    (m.group.userData.lookRelease as (() => void) | undefined)?.();
    room.group.remove(m.group);
    m.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());      // geometry and material are the shared cache's
    if (this.lp) { room.group.remove(this.lp); this.lp.traverse((o) => { const x = o as THREE.Mesh; x.geometry?.dispose(); (x.material as THREE.Material | undefined)?.dispose(); }); this.lp = null; }
    const i = this.spot ? room.spots.indexOf(this.spot) : -1;
    if (i >= 0) room.spots.splice(i, 1);
    if (this.body) { this.solid?.(this.body, false); this.body = null; }
    if (this.place === 'club') room.makeWay?.(false);
    this.model = null; this.spot = null; this.joints = []; this.look = 0; this.buyT = -1; dropProp(this.bag); this.bag = null;
  }

  update(dt: number, t: number, beat: Beat): void {
    if (!this.room || !this.place) return;
    this.age += dt;
    const at = AT[this.place];
    const seen = (): boolean => this.friends.seen(this.world(at.x, 0, at.z));
    if (this.model && !this.wanted() && !this.atBooth && !seen()) this.take();
    // due now, or his body has only just come: never in front of the player's eyes (the first moment is still behind the black screen)
    else if (!this.model && !this.left && this.wanted() && this.friends.bodyReady(this.friends.los) && (this.age < 0.2 || !seen())) this.put();
    // FRIENDS4: once the player has watched him dig for a while, he takes one to the counter (once a day)
    if (this.model && this.place === 'shop') {
      if (this.buyT < 0 && this.age > BUY.after && !this.friends.hasBought) { this.buyT = 0; this.said = 0; }
      else if (this.buyT >= 0) {
        this.buyT += dt;
        if (this.said === 0 && this.buyT > BUY.pays) { this.said = 1; this.friends.caption(this.friends.los.who, BUY.line); }
        if (this.said === 1 && this.buyT > BUY.pays + 2.2) { this.said = 2; this.friends.caption('Counter', BUY.keeper); }
        if (this.buyT >= BUY.ends) { this.friends.bought(); this.left = true; this.take(); return; }      // out of the door with it
      }
    }
    if (!this.model) return;
    if (this.atBooth) {
      const p = this.friends.playerPos, o = this.room.group.position;
      if (this.age > 0.5 && hyp(p.x - o.x, p.z - (o.z - 4.6)) > 2.4) this.atBooth = false;
    }
    this.pose(t, beat, dt);
  }

  private pose(t: number, beat: Beat, dt: number): void {
    const m = this.model!, at = AT[this.place!], o = this.room!.group.position;
    for (const j of this.joints) { j.o.quaternion.copy(j.q); j.o.position.copy(j.p); }
    this.aside += Math.sign((this.atBooth ? 1 : 0) - this.aside) * Math.min(Math.abs((this.atBooth ? 1 : 0) - this.aside), dt / 1.6);
    const out = smooth(this.aside), moving = this.aside > 0 && this.aside < 1;
    let x = at.x + (this.place === 'club' ? (ASIDE.x - at.x) * out : 0), z = at.z + (this.place === 'club' ? (ASIDE.z - at.z) * out : 0), stride = moving;
    const buy = this.buyT >= 0 ? buyAt(this.buyT) : null;
    if (buy) { x = buy.x; z = buy.z; stride = buy.walking; }
    m.group.position.set(x, at.y, z); m.group.rotation.y = -(buy ? buy.face : at.face);
    if (this.body) { this.body.pos.x = o.x + x; this.body.pos.z = o.z + z; }
    this.look = Math.max(0, this.look - dt);
    if (stride) { const s = Math.sin(t * 7) * 0.35; m.legs[0].rotation.x = s; m.legs[1].rotation.x = -s; m.knees[0].rotation.x = -Math.max(0, s); m.knees[1].rotation.x = -Math.max(0, -s); }

    // the head and back
    const pulse = Math.pow(1 - beat.phase, 2) * (beat.dark ? 0.3 : 1);
    let pitch = 0, yaw = 0, lean = 0;
    if (this.place === 'club') {
      const up = smooth(1.5 - Math.abs(((t + 4) % 11) - 2) ) * (1 - out);      // now and then he looks up at the floor
      pitch = -(0.3 - 0.3 * up) * (1 - out) - 0.14 * pulse;
      yaw = Math.sin(t * 0.7) * 0.45 * up + Math.sin(t * 0.31) * 0.08;
      lean = -0.1 * (1 - out) - 0.025 * pulse;
      m.rig.position.y += -0.014 * pulse;
    } else {
      const c = buy ? 0 : this.lift(t).up;
      pitch = -0.38 + 0.1 * c + 0.015 * Math.sin(t * 2.1);
      yaw = Math.sin(t * 0.6) * 0.07;
      lean = -0.1 + 0.05 * c;
      m.rig.position.y += Math.sin(t * 1.5) * 0.005;
    }
    if (buy) { pitch = 0; lean = 0; yaw = 0; }
    if (this.look > 0 && !buy) { const p = this.friends.playerPos, want = Math.atan2(p.x - o.x - x, -(p.z - o.z - z)); let d = want - at.face; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = -Math.max(-1.1, Math.min(1.1, d)); pitch = 0.12 * Math.sin(t * 9); }
    m.torso.rotation.x += lean; m.head.rotation.x += pitch; m.head.rotation.y += yaw;

    // the hands, each to a point of the room
    this.room!.group.updateWorldMatrix(true, false);
    m.group.updateMatrixWorld(true);
    const hand = (side: 0 | 1, to: THREE.Vector3): void => {
      // the elbow down, out to its own side and back
      const k = side ? 1 : -1, c = Math.cos(at.face), s = Math.sin(at.face);
      W.set(c * k * 0.75 - s * 0.45, -0.65, s * k * 0.75 + c * 0.45);
      holdHand(m, side, to, W);
    };
    /** a hand hanging by the side */
    const rest = (side: 0 | 1, out_: THREE.Vector3): THREE.Vector3 => m.group.localToWorld(out_.set(side ? 0.27 : -0.27, 0.82, -0.02));
    const at_ = new THREE.Vector3(), down = new THREE.Vector3();
    if (this.place === 'club') {
      const wave = smooth(2 - Math.abs(((t + 9) % 17) - 3)) * (1 - out);      // one fist for the floor
      for (const side of [0, 1] as const) {
        // facing south, his right hand is the western one
        const dx = (side ? -1 : 1) * DECK.x, nudge = Math.sin(t * (side ? 5.3 : 1.7)) * (side ? 0.03 : 0.015);
        this.world(dx + nudge, DECK.y + Math.max(0, Math.sin(t * (side ? 0.9 : 1.3) + side)) * 0.025, DECK.z + Math.sin(t * 2.2 + side * 2) * 0.02, at_);
        if (side === 0 && wave > 0) at_.lerp(this.world(0.36, 2.05 + 0.08 * pulse, -5.85, down), wave);
        if (out > 0) at_.lerp(rest(side, down), out);
        hand(side, at_);
      }
    } else if (buy) {
      // FRIENDS4: the record under his right arm to the counter, held out there, then a paper bag from his hand to the door
      const paid = this.buyT > BUY.bag, give = smooth((this.buyT - 4.6) / 0.8) * smooth((BUY.bag - this.buyT) / 0.8);
      hand(0, rest(0, at_));
      rest(1, at_); if (give > 0) at_.lerp(m.group.localToWorld(down.set(0.2, 1.08, -0.42)), give);
      hand(1, at_);
      if (paid && !this.bag) { this.bag = bagProp(); this.room!.group.add(this.bag); }
      const h = (m.group.userData.hands as { holdR?: THREE.Vector3 } | undefined)?.holdR, thing = paid ? this.bag : this.lp;
      if (this.lp) this.lp.visible = !paid;
      if (thing) {
        m.arms[1].updateMatrixWorld(true);
        m.elbows[1].localToWorld(h ? thing.position.copy(h) : thing.position.set(0, -0.28, 0));
        this.room!.group.worldToLocal(thing.position);
        thing.rotation.set(0, -buy.face + Math.PI / 2, 0);
        if (!paid) thing.position.y += 0.1 - 0.1 * give;
      }
    } else {
      const lift = this.lift(t);
      for (const side of [0, 1] as const) {
        const sx = side ? 0.17 : -0.17;
        // flicking: the fingers walk the sleeves back, then jump forward again
        const flick = side ? 1 - lift.up : 1, run = ((t * (side ? 1.35 : 0.5) + side * 0.4) % 1);
        this.world(at.x + sx, 1.145 + (side ? Math.sin(run * Math.PI) * 0.05 * flick : 0), 1.2 - (side ? (run < 0.75 ? run / 0.75 : (1 - run) / 0.25) * 0.12 * flick : 0), at_);
        if (side && lift.up > 0) at_.lerp(this.world(at.x + 0.1, 1.3, 1.34, down), lift.up);
        hand(side, at_);
      }
      if (this.lp) {
        this.lp.visible = lift.up > 0.04;
        const h = (m.group.userData.hands as { holdR?: THREE.Vector3 } | undefined)?.holdR;
        if (this.lp.visible) {
          m.elbows[1].localToWorld(h ? this.lp.position.copy(h) : this.lp.position.set(0, -0.28, 0));
          this.room!.group.worldToLocal(this.lp.position);
          this.lp.position.x -= 0.1; this.lp.position.y += 0.07 * lift.up; this.lp.position.z -= 0.035;
          this.lp.quaternion.copy(Q.setFromAxisAngle(T.set(1, 0, 0), -0.35 - (1 - lift.up)));
        }
      }
    }
    for (const side of [0, 1]) m.arms[side].updateMatrixWorld(true);
  }

  /** every nine seconds a sleeve comes up out of the crate for three: 0 in it, 1 held up */
  private lift(t: number): { up: number } {
    const k = (t + 6) % 9;
    return { up: smooth(k / 0.8) * smooth((3.4 - k) / 0.8) };
  }
}
