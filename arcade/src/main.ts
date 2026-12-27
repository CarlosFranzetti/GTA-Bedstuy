/** ARCADE: Pedro walks round a basement arcade; the machines play. The two games run in this page, so the tubes show them live. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { adoptRocket, buildRocketPerson, readBakedHands, rocketCount, type RocketEntry } from '@/entities/models/rocketPeople';
import { AnimController } from '@/entities/anim/controller';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { buildCabinet, type Cabinet } from './cabinet';
import { buildRoom, ROOM, type Solid } from './room';
import * as art from './art';
import { phonyix } from './phonyix';
import { stab } from './stab';
import { PAY, Quarter } from './quarter';
import pedroFile from 'virtual:pedro';
import losFile from 'virtual:los';
import berserkerFile from 'virtual:berserker';
import promoterFile from 'virtual:promoter';

type Mode = 'walk' | 'pay' | 'in' | 'phonyix' | 'aass' | 'stab' | 'out';
interface Machine { id: 'phonyix' | 'aass' | 'stab' | 'dead'; name: string; say: string; cab: Cabinet; solid: Solid; stand: THREE.Vector3; slot: THREE.Vector3; pay: THREE.Vector3; side: THREE.Vector3; out: THREE.Vector3; look: THREE.Vector3; eye: THREE.Vector3 }
const W = window as unknown as { __mode: Mode; __key: (e: KeyboardEvent, down: boolean) => void; Game: { pause(v: boolean): void; state: string; paused: boolean }; SFX?: { setMuted(b: boolean): void; muted: boolean } };
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v)), smooth = (k: number): number => k * k * (3 - 2 * k);
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

async function person(which: number): Promise<{ group: THREE.Object3D; anim: AnimController; quarter: Quarter }> {
  const file = [pedroFile, losFile, berserkerFile, promoterFile][which], bytes = Uint8Array.from(atob(file.glb), (c) => c.charCodeAt(0));
  const keep = window.createImageBitmap; (window as { createImageBitmap?: unknown }).createImageBitmap = undefined; // pictures through <img>: the page's rules allow that and not a fetch of a blob
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(bytes.buffer, ''); window.createImageBitmap = keep;
  adoptRocket(file.entry as unknown as RocketEntry, gltf.scene, await readBakedHands(gltf));
  const m = buildRocketPerson(rocketCount() - 1)!; m.group.traverse((o) => { o.castShadow = true; });
  return { group: m.group, anim: new AnimController(m, PLAYER_GAIT), quarter: new Quarter(m) };
}

// ------------------------------------------------------------------ sound: a room that never quite switches off
const sound = { ctx: null as AudioContext | null, out: null as GainNode | null, muted: false, next: 0,
  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    try { const c = this.ctx = new AudioContext(), out = this.out = c.createGain(); out.gain.value = this.muted ? 0 : 0.5; out.connect(c.destination);
      for (const [f, v, t] of [[60, 0.05, 'sine'], [120, 0.022, 'sawtooth'], [181, 0.006, 'sawtooth']] as const) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = t; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 320; g.gain.value = v; o.connect(l).connect(g).connect(out); o.start(); } } catch { /* a page without sound still works */ } },
  blip(f: number, len: number, v: number, at = 0, type: OscillatorType = 'square'): void { const c = this.ctx; if (!c || !this.out) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len); },
  coin(): void { this.blip(1320, 0.09, 0.12); this.blip(1980, 0.3, 0.12, 0.08); }, clunk(): void { this.blip(90, 0.12, 0.3, 0, 'triangle'); this.blip(1320, 0.07, 0.1, 0.12); this.blip(1760, 0.35, 0.1, 0.2); }, step(): void { this.blip(70 + Math.random() * 25, 0.07, 0.09, 0, 'triangle'); },
  /** far off, somebody's machine plays to nobody */
  room(t: number, loud: number): void { if (!this.ctx || t < this.next) return; this.next = t + 1.2 + Math.random() * 3; const base = [262, 330, 392, 523][Math.floor(Math.random() * 4)]; for (let i = 0; i < 4 + Math.random() * 5; i++) this.blip(base * [1, 1.25, 1.5, 2, 0.75][Math.floor(Math.random() * 5)], 0.1, 0.012 * loud, i * 0.11); },
  mute(v: boolean): void { this.muted = v; if (this.out) this.out.gain.value = v ? 0 : 0.5; } };

async function main(): Promise<void> {
  await Promise.all(['Bungee', 'Lilita One', 'Press Start 2P', 'Permanent Marker'].map((f) => document.fonts.load(`40px "${f}"`, 'PHONYIX')).concat(document.fonts.load('italic 800 40px "Barlow Condensed"', 'STAB')));
  const berk = await stab();
  const touch = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('view'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(touch ? 1.5 : 2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050405'); scene.fog = new THREE.FogExp2('#0c090c', 0.035);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 40), room = buildRoom(), fill = new THREE.PointLight('#ffe6c4', 3.2, 5, 1.6); scene.add(room.group, fill); // the fill keeps his back readable wherever he stands

  const machines: Machine[] = [], solids = [...room.solids]; berk.tick(0);
  const place = (id: Machine['id'], name: string, say: string, cab: Cabinet, x: number, z: number, yaw: number): void => {
    cab.group.position.set(x, 0, z); cab.group.rotation.y = yaw; scene.add(cab.group); cab.group.updateMatrixWorld(true);
    const at = (px: number, py: number, pz: number): THREE.Vector3 => new THREE.Vector3(px, py, pz).applyMatrix4(cab.group.matrixWorld), mid = at(0, 0, cab.depth / 2), solid = { x: mid.x, z: mid.z, hw: cab.width / 2, hd: cab.depth / 2, yaw };
    solids.push(solid); const c = cab.screen.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(cab.screen.getWorldQuaternion(new THREE.Quaternion()));
    machines.push({ id, name, say, cab, solid, stand: at(0, 0, cab.depth + 0.36), slot: at(0.071, 0.625, 0.803), pay: at(-0.1, 0, cab.depth + 0.56), side: at(1.3, 1.24, cab.depth + 0.92), out: at(0, 0, 1).sub(at(0, 0, 0)), look: c, eye: c.clone().addScaledVector(n, 0.8) });
  };
  const tube = $<HTMLCanvasElement>('game');
  place('phonyix', 'PHONYIX', 'Play', buildCabinet({ width: 0.68, body: '#1c0a34', trim: '#ff8a1c', ball: '#ffd23c', lit: true, live: phonyix.tube, screen: { w: 0.395, h: 0.655 }, art: { side: art.phonyixSide(), marquee: art.phonyixMarquee(), bezel: art.phonyixBezel(), panel: art.phonyixPanel() } }), -1.85, -4.36, 0.2);
  place('aass', 'aasssMASTER', 'Play', buildCabinet({ width: 1.34, body: '#2a0c34', trim: '#ff5fa2', ball: '#58c8ff', lit: true, players: 2, live: tube, screen: { w: 1.14, h: 0.641 }, art: { side: art.aassSide(), marquee: art.aassMarquee(), bezel: art.aassBezel(), panel: art.aassPanel() } }), 1.15, -4.36, -0.16);
  place('stab', 'STAB', 'Play', buildCabinet({ width: 1.34, body: '#10181e', trim: '#ff7a2b', ball: '#f3efe6', lit: true, players: 2, live: berk.tube, screen: { w: 1.14, h: 0.641 }, art: { side: berk.side, marquee: berk.marquee, bezel: berk.bezel, panel: berk.panel } }), 3.7, -4.3, -0.4);
  place('dead', 'TADPOLE DASH', 'Kick', buildCabinet({ width: 0.68, body: '#0c3428', trim: '#4ab04a', screen: { w: 0.395, h: 0.655 }, note: art.note(['FROG IS SICK', 'back soon', '- Dee']), art: { side: art.tadpoleSide(), marquee: art.tadpoleMarquee() } }), -5.86, -1.55, Math.PI / 2 - 0.08);
  place('dead', 'something from 1981', 'Kick', buildCabinet({ width: 0.7, body: '#3a2a1c', trim: '#7a5a2a', screen: { w: 0.48, h: 0.38 }, note: art.note(['OUT OF ORDER', '(since March)', '(which March)'], '#e8d8d0'), art: { side: art.oldSide('#6a4a2a'), marquee: art.oldSide('#2a2018') } }), -5.86, 0.15, Math.PI / 2 + 0.05);
  place('dead', 'a machine with no name', 'Kick', buildCabinet({ width: 0.7, body: '#1c2a3a', trim: '#4a5a6a', screen: { w: 0.48, h: 0.38 }, art: { side: art.oldSide('#2a4a5a'), marquee: art.oldSide('#1a1c20') } }), -5.86, 1.85, Math.PI / 2 - 0.06);

  let him = await person(0), mate = await person(1); const promoter = await person(3); promoter.group.position.set(-4.3, 0, -3.2); promoter.group.rotation.y = Math.PI + 0.6; for (let i = 0; i < 90; i++) promoter.anim.update(1 / 60, { speed: 0 }); solids.push({ x: -4.3, z: -3.2, hw: 0.17, hd: 0.17, yaw: 0 }); scene.add(promoter.group, promoter.quarter.coin); const berserker = await person(2); berserker.group.position.set(5.0, 0, -2.75); berserker.group.rotation.y = Math.PI - 0.75; for (let i = 0; i < 200; i++) berserker.anim.update(1 / 60, { speed: 0 }); solids.push({ x: 5.0, z: -2.75, hw: 0.15, hd: 0.15, yaw: 0 }); scene.add(berserker.group, berserker.quarter.coin); scene.add(him.group, him.quarter.coin, mate.group, mate.quarter.coin);
  /** whoever you are not stands about by the games he made */
  const stay = { x: -0.42, z: -2.95, yaw: 0.35, solid: { x: 0, z: 0, hw: 0.15, hd: 0.15, yaw: 0 } as Solid }; const park = (x: number, z: number, yaw: number): void => { stay.x = stay.solid.x = x; stay.z = stay.solid.z = z; stay.yaw = yaw; mate.group.position.set(x, 0, z); mate.group.rotation.y = yaw; }; solids.push(stay.solid);
  const p = { x: 2.6, z: 2.3, h: Math.PI + 0.35 + Math.PI, speed: 0, vx: 0, vz: 0, stride: 0 }, look = { yaw: 0.42, pitch: 0.13, dist: 2.7, idle: 9 };
  const keys = new Set<string>(), stick = { x: 0, y: 0 }; let mode: Mode = W.__mode = 'walk', near: Machine | null = null, k = 0, target: Machine | null = null, coins = 3, found = 0, pt = 0, clunked = false, toastT = 0, kicks = 0;
  const camFrom = new THREE.Vector3(), lookFrom = new THREE.Vector3(), lookAt = new THREE.Vector3(), eye = new THREE.Vector3(), spare = new THREE.Vector3();

  const swap = (): void => { if (mode !== 'walk') return; const { x, z, yaw } = stay; [him, mate] = [mate, him]; park(p.x, p.z, p.h); p.x = x; p.z = z; p.h = yaw; p.speed = 0; los = !los; $('swap').textContent = los ? 'Be Pedro' : 'Be Los Fiesta'; say(los ? 'You are Los Fiesta. You made two of these.' : 'You are Pedro.'); look.idle = 0; };
  let los = false; park(-0.42, -2.95, Math.PI + 0.35);
  const say = (t: string): void => { $('toast').textContent = t; $('toast').className = 'on'; toastT = 3.2; };
  const purse = (): void => { $('coins').textContent = String(coins); };
  const set = (m: Mode): void => { mode = W.__mode = m; document.body.dataset.mode = m; };
  const inside = (): boolean => mode === 'phonyix' || mode === 'aass' || mode === 'stab';

  function play(): void {
    if (mode !== 'walk' || !near) return; sound.start();
    if (near.id === 'dead') { sound.blip(60, 0.2, 0.4, 0, 'triangle'); say(['Nothing. It has been dead for years.', 'Something rattles inside. Not a quarter.', 'The machine takes it personally.', 'Dee, from upstairs: "I HEARD THAT."'][kicks++ % 4]); return; }
    if (coins > 0) coins--; else { sound.blip(60, 0.2, 0.4, 0, 'triangle'); say('Out of quarters. You hit it on the side and it gives you one.'); }
    purse(); if (near.id === 'phonyix' && !document.fullscreenElement) { try { void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch { /* the game still fills the window */ } }
    target = near; pt = -1.4; k = 0; clunked = false; camFrom.copy(camera.position); lookFrom.copy(lookAt); set('pay');
  }
  function leave(): void {
    if (!inside()) return; if (mode === 'phonyix') phonyix.close(); else if (mode === 'aass') W.Game.pause(true);
    k = 0; set('out'); keys.clear(); try { if (document.fullscreenElement) void document.exitFullscreen(); } catch { /* fine */ }
  }
  function full(): void { try { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => say('Full screen is off in this window. Open the page on its own.')); } catch { say('Full screen is off in this window.'); } }

  // ---- hands. The gate in index.html lets keys through to aasssMASTER only while it is being played
  const credits = (on: boolean): void => { $('credits').classList.toggle('on', on); keys.clear(); if (on) $('back').focus(); };
  $('who').onclick = () => credits(true); $('back').onclick = () => credits(false);
  W.__key = (e, down) => {
    if ($('credits').classList.contains('on')) { e.stopImmediatePropagation(); if (down && e.code === 'Escape') credits(false); return; }
    if (down) sound.start();
    if (inside() && down && (e.code === 'Escape' || e.code === 'KeyQ')) { e.preventDefault(); e.stopImmediatePropagation(); leave(); return; }
    if (inside() && down && e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) full(); return; }
    if (mode === 'aass') return;
    e.stopImmediatePropagation(); if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (mode === 'phonyix') { phonyix.key(e, down); return; } if (mode === 'stab') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!down) { keys.delete(e.code); return; } if (e.repeat) return; keys.add(e.code);
    if (['KeyE', 'Enter', 'Space'].includes(e.code)) play(); else if (e.code === 'KeyF') full(); else if (e.code === 'KeyM') mute();
  };
  const mute = (): void => { const v = !sound.muted; sound.mute(v); phonyix.muted = v; W.SFX?.setMuted(v); $('mute').textContent = v ? 'Sound on' : 'Sound off'; };
  addEventListener('blur', () => keys.clear());
  const view = $('view'); let drag: { id: number; x: number; y: number; stick: boolean; moved: number } | null = null, second: { id: number; x: number; y: number } | null = null;
  view.addEventListener('pointerdown', (e) => { sound.start(); view.setPointerCapture(e.pointerId); const s = touch && e.clientX < innerWidth * 0.45; if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, stick: s, moved: 0 }; if (s) { $('stick').style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; } } else if (!second) second = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointermove', (e) => {
    const orbit = (dx: number, dy: number): void => { look.yaw -= dx * 0.0055; look.pitch = clamp(look.pitch + dy * 0.004, -0.25, 0.75); look.idle = 0; };
    if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (drag.stick) { const l = Math.max(48, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = dy / l; ($('stick').firstElementChild as HTMLElement).style.transform = `translate(${stick.x * 38}px,${stick.y * 38}px)`; } else { orbit(dx, dy); drag.x = e.clientX; drag.y = e.clientY; } } else if (second && e.pointerId === second.id) { orbit(e.clientX - second.x, e.clientY - second.y); second.x = e.clientX; second.y = e.clientY; }
  });
  const up = (e: PointerEvent): void => { if (drag?.id === e.pointerId) { drag = null; stick.x = stick.y = 0; $('stick').style.opacity = '0'; } if (second?.id === e.pointerId) second = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', (e) => { look.dist = clamp(look.dist + e.deltaY * 0.002, 1.5, 4); e.preventDefault(); }, { passive: false });
  $('act').onclick = play; $('leave').onclick = leave; $('full').onclick = full; $('mute').onclick = mute; $('swap').onclick = swap;
  const big = $<HTMLCanvasElement>('big'), stage = $('phonyix');
  stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); phonyix.pointer('down', e.clientX); }); stage.addEventListener('pointermove', (e) => phonyix.pointer('move', e.clientX)); stage.addEventListener('pointerup', (e) => phonyix.pointer('up', e.clientX)); stage.addEventListener('pointercancel', (e) => phonyix.pointer('up', e.clientX));
  const url = (c: HTMLCanvasElement): string => `url(${c.toDataURL('image/jpeg', 0.8)})`; document.documentElement.style.setProperty('--ph', url(art.phonyixSide())); document.documentElement.style.setProperty('--aa', url(art.aassMarquee())); document.documentElement.style.setProperty('--st', `url(${berk.url})`);
  const fit = (): void => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 74 : 58; camera.updateProjectionMatrix(); phonyix.fit(); }; addEventListener('resize', fit); fit();

  function walk(dt: number): void {
    const on = (...c: string[]): number => (c.some((x) => keys.has(x)) ? 1 : 0); let mx = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + stick.x, mz = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp') + stick.y;
    const l = Math.hypot(mx, mz), run = on('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > 0.93, want = mode === 'walk' && l > 0.12 ? (run ? 3.3 : 1.55) * Math.min(1, l) : 0;
    p.speed += (want - p.speed) * (1 - Math.exp(-(want > p.speed ? 7 : 11) * dt)); let yawRate = 0;
    if (want) { mx /= l; mz /= l; const s = Math.sin(look.yaw), c = Math.cos(look.yaw), dx = mx * c + mz * s, dz = -mx * s + mz * c, d = turn(p.h, Math.atan2(-dx, -dz)), step = clamp(d, -9 * dt, 9 * dt); p.h += step; yawRate = step / dt; }
    const fx = -Math.sin(p.h), fz = -Math.cos(p.h), ox = p.x, oz = p.z; p.x = clamp(p.x + fx * p.speed * dt, -ROOM.x + 0.3, ROOM.x - 0.3); p.z = clamp(p.z + fz * p.speed * dt, -ROOM.z + 0.3, ROOM.z - 0.3);
    for (const b of solids) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = (p.x - b.x) * c - (p.z - b.z) * s, lz = (p.x - b.x) * s + (p.z - b.z) * c, qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd); let ex = lx - qx, ez = lz - qz; const e = Math.hypot(ex, ez), R = 0.27; if (e >= R) continue; if (e < 1e-4) { ex = 0; ez = 1; } else { ex /= e; ez /= e; } const nx = qx + ex * R, nz = qz + ez * R; p.x = b.x + nx * c + nz * s; p.z = b.z - nx * s + nz * c; }
    const real = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3); p.stride += real * dt; if (p.stride > 0.78) { p.stride = 0; sound.step(); }
    him.anim.update(dt, { speed: Math.min(p.speed, real + 0.05), yawRate }); him.group.position.set(p.x, 0, p.z); him.group.rotation.y = p.h;
    look.idle += dt; if (want && look.idle > 1.4) look.yaw += clamp(turn(look.yaw, p.h), -1, 1) * Math.min(1, dt * 0.9) * (Math.abs(mx) > 0.3 || mz < 0 ? 1 : 0);
    near = null; let best = 0.75; for (const m of machines) { const d = Math.hypot(p.x - m.stand.x, p.z - m.stand.z); if (d < best) { best = d; near = m; } }
    for (const q of room.quarters) if (q.visible && Math.hypot(q.position.x - p.x, q.position.z - p.z) < 0.42) { q.visible = false; coins++; found++; purse(); sound.coin(); say(found === room.quarters.length ? 'That was the last one. The floor is officially clean.' : ['A quarter. Sticky, but legal.', 'A quarter, 1984. Good year.', 'A quarter. Do not ask what it was stuck to.'][found % 3]); }
  }
  function follow(dt: number, snap = false): void {
    const h = 1.42, cp = Math.cos(look.pitch), sx = Math.cos(look.yaw) * 0.55, sz = -Math.sin(look.yaw) * 0.55; lookAt.lerp(spare.set(p.x + sx, h, p.z + sz), snap ? 1 : 1 - Math.exp(-12 * dt));
    let d = look.dist; const vx = Math.sin(look.yaw) * cp, vz = Math.cos(look.yaw) * cp, vy = Math.sin(look.pitch), lim = (o: number, v: number, m: number): void => { if (Math.abs(v) > 1e-4) { const t = ((v > 0 ? m : -m) - o) / v; if (t > 0) d = Math.min(d, t); } }; lim(lookAt.x, vx, ROOM.x - 0.18); lim(lookAt.z, vz, ROOM.z - 0.18);
    d = Math.max(0.55, d); eye.set(lookAt.x + vx * d, clamp(lookAt.y + 0.1 + vy * d, 0.25, ROOM.h - 0.2), lookAt.z + vz * d); camera.position.lerp(eye, snap ? 1 : 1 - Math.exp(-14 * dt)); camera.lookAt(lookAt); fill.position.set(camera.position.x, Math.min(2.5, camera.position.y + 0.6), camera.position.z);
  }

  /** steps up to the machine (pt below 0), then the coin (pt from 0) */
  function pay(dt: number, m: Machine): void {
    const dx = m.pay.x - p.x, dz = m.pay.z - p.z, d = Math.hypot(dx, dz), face = Math.atan2(m.out.x, m.out.z), before = p.h; k = Math.min(1, k + dt / 1.1);
    if (pt < 0) { pt = Math.min(-1e-3, pt + dt); const v = d > 0.03 ? Math.min(1.25, d * 4 + 0.15) : 0; if (v) { p.x += (dx / d) * Math.min(d, v * dt); p.z += (dz / d) * Math.min(d, v * dt); }
      const want = d > 0.3 ? Math.atan2(-dx, -dz) : face, t = turn(p.h, want); p.h += clamp(t, -6 * dt, 6 * dt); p.speed = v; if ((d <= 0.03 && Math.abs(turn(p.h, face)) < 0.04) || pt > -0.01) { p.x = m.pay.x; p.z = m.pay.z; p.h = face; p.speed = 0; pt = 0; } } else pt += dt;
    him.anim.update(dt, { speed: p.speed, yawRate: turn(before, p.h) / dt }); him.group.position.set(p.x, 0, p.z); him.group.rotation.y = p.h; him.group.updateMatrixWorld(true);
    if (pt >= 0) { him.quarter.pose(pt, m.slot, m.out); if (!clunked && pt >= PAY.push) { clunked = true; sound.clunk(); m.cab.marqueeMat.emissiveIntensity = 3; } } m.cab.marqueeMat.emissiveIntensity += (1.25 - m.cab.marqueeMat.emissiveIntensity) * Math.min(1, dt * 5);
    const e = smooth(k); camera.position.lerpVectors(camFrom, m.side, e); lookAt.lerpVectors(lookFrom, spare.copy(m.slot).addScaledVector(m.out, 0.3).setY(0.93), e); camera.lookAt(lookAt); fill.position.copy(camera.position);
    if (pt >= PAY.back + 0.1) { him.quarter.rest(); m.cab.marqueeMat.emissiveIntensity = 1.25; camFrom.copy(camera.position); lookFrom.copy(lookAt); k = 0; set('in'); }
  }

  let last = performance.now(), t = 0, frame = 0; set('walk'); purse(); follow(0, true);
  const step = (dt: number): void => {
    t += dt; frame++; phonyix.tick(dt * 1000, true); if (!inside() && frame % 2) berk.tick(t);
    for (const m of machines) if (m.cab.screenTexture && (m.id === 'aass' || frame % 2 === 0)) m.cab.screenTexture.needsUpdate = true;
    if (inside()) return;                                    // the room rests while a game fills the window
    for (const tb of room.tubes) { const f = tb.bad ? (Math.sin(t * 1.3) > 0.55 && Math.sin(t * 47) * Math.sin(t * 31) > 0.1 ? 0.45 : 1) : 1; tb.light.intensity = tb.base * f; tb.mat.color.setScalar(0.25 + 0.75 * f); }
    for (const m of machines) if (m.cab.glow) { m.cab.glow.intensity = 1.5 + Math.sin(t * 7 + m.look.x) * 0.15 + Math.random() * 0.1; }
    room.neonMat.opacity = Math.sin(t * 0.9) > 0.985 ? 0.35 : 1; for (const [i, q] of room.quarters.entries()) (q.material as THREE.MeshStandardMaterial).emissiveIntensity = i ? 0.3 + Math.max(0, Math.sin(t * 2.2)) * 0.7 : 0.3;
    mate.anim.update(dt, { speed: 0 }); berserker.anim.update(dt, { speed: 0 }); promoter.anim.update(dt, { speed: 0 }); if (mode === 'walk' || mode === 'out') walk(dt);
    if (mode === 'walk') { follow(dt); sound.room(t, near && near.id !== 'dead' ? 2 : 1); }
    else if (mode === 'pay' && target) pay(dt, target);
    else if (target) {
      k = Math.min(1, k + dt / (mode === 'in' ? 0.95 : 0.7)); const e = smooth(k); him.group.visible = mode === 'in' ? k < 0.3 : k > 0.5; if (mode === 'in') him.anim.update(dt, { speed: 0 });
      if (mode === 'in') { camera.position.lerpVectors(camFrom, target.eye, e); lookAt.lerpVectors(lookFrom, target.look, e); camera.lookAt(lookAt); if (k >= 1) begin(target); }
      else { spare.copy(lookAt); follow(dt, true); camFrom.copy(camera.position); lookFrom.copy(lookAt); camera.position.lerpVectors(target.eye, camFrom, e); spare.lerpVectors(target.look, lookFrom, e); camera.lookAt(spare); if (k >= 1) { set('walk'); him.group.visible = true; look.idle = 0; target = null; } }
    }
    const a = $('act'); a.className = mode === 'walk' && near ? 'on' : ''; if (near) a.innerHTML = `<b>${touch ? 'Tap' : 'E'}</b> `, a.append(`${near.say} ${near.name}`);
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = '';
    renderer.render(scene, camera);
  };
  function begin(m: Machine): void {
    if (m.id === 'phonyix') { set('phonyix'); phonyix.open(big); } else if (m.id === 'stab') { set('stab'); $('fly').focus({ preventScroll: true }); } else { set('aass'); dispatchEvent(new Event('resize')); if (W.SFX) W.SFX.setMuted(sound.muted); if (W.Game.paused) W.Game.pause(false); }
  }
  const loop = (now: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; if (!(window as unknown as { __hold?: boolean }).__hold) step(dt); };
  $('load').remove(); requestAnimationFrame(loop);
  (window as unknown as { __arcade: unknown }).__arcade = { fill, cast: { get you() { return him.group; }, get mate() { return mate.group; }, berserker: berserker.group, promoter: promoter.group }, step, p, look, machines, renderer, camera, scene, play, leave, get mode() { return mode; }, get near() { return near?.name ?? null; }, keys, phonyix, snap: () => follow(0, true) };
}
main().catch((e: unknown) => { const l = document.getElementById('load'); if (l) l.textContent = 'The arcade could not open: ' + String((e as Error)?.message ?? e); console.error(e); });
