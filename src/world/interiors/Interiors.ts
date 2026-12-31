/**
 * Interiors: small procedural rooms parked 3 km off the map. The player walks to a door, presses F, the screen
 * fades, the player is moved into the room (walls are 2D static colliders, so normal movement just works),
 * and F at the exit spot brings them back out. All state lives here; main.ts only forwards F and shows `prompt`.
 *
 *   interiors.prompt(pos)        -> '' or 'F  Enter THE WAX MUSEUM' (for the HUD prompt line)
 *   interiors.tryEnter(pos)      -> true if a door was used
 *   interiors.exit()             -> true if the player was inside
 *   interiors.interact(pos)      -> F handler: enter / exit / use a spot (shop, decks, bar...)
 *   interiors.update(dt, beat?)  -> every frame (fade, animation); `locked` is true while fading
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import type { Inventory } from '@/game/Inventory';
import type { IMaterialLibrary, IWorld2D } from '../types';
import { CLUB_SLOT_FLAG, CLUB_UNLOCK_FLAG, EVENT_ID, INTERIORS, INTERIOR_IDS, inDoorBand, isClubHours, isClubOpen, outwardHeading, type InteriorId } from './defs';
import { buildRoom, type Beat, type Room, type Spot } from './rooms';
import { box } from './parts';
import { buildHomeDoor } from './homeDoor';
import { buildWaxFront, type WaxFront } from './shops/waxFront';
import { venueOfInterior } from '../venues/interiorDefs';
import { buildVenueExterior, type VenueExterior } from '../venues/exterior';
import { hoursText, isOpen as venueIsOpen, venueById } from '../venues/venues';
import { offsetRoomCam, roomCam } from '@/core/RoomCamera';
import { playerSeat, type Seat } from '@/core/PlayerSeat';
import { playerStyle } from '@/core/PlayerStyle';
import { StyleDesk } from '@/game/style/desk';
import { hideTrains, offMap } from './outdoorTrains';
import { roomGuests } from './guests';

export const FADE_SECONDS = 0.28;
export const DRINK_PRICE = 6;

export type InteriorAction =
  | { kind: 'shop'; interior: InteriorId }
  | { kind: 'listen'; interior: InteriorId }
  | { kind: 'dj'; interior: InteriorId; venue: 'home' | 'aftersloth' };

export interface InteriorsDeps {
  scene: THREE.Object3D;
  world: IWorld2D;
  materials: IMaterialLibrary;
  inventory: Inventory;
  /** Hour of day 0..24 (DayNight.timeOfDay). */
  getHour: () => number;
  /** Moves the player body (and snaps their render/camera pose) to a world position. */
  teleport: (x: number, z: number, heading: number) => void;
  events?: { emit(type: string, payload: unknown): void };
  onAction?: (a: InteriorAction) => void;
  /** Toast text (HUD): drinks, owner chatter, locked doors. */
  onMessage?: (text: string) => void;
  /** Black fade, 0..1 (a DOM overlay's opacity). */
  onFade?: (alpha: number) => void;
  /** INSIDE1: food eaten in a shop restores this much health. */
  onEat?: (health: number) => void;
  /** INSIDE2: an hour (or so) spent sitting: move the clock on. Without it the clock stays. */
  onWait?: (hours: number) => void;
  /** INSIDE3: clothes washed: lose a one-star wanted level if the host's police allow it; true when a star went. */
  onLaunder?: () => boolean;
  /** ARCADEIN: a machine's game has taken the screen, or given it back: stop and restart the world. */
  onPlay?: (playing: boolean) => void;
  /** Called when the interior changes (id) or the player is back outside (null): start/stop ambience. */
  onChange?: (id: InteriorId | null) => void;
  dancerCount?: number;
}

export type InteriorState = 'outside' | 'fadingIn' | 'inside' | 'fadingOut';

const OWNER_LINES = [
  'Owner: "Every sleeve in here is an original pressing. Of something."',
  'Owner: "Preview first. I do not do refunds, I do karma."',
  'Owner: "Bring me your own files and I will press them, free. Do not tell the label."',
  'Owner: "There is a door on Kosciuszko with no sign. I never told you that."',
];

export class Interiors {
  private st: InteriorState = 'outside';
  private cur: InteriorId | null = null;
  private pending: InteriorId | null = null;
  private fadeT = 0;
  private swapped = false;
  /** INSIDE2: where a `go` spot lands, hours a `wait` spot passes, and the room that was last `enter`ed. */
  private arrive: Spot['at'];
  private waiting = 0;
  /** INSIDE4: the chair he is about to be in when the hour has passed (world coordinates). */
  private takes: Seat | null = null;
  private active: Room | null = null;
  /** BUGS26: puts the elevated line back after a room off the map */
  private showTrains: (() => void) | null = null;
  private readonly rooms = new Map<InteriorId, Room>();
  private readonly doors = new Map<InteriorId, THREE.Group>();
  private clubLamp: THREE.Mesh | null = null;
  private waxFront: WaxFront | null = null;
  /** ARCADEIN: fronts that rooms bring with them */
  private readonly ownFronts = new Map<InteriorId, ReturnType<NonNullable<(typeof INTERIORS)[InteriorId]['front']>>>();
  /** VENUES: street fronts of the seven story places (lights and gates follow the hour) */
  private readonly venueFronts = new Map<InteriorId, VenueExterior>();
  private venueTick = 0;
  private clock = 0;
  private lastPhase = 0;
  private beatIndex = 0;
  private talkIdx = 0;
  private dark = false;
  /** Where the player was last seen outside, so `exit()` can fall back to the door. */
  private readonly root = new THREE.Group();
  private readonly style: StyleDesk;
  private styleTick = 0;

  constructor(private readonly d: InteriorsDeps) {
    this.style = new StyleDesk(d.inventory);
    this.root.name = 'interiors';
    for (const id of INTERIOR_IDS) this.buildDoor(id);
    d.scene.add(this.root);
  }

  // ------------------------------------------------------------ queries

  get state(): InteriorState { return this.st; }
  /** The room the player is in (or fading into), else null. */
  get current(): InteriorId | null { return this.cur; }
  get inside(): boolean { return this.st === 'inside'; }
  /** Where leaving this room puts the player, or null on the street. What a save made in a room stores: rooms are off the map, and a save always loads on the street. */
  get doorway(): { x: number; z: number; heading: number } | null {
    return this.cur ? this.outsideOf(INTERIORS[this.cur]) : null;
  }
  private outsideOf(def: (typeof INTERIORS)[InteriorId]): { x: number; z: number; heading: number } {
    return { x: def.door.x + def.door.outX * 1.9, z: def.door.z + def.door.outZ * 1.9, heading: outwardHeading(def) };
  }
  /** True while the fade runs: main should ignore player input. */
  get locked(): boolean { return this.st === 'fadingIn' || this.st === 'fadingOut' || !!this.active?.busy?.(); }
  /** ARCADEIN: the room has the player's hands. */
  get busy(): boolean { return !!this.active?.busy?.(); }
  get fade(): number { return this.fadeAlpha(); }

  /** Is this door usable right now? */
  doorOpen(id: InteriorId): boolean {
    const venue = venueOfInterior(id);
    if (venue) return venueIsOpen(venue, this.d.getHour(), (f) => this.d.inventory.hasFlag(f));
    const hours = INTERIORS[id].hours;
    if (hours) return hours(this.d.getHour());
    if (id !== 'club') return true;
    return isClubOpen(this.d.getHour(), this.d.inventory.hasFlag(CLUB_UNLOCK_FLAG));
  }

  /** Door within reach of an outdoor position, if any. */
  doorAt(pos: Vec2): InteriorId | null {
    for (const id of INTERIOR_IDS) {
      if (INTERIORS[id].inner) continue;
      if (inDoorBand(INTERIORS[id], pos.x, pos.z)) return id;
    }
    return null;
  }

  /** Prompt text for the HUD, '' when nothing is in reach. */
  prompt(pos: Vec2): string {
    if (this.locked) return '';
    if (this.st === 'outside') {
      const id = this.doorAt(pos);
      if (!id) return '';
      const pv = venueOfInterior(id);
      if (INTERIORS[id].hours && !this.doorOpen(id)) return `Closed. ${INTERIORS[id].shut ?? ''}`;
      if (pv && !this.doorOpen(id)) return `Closed. ${venueById(pv).name} opens ${hoursText(pv)}`;
      if (id === 'club') {
        // hidden entrance: no hint at all until the password mission flagged it
        if (!this.d.inventory.hasFlag(CLUB_UNLOCK_FLAG)) return '';
        if (!isClubHours(this.d.getHour())) return 'Closed. Doors open 11 PM to 4 AM';
      }
      return `F  Enter ${INTERIORS[id].name}`;
    }
    const seat = playerSeat.current;
    if (seat && Math.hypot(seat.x - pos.x, seat.z - pos.z) < 2.5) return 'F  Stand up';
    const s = this.spotAt(pos);
    return s ? `F  ${s.label}` : '';
  }

  /** Power cut (mission twist): lights, lasers and strobe go out in the club until switched back on. */
  setBlackout(on: boolean): void { this.dark = on; }

  // ------------------------------------------------------------ actions

  /** Uses a door near `pos`. */
  tryEnter(pos: Vec2): boolean {
    if (this.st !== 'outside') return false;
    const id = this.doorAt(pos);
    if (!id) return false;
    if (!this.doorOpen(id)) {
      const tv = venueOfInterior(id);
      if (INTERIORS[id].hours) this.d.onMessage?.(`Closed. ${INTERIORS[id].shut ?? ''}`);
      if (tv) this.d.onMessage?.(`${venueById(tv).name} is shut. Hours: ${hoursText(tv)}.`);
      if (id === 'club' && this.d.inventory.hasFlag(CLUB_UNLOCK_FLAG)) this.d.onMessage?.('The door is locked. Come back between 11 PM and 4 AM.');
      return false;
    }
    this.begin(id);
    return true;
  }

  /** Leaves the current room (fade, then the player stands outside the door). */
  exit(): boolean {
    if (this.st !== 'inside') return false;
    this.begin(null);
    return true;
  }

  /**
   * INSIDE1: drops the room at once, without fading and without moving the player. For a host that is about to put him somewhere
   * else itself (a loaded save, a new game): `exit()` would move him to the shop door half a second later.
   */
  abandon(): void {
    if (this.st === 'outside') return;
    const id = this.cur;
    this.st = 'outside'; this.cur = null; this.pending = null; this.fadeT = 0; this.swapped = false; this.waiting = 0;
    this.use(null);
    playerSeat.current = null;
    for (const r of this.rooms.values()) r.group.visible = false;
    roomCam.current = null;
    this.d.onFade?.(0);
    if (id) this.d.events?.emit('interior:exited', { id: EVENT_ID[id] });
    this.d.onChange?.(null);
  }

  /** The F key: enter a door, leave by the exit, or use whatever is at hand. */
  interact(pos: Vec2): boolean {
    if (this.locked) return true;
    if (this.st === 'outside') return this.tryEnter(pos);
    // INSIDE4: F gets him up first (a seat left a room behind is only forgotten)
    const seat = playerSeat.current;
    if (seat) { playerSeat.current = null; if (Math.hypot(seat.x - pos.x, seat.z - pos.z) < 2.5) return true; }
    const s = this.spotAt(pos);
    if (!s || !this.cur) return false;
    const interior = this.cur;
    switch (s.kind) {
      case 'exit': return this.exit();
      case 'shop': this.d.onAction?.({ kind: 'shop', interior }); return true;
      case 'listen': this.d.onAction?.({ kind: 'listen', interior }); return true;
      case 'dj': {
        const iv = venueOfInterior(interior);
        if (iv) {
          this.d.events?.emit('venue:spot', { id: iv, spot: s.id });
          if (!this.d.inventory.hasFlag(`venue.${iv}.booth`)) { this.d.onMessage?.('Ask the manager about a slot. Gigs are earned.'); return true; }
          this.d.onAction?.({ kind: 'dj', interior, venue: 'aftersloth' });
          return true;
        }
        if (interior === 'club' && !this.d.inventory.hasFlag(CLUB_SLOT_FLAG)) { this.d.onMessage?.('DJ Sloth waves you off: "Slots are for regulars. Earn one."'); return true; }
        if (interior === 'club') roomGuests.current?.booth();
        this.d.onAction?.({ kind: 'dj', interior, venue: interior === 'club' ? 'aftersloth' : 'home' });
        return true;
      }
      case 'bar':
        this.venueSpot(interior, s);
        if (this.d.inventory.spend(DRINK_PRICE)) this.d.onMessage?.(`You buy a drink for $${DRINK_PRICE}. It is cold and mostly ice.`);
        else this.d.onMessage?.(`A drink is $${DRINK_PRICE}. You are short.`);
        return true;
      case 'talk': this.venueSpot(interior, s); this.d.onMessage?.(s.say ?? OWNER_LINES[this.talkIdx++ % OWNER_LINES.length]); return true;
      case 'couch': this.venueSpot(interior, s); playerSeat.current = this.seatOf(s); this.d.onMessage?.(s.say ?? 'You sink into the couch. Nobody has called. Peaceful.'); return true;
      case 'mark': case 'train': this.venueSpot(interior, s); if (s.say) this.d.onMessage?.(s.say); return true;
      case 'go': if (s.to && INTERIORS[s.to]) this.begin(s.to, s.at); return true;
      case 'wait': this.waiting = s.hours ?? 1; this.begin(interior); this.takes = this.seatOf(s); if (s.say) this.d.onMessage?.(s.say); return true;
      case 'window': this.d.onMessage?.('Throop Ave goes about its business below.'); return true;
      case 'use':
        s.use?.({ spend: (n) => this.d.inventory.spend(n), say: (t) => this.d.onMessage?.(t), eat: (n) => this.d.onEat?.(n),
          wait: (h) => { this.waiting = h; this.begin(interior); }, launder: () => this.d.onLaunder?.() ?? false,
          style: this.style, give: (item, n) => this.d.inventory.giveItem(item, n), take: (item) => this.d.inventory.takeItem(item), mirror: (at, lens) => this.mirror(at, lens) });
        return true;
    }
    return false;
  }

  /** STORES3: the fixed lens in front of a shop mirror. */
  private mirror(at: { x: number; z: number; heading: number }, lens: { x: number; y: number; z: number; ly: number }): void {
    if (playerStyle.mirror) { playerStyle.mirror = null; roomCam.mirror = null; return; }
    if (!this.cur) return;
    const o = INTERIORS[this.cur].origin;
    this.d.teleport(o.x + at.x, o.z + at.z, at.heading);
    playerStyle.mirror = { x: o.x + at.x, z: o.z + at.z };
    roomCam.mirror = { x: o.x + lens.x, y: lens.y, z: o.z + lens.z, lx: o.x + at.x, ly: lens.ly, lz: o.z + at.z };
  }

  /** VENUES: tells the missions which marked spot the player used (`venue:spot` { id: venue id, spot: spot id }). */
  private venueSpot(interior: InteriorId, s: Spot): void {
    const v = venueOfInterior(interior);
    if (v) this.d.events?.emit('venue:spot', { id: v, spot: s.id });
  }

  /** INSIDE4: a spot's seat in world coordinates. */
  private seatOf(s: Spot): Seat | null {
    if (!s.seat || !this.cur) return null;
    const o = INTERIORS[this.cur].origin;
    return { ...s.seat, x: o.x + s.seat.x, z: o.z + s.seat.z };
  }

  /** World position of an interior spot. */
  private spotAt(pos: Vec2): (Spot & { wx: number; wz: number }) | null {
    if (!this.cur) return null;
    const room = this.rooms.get(this.cur); const o = INTERIORS[this.cur].origin;
    if (!room) return null;
    let best: (Spot & { wx: number; wz: number }) | null = null; let bd = Infinity;
    for (const s of room.spots) {
      const wx = o.x + s.x, wz = o.z + s.z; const dist = Math.hypot(pos.x - wx, pos.z - wz);
      if (dist <= s.r && dist < bd) { bd = dist; best = { ...s, wx, wz }; }
    }
    return best;
  }

  // ------------------------------------------------------------ frame

  /** `beat`: what the room hears (DjGame.roomBeat) or null for the house beat. */
  update(dt: number, beat: { phase: number; bpm: number; level: number } | null = null): void {
    const step = Math.min(dt, 0.1);
    this.clock += step;
    if (this.styleTick++ % 20 === 0) this.style.publish(); // STORES3: a loaded or new game puts its own clothes back on
    if (this.venueFronts.size && this.venueTick++ % 20 === 0) { const hr = this.d.getHour(); for (const ext of this.venueFronts.values()) ext.update(hr, (f) => this.d.inventory.hasFlag(f)); }
    if (this.clubLamp) (this.clubLamp.material as THREE.MeshBasicMaterial).color.set(this.doorOpen('club') ? '#2cff72' : '#552222');
    if (this.st !== 'inside') this.waxFront?.update(step, this.d.getHour());
    for (const [id, front] of this.ownFronts) front.setOpen(this.doorOpen(id), this.d.getHour());
    if (this.st === 'fadingIn' || this.st === 'fadingOut') {
      this.fadeT += step;
      if (!this.swapped && this.fadeT >= FADE_SECONDS) this.swap();
      if (this.fadeT >= FADE_SECONDS * 2) { this.st = this.pending ? 'inside' : 'outside'; this.fadeT = 0; this.swapped = false; this.d.onFade?.(0); }
      else this.d.onFade?.(this.fadeAlpha());
    }
    const room = this.cur ? this.rooms.get(this.cur) : undefined;
    if (room && this.st !== 'outside') {
      const bpm = beat?.bpm ?? 124;
      let phase: number;
      if (beat) phase = beat.phase; else phase = (this.clock * bpm / 60) % 1;
      if (phase < this.lastPhase - 0.5) this.beatIndex++;
      this.lastPhase = phase;
      const b: Beat = { phase, bpm, level: beat ? beat.level : 0.7, index: this.beatIndex, dark: this.dark };
      room.update(this.clock, b);
      roomGuests.current?.update(step, this.clock, b);
    }
  }

  private fadeAlpha(): number {
    if (this.st !== 'fadingIn' && this.st !== 'fadingOut') return 0;
    const t = this.fadeT / FADE_SECONDS;
    return t < 1 ? t : Math.max(0, 2 - t);
  }

  /** Leaves the room in use (if any) and takes up `room`. */
  private use(room: Room | null): void {
    if (this.active === room) return;
    this.showTrains?.();
    this.showTrains = room && this.cur && offMap(INTERIORS[this.cur]) ? hideTrains(this.d.scene) : null;
    this.active?.leave?.();
    if (this.active) roomGuests.current?.leave();
    this.active = room;
    roomCam.mirror = null;
    this.style.dropTrial(); // STORES3: what was not paid for stays in the shop
    room?.enter?.();
    if (room) roomGuests.current?.enter(room.id, room, this.d.materials);
  }

  private begin(target: InteriorId | null, at?: Spot['at']): void {
    this.arrive = at;
    playerSeat.current = null; this.takes = null;
    this.pending = target;
    this.st = target ? 'fadingIn' : 'fadingOut';
    this.fadeT = 0; this.swapped = false;
    if (target) this.cur = target;
  }

  /** At full black: teleport and swap what is visible. */
  private swap(): void {
    this.swapped = true;
    // INSIDE2: sitting somewhere: the same room, the clock moved on, nobody moved
    if (this.waiting) { this.d.onWait?.(this.waiting); this.waiting = 0; playerSeat.current = this.takes; this.takes = null; return; }
    if (this.pending) {
      const id = this.pending; const def = INTERIORS[id];
      let room = this.rooms.get(id);
      if (!room) {
        room = buildRoom(id, { world: this.d.world, materials: this.d.materials, dancerCount: this.d.dancerCount, getHour: this.d.getHour, onPlay: this.d.onPlay,
          fx: { fade: (a) => this.d.onFade?.(a), say: (t) => this.d.onMessage?.(t), wait: (h) => this.d.onWait?.(h) } });
        room.group.position.set(def.origin.x, 0, def.origin.z);
        this.root.add(room.group); this.rooms.set(id, room);
      }
      for (const [rid, r] of this.rooms) r.group.visible = rid === id;
      this.use(room);
      roomCam.current = room.camera ? offsetRoomCam(room.camera, def.origin.x, def.origin.z) : null;
      const at = this.arrive ?? room.spawn;
      this.d.teleport(def.origin.x + at.x, def.origin.z + at.z, at.heading);
      this.d.events?.emit('interior:entered', { id: EVENT_ID[id] });
      this.d.onChange?.(id);
    } else {
      const id = this.cur!; const def = INTERIORS[id];
      for (const r of this.rooms.values()) r.group.visible = false;
      this.use(null);
      roomCam.current = null;
      const out = this.outsideOf(def); this.d.teleport(out.x, out.z, out.heading);
      this.d.events?.emit('interior:exited', { id: EVENT_ID[id] });
      this.cur = null;
      this.d.onChange?.(null);
    }
  }

  // ------------------------------------------------------------ doors on the street

  /** A sign board that glows (emissive copy of the sign texture) so it stays readable at dusk and from far down the block. */
  private litSign(text: string, bg: string, fg: string, glow = 0.85): THREE.Material {
    const base = this.d.materials.sign(text, bg, fg);
    const m = base.clone() as THREE.MeshStandardMaterial;
    if ('emissive' in m && m.map) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = glow; }
    m.side = THREE.DoubleSide;
    return m;
  }

  private buildDoor(id: InteriorId): void {
    const own = INTERIORS[id].front?.(INTERIORS[id].door);
    if (own) { own.setOpen(this.doorOpen(id), this.d.getHour()); this.ownFronts.set(id, own); this.root.add(own.group); this.doors.set(id, own.group); return; }
    if (INTERIORS[id].build) return; // INSIDE1: the shop front on the street already has its door
    const vid = venueOfInterior(id);
    if (vid) {
      const ext = buildVenueExterior(vid, INTERIORS[id].door, this.d.materials);
      ext.update(this.d.getHour(), (f) => this.d.inventory.hasFlag(f));
      this.venueFronts.set(id, ext); this.root.add(ext.group); this.doors.set(id, ext.group);
      return;
    }
    const def = INTERIORS[id]; const dr = def.door;
    if (id === 'home') { // one small sign; the map, the pointer and the green awning do the rest
      const h = buildHomeDoor(dr, this.litSign(def.sign, '#24573d', '#fff3c4', 0.4)); h.name = 'door-home';
      this.root.add(h); this.doors.set(id, h);
      return;
    }
    const g = new THREE.Group(); g.name = `door-${id}`;
    if (id === 'deli') { // WAXSHOP: a whole shop front, and its record turns
      this.waxFront = buildWaxFront(dr); g.add(this.waxFront.group);
      this.root.add(g); this.doors.set(id, g);
      return;
    }
    const alongX = dr.outX === 0; // door in a z-facing wall: wide along x
    const W = 1.1, T = 0.14;
    const sx = alongX ? W : T, sz = alongX ? T : W;
    const leaf = id === 'club' ? '#3a3d42' : '#6b4226';
    g.add(box(sx, 2.1, sz, leaf, dr.x, 1.05, dr.z));
    const fw = alongX ? W + 0.3 : 0.2, fz = alongX ? 0.2 : W + 0.3;
    // the frame's face stands 4 cm behind the leaf's: on one plane they fought, and the door showed a wedge of the other colour
    g.add(box(fw, 2.3, fz, id === 'club' ? '#2a2c30' : '#2b2118', dr.x - dr.outX * 0.07, 1.15, dr.z - dr.outZ * 0.07));
    if (id === 'club') {
      // unmarked steel door; a tiny status lamp beside the handle (green when open)
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#552222', fog: false }));
      lamp.position.set(dr.x + (alongX ? 0.7 : dr.outX * 0.12), 1.5, dr.z + (alongX ? dr.outZ * 0.12 : 0.7));
      this.clubLamp = lamp; g.add(lamp);
    } else {
      g.add(box(0.14, 0.14, 0.02, '#e7d27a', dr.x + (alongX ? 0 : dr.outX * 0.09), 1.75, dr.z + (alongX ? dr.outZ * 0.09 : 0)));
    }
    this.root.add(g); this.doors.set(id, g);
  }

  dispose(): void {
    this.use(null);
    playerSeat.current = null;
    roomCam.current = null;
    this.d.scene.remove(this.root);
    this.root.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); });
  }
}
