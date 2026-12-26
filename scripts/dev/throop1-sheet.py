"""THROOP1: joins facade2-shoot folders into one before/after sheet. Usage: throop1-sheet.py <root with h-before0 h-before1 h-beforeL and h-after...; L = the low tier> <out.jpg>"""
import json, os, sys
from PIL import Image, ImageDraw
root, out = sys.argv[1], sys.argv[2]
def load(v):
    pics, rep = {}, {}
    for i in ('0', '1', 'L'):
        d, t = f'{root}/h-{v}{i}', ' LOW' if i == 'L' else ''
        if not os.path.isdir(d): continue
        for f in os.listdir(d):
            if f[0].isdigit() and f.endswith('.jpg'): pics[f[:-4] + t] = f'{d}/{f}'
        if os.path.exists(f'{d}/report.json'):
            for r in json.load(open(f'{d}/report.json'))['report']: rep[r['name'] + t] = r
    return pics, rep
(bp, br), (ap, ar) = load('before'), load('after')
names = sorted(ap); W, H = 720, 405; cols = 2
rows = (len(names) + 1) // 2
im = Image.new('RGB', (W * 4, rows * (H + 22)), '#111'); d = ImageDraw.Draw(im)
for i, n in enumerate(names):
    for j, (p, r, t) in enumerate(((bp, br, 'before'), (ap, ar, 'after'))):
        x, y = (i % 2) * 2 * W + j * W, (i // 2) * (H + 22)
        if n in p: im.paste(Image.open(p[n]).convert('RGB').resize((W, H)), (x, y + 22))
        s = r.get(n); d.text((x + 6, y + 5), f"{n} {t}" + (f"  {int(s['tris']):,} triangles, {s['calls']} draws" if s else ''), fill='#eee')
im.save(out, quality=84)
for n in names: print(n, *(f"{t} {int(r[n]['tris'])}/{r[n]['calls']}" for t, r in (('before', br), ('after', ar)) if n in r))
