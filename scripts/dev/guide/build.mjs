// The owner's two printable PDFs. Usage (repo root): node scripts/dev/guide/build.mjs [htmlDir]
// -> docs/owner/GTA-BedStuy-setup-guide.pdf and GTA-BedStuy-review-notes.pdf. Text of the guide: steps.mjs. Review items:
// review-data.json (titles and order copied from the published review deck and radio page, 31 Dec 2026).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { guidePages } from './steps.mjs';
import { mapPages } from './maps.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const tmp = process.argv[2] ?? tmpdir() + '/guide';
mkdirSync(tmp, { recursive: true }); mkdirSync(root + 'docs/owner', { recursive: true });
const font = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(root + 'public/fonts/' + f).toString('base64')})}`;
const css = `${font('Anton', 'Anton-Regular.woff2', 400)}${font('Barlow', 'Barlow-Medium.woff2', 500)}${font('Barlow', 'Barlow-SemiBold.woff2', 700)}
@page{size:letter;margin:14mm}*{box-sizing:border-box;margin:0;padding:0}
body{font:500 13pt/1.32 Barlow,sans-serif;color:#161318;-webkit-print-color-adjust:exact}
.page{width:187.9mm;height:250.5mm;position:relative;overflow:hidden;break-after:page}
h1{font:400 34pt/1.1 Anton,sans-serif}h2{font:400 21pt/1.15 Anton,sans-serif;border-bottom:1.2mm solid #161318;padding-bottom:1.5mm;margin-bottom:3mm}
h3{font:400 15pt/1.2 Anton,sans-serif;margin:3mm 0 1.5mm}p{margin-bottom:2.5mm}.dim{color:#57515c;font-size:11.5pt}
.foot{position:absolute;bottom:0;left:0;right:0;font-size:9pt;color:#6a646f;display:flex;justify-content:space-between}
.meta{display:flex;gap:3mm;margin-bottom:3mm}.meta div{flex:1;border:.4mm solid #161318;border-radius:2mm;padding:1.5mm 2.5mm;font-size:11pt;line-height:1.25}.meta b{display:block;font-size:9pt;text-transform:uppercase}
.step{display:flex;gap:3mm;align-items:center;border-top:.3mm solid #c9c3cd;height:37mm}
.step .n{flex:0 0 10mm;height:10mm;border-radius:5mm;background:#161318;color:#fff;font:400 14pt/10mm Anton;text-align:center}
.step .t{flex:1;font-size:13pt}.step svg{flex:0 0 68mm;width:68mm;height:34mm}
table{width:100%;border-collapse:collapse;font-size:10.8pt;line-height:1.22}td,th{border:.3mm solid #8d8692;padding:1.1mm 1.8mm;text-align:left;vertical-align:top}th{background:#ece8ee}
.grid{display:grid;grid-template-columns:1fr 1fr;column-gap:6mm;grid-auto-rows:32mm}
.item{border-top:.35mm solid #161318;padding-top:1mm;overflow:hidden}
.item .h{height:9.6mm;font:700 10.5pt/1.13 Barlow;display:flex;gap:1.8mm}.box{flex:0 0 4mm;height:4mm;border:.45mm solid #161318;margin-top:.3mm}
.item .h span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.item .v{height:4.8mm;font-size:8.6pt;display:flex;gap:3mm;align-items:center;white-space:nowrap;overflow:hidden}
.o{display:inline-block;width:3.2mm;height:3.2mm;border:.35mm solid #161318;border-radius:2mm;vertical-align:-.5mm;margin-right:.8mm}
.said{color:#57515c;overflow:hidden;text-overflow:ellipsis;margin-left:auto}
.rule{height:5.3mm;border-bottom:.25mm solid #9a94a0}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const doc = (pages, name, extra = '') => `<!doctype html><meta charset="utf-8"><style>${css}${extra}</style>` +
  pages.map((p, i) => `<section class="page">${p}<div class="foot"><span>GTA Bed-Stuy, ${name}</span><span>page ${i + 1} of ${pages.length}</span></div></section>`).join('');

// ---- review notes: contents with page numbers, then two columns of blocks, then the wish list
const D = JSON.parse(readFileSync(root + 'scripts/dev/guide/review-data.json', 'utf8'));
const PER = 33;      // the owner, 31 Dec: "shrink the 66 pager... about 40 pages": three columns of eleven, smaller type, narrower margins
const sections = [];
for (const [sec, , title, vote, note] of D.deck) {
  if (sections.at(-1)?.key !== sec) sections.push({ key: sec, part: 'Review deck', name: sec.startsWith('Night') ? 'New: ' + sec : sec, items: [] });
  sections.at(-1).items.push({ title, vote, note });
}
// what he had already pressed on the radio page (its database, 31 December)
const up = { vote: 'up' };
const RADIO = { 'New: show music': { 'Community Board': up, 'Breathe & Build': up, 'Flip That Brownstone': { vote: 'up', note: 'More human pauses and voice' }, 'Mercer in the Morning': { vote: 'up', note: 'More personality for buck more human' } }, 'Voices: Talk hosts': { 'Buck Mercer': up } };
for (const [name, titles] of D.radio) sections.push({ part: 'Radio review', name, items: titles.map((title) => ({ title, ...(RADIO[name]?.[title] ?? {}) })) });
let at = 3; // page 1 is the cover, page 2 the contents
for (const s of sections) { s.from = at; at += Math.ceil(s.items.length / PER); s.to = at - 1; }
const mixAt = at++;
const last = at;
const total = sections.reduce((n, s) => n + s.items.length, 0);
const block = (it, n) => `<div class="item"><div class="h"><i class="box"></i><span>${n}. ${esc(it.title)}</span></div><div class="v"><span><i class="o"></i>keep</span><span><i class="o"></i>change</span><span><i class="o"></i>cut</span>${it.vote || it.note ? `<span class="said">on the page: ${it.vote === 'up' ? 'yes' : it.vote === 'down' ? 'no' : 'note'}${it.note ? ', "' + esc(it.note.trim()) + '"' : ''}</span>` : ''}</div>${'<div class="rule"></div>'.repeat(3)}</div>`;
const notes = [
  `<h1 style="margin-top:30mm">Review notes</h1><p style="margin-top:6mm;font-size:16pt">A sheet to print and write on while you look and listen.</p>
  <h3 style="margin-top:12mm">How to use it</h3><p>1. Open the review page. The order and titles here are the same as on the page.</p><p>2. Tick the box when you have looked or listened.</p><p>3. Fill one circle: keep, change or cut.</p><p>4. Write on the three lines.</p><p>5. Take a photo of each page you wrote on and send it to the assistant.</p>
  <h3 style="margin-top:8mm">The two pages</h3><p>Review deck: claude.ai/artifact/5vP4FubzfjnYKatx6YNdBA</p><p>Radio review: claude.ai/artifact/1E949jgsj5ebvtHaYrHwxZ</p>
  <p class="dim" style="margin-top:8mm">The whole sheet is ${last} pages. You do not need them all. The next page says which pages hold which part, so you can print only those. "On the page: yes" or "no" is what you had already pressed on the review page on 31 December.</p>`,
  `<h2>What is on which page</h2><table><tr><th>Where</th><th>Part</th><th>Items</th><th>Pages</th></tr>${sections.map((s) => `<tr><td>${s.part}</td><td>${esc(s.name)}</td><td>${s.items.length}</td><td>${s.from === s.to ? s.from : s.from + ' to ' + s.to}</td></tr>`).join('')}<tr><td>Radio review</td><td>Your mix (settings)</td><td></td><td>${mixAt}</td></tr><tr><td></td><td>Things I want next</td><td></td><td>${last}</td></tr></table><p class="dim" style="margin-top:3mm">${total} items in all.</p>`,
];
for (const s of sections) for (let i = 0; i < s.items.length; i += PER)
  notes.push(`<h2>${s.part}: ${esc(s.name)}${i ? ' (continued)' : ''}</h2><div class="grid">${s.items.slice(i, i + PER).map((it, k) => block(it, i + k + 1)).join('')}</div>`);
const o = (a) => a.map((t) => `<span style="white-space:nowrap;margin-right:5mm"><i class="o"></i>${t}</span>`).join(' ');
const TOPICS = ['AI', 'Trump', 'Mamdani', 'Elon Musk', 'Putin', 'Sam Altman', 'Kanye West', 'Charlie Sheen', 'Warren Buffett', 'Apple', 'Google', 'OpenAI', 'Tesla', 'Marvel movies', 'Stocks and crypto', 'The subway', 'Parody landmarks', 'Weather', 'Dating', 'Techno, house and underground scenes', 'Vegans', 'Hipsters', 'Gen Z and Gen X', 'Men and women', 'Instagram, Facebook, Twitter and WhatsApp', 'Macs and PCs', 'iPhones and Android'];
notes.push(`<h2>Radio review: Your mix</h2><h3>How often should announcers talk?</h3><p>${o(['More often', 'As now', 'Less often', 'Opening and thanks only', 'No announcers'])}</p><h3>Music and talk</h3><p>${o(['Almost all music', 'Mostly music', 'As now', 'More talk', 'Lots of talk'])}</p><h3>Topics</h3><table style="font-size:9.6pt;line-height:1.05">${TOPICS.map((t) => `<tr><td style="padding:.5mm 2mm">${t}</td><td style="width:50mm;padding:.5mm 2mm">${o(['More', 'Less'])}</td></tr>`).join('')}</table><p style="margin-top:2mm">Favourite stations, in order:</p><div class="rule"></div><div class="rule"></div>`);
notes.push(`<h2>Things I want next</h2>${Array.from({ length: 21 }, () => '<div style="height:10.5mm;border-bottom:.25mm solid #9a94a0;display:flex;align-items:flex-end;padding-bottom:1mm"><i class="box"></i></div>').join('')}`);

// the review notes only: 8 mm margins, small type, three columns of eleven blocks with two note lines each
const TIGHT = `@page{size:letter;margin:8mm}.page{width:199.9mm;height:263.2mm}body{font-size:11pt;line-height:1.25}
h1{font-size:26pt}h2{font-size:14pt;border-bottom-width:.7mm;padding-bottom:.8mm;margin-bottom:1.6mm}h3{font-size:12pt;margin:2mm 0 1mm}p{margin-bottom:1.6mm}
table{font-size:9pt;line-height:1.15}td,th{padding:.6mm 1.4mm}.foot{font-size:7.5pt}
.grid{grid-template-columns:1fr 1fr 1fr;column-gap:3.5mm;grid-auto-rows:22.5mm}
.item{padding-top:.6mm}.item .h{height:7.6mm;font:700 8.6pt/1.1 Barlow;gap:1.2mm}.box{flex:0 0 3.2mm;height:3.2mm;border-width:.35mm}
.item .v{height:4mm;font-size:7.4pt;gap:2mm}.o{width:2.6mm;height:2.6mm}.item .rule{height:5mm}.item .rule:nth-of-type(n+5){display:none}`;
const out = [['setup-guide', doc([...guidePages(), ...mapPages(root)], 'what I still need from you')], ['review-notes', doc(notes, 'review notes', TIGHT)]];
const { chromium } = createRequire('/opt/node-tools/node_modules/x.js')('playwright');
const browser = await chromium.launch();
for (const [n, html] of out) {
  writeFileSync(`${tmp}/${n}.html`, html);
  const page = await browser.newPage();
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  // anything taller than its page is cut off in print: say which
  const over = await page.evaluate(() => [...document.querySelectorAll('.page')].flatMap((p, i) => {
    const b = p.getBoundingClientRect().bottom - 18; const worst = Math.max(...[...p.children].filter((c) => c.className !== 'foot').map((c) => c.getBoundingClientRect().bottom));
    return worst > b ? [`${i + 1}: ${Math.round(worst - b)}px`] : []; }));
  if (over.length) console.log(n, 'OVERFLOW', over.join(', '));
  await page.pdf({ path: `${root}docs/owner/GTA-BedStuy-${n}.pdf`, preferCSSPageSize: true, printBackground: true });
  await page.close();
}
await browser.close();
