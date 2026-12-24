// Simple props for the poster figures and scenes, original shapes only, no lettering.
const mk = (T) => { const g = new T.Group(); const add = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0]) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color })); m.position.set(...pos); m.rotation.set(...rot); g.add(m); return m; }; return { g, add }; };
export const PROPS = {
  /** a crate of twelve-inch records */
  crate(T, p) {
    const { g, add } = mk(T), c = p.color ?? '#5b6470', w = 0.37, h = 0.3, d = 0.35, t = 0.014;
    for (const s of [-1, 1]) { for (const y of [0.03, 0.115, 0.2, 0.275]) { add(new T.BoxGeometry(w, 0.05, t), c, [0, y, s * d / 2]); add(new T.BoxGeometry(t, 0.05, d), c, [s * w / 2, y, 0]); }
      for (const x of [-1, 1]) add(new T.BoxGeometry(0.035, h, 0.035), c, [x * w / 2, h / 2, s * d / 2]); }
    add(new T.BoxGeometry(w, t, d), c, [0, 0, 0]);
    const cols = ['#d8572a', '#e8dcc0', '#2f6f73', '#e2a52e', '#7a2f4a', '#ece2cc', '#31405f', '#c8452f', '#d9cba6', '#466b4f'];
    for (let i = 0; i < 18; i++) add(new T.BoxGeometry(0.312, 0.312, 0.012), cols[(i * 7) % cols.length], [((i * 5) % 3 - 1) * 0.006, 0.19 + ((i * 11) % 5) * 0.008, -0.15 + i * 0.0176], [((i * 3) % 5 - 2) * 0.014 - 0.05, 0, 0]);
    return g;
  },
  cans(T, p) { // headphones worn round the neck
    const { g, add } = mk(T), c = p.color ?? '#1c1c22';
    add(new T.TorusGeometry(0.095, 0.012, 10, 40, Math.PI * 1.15), c, [0, 0, 0], [Math.PI / 2, 0, -Math.PI * 0.075]);
    for (const s of [-1, 1]) { add(new T.CylinderGeometry(0.043, 0.047, 0.036, 24), c, [s * 0.082, -0.01, 0.07], [Math.PI / 2 - 0.35, 0, s * 0.35]); add(new T.CylinderGeometry(0.024, 0.024, 0.04, 20), p.accent ?? '#c8962e', [s * 0.084, -0.006, 0.073], [Math.PI / 2 - 0.35, 0, s * 0.35]); }
    return g;
  },
  cup(T, p) { const { g, add } = mk(T); add(new T.CylinderGeometry(0.043, 0.032, 0.12, 24), p.color ?? '#efe6d2', [0, 0.06, 0]); add(new T.CylinderGeometry(0.046, 0.046, 0.012, 24), '#3a2a22', [0, 0.125, 0]); add(new T.CylinderGeometry(0.0425, 0.037, 0.05, 24), p.accent ?? '#8a4a2a', [0, 0.065, 0]); return g; },
  basket(T, p) { // laundry basket with folded cloth
    const { g, add } = mk(T), c = p.color ?? '#e9e2d2';
    for (const y of [0.02, 0.08, 0.14, 0.2]) { const r = 0.2 + y * 0.18; add(new T.TorusGeometry(r, 0.014, 8, 40), c, [0, y, 0], [Math.PI / 2, 0, 0]).scale.set(1.25, 0.85, 1); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; add(new T.BoxGeometry(0.018, 0.2, 0.01), c, [Math.cos(a) * 0.272, 0.11, Math.sin(a) * 0.186], [0, -a, 0]); }
    const cl = ['#d8572a', '#4f7f86', '#efe4d0', '#7a2f4a', '#e2a52e', '#c9cdd6'];
    for (let i = 0; i < 7; i++) { const x = -0.2 + i * 0.066; add(new T.BoxGeometry(0.075, 0.16 + (i % 3) * 0.02, 0.27), cl[i % 6], [x, 0.2, 0], [0, 0, ((i * 5) % 4 - 1.5) * 0.09]); }
    return g;
  },
  bag(T, p) { const { g, add } = mk(T), c = p.color ?? '#7a2f3a'; const b = add(new T.CylinderGeometry(0.15, 0.17, 0.56, 28), c, [0, 0, 0], [0, 0, Math.PI / 2]); b.scale.set(1, 1, 0.85); for (const x of [-0.12, 0.12]) add(new T.TorusGeometry(0.13, 0.011, 8, 28, Math.PI), '#2a1a18', [x, 0.13, 0], [0, Math.PI / 2, 0]); add(new T.BoxGeometry(0.5, 0.012, 0.016), '#d8b45a', [0, 0.155, 0]); return g; },
  wrap(T, p) { const { g, add } = mk(T); for (let i = 0; i < 6; i++) add(new T.TorusGeometry(0.038 + (i % 2) * 0.002, 0.011, 8, 24), p.color ?? '#e9e2d2', [0, -i * 0.017, 0], [Math.PI / 2 + 0.12 * (i % 3 - 1), 0, 0]); return g; },
  curls(T, p) { // a mass of curls over the skull: small balls on the crown, thinned at the brow
    const { g, add } = mk(T), c = p.color ?? '#1a120c', n = p.n ?? 380, R = p.r ?? [0.088, 0.115, 0.104], s0 = p.size ?? 0.0145;
    let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const y = 1 - (i / n) * (p.cover ?? 1.25), a = i * 2.39996 + rnd() * 1.4, q = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.sin(a) * q; const front = z < -0.12; if (front && y < (p.brow ?? 0.2) + Math.abs(Math.cos(a) * q) * 0.25) continue; if (y < 0.12 && z < 0.2) continue;
      const k = 0.7 + rnd() * rnd() * 1.5; add(new T.SphereGeometry(s0 * k, 10, 8), c, [Math.cos(a) * q * R[0], y * R[1], z * R[2]]).scale.set(1, 0.75 + rnd() * 0.5, 1); }
    return g;
  },
  decks(T, p) { // two turntables and a mixer on a bench
    const { g, add } = mk(T);
    add(new T.BoxGeometry(4.6, 0.09, 0.62), '#2a2030', [0, -0.05, 0]); add(new T.BoxGeometry(4.6, 0.9, 0.04), '#3a2438', [0, -0.52, -0.29]);
    for (const s of [-1, 1]) { add(new T.BoxGeometry(0.47, 0.06, 0.38), '#a9adb8', [s * 0.44, 0.03, 0]); add(new T.CylinderGeometry(0.168, 0.168, 0.02, 48), '#15131a', [s * 0.44 - 0.03, 0.07, 0]); add(new T.CylinderGeometry(0.052, 0.052, 0.024, 32), s > 0 ? '#e2a52e' : '#d8572a', [s * 0.44 - 0.03, 0.072, 0]);
      add(new T.CylinderGeometry(0.007, 0.007, 0.24, 8), '#e8e8ee', [s * 0.44 + 0.17, 0.095, 0.0], [Math.PI / 2, 0, 0.35]); add(new T.CylinderGeometry(0.025, 0.025, 0.04, 16), '#e8e8ee', [s * 0.44 + 0.185, 0.08, 0.12]); }
    add(new T.BoxGeometry(0.27, 0.08, 0.38), '#23222c', [0, 0.04, 0]); for (let i = 0; i < 12; i++) add(new T.CylinderGeometry(0.012, 0.012, 0.025, 12), i % 5 === 0 ? '#e2a52e' : '#d8d8de', [-0.09 + (i % 4) * 0.06, 0.09, 0.02 + Math.floor(i / 4) * 0.05]); for (const x of [-0.06, 0.06]) add(new T.BoxGeometry(0.02, 0.025, 0.035), '#e8e8ee', [x, 0.09, -0.11]);
    return g;
  },
  bass(T, p) { // an electric bass, own outline
    const { g, add } = mk(T), c = p.color ?? '#a83a24', sh = new T.Shape(); sh.moveTo(-0.13, -0.2); sh.bezierCurveTo(-0.2, -0.05, -0.1, 0, -0.13, 0.1); sh.bezierCurveTo(-0.17, 0.24, -0.09, 0.27, -0.045, 0.17); sh.lineTo(0.045, 0.15); sh.bezierCurveTo(0.09, 0.22, 0.15, 0.17, 0.125, 0.08); sh.bezierCurveTo(0.1, 0, 0.2, -0.07, 0.14, -0.2); sh.bezierCurveTo(0.09, -0.29, -0.08, -0.29, -0.13, -0.2);
    add(new T.ExtrudeGeometry(sh, { depth: 0.035, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 20 }), c, [0, 0, -0.018]);
    add(new T.BoxGeometry(0.055, 0.68, 0.022), '#6a4428', [0, 0.49, 0.026]); add(new T.BoxGeometry(0.075, 0.17, 0.02), '#6a4428', [-0.006, 0.91, 0.018], [0, 0, 0.06]);
    for (let i = 0; i < 4; i++) { add(new T.CylinderGeometry(0.0018, 0.0018, 0.98, 5), '#f2ead6', [-0.018 + i * 0.012, 0.36, 0.045]); add(new T.CylinderGeometry(0.012, 0.012, 0.03, 10), '#d8d8de', [-0.06, 0.85 + i * 0.038, 0.02], [0, 0, Math.PI / 2]); }
    for (let i = 0; i < 12; i++) add(new T.BoxGeometry(0.055, 0.004, 0.004), '#e8e0cc', [0, 0.8 - i * (0.055 - i * 0.0012), 0.039]);
    add(new T.BoxGeometry(0.1, 0.035, 0.02), '#15131a', [0, 0.0, 0.03]); add(new T.BoxGeometry(0.1, 0.03, 0.022), '#d8d8de', [0, -0.13, 0.032]); return g;
  },
  garment(T, p) { // a zip jacket on a hanger, held out by the hook: body, sleeves, open front, rib hem, a big gold zip pull
    const { g, add } = mk(T), c = p.color ?? '#a83a4a', d = p.accent ?? '#7a2434', rib = '#2a2036';
    const ex = (pts, col, pos, depth = 0.05) => { const sh = new T.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); add(new T.ExtrudeGeometry(sh, { depth, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 3 }), col, pos); };
    ex([[-0.05, 0], [-0.22, -0.07], [-0.21, -0.52], [0.21, -0.52], [0.22, -0.07], [0.05, 0]], c, [0, 0, 0]);
    for (const s of [-1, 1]) { ex([[s * 0.2, -0.07], [s * 0.27, -0.14], [s * 0.35, -0.5], [s * 0.26, -0.52], [s * 0.2, -0.24]], c, [0, 0, 0.035]); add(new T.BoxGeometry(0.095, 0.05, 0.08), rib, [s * 0.308, -0.535, 0.065], [0, 0, s * 0.2]); ex([[s * 0.035, 0.01], [s * 0.1, -0.02], [s * 0.05, -0.12], [s * 0.012, -0.06]], d, [0, 0, 0.08], 0.01); add(new T.BoxGeometry(0.09, 0.012, 0.01), d, [s * 0.13, -0.36, 0.095], [0, 0, s * 0.5]); }
    add(new T.BoxGeometry(0.43, 0.06, 0.1), rib, [0, -0.55, 0.025]); add(new T.BoxGeometry(0.016, 0.44, 0.02), '#e8c65a', [0, -0.31, 0.09]); add(new T.BoxGeometry(0.03, 0.07, 0.02), '#ffe08a', [0.012, -0.14, 0.11], [0, 0, 0.3]);
    add(new T.TorusGeometry(0.035, 0.007, 8, 20, Math.PI * 1.5), '#d8d8de', [0, 0.055, 0.03]); return g;
  },
  glass(T, p) { const { g, add } = mk(T); add(new T.CylinderGeometry(0.036, 0.03, 0.1, 20), p.color ?? '#e8a03a', [0, 0.05, 0]); add(new T.CylinderGeometry(0.037, 0.036, 0.022, 20), '#f4ead2', [0, 0.11, 0]); return g; },
  horn(T, p) { // the story's emblem: a grey flared horn on a bracket, a dent in the rim at four o'clock, a pigeon asleep in its mouth
    const { g, add } = mk(T), pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new T.Vector2(0.045 + 0.05 * t + 0.30 * Math.pow(t, 3.2), t * 0.95)); } pts.push(new T.Vector2(0.415, 0.965), new T.Vector2(0.405, 0.985));
    const geo = new T.LatheGeometry(pts, 56), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), d = Math.exp(-(((a - 0.55) / 0.22) ** 2)) * Math.max(0, y - 0.8) * 0.42; P.setX(i, x * (1 - d)); P.setZ(i, z * (1 - d)); P.setY(i, y - d * 0.25); } geo.computeVertexNormals();
    const q = new T.Group(); q.rotation.set(Math.PI / 2, 0, 0); q.position.set(0, 0.86, 0); g.add(q); const m = (ge, c, pos = [0, 0, 0], ro = [0, 0, 0]) => { const e = new T.Mesh(ge, new T.MeshStandardMaterial({ color: c, side: 2 })); e.position.set(...pos); e.rotation.set(...ro); q.add(e); return e; };
    m(geo, '#a9aeb6'); m(new T.TorusGeometry(0.405, 0.012, 8, 56), '#c9ced6', [0, 0.975, 0], [Math.PI / 2, 0, 0]).scale.set(1, 1, 1); m(new T.CylinderGeometry(0.1, 0.1, 0.24, 28), '#5b6068', [0, -0.1, 0]);
    m(new T.SphereGeometry(0.095, 20, 14), '#6a6f86', [0.02, 0.86, 0.22]).scale.set(1.35, 0.95, 0.85); m(new T.SphereGeometry(0.042, 16, 12), '#4f7f78', [-0.09, 0.9, 0.15]); m(new T.ConeGeometry(0.012, 0.035, 8), '#e2a52e', [-0.135, 0.91, 0.155], [0, 0, 1.6]);
    add(new T.BoxGeometry(0.06, 0.8, 0.06), '#3a3440', [-0.12, 0.4, 0.1]); add(new T.BoxGeometry(0.06, 0.8, 0.06), '#3a3440', [0.12, 0.4, 0.1]); add(new T.BoxGeometry(0.4, 0.05, 0.12), '#3a3440', [0, 0.77, 0.1]); return g;
  },
  // ---- whole sets (no figure): metres, camera at +z looking to -z
  laundromat(T) {
    const { g, add } = mk(T), box = (w, h, d, c, x, y, z, r) => add(new T.BoxGeometry(w, h, d), c, [x, y, z], r);
    box(14, 0.1, 9, '#c9d3cf', 0, -0.05, -2); for (let x = -7; x < 7; x++) for (let z = -6; z < 2; z++) if ((x + z) & 1) box(0.98, 0.012, 0.98, '#7fa6a6', x + 0.5, 0.004, z + 0.5);
    box(14, 4, 0.2, '#e6dcc4', 0, 2, -5.6); box(14, 0.5, 0.24, '#d8572a', 0, 1.9, -5.55); box(0.2, 4, 9, '#d9cdb2', -5.4, 2, -2); box(0.2, 4, 9, '#d9cdb2', 5.4, 2, -2); box(14, 0.15, 9, '#8fa7a5', 0, 3.7, -2);
    for (const z of [-4.5, -2.6, -0.7]) { box(7, 0.06, 0.24, '#fff8dc', 0, 3.6, z); }
    const drum = (x, y, z, r, ry, c) => { const q = new T.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); const m = (geo, col, p, ro = [0, 0, 0]) => { const e = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col })); e.position.set(...p); e.rotation.set(...ro); q.add(e); };
      m(new T.TorusGeometry(r, 0.035, 10, 40), '#f4f1e8', [0, 0, 0]); m(new T.CylinderGeometry(r, r, 0.03, 40), '#26414a', [0, 0, -0.02], [Math.PI / 2, 0, 0]); m(new T.SphereGeometry(r * 0.72, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), c, [0, -r * 0.3, 0.0], [Math.PI, 0, 0]); m(new T.BoxGeometry(0.04, 0.12, 0.05), '#5b6470', [r + 0.03, 0, 0.02]); };
    const cl = ['#d8572a', '#e2a52e', '#4f7f86', '#efe4d0', '#7a2f4a', '#466b4f', '#c9cdd6'];
    for (let i = 0; i < 11; i++) { const x = -5 + i; box(0.94, 1.15, 0.8, '#e9ecec', x, 0.62, -5.0); box(0.94, 0.16, 0.06, '#39606a', x, 1.1, -4.6); drum(x, 0.56, -4.58, 0.29, 0, cl[i % 7]); for (const q of [-0.3, -0.15]) box(0.07, 0.07, 0.03, '#e2a52e', x + q, 1.1, -4.56);
      box(0.94, 1.5, 0.7, '#f2efe4', x, 2.75, -5.1); drum(x, 2.72, -4.73, 0.33, 0, cl[(i * 3 + 2) % 7]); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -4 + i * 1.05; box(0.8, 1.15, 0.98, '#e9ecec', s * 4.95, 0.62, z); drum(s * 4.53, 0.56, z, 0.31, -s * Math.PI / 2, cl[(i * 2 + (s > 0 ? 3 : 0)) % 7]); box(0.06, 0.16, 0.98, '#39606a', s * 4.54, 1.1, z); }
    box(2.8, 0.09, 0.9, '#d8572a', -0.2, 0.95, -2.4); for (const x of [-1.4, 1]) for (const z of [-2.75, -2.05]) box(0.07, 0.95, 0.07, '#8a8f98', x, 0.47, z); for (let i = 0; i < 4; i++) box(0.42, 0.08 * (2 + i % 3), 0.34, cl[(i * 2 + 1) % 7], -1.2 + i * 0.6, 1.0 + 0.04 * (2 + i % 3), -2.4);
    return g;
  },
  club(T) { // a crowd from behind the booth is hard to read: this looks at the room's back wall, a truss, speaker stacks and raised hands
    const { g, add } = mk(T), box = (w, h, d, c, x, y, z, r) => add(new T.BoxGeometry(w, h, d), c, [x, y, z], r);
    box(16, 0.1, 12, '#2a1a34', 0, -0.05, -4); box(16, 7, 0.2, '#5a2a5c', 0, 3.5, -9); for (let i = 0; i < 15; i++) box(0.12, 7, 0.2, '#7a3a6c', -7 + i, 3.5, -8.85);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const y = 0.65 + k * 1.22, x = s * 4.6; box(1.7, 1.18, 1.1, '#2c2436', x, y, -6.2, [0, -s * 0.25, 0]); for (const q of [-0.4, 0.4]) { add(new T.TorusGeometry(0.33, 0.05, 10, 36), '#c98a4a', [x + q, y, -5.58 - q * s * 0.25], [0, -s * 0.25, 0]); add(new T.SphereGeometry(0.14, 18, 12), '#e2a52e', [x + q, y, -5.63 - q * s * 0.25]); } }
    for (const y of [4.7, 5.05]) for (const z of [-5.2, -4.8]) add(new T.CylinderGeometry(0.04, 0.04, 15, 10), '#d8d0dc', [0, y, z], [0, 0, Math.PI / 2]); for (let i = 0; i < 40; i++) add(new T.CylinderGeometry(0.02, 0.02, 0.5, 6), '#d8d0dc', [-7.4 + i * 0.38, 4.87, -4.8], [0, 0, i % 2 ? 0.8 : -0.8]);
    for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8; add(new T.CylinderGeometry(0.14, 0.19, 0.42, 18), '#17121f', [x, 4.42, -4.9], [0.3, 0, (i - 3) * 0.12]); }
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 4; k++) for (let i = 0; i < 17; i++) { const x = -6.4 + i * 0.8 + rnd() * 0.5, z = -5.0 + k * 0.95 + rnd() * 0.3, h = 1.42 + rnd() * 0.26, c = ['#33204a', '#3d2450', '#2a1a40', '#4a2a55'][(i + k) % 4]; add(new T.SphereGeometry(0.12, 16, 12), c, [x, h, z]).scale.set(0.85, 1.12, 0.95); add(new T.CylinderGeometry(0.055, 0.06, 0.14, 12), c, [x, h - 0.16, z]); add(new T.SphereGeometry(0.235, 18, 12), c, [x, h - 0.36, z]).scale.set(1.05, 0.62, 0.6); add(new T.CylinderGeometry(0.2, 0.17, 1.0, 16), c, [x, h - 0.86, z]).scale.set(1, 1, 0.65);
      if (rnd() > 0.5) { const a = (rnd() - 0.5) * 0.7, s = rnd() > 0.5 ? 1 : -1; const m = add(new T.CapsuleGeometry(0.042, 0.62, 5, 10), c, [x + s * 0.22 - Math.sin(a) * 0.35, h + 0.1, z], [0, 0, a]); void m; } }
    return g;
  },
  roof(T) { // a tar roof at sunset: parapet, water towers, stair bulkhead, washing line, rows of roofs behind
    const { g, add } = mk(T), box = (w, h, d, c, x, y, z, r) => add(new T.BoxGeometry(w, h, d), c, [x, y, z], r); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    box(30, 0.2, 12, '#6a5560', 0, -0.1, -3); box(30, 0.95, 0.32, '#8a4634', 0, 0.45, -5.2); box(30, 0.12, 0.46, '#d9c2a0', 0, 0.97, -5.2);
    const tank = (x, y, z, k) => { const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(k); g.add(q); const m = (geo, c, p, ro = [0, 0, 0]) => { const e = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c })); e.position.set(...p); e.rotation.set(...ro); q.add(e); };
      m(new T.CylinderGeometry(1.25, 1.32, 2.7, 26), '#8a5a3c', [0, 4.2, 0]); for (const h of [3.1, 3.7, 4.4, 5.2]) m(new T.TorusGeometry(1.31, 0.035, 6, 36), '#3a2a2a', [0, h, 0], [Math.PI / 2, 0, 0]); m(new T.ConeGeometry(1.5, 1.05, 26), '#5a3a34', [0, 6.05, 0]); m(new T.BoxGeometry(2.5, 0.16, 2.5), '#3a2a2a', [0, 2.75, 0]);
      for (const a of [-1, 1]) for (const b of [-1, 1]) m(new T.BoxGeometry(0.13, 2.8, 0.13), '#3a2a2a', [a, 1.4, b]); for (const s of [-1, 1]) { m(new T.BoxGeometry(0.07, 2.9, 0.07), '#3a2a2a', [0, 1.4, 1], [0, 0, s * 0.78]); } };
    tank(-6.6, 0.3, -10, 1.15); tank(5.2, -0.4, -21, 1); tank(12, 1, -34, 1.1); tank(-15, 0, -36, 1);
    box(2.6, 2.7, 2.2, '#9a5240', 6.6, 1.35, -3.6); box(2.9, 0.16, 2.5, '#d9c2a0', 6.6, 2.75, -3.6); box(0.95, 2, 0.06, '#3f6a6a', 6.2, 1.0, -2.48);
    for (const x of [-4.6, 4.4]) { add(new T.CylinderGeometry(0.045, 0.045, 2.6, 10), '#3a2a2a', [x, 1.3, -4.2]); box(0.9, 0.07, 0.07, '#3a2a2a', x, 2.5, -4.2); } add(new T.CylinderGeometry(0.008, 0.008, 9, 5), '#3a2a2a', [-0.1, 2.5, -4.2], [0, 0, Math.PI / 2]);
    const cl = ['#efe4d0', '#d8572a', '#4f7f86', '#e2a52e', '#efe4d0', '#7a2f4a', '#c9cdd6']; for (let i = 0; i < 7; i++) if (i !== 3) box(0.72 + (i % 2) * 0.35, 0.8 + (i % 3) * 0.2, 0.02, cl[i], -4 + i * 1.22, 2.08 - (i % 3) * 0.1, -4.2, [0.06 * (i % 3 - 1), 0, 0.03 * (i % 2 ? 1 : -1)]);
    for (let row = 0; row < 7; row++) for (let i = -9; i < 10; i++) { const w = 3.6 + rnd() * 2.4, z = -9 - row * 7 - rnd() * 2, h = 5 + rnd() * 2.6 + row * 0.55, x = i * 5.2 + rnd() * 2; box(w, h, 5, ['#9a5240', '#7a4238', '#b07a5a', '#8a6a5a'][Math.floor(rnd() * 4)], x, -5 + h / 2 - 0.4, z); box(w + 0.3, 0.3, 5.3, '#c9a888', x, -5 + h - 0.4, z); for (let q = 0; q < 3; q++) for (let f = 0; f < 2; f++) box(0.7, 1.25, 0.08, '#4a2f3c', x - w / 3 + q * w / 3, -5 + h - 1.9 - f * 2.1, z + 2.53); if (rnd() > 0.6) box(1.2, 1.3, 1.2, '#7a4238', x, -5 + h + 0.2, z); if (rnd() > 0.7) box(0.05, 2, 0.05, '#3a2a2a', x + 0.8, -5 + h + 0.5, z); }
    for (let i = 0; i < 34; i++) box(3 + rnd() * 5, 9 + rnd() * rnd() * 30, 4, '#a07080', -95 + i * 5.8, 2, -112 - rnd() * 9);
    return g;
  },
};
