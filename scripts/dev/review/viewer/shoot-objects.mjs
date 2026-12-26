// SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/review/viewer/shoot-objects.mjs <built deck dir> [cars]
// With "cars": every car type, 6 across, 480 x 300, into deck-cars.jpg (order: the vehicle cards in build.py).
// The small pictures on the Objects cards: every street prop as the viewer builds it, in one sheet, 4 across, 480 x 360.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import { resolve } from 'path';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const cars = process.argv[3] === 'cars', d = process.argv[2], out = resolve(import.meta.dirname, '../../../../docs/swarm/teams/sheets/', cars ? 'deck-cars.jpg' : 'objects-1.jpg');
const NAMES = cars ? JSON.parse(fs.readFileSync(d + '/cars.json', 'utf8')) : ['plane', 'locust', 'broadleaf', 'pear', 'conifer', 'hydrant', 'lamp', 'bin', 'signal', 'mailbox', 'newsbox', 'bikerack'];
const TYPE = { html: 'text/html', js: 'text/javascript', json: 'application/json' };
const sv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/shoot.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<meta charset="utf-8"><style>dialog{margin:0;padding:0;border:0}#v3d{width:480px;height:${cars ? 300 : 360}px}</style><body></body>`); return; } fs.readFile(d + u, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[u.split('.').pop()] ?? 'application/octet-stream' }); r.end(b); }); }).listen(4978);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('http://localhost:4978/shoot.html');
const data = await p.evaluate(async ({ names, cars }) => {
  const v = await import('./viewer.js'), sheet = document.createElement('canvas'); const X = cars ? 6 : 4, H = cars ? 300 : 360; sheet.width = X * 480; sheet.height = H * Math.ceil(names.length / X); const g = sheet.getContext('2d');
  let card; const host = { card: () => undefined, mark: () => ({}), vote() {}, note() {}, closed() {} };
  for (const [i, n] of names.entries()) {
    card = { id: n, title: n, model: { t: cars ? 'car' : 'prop', v: n } };
    await v.open(card, host);
    const turn = document.querySelector('[data-sw=turn]'); if (turn.getAttribute('aria-pressed') === 'true') turn.click();
    document.getElementById('vreset').click();
    await new Promise((r) => setTimeout(r, 1200));
    g.drawImage(document.getElementById('v3d'), i % X * 480, Math.floor(i / X) * H, 480, H);
    document.getElementById('viewer').close();
    await new Promise((r) => setTimeout(r, 200));
  }
  return sheet.toDataURL('image/jpeg', 0.9);
}, { names: NAMES, cars });
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log(out, 'errors', errs); await b.close(); sv.close();
