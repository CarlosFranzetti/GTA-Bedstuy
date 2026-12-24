/**
 * The review deck's "Turn it around" viewer: the game's own builders, one model at a time.
 * Built by build.mjs into viewer.js, loaded only when a model is first opened. Words on screen: short and plain.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODELS, type Model, type ModelRef } from './models';

interface Card { id: string; title: string; model?: ModelRef; audio?: unknown; lines?: Array<{ t: string }> }
export interface Host {
  card(id: string): Card | undefined;
  soundUrl(card: Card): Promise<string>;
  mark(id: string): { vote?: string; note?: string };
  vote(id: string, v: 'up' | 'down'): void;
  note(id: string, text: string): void;
  closed(): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: Array<Node | string>): HTMLElementTagNameMap[K] => {
  const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n;
};

let ui: ReturnType<typeof makeUi> | null = null;
export async function open(card: Card, host: Host): Promise<void> {
  ui ??= makeUi();
  await ui.show(card, host);
}

function makeUi() {
  let host: Host, card: Card, model: Model | null = null, gen = 0;
  const on = { textures: true, wire: false, night: false, voice: true, turn: !matchMedia('(prefers-reduced-motion: reduce)').matches };

  // ---------------------------------------------------------------- the page
  const canvas = el('canvas', { id: 'v3d', tabIndex: 0 });
  canvas.setAttribute('aria-label', 'The model. Drag to turn, pinch or scroll to zoom. Arrow keys turn, plus and minus zoom.');
  const title = el('h2', { id: 'vtitle' });
  const busy = el('p', { id: 'vbusy', className: 'vmsg' }); busy.setAttribute('role', 'status');
  const tris = el('small', { id: 'vtris' });
  const close = el('button', { className: 'vbtn', id: 'vclose', textContent: 'Close' });
  const sw = (key: keyof typeof on, label: string): HTMLButtonElement => {
    const b = el('button', { className: 'vbtn', textContent: label }); b.dataset.sw = key; b.setAttribute('aria-pressed', String(on[key]));
    b.onclick = () => { on[key] = !on[key]; b.setAttribute('aria-pressed', String(on[key])); apply(); };
    return b;
  };
  const reset = el('button', { className: 'vbtn', id: 'vreset', textContent: 'Reset view' });
  const texBtn = el('button', { className: 'vbtn', id: 'vtexbtn', textContent: 'See textures' });
  const picks = el('div', { id: 'vpicks' });
  const sounds = el('div', { id: 'vsound' });
  const thumbs = el('div', { id: 'vthumbs', hidden: true });
  const up = el('button', { className: 'vbtn', id: 'vup', textContent: 'Keep it' }), down = el('button', { className: 'vbtn', id: 'vdown', textContent: 'Change it' });
  const noteBox = el('textarea', { id: 'vnote', placeholder: 'What works, what to change' }); noteBox.setAttribute('aria-label', 'Note');
  const audio = el('audio');
  const big = el('canvas', { id: 'vbig' });
  const bigName = el('span'), bigClose = el('button', { className: 'vbtn', textContent: 'Back' });
  const zoomIn = el('button', { className: 'vbtn', textContent: '+' }), zoomOut = el('button', { className: 'vbtn', textContent: '-' });
  zoomIn.setAttribute('aria-label', 'Zoom in'); zoomOut.setAttribute('aria-label', 'Zoom out');
  const bigBox = el('div', { id: 'vbigbox', hidden: true }, el('div', { className: 'vbar' }, bigName, zoomOut, zoomIn, bigClose), big);
  const dlg = el('dialog', { id: 'viewer' },
    el('div', { className: 'vbar' }, title, close),
    el('div', { id: 'vbody' },
      el('div', { id: 'vstage' }, canvas, busy),
      el('div', { id: 'vside' },
        picks,
        el('div', { className: 'vrow' }, sw('textures', 'Textures'), sw('wire', 'Wireframe'), sw('night', 'Night'), sw('turn', 'Auto turn'), sw('voice', 'Voice'), reset),
        sounds,
        el('div', { className: 'vrow' }, texBtn, tris),
        thumbs,
        el('div', { className: 'vrow' }, up, down),
        noteBox)),
    bigBox);
  dlg.setAttribute('aria-labelledby', 'vtitle');
  dlg.append(audio);
  document.body.append(dlg);

  // ---------------------------------------------------------------- the 3D
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2), hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6a5a48, 0.8);
  scene.add(sun, hemi, sun.target);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x77746e, roughness: 1 }));
  scene.add(floor);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 2000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.autoRotateSpeed = 1.2; controls.screenSpacePanning = true; controls.maxPolarAngle = Math.PI * 0.52;
  let dirty = true, raf = 0, radius = 2;
  controls.addEventListener('change', () => { dirty = true; });
  const loop = (): void => {
    raf = requestAnimationFrame(loop);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; }
    controls.update();
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  };
  const home = (): void => {
    const c = model!.centre, aspect = Math.max(0.3, canvas.clientWidth / Math.max(1, canvas.clientHeight));
    const half = THREE.MathUtils.degToRad(camera.fov / 2), fit = (model!.fill ?? 1) * radius / Math.sin(Math.min(half, Math.atan(Math.tan(half) * aspect)));
    const dir = new THREE.Vector3(...(model!.from ?? [-0.6, 0.28, -0.75])).normalize();
    controls.target.copy(c); camera.position.copy(c).addScaledVector(dir, fit * (aspect < 1 ? 1.02 : 0.92));
    camera.near = Math.max(0.02, radius / 200); camera.far = radius * 60; camera.updateProjectionMatrix();
    controls.minDistance = radius * 0.15; controls.maxDistance = fit * 2.5; controls.update(); dirty = true;
  };

  // ---------------------------------------------------------------- switches
  const originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const clays = new Map<string, THREE.Material>();
  const clayFor = (m: THREE.Material): THREE.Material => {
    const map = (m as THREE.MeshStandardMaterial).map, cut = m.alphaTest > 0 && !!map;
    const tree = cut && /:real$/.test(m.name); // the trees pick their leaf from one sheet in their own shader: keep that part
    const key = `${m.side}:${cut ? map!.uuid : ''}`;
    let c = clays.get(key) as THREE.MeshStandardMaterial | undefined;
    if (!c) {
      c = new THREE.MeshStandardMaterial({ color: 0xc0a591, roughness: 0.82, side: m.side });
      if (cut) { // leaves, fences and hair keep their outline: only the picture's see-through part is used
        c.map = map; c.alphaTest = m.alphaTest;
        c.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;'); };
        c.customProgramCacheKey = () => 'clay-cut';
        if (tree) {
          c.vertexColors = m.vertexColors;
          c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;').replace('#include <color_fragment>', ''); };
          c.customProgramCacheKey = () => 'clay-tree';
        }
      }
      clays.set(key, c);
    }
    return c;
  };
  const meshes = (): THREE.Mesh[] => { const out: THREE.Mesh[] = []; model?.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };
  const shown = (o: THREE.Object3D): boolean => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function apply(): void {
    for (const m of meshes()) {
      let orig = originals.get(m); if (!orig) originals.set(m, orig = m.material);
      const list = Array.isArray(orig) ? orig : [orig];
      const use = on.textures || m.userData.lamp ? list : list.map(clayFor); // signal lamps stay lit
      for (const x of list) (x as THREE.MeshStandardMaterial).wireframe = on.wire;
      for (const x of use) (x as THREE.MeshStandardMaterial).wireframe = on.wire;
      m.material = Array.isArray(orig) ? use : use[0];
    }
    const night = on.night;
    light(night);
    model?.setNight?.(night);
    controls.autoRotate = on.turn;
    if (!on.voice) audio.pause();
    for (const b of sounds.querySelectorAll('button')) b.disabled = !on.voice;
    dirty = true;
  }
  /** showroom for cars; the cast sheet's light for people; the game's own noon and night numbers (LightingConfig) for the street */
  function light(night: boolean): void {
    const kind = model?.light, r = radius;
    const [tone, exposure, sunC, sunI, sky, ground, hemiI, envI] =
      kind === 'sheet' ? [night ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping, 1, night ? 0xcfd6e6 : 0xfff2dc, night ? 0.3 : 2.0, 0xbfd8ff, 0x6a5a48, night ? 0.35 : 0.6, night ? 0.12 : 0.55]
      : kind === 'street' ? [THREE.ACESFilmicToneMapping, night ? 1.1 : 1.05, night ? 0xcfd6e6 : 0xffedde, night ? 1.2 : 3, night ? 0x4a5a82 : 0xbccedd, night ? 0x73583c : 0x7b7268, night ? 2 : 0.9, night ? 0.12 : 0.35]
      : [THREE.ACESFilmicToneMapping, 1, 0xfff0d8, night ? 0.18 : 2.2, 0xbfd8ff, 0x6a5a48, night ? 0.28 : 0.8, night ? 0.12 : 0.5];
    renderer.toneMapping = tone as THREE.ToneMapping; renderer.toneMappingExposure = exposure;
    sun.color.set(sunC); sun.intensity = sunI; hemi.color.set(sky); hemi.groundColor.set(ground); hemi.intensity = hemiI; scene.environmentIntensity = envI;
    scene.background = new THREE.Color(night ? 0x0b1222 : 0xa9bfd6);
    if (!model) return;
    // the sun stands on the side the first view looks from, so a front is never only in shade
    const d = new THREE.Vector3(...(model.from ?? [-0.6, 0.28, -0.75])).setY(0).normalize();
    d.applyAxisAngle(new THREE.Vector3(0, 1, 0), kind === 'sheet' ? 0.15 : 0.6).setY(kind === 'sheet' ? 0.75 : 1.1).normalize();
    sun.position.copy(model.centre).addScaledVector(d, r * 3); sun.target.position.copy(model.centre);
  }
  function count(): void {
    let n = 0;
    for (const m of meshes()) {
      if (!shown(m)) continue;
      const g = m.geometry, c = g.index ? g.index.count : g.getAttribute('position')?.count ?? 0;
      n += Math.min(c, g.drawRange.count) / 3 * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1);
    }
    tris.textContent = `${Math.round(n).toLocaleString('en-US')} triangles`;
    tris.dataset.n = String(Math.round(n));
  }

  // ---------------------------------------------------------------- voice
  function voices(): void {
    audio.pause(); sounds.replaceChildren();
    const v = model?.voice;
    if (!v) return;
    const src = v.card ? host.card(v.card) : undefined;
    if (!src?.audio) { sounds.append(el('p', { className: 'vmsg', textContent: v.none ?? 'No voice yet.' })); return; }
    const b = el('button', { className: 'vbtn vplay', textContent: `Play voice: ${src.title}`, disabled: !on.voice });
    b.onclick = async () => {
      if (!audio.paused) { audio.pause(); return; }
      try { audio.src = await host.soundUrl(src); audio.playbackRate = v.rate ?? 1; await audio.play(); } catch { b.textContent = 'The voice did not load. Tap to try again.'; }
    };
    sounds.append(b);
    if (v.about) sounds.append(el('p', { className: 'vmsg', textContent: v.about }));
    const words = src.lines?.map((l) => l.t).join(' / ');
    if (words) sounds.append(el('p', { className: 'vmsg', textContent: words }));
  }

  // ---------------------------------------------------------------- textures
  const NAMES: Record<string, string> = { map: 'Colour', normalMap: 'Bumps', roughnessMap: 'Shine', metalnessMap: 'Metal', emissiveMap: 'Glow', alphaMap: 'Cut-out', aoMap: 'Shade', clearcoatNormalMap: 'Paint bumps' };
  interface Tex { name: string; canvas: HTMLCanvasElement }
  const pixels = (data: ArrayLike<number>, w: number, h: number, offset: number): HTMLCanvasElement => {
    const c = el('canvas', { width: w, height: h }), g = c.getContext('2d')!, img = g.createImageData(w, h);
    const step = Math.round((data.length / (w * h)) / Math.max(1, Math.floor(data.length / (w * h * 4)) || 1)) >= 4 ? 4 : 1;
    for (let i = 0; i < w * h; i++) {
      const s = offset + i * step;
      img.data[i * 4] = data[s]; img.data[i * 4 + 1] = step === 4 ? data[s + 1] : data[s]; img.data[i * 4 + 2] = step === 4 ? data[s + 2] : data[s]; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  };
  // the game empties many painted canvases once the graphics chip has them: copy each one before its first draw
  const copies = new WeakMap<THREE.Texture, HTMLCanvasElement>();
  function keep(object: THREE.Object3D): void {
    object.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      for (const mat of m ? (Array.isArray(m) ? m : [m]) : []) for (const t of Object.values(mat) as THREE.Texture[]) {
        if (!t?.isTexture || copies.has(t)) continue;
        const im = t.image as (HTMLCanvasElement & { data?: unknown }) | undefined;
        if (!im || im.data || !(im.width > 8) || !(im.height > 8)) continue;
        const c = el('canvas', { width: im.width, height: im.height });
        try { c.getContext('2d')!.drawImage(im, 0, 0); copies.set(t, c); } catch { /* not a picture */ }
      }
    });
  }
  function textures(): Tex[] {
    const seen = new Set<string>(), out: Tex[] = [], kinds = new Map<string, number>();
    const add = (slot: string, t: THREE.Texture): void => {
      if (seen.has(t.uuid) || t === env) return; seen.add(t.uuid);
      const im = (copies.get(t) ?? t.image) as (HTMLCanvasElement & { data?: ArrayLike<number>; depth?: number }) | undefined;
      if (!im || !(im.width > 8) || !(im.height > 8)) return;
      const label = NAMES[slot] ?? 'Detail';
      const layers = im.depth && im.data ? im.depth : 1;
      for (let l = 0; l < layers; l++) {
        const n = (kinds.get(label) ?? 0) + 1; kinds.set(label, n);
        let c: HTMLCanvasElement;
        if (im.data) c = pixels(im.data, im.width, im.height, l * im.width * im.height * 4);
        else { c = el('canvas', { width: im.width, height: im.height }); try { c.getContext('2d')!.drawImage(im, 0, 0); } catch { continue; } }
        out.push({ name: `${label} ${n}, ${im.width} x ${im.height}`, canvas: c });
      }
    };
    for (const m of meshes()) {
      if (!shown(m)) continue;
      const orig = originals.get(m) ?? m.material;
      for (const mat of Array.isArray(orig) ? orig : [orig]) {
        for (const [k, v] of Object.entries(mat)) if (v && (v as THREE.Texture).isTexture && k !== 'envMap') add(k, v as THREE.Texture);
        // textures the game's own shaders add (wall sheet, grime, clothes) live in the compiled uniforms
        const u = (renderer.properties.get(mat) as { uniforms?: Record<string, { value: unknown }> }).uniforms;
        for (const [k, v] of Object.entries(u ?? {})) if (v?.value && (v.value as THREE.Texture).isTexture && !/envMap|dfg|ltc|Shadow|transmission|tSigns/i.test(k)) add(k, v.value as THREE.Texture);
      }
    }
    return out.sort((a, b) => Number(a.name.startsWith('Bumps') || a.name.startsWith('Shine')) - Number(b.name.startsWith('Bumps') || b.name.startsWith('Shine')));
  }
  function showThumbs(open: boolean): void {
    thumbs.hidden = !open; texBtn.setAttribute('aria-pressed', String(open)); thumbs.replaceChildren();
    if (!open) return;
    if (!on.textures) { on.textures = true; dlg.querySelector('[data-sw=textures]')!.setAttribute('aria-pressed', 'true'); apply(); renderer.render(scene, camera); }
    const list = textures();
    if (!list.length) thumbs.append(el('p', { className: 'vmsg', textContent: 'This one is plain colour: it has no textures.' }));
    for (const t of list) {
      const small = el('canvas', { width: 160, height: 160 });
      small.getContext('2d')!.drawImage(t.canvas, 0, 0, 160, 160);
      const b = el('button', { className: 'vthumb' }, small, el('span', { textContent: t.name }));
      b.onclick = () => openBig(t);
      thumbs.append(b);
    }
    thumbs.scrollIntoView({ block: 'nearest' });
  }

  // the large texture view: drag to move, pinch or scroll to zoom
  let view = { s: 1, x: 0, y: 0 }, src: HTMLCanvasElement | null = null;
  const draw = (): void => {
    const d = Math.min(2, devicePixelRatio || 1);
    big.width = big.clientWidth * d; big.height = big.clientHeight * d;
    const g = big.getContext('2d')!; g.fillStyle = '#131313'; g.fillRect(0, 0, big.width, big.height);
    if (!src) return;
    g.imageSmoothingEnabled = view.s < 3;
    g.setTransform(d * view.s, 0, 0, d * view.s, d * view.x, d * view.y); g.drawImage(src, 0, 0);
    big.dataset.zoom = view.s.toFixed(3);
  };
  const zoom = (k: number, cx = big.clientWidth / 2, cy = big.clientHeight / 2): void => {
    const s = Math.min(24, Math.max(0.1, view.s * k)); k = s / view.s;
    view = { s, x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k }; draw();
  };
  function openBig(t: Tex): void {
    src = t.canvas; bigName.textContent = t.name; bigBox.hidden = false;
    const s = Math.min(big.clientWidth / src.width, big.clientHeight / src.height);
    view = { s, x: (big.clientWidth - src.width * s) / 2, y: (big.clientHeight - src.height * s) / 2 }; draw(); bigClose.focus();
  }
  const touches = new Map<number, { x: number; y: number }>();
  const at = (e: PointerEvent): { x: number; y: number } => { const r = big.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  big.onpointerdown = (e) => { big.setPointerCapture(e.pointerId); touches.set(e.pointerId, at(e)); };
  big.onpointerup = big.onpointercancel = (e) => { touches.delete(e.pointerId); };
  big.onpointermove = (e) => {
    const was = touches.get(e.pointerId); if (!was) return;
    const now = at(e), other = [...touches.entries()].find(([id]) => id !== e.pointerId)?.[1];
    touches.set(e.pointerId, now);
    if (!other) { view.x += now.x - was.x; view.y += now.y - was.y; draw(); return; }
    const d0 = Math.hypot(was.x - other.x, was.y - other.y), d1 = Math.hypot(now.x - other.x, now.y - other.y);
    view.x += (now.x - was.x) / 2; view.y += (now.y - was.y) / 2; zoom(d1 / Math.max(1, d0), (now.x + other.x) / 2, (now.y + other.y) / 2);
  };
  big.addEventListener('wheel', (e) => { e.preventDefault(); const r = big.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  zoomIn.onclick = () => zoom(1.4); zoomOut.onclick = () => zoom(1 / 1.4); bigClose.onclick = () => { bigBox.hidden = true; texBtn.focus(); };

  // ---------------------------------------------------------------- votes
  const votes = (): void => { const m = host.mark(card.id); up.setAttribute('aria-pressed', String(m.vote === 'up')); down.setAttribute('aria-pressed', String(m.vote === 'down')); noteBox.value = m.note ?? ''; };
  up.onclick = () => { host.vote(card.id, 'up'); votes(); };
  down.onclick = () => { host.vote(card.id, 'down'); votes(); };
  noteBox.oninput = () => host.note(card.id, noteBox.value);

  // ---------------------------------------------------------------- load one model
  async function load(picked: number[]): Promise<void> {
    const mine = ++gen;
    busy.textContent = 'Building the model'; busy.hidden = false; showThumbs(false);
    await new Promise((r) => setTimeout(r, 30)); // let the message paint before the builders run
    try {
      const ref = card.model!;
      const next = await MODELS[ref.t](ref, picked, renderer);
      if (mine !== gen) { next.dispose?.(); return; }
      drop();
      model = next;
      keep(model.object);
      scene.add(model.object);
      model.object.updateMatrixWorld(true);
      radius = model.radius;
      floor.scale.setScalar(radius * 1.7); floor.position.set(model.centre.x, new THREE.Box3().setFromObject(model.object).min.y - 0.03, model.centre.z);
      apply(); count(); voices();
      picks.replaceChildren(...(model.picks ?? []).map((p, i) => {
        const s = el('select', {}, ...p.options.map((o, k) => el('option', { value: String(k), textContent: o })));
        s.value = String(p.value);
        s.onchange = () => { const now = model!.picks!.map((q) => q.value); now[i] = Number(s.value); void load(now); };
        return el('label', {}, `${p.label} `, s);
      }));
      busy.hidden = true;
      dlg.dataset.ready = card.id;
    } catch (e) {
      console.error(e);
      busy.textContent = 'This model did not load. Close and try again.';
    }
  }
  function drop(): void {
    if (!model) return;
    for (const [m, mat] of originals) m.material = mat;
    originals.clear();
    for (const x of clays.values()) x.dispose();
    clays.clear();
    scene.remove(model.object); model.dispose?.(); model = null;
  }

  // ---------------------------------------------------------------- open, close, keys
  reset.onclick = () => { if (model) home(); };
  texBtn.onclick = () => showThumbs(thumbs.hidden);
  const finish = (): void => { gen++; cancelAnimationFrame(raf); raf = 0; audio.pause(); drop(); bigBox.hidden = true; delete dlg.dataset.ready; host.closed(); };
  close.onclick = () => dlg.close();
  dlg.addEventListener('close', finish);
  dlg.addEventListener('cancel', (e) => { if (!bigBox.hidden) { e.preventDefault(); bigBox.hidden = true; } });
  dlg.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|SELECT|INPUT/.test((e.target as HTMLElement).tagName)) return;
    if (!bigBox.hidden) { const k = e.key; if (k === '+' || k === '=') zoom(1.4); else if (k === '-') zoom(1 / 1.4); else if (k.startsWith('Arrow')) { view.x += k === 'ArrowLeft' ? 40 : k === 'ArrowRight' ? -40 : 0; view.y += k === 'ArrowUp' ? 40 : k === 'ArrowDown' ? -40 : 0; draw(); } else return; e.preventDefault(); return; }
    const off = camera.position.clone().sub(controls.target), s = new THREE.Spherical().setFromVector3(off);
    if (e.key === 'ArrowLeft') s.theta -= 0.18; else if (e.key === 'ArrowRight') s.theta += 0.18;
    else if (e.key === 'ArrowUp') s.phi = Math.max(0.1, s.phi - 0.12); else if (e.key === 'ArrowDown') s.phi = Math.min(controls.maxPolarAngle, s.phi + 0.12);
    else if (e.key === '+' || e.key === '=') s.radius = Math.max(controls.minDistance, s.radius / 1.2); else if (e.key === '-') s.radius = Math.min(controls.maxDistance, s.radius * 1.2);
    else if (e.key === '0') { home(); return; } else return;
    e.preventDefault(); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s)); controls.update(); dirty = true;
  });

  return {
    async show(c: Card, h: Host): Promise<void> {
      host = h; card = c; title.textContent = c.title;
      drop(); picks.replaceChildren(); sounds.replaceChildren(); tris.textContent = '';
      on.textures = true; on.wire = false;
      for (const k of ['textures', 'wire'] as const) dlg.querySelector(`[data-sw=${k}]`)!.setAttribute('aria-pressed', String(on[k]));
      votes();
      if (!dlg.open) dlg.showModal();
      if (!raf) loop();
      canvas.focus();
      await load([]);
      if (model) home();
    },
  };
}
