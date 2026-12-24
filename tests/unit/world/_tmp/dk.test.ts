import { it } from 'vitest';
import { loadRoadNet } from '@/world/roadnet/MapSource';
import { deriveGeometry } from '@/world/roadnet/derive';
import { pointInPolygon } from '@/world/roadnet/geom';
import { LANDMARKS } from '@/world/landmarks/landmarks';
it('dk', async () => {
  const net = await loadRoadNet();
  const d = deriveGeometry(net);
  const seen = new Set<number>();
  for (const p of [[-255,-106],[-200,-108],[-100,-108],[-37,-107],[21,-107],[100,-107],[190,-107],[255,-106],[-200,-55],[-100,-55],[-24,-55],[55,-56],[150,-56],[255,-56]]) {
    const i = d.buildingRings.findIndex((r) => r && r.length >= 3 && pointInPolygon({x:p[0],z:p[1]}, r));
    if (i < 0 || seen.has(i)) continue; seen.add(i);
    const r = d.buildingRings[i];
    const xs = r.map(q=>q.x), zs = r.map(q=>q.z);
    console.log(p.join(','), 'block', i, 'x', Math.min(...xs).toFixed(1), Math.max(...xs).toFixed(1), 'z', Math.min(...zs).toFixed(1), Math.max(...zs).toFixed(1), r.length, r.length<20 ? r.map(q=>q.x.toFixed(1)+':'+q.z.toFixed(1)).join(' ') : '');
  }
  for (const e of net.edges) if (/dekalb|throop/i.test(String(e.name))) { const s = JSON.stringify(e); if (s.length < 2000) {} }
  for (const id of [1605,1607,1645,1646,1684]) { const e:any = net.edges[id]; console.log(id, e?.name, JSON.stringify(e).slice(0,300)); }
  for (const l of LANDMARKS) if (Math.abs(l.site.ax) < 350 && l.site.az > -250 && l.site.az < 100) console.log('LM', l.id, l.site.ax, l.site.az, l.site.w, l.site.d, l.lots.join());
});
