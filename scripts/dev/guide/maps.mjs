// PDF 1, the photo maps. Drawn from the game's real-map streets (NYC Open Data centrelines, src/world/data/roadnet-r4.json).
// Coordinates are the game's: metres, x to the east, z to the south (grid north up, about 9 degrees off true north).
import { readFileSync } from 'node:fs';
const R = 9; // arrow circle, in map metres at scale 1
// [n, x, z to stand, x, z to look at, corner, what to shoot, why]
const SHOTS = [
  [1, -150, -74, -150, -100, 'DeKalb, Tompkins to Throop, north side', 'Straight on from across the avenue, every 2 or 3 buildings', 'You asked us to finish DeKalb; parts are still plain'],
  [2, -130, -90, -130, -64, 'DeKalb, Tompkins to Throop, south side', 'Straight on, every 2 or 3 buildings', 'Same block, other side'],
  [3, 115, -82, 115, -108, 'DeKalb, Throop to Marcus Garvey, north side', 'Fronts, then each shop sign close up', 'Those shop fronts were built with no pictures'],
  [4, 170, -82, 170, -56, 'DeKalb, Throop to Marcus Garvey, south side', 'Fronts, then each shop sign close up', 'Same reason'],
  [5, 7, -124, -12, -124, 'Throop, Pulaski to DeKalb, west side', 'The two shops with awnings as they are today', 'We only saw old views of them'],
  [6, -7, -112, 12, -112, 'Throop, Pulaski to DeKalb, east side', 'Straight on, the whole block', 'Some lots there have no picture at all'],
  [7, 8, -32, -12, -32, 'Throop, DeKalb to Kosciuszko, west side', 'Straight on, the whole block', 'Only the modern corner is built from photos'],
  [8, -8, -44, 12, -44, 'Throop, DeKalb to Kosciuszko, east side', 'The DeKalb end, straight on', 'Listed as still needing pictures'],
  [9, 185, 8, 185, -18, 'Kosciuszko, toward Marcus Garvey, north side', 'The row houses east of the big residence', 'Listed as still needing pictures'],
  [10, -120, 8, -120, -18, 'Kosciuszko, Tompkins to Throop, north side', 'Straight on, then the same for the south side', 'No pictures of this block are recorded'],
  [11, -8, 45, 14, 45, 'Throop, Kosciuszko to Lafayette, west side (look both ways)', 'Both sides of the block in daylight', 'The west side has no recorded pictures'],
  [12, -7, 146, 13, 152, 'Throop and Van Buren: Coyotto, east side', 'The whole front by day, the door, the awning, the side wall', 'We built it from night photos'],
  [13, 8, 176, -13, 182, 'Throop and Van Buren: plumbing building and the arcade lot', 'The corner and the house next door, by day', 'The arcade front is our own guess'],
  [14, 6, 122, -4, 150, 'Throop by Coyotto: the taco truck', 'Serving side, front and back, and its name', 'The name reached us cut off'],
  [15, 245, 218, 248, 244, 'Marcus Garvey and Greene: the ambulance station', 'The building, fence and sign by day; the ambulance too', 'We only have night photos'],
];
// page title, then its map views [x0, x1, z0, z1, width %], then the arrows listed in its table
const PAGES = [
  ['Map 1. DeKalb Avenue', [[-215, 215, -185, 15, 100]], [1, 2, 3, 4]],
  ['Map 2. Throop at DeKalb', [[-75, 75, -170, 10, 78]], [5, 6, 7, 8]],
  ['Map 3. Kosciuszko Street', [[-175, 235, -90, 120, 100]], [9, 10, 11]],
  ['Map 4. Van Buren, and Greene', [[-60, 60, 100, 205, 64], [200, 285, 170, 275, 34]], [12, 13, 14, 15]],
];
const NAMES = [[-37, -106, 'DeKale Market'], [-36, -60, 'Handy Kush Tush'], [46, -60, 'Bravado'], [56, -20, 'Honeycomb Residence'], [31, 146, 'Coyotto'], [-31, 143, 'plumbing'], [-31, 190, 'arcade side'], [262, 232, 'ambulance']];

export function mapPages(root) {
  const j = JSON.parse(readFileSync(root + 'src/world/data/roadnet-r4.json', 'utf8'));
  const streets = j.e.map((r) => {
    let x = j.n[2 * r[0]], z = j.n[2 * r[0] + 1]; const pts = [[x / 10, z / 10]];
    for (let k = 11; k + 1 < r.length; k += 2) { x += r[k]; z += r[k + 1]; pts.push([x / 10, z / 10]); }
    pts.push([j.n[2 * r[1]] / 10, j.n[2 * r[1] + 1] / 10]);
    return { name: j.names[r[2]].replace('Dekalb', 'DeKalb'), w: r[4] / 10, pts };
  });
  const T = (x, y, s, z, extra = '') => `<text x="${x}" y="${y}" font-family="Barlow" font-weight="700" font-size="${z}" text-anchor="middle" ${extra}>${s}</text>`;
  function draw(x0, x1, z0, z1, ids, names, k, pct = 100) {
    const s = streets.filter((e) => e.pts.some((p) => p[0] > x0 - 100 && p[0] < x1 + 100 && p[1] > z0 - 100 && p[1] < z1 + 100));
    let out = `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="#e4dfd6"/>`;
    for (const e of s) out += `<polyline points="${e.pts.join(' ')}" fill="none" stroke="#fff" stroke-width="${Math.max(e.w, 9)}" stroke-linecap="square"/>`;
    // one label a street, along it, away from the arrows
    for (const n of new Set(s.map((e) => e.name).filter(Boolean))) {
      // every stretch of this street, cut to the view (the streets here run straight along the grid)
      const cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      const cut = s.filter((e) => e.name === n).flatMap((e) => e.pts.slice(1).map((q, i) => [e.pts[i], q]))
        .map((seg) => seg.map(([x, z]) => [cl(x, x0, x1), cl(z, z0, z1), x, z]))
        .filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 8 && (Math.abs(a[2] - b[2]) > Math.abs(a[3] - b[3]) ? a[3] > z0 + 8 && a[3] < z1 - 8 : a[2] > x0 + 8 && a[2] < x1 - 8));
      if (!cut.length) continue;
      const [a, b] = cut[0], f = 7.5 * k;
      if (Math.abs(a[2] - b[2]) > Math.abs(a[3] - b[3])) out += T(x0 + (x1 - x0) * .3, a[3] + f * .36, n, f, 'fill="#4a4650"');
      else { const x = a[2], z = z0 + (z1 - z0) * (Math.abs(x) > 200 ? .14 : .87); out += T(x, z, n, f, `fill="#4a4650" transform="rotate(-90 ${x} ${z}) translate(0 ${f * .36})"`); }
    }
    if (names) for (const [x, z, n] of NAMES) if (x > x0 + 20 && x < x1 - 20 && z > z0 && z < z1) out += T(x, z, n, 6.6 * k, 'fill="#7a2e8a"');
    for (const [n, x, z, tx, tz] of SHOTS.filter((q) => ids.includes(q[0]))) {
      const a = Math.atan2(tz - z, tx - x), r = R * k, len = 2.5 * r, px = x + len * Math.cos(a), pz = z + len * Math.sin(a);
      const head = (d) => `${px - 1.0 * r * Math.cos(a + d)},${pz - 1.0 * r * Math.sin(a + d)}`;
      out += `<path d="M${x} ${z}L${px} ${pz}" stroke="#c4261d" stroke-width="${r * .38}"/><polygon points="${px},${pz} ${head(.55)} ${head(-.55)}" fill="#c4261d"/><circle cx="${x}" cy="${z}" r="${r}" fill="#c4261d" stroke="#fff" stroke-width="${r * .14}"/>` + T(x, z + r * .42, n, r * 1.2, 'fill="#fff"');
    }
    // compass: the top is street-grid north; true north leans 8.6 degrees from it
    const cx = x1 - 18 * k, cy = z0 + 22 * k;
    out += `<g transform="rotate(-8.6 ${cx} ${cy})"><polygon points="${cx},${cy - 14 * k} ${cx - 5 * k},${cy + 5 * k} ${cx + 5 * k},${cy + 5 * k}" fill="#161318"/></g>` + T(cx, cy + 15 * k, 'N', 10 * k);
    return `<svg viewBox="${x0} ${z0} ${x1 - x0} ${z1 - z0}" style="display:block;width:${pct}%;max-height:165mm;border:.4mm solid #161318">${out}</svg>`;
  }
  const table = (ids) => `<table style="margin-top:3mm;font-size:10.4pt"><tr><th>No.</th><th>Corner or block</th><th>What to shoot</th><th>Why</th></tr>${SHOTS.filter((q) => ids.includes(q[0])).map((q) => `<tr><td><b>${q[0]}</b></td><td style="width:54mm">${q[5]}</td><td style="width:62mm">${q[6]}</td><td>${q[7]}</td></tr>`).join('')}</table>`;
  const intro = `<h2>4. Photo maps</h2><p>Each red circle is where to stand. The arrow points the way to face. Top of each map is north along the street grid. Daylight, please.</p>${draw(-280, 290, -200, 270, SHOTS.map((q) => q[0]), false, 1.15)}
  <p style="margin-top:3mm">The next four pages show these ${SHOTS.length} places close up, with what to shoot.</p>
  <p class="dim">Not on the maps: the church you photographed at night (we would like it by day too; tell us the corner), and more plain brick and sidewalk close-ups in daylight. A longer list of every block is on the street checklist page: claude.ai/artifact/2685uj7tfTSvzccQQMCtEe</p>`;
  // arrow size follows the view: about 4.5 mm circles on paper
  return [intro, ...PAGES.map(([title, views, ids]) => `<h2>${title}</h2><div style="display:flex;gap:2%;align-items:flex-start;justify-content:center">${views.map(([x0, x1, z0, z1, pct]) => draw(x0, x1, z0, z1, ids, true, (x1 - x0) / (4.1 * pct), pct)).join('')}</div>${table(ids)}`)];
}
