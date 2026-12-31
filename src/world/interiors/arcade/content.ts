/**
 * ARCADEIN: the room as the arcade page dresses it (arcade/src, imported as it is): carpet, stained walls, posters, two tired tubes,
 * the neon, the change machine, the rubbish, six cabinets with their painted art. Loaded on the first visit only.
 */
import * as THREE from 'three';
import { buildCabinet, type CabinetOptions } from '../../../../arcade/src/cabinet';
import { buildRoom } from '../../../../arcade/src/room';
import * as art from '../../../../arcade/src/art';
import * as more from '../../../../arcade/src/art-more';
import { phonyix } from '../../../../arcade/src/phonyix';
import { stab } from '../../../../arcade/src/stab';
import spritesUrl from '../../../../arcade/games/aassmaster/sprites.js?url';
import bungee from '../../../../arcade/fonts/bungee.woff2?url';
import lilita from '../../../../arcade/fonts/lilita-one.woff2?url';
import pressStart from '../../../../arcade/fonts/press-start-2p.woff2?url';
import marker from '../../../../arcade/fonts/permanent-marker.woff2?url';
import barlow from '../../../../arcade/fonts/barlow-condensed-800i.woff2?url';
import { ARCADE_NAME } from '@/game/arcade/config';
import { loadScript } from '@/game/arcade/load';
import { CREDIT } from '@/game/arcade/screen';
import { CABINETS, ROOM_W, cabinetPoint } from './layout';
import { mergeStill } from './merge';

async function fonts(): Promise<void> {
  const list: Array<[string, string, FontFaceDescriptors?]> = [['Bungee', bungee], ['Lilita One', lilita], ['Press Start 2P', pressStart], ['Permanent Marker', marker], ['Barlow Condensed', barlow, { style: 'italic', weight: '800' }]];
  await Promise.all(list.map(async ([name, url, d]) => { try { document.fonts.add(await new FontFace(name, `url(${url})`, d).load()); } catch { /* a system face instead */ } }));
}

/** half size for the big paintings: they are read from two metres off, and the phone has memory to spare for none of it */
function half(c: HTMLCanvasElement): HTMLCanvasElement {
  if (Math.max(c.width, c.height) <= 512) return c;
  const o = document.createElement('canvas'); o.width = c.width >> 1; o.height = c.height >> 1;
  o.getContext('2d')!.drawImage(c, 0, 0, o.width, o.height);
  return o;
}

/** what aasssMASTER shows while nobody plays: its own logo and boss */
function attract(): HTMLCanvasElement {
  return art.canvas(384, 216, (g) => {
    g.fillStyle = '#14061f'; g.fillRect(0, 0, 384, 216); g.imageSmoothingEnabled = false;
    const s = art.sprites(), put = (n: string, x: number, y: number, k: number): void => { const i = s.get(n, 0); if (i) g.drawImage(i, x - (i.width * k) / 2, y - (i.height * k) / 2, i.width * k, i.height * k); };
    put('title_planet', 310, 60, 1.4); put('boss_butt', 260, 130, 1.6); put('player', 70, 140, 2); put('logo', 192, 45, 1);
    g.fillStyle = '#ffd23c'; g.font = '11px "Press Start 2P"'; g.textAlign = 'center'; g.fillText('INSERT COIN', 192, 200);
  });
}

/** ARCADE4: things painted alike share one material, so the bake makes one mesh of them (nine machines, the draws of seven) */
function shareMaterials(root: THREE.Object3D): void {
  const seen = new Map<string, THREE.Material>();
  const one = (m: THREE.Material): THREE.Material => {
    const s = m as THREE.MeshStandardMaterial;
    if (!s.isMeshStandardMaterial || !s.map) return m;
    const key = [s.map.source.uuid, s.color.getHexString(), s.emissive.getHexString(), s.emissiveIntensity, s.roughness, s.metalness, !!s.emissiveMap, s.side].join();
    const had = seen.get(key);
    if (!had) seen.set(key, s);
    return had ?? s;
  };
  root.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material); });
}

/** a small card stuck on the front of a machine: who made it */
const cards = new Map<string, HTMLCanvasElement>();
function plaque(lines: readonly string[]): THREE.Mesh {
  let c = cards.get(lines.join());
  if (!c) cards.set(lines.join(), c = art.canvas(384, 200, (g, w, h) => {
    g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1612'; g.textAlign = 'center';
    g.font = '40px "Permanent Marker"'; g.fillText(lines[0], w / 2, lines.length > 1 ? 66 : 112, w - 20);
    if (lines.length > 1) { g.font = '24px "Permanent Marker"'; g.fillText(lines[1], w / 2, 104, w - 20); g.font = '22px "Permanent Marker"'; g.fillText(lines[2], w / 2, 160, w - 20); }
  }));
  return new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.156), new THREE.MeshStandardMaterial({ map: art.texture(c), roughness: 0.9, emissive: '#ffffff', emissiveMap: art.texture(c), emissiveIntensity: 0.12 }));
}

export async function dressArcade(into: THREE.Group): Promise<{ update(t: number, dt: number): void }> {
  if (!(window as unknown as { Sprites?: unknown }).Sprites) await loadScript(document, spritesUrl);
  await fonts();
  const room = buildRoom(ARCADE_NAME, ROOM_W / 2);
  for (const q of room.quarters) q.removeFromParent();
  // the game already lights rooms from outside (sun, sky): the page's own lamps are turned down, and none casts a shadow
  room.group.traverse((o) => {
    const l = o as THREE.SpotLight;
    if ((o as THREE.HemisphereLight).isHemisphereLight) (o as THREE.HemisphereLight).intensity = 0.5;
    if (l.isSpotLight) { l.castShadow = false; l.intensity = 9; }
  });
  for (const tube of room.tubes) { tube.base = 6; tube.light.intensity = 6; }
  const still = new THREE.Group(); // everything that never moves, to be baked together
  still.add(room.group);

  // the four players have the same glass and panel; only the sides, marquee and card on the tube tell them apart
  let glass: HTMLCanvasElement | null = null, deck: HTMLCanvasElement | null = null;
  const disc = (no: more.DiscNo, trim: string): CabinetOptions => {
    const a = more.laserArt(no);
    return { width: 0.7, body: '#14101c', trim, ball: '#e8e0c8', lit: true, live: a.screen, screen: { w: 0.48, h: 0.36 }, art: { side: half(a.side), marquee: half(a.marquee), bezel: (glass ??= half(a.bezel)), panel: (deck ??= half(a.panel)) } };
  };
  const berk = await stab();
  berk.tick(0);
  const tube = attract();
  const specs: Record<string, () => CabinetOptions> = {
    phonyix: () => ({ width: 0.68, body: '#1c0a34', trim: '#ff8a1c', ball: '#ffd23c', lit: true, live: phonyix.tube, screen: { w: 0.395, h: 0.655 }, art: { side: half(art.phonyixSide()), marquee: half(art.phonyixMarquee()), bezel: half(art.phonyixBezel()), panel: half(art.phonyixPanel()) } }),
    aass: () => ({ width: 1.34, body: '#2a0c34', trim: '#ff5fa2', ball: '#58c8ff', lit: true, players: 2, live: tube, screen: { w: 1.14, h: 0.641 }, art: { side: half(art.aassSide()), marquee: half(art.aassMarquee()), bezel: half(art.aassBezel()), panel: half(art.aassPanel()) } }),
    stab: () => ({ width: 1.34, body: '#10181e', trim: '#ff7a2b', ball: '#f3efe6', lit: true, players: 2, live: berk.tube, screen: { w: 1.14, h: 0.641 }, art: { side: half(berk.side), marquee: half(berk.marquee), bezel: half(berk.bezel), panel: half(berk.panel) } }),
    tadpole: () => ({ width: 0.68, body: '#0c3428', trim: '#4ab04a', ball: '#b8f04a', lit: true, live: more.tadpoleScreen(), screen: { w: 0.395, h: 0.655 }, art: { side: half(art.tadpoleSide()), marquee: half(art.tadpoleMarquee()), bezel: half(more.tadpoleBezel()), panel: half(more.tadpolePanel()) } }),
    terry: () => ({ width: 0.7, body: '#2a1030', trim: '#ff4b57', ball: '#ffd93d', lit: true, live: more.terryScreen(), screen: { w: 0.395, h: 0.655 }, art: { side: half(more.terrySide()), marquee: half(more.terryMarquee()), bezel: half(more.terryBezel()), panel: half(more.terryPanel()) } }),
    ld1: () => disc('ONE', '#38c0c8'),
    ld2: () => disc('TWO', '#e8a72c'),
    ld3: () => disc('THREE', '#6ad05a'),
    ld4: () => disc('FOUR', '#b07cff'),
  };
  const lives: Array<{ tex: THREE.CanvasTexture; glow: THREE.PointLight | null }> = [];
  for (const c of CABINETS) {
    const cab = buildCabinet({ ...specs[c.id](), lean: true });
    cab.group.position.set(c.x, 0, c.z); cab.group.rotation.y = c.yaw;
    // two lights a cabinet is more than the game's rooms can carry: one glow each, no marquee lamp
    if (cab.marqueeLight) cab.group.remove(cab.marqueeLight);
    // the four later machines show a still card: no lamp of their own and nothing to upload again
    if (c.id === 'phonyix' || c.id === 'aass' || c.id === 'stab') { if (cab.screenTexture) lives.push({ tex: cab.screenTexture, glow: cab.glow }); }
    else if (cab.glow) cab.group.remove(cab.glow);
    still.add(cab.group);
    {
      const p = plaque(CREDIT[c.id]), at = cabinetPoint(c, 0, 0.806);
      p.position.set(at.x, 0.56, at.z); p.rotation.y = c.yaw;
      still.add(p);
    }
  }
  shareMaterials(still);
  mergeStill(still, new Set<THREE.Material>([room.neonMat, ...room.tubes.map((t) => t.mat)]));
  into.add(still);
  let frame = 0;
  return {
    update(t, dt) {
      frame++;
      if (dt > 0 && phonyix.on === false) phonyix.tick(dt * 1000, true);
      if (frame % 3 === 0) { berk.tick(t); for (const l of lives) l.tex.needsUpdate = true; }
      for (const tb of room.tubes) { const f = tb.bad ? (Math.sin(t * 1.3) > 0.55 && Math.sin(t * 47) * Math.sin(t * 31) > 0.1 ? 0.45 : 1) : 1; tb.light.intensity = tb.base * f; tb.mat.color.setScalar(0.25 + 0.75 * f); }
      for (const l of lives) if (l.glow) l.glow.intensity = 1 + Math.sin(t * 7) * 0.1;
      room.neonMat.opacity = Math.sin(t * 0.9) > 0.985 ? 0.35 : 1;
    },
  };
}
