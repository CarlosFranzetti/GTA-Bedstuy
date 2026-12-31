// STREET2: the pictures and the asker's loop, run by street2-shoot.mjs (--only pics,asker,pass,pretzel).
import { writeFileSync } from 'node:fs';

export async function run({ page, go, shot, only, out, q }) {
  const settle = () => page.evaluate(async () => { const d = window.__gtaDebug; for (let i = 0; i < 10; i++) { d.step(10); await new Promise((r) => setTimeout(r, 100)); } });
  if (only.includes('pics')) for (const [tag, hour] of [['day', 13], ['night', 22]]) {
    console.log(tag, JSON.stringify(await go(hour, [-6, 165], [9, 140])));
    await shot(`truck-${tag}-road`, [-1.6, 2.6, 123.5], [6.5, 1.6, 136]);
    await shot(`truck-${tag}-side`, [10.4, 1.8, 130.0], [5.4, 1.7, 135.5]);
    await shot(`truck-${tag}-wide`, [-6.0, 4.0, 140], [9, 2.0, 140]);
    if (tag === 'night') {
      await shot('neon-window', [7.9, 1.75, 148.85], [10.7, 1.9, 148.3]);
      await shot('neon-door', [5.6, 1.8, 146.4], [10.7, 1.9, 147.6]);
    } else await shot('neon-window-day', [7.9, 1.75, 148.85], [10.7, 1.9, 148.3]);
  }
  if (only.includes('pass')) {
    console.log('pass', JSON.stringify(await go(22, [-6, 165], [5, 134])));
    // the player's own car in the lane beside it, and whatever the traffic does there in two game minutes
    const r = await page.evaluate(async () => {
      const d = window.__gtaDebug; let seen = 0, closest = 99; const ids = new Set();
      for (let i = 0; i < 200; i++) {
        d.step(36); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 50));
        for (const v of d.traffic.vehicles) { const p = v.body.pos; if (Math.abs(p.z - 134.2) < 5 && p.x > -3 && p.x < 6 && v.driver) { ids.add(v.body.id); closest = Math.min(closest, Math.abs(p.x - 4.78)); seen++; } }
      }
      return { passed: ids.size, frames: seen, closestCentre: +closest.toFixed(2) };
    });
    console.log('traffic', JSON.stringify(r));
    await shot('truck-car', [-1.0, 3.2, 122], [4, 1.0, 136]);
  }
  if (only.includes('asker')) {
    console.log('asker', JSON.stringify(await go(22, [-6, 165], [8, 145])));
    // on his pavement, the camera down the street; the HUD is in the page picture
    const view = async (name) => {
      const url = await page.evaluate(() => {
        const d = window.__gtaDebug, a = d.traffic.npc.asker, p = a.ped?.body.pos ?? { x: 7.4, z: 145 }, me = d.player.body.pos;
        d.player.object3D.visible = true;
        const mx = (p.x + me.x) / 2, mz = (p.z + me.z) / 2;
        d.setFreeCam(mx - 3.6, 2.1, mz + 2.2, mx, 1.15, mz);
        d.step(2); d.renderOnce();
        return d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      });
      // the picture from the canvas, and the page (captions and buttons) over a plain ground
      writeFileSync(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
      await page.screenshot({ path: `${out}/${name}-hud.jpg`, type: 'jpeg', quality: 80 });
    };
    const state = () => page.evaluate(() => { const a = window.__gtaDebug.traffic.npc.asker; return { s: a.state, t: a.tally, at: a.ped ? [+a.ped.body.pos.x.toFixed(1), +a.ped.body.pos.z.toFixed(1)] : null, money: window.__gtaDebug.traffic.npc.asker.wallet ? 'yes' : 'no' }; });
    const until = async (want, n = 300) => { for (let i = 0; i < n; i++) { if ((await state()).s === want) return true; await page.evaluate(async () => { window.__gtaDebug.step(10); await new Promise((r) => setTimeout(r, 30)); }); } return false; };
    const lines = () => page.evaluate(() => [...new Set([...document.querySelectorAll('div,span')].filter((e) => !e.children.length && /Augie|Sorry|All good|bother|Neighbour|dollar/i.test(e.textContent)).map((e) => e.textContent.trim()))].slice(-6));
    await page.evaluate(() => { const d = window.__gtaDebug; d.clearFreeCam(); d.teleport(7.6, 150.5, 0); });
    await settle();
    for (const round of [1, 2]) {
      console.log('round', round, 'asking', await until('asking'), JSON.stringify(await state()), JSON.stringify(await lines()));
      await view(`asker-${round}-ask`);
      await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
      console.log('refused', JSON.stringify(await state()), JSON.stringify(await lines()));
      await view(`asker-${round}-allgood`);
      console.log('tried', await until('after'), JSON.stringify(await state()), JSON.stringify(await lines()));
      await view(`asker-${round}-other`);
    }
    console.log('third asking', await until('asking'), JSON.stringify(await lines()));
    await page.keyboard.press('Digit1'); await page.evaluate(() => window.__gtaDebug.step(10));
    console.log('gave', JSON.stringify(await state()), JSON.stringify(await lines()));
  }
  if (only.includes('pretzel')) for (const [tag, hour] of [['day', 13], ['night', 22]]) {
    await go(hour, [2, 168], [-11, 150], 30);
    await shot(`pretzel-${tag}`, [-1.2, 3.0, 150.2], [-11, 2.7, 150.2]);
    if (tag === 'day') { await go(hour, [40, -16], [50, -9], 30); await shot('pretzel-shop', [50, 3.5, -22], [50, 3.0, -8]); }
  }
}
