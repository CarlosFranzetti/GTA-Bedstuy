#!/usr/bin/env python3
"""GFXCHECK contact sheets from gfx-sweep.mjs frames.

  python3 scripts/dev/gfx-sheet.py <sweepOut> <sheetsDir> [map ...]

For every <sweepOut>/<map>-<tier>/ folder: gfx-<tier>[-grid].jpg (rows = views, columns = conditions), a flicker diff sheet
gfx-<tier>[-grid]-diff.jpg (dusk against the second dusk frame, a step and a 3 cm camera nudge later, amplified) and a text
table of pixel statistics (pure black share, blown share, isolated speckles, diff share) printed to stdout.
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

VIEWS = ['street', 'building', 'park', 'junction', 'alley', 'car']
CONDS = ['aft', 'dusk', 'night', 'rain', 'smaa']
out_root, sheets = sys.argv[1], sys.argv[2]
want = set(sys.argv[3:]) or {'real', 'grid'}
os.makedirs(sheets, exist_ok=True)


def luma(im):
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def stats(path):
    im = Image.open(path)
    y = luma(im)
    med = ndimage.median_filter(y, size=3)
    speck = np.abs(y - med) > 110  # isolated bright or dark pixels: NaN speckle or sparkle
    return dict(black=float((y < 3).mean()), blown=float((y > 252).mean()), mean=float(y.mean()), speckles=int(speck.sum()))


def tile(path, w, h, label):
    t = Image.new('RGB', (w, h + 14), (20, 20, 20))
    if os.path.exists(path):
        im = Image.open(path).convert('RGB'); im.thumbnail((w, h), Image.LANCZOS)
        t.paste(im, ((w - im.width) // 2, 14))
    ImageDraw.Draw(t).text((3, 1), label, fill=(255, 255, 160))
    return t


for name in sorted(os.listdir(out_root)):
    d = os.path.join(out_root, name)
    if not os.path.isdir(d) or '-' not in name:
        continue
    mp, tier = name.split('-', 1)
    if mp not in want:
        continue
    suffix = '' if mp == 'real' else '-grid'
    rep = {}
    try:
        rep = json.load(open(os.path.join(d, 'report.json')))
    except Exception:
        pass
    views = [v for v in VIEWS if any(os.path.exists(os.path.join(d, f'{v}-{c}.jpg')) for c in CONDS + ['b'])]
    if not views:
        continue
    phone = tier == 'phone'
    W, H = (195, 336) if phone else (384, 216)
    sheet = Image.new('RGB', (W * len(CONDS), (H + 14) * len(views)), (0, 0, 0))
    for r, v in enumerate(views):
        for c, cond in enumerate(CONDS):
            sheet.paste(tile(os.path.join(d, f'{v}-{cond}.jpg'), W, H, f'{mp}/{tier} {v} {cond}'), (c * W, r * (H + 14)))
    sheet.save(os.path.join(sheets, f'gfx-{tier}{suffix}.jpg'), quality=88)
    # flicker diff sheet
    dsheet = Image.new('RGB', (W * 2, (H + 14) * len(views)), (0, 0, 0))
    print(f'== {mp} {tier}: start {rep.get("start")}')
    print('view      cond   black%  blown%  mean  speckles | diff>40%  diff>12%')
    for r, v in enumerate(views):
        a, b = os.path.join(d, f'{v}-dusk.jpg'), os.path.join(d, f'{v}-b.jpg')
        for cond in CONDS + ['b']:
            p = os.path.join(d, f'{v}-{cond}.jpg')
            if not os.path.exists(p):
                continue
            s = stats(p)
            line = f'{v:9s} {cond:6s} {s["black"]*100:6.2f} {s["blown"]*100:7.2f} {s["mean"]:5.0f} {s["speckles"]:8d}'
            if cond == 'b' and os.path.exists(a):
                ya, yb = luma(Image.open(a)), luma(Image.open(b))
                df = np.abs(ya - yb)
                line += f' | {float((df > 40).mean())*100:7.2f}  {float((df > 12).mean())*100:7.2f}'
                amp = Image.fromarray(np.clip(df * 4, 0, 255).astype(np.uint8)).convert('RGB')
                dsheet.paste(tile(a, W, H, f'{v} dusk'), (0, r * (H + 14)))
                amp.thumbnail((W, H)); t = Image.new('RGB', (W, H + 14)); t.paste(amp, (0, 14)); ImageDraw.Draw(t).text((3, 1), f'{v} diff x4', fill=(255, 255, 160))
                dsheet.paste(t, (W, r * (H + 14)))
            print(line)
    dsheet.save(os.path.join(sheets, f'gfx-{tier}{suffix}-diff.jpg'), quality=88)
    fr = [f for f in rep.get('frames', []) if f['cond'] == 'dusk']
    if fr:
        print('triangles / draws at dusk:', ', '.join(f"{f['view']} {f['triangles']}/{f['draws']}" for f in fr))
