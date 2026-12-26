"""New cards and closed questions from their two data files. Used by build.py; alone, draws every new card on one sheet: python3 scripts/dev/review/cards.py <out.jpg>"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); SHEETS = 'docs/swarm/teams/sheets/'
def lines(f): return [l.strip() for l in open(f'{HERE}/{f}') if l.strip() and not l.startswith('#')]
def find(f):
    if ' & ' in f: a = [find(x) for x in f.split(' & ')]; return ' & '.join(a) if all(a) else None
    for p in (SHEETS + f, f, os.path.join(os.environ.get('DECK_EXTRA', '/nowhere'), f)):
        if os.path.exists(p): return p
def picture1(file, crop): x, y, w, h = (int(v) for v in crop.split(',')); return Image.open(file).convert('RGB').crop((x, y, x + w, y + h))
def picture(file, crop):
    if ' & ' in file:  # the same crop of two sheets, side by side
        ims = [picture1(f, crop) for f in file.split(' & ')]; o = Image.new('RGB', (sum(i.width for i in ims), ims[0].height)); x = 0
        for i in ims: o.paste(i, (x, 0)); x += i.width
        return o.resize((900, round(o.height * 900 / o.width)), Image.LANCZOS) if o.width < 900 else o
    im = Image.open(file).convert('RGB')
    if not crop: return im
    parts = []
    for c in crop.split('+'):
        label, _, box = c.strip().rpartition(':'); x, y, w, h = (int(v) for v in box.split(','))
        p = im.crop((x, y, x + w, y + h))
        if w < 800: p = p.resize((800, round(h * 800 / w)), Image.LANCZOS)
        if label:
            f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26); d = ImageDraw.Draw(p); b = d.textbbox((0, 0), label, font=f)
            d.rectangle((0, 0, b[2] + 24, 44), fill='#131313'); d.text((12, 6), label, font=f, fill='#f7c51e')
        parts.append(p)
    W = max(p.width for p in parts); o = Image.new('RGB', (W, sum(p.height for p in parts) + 6 * (len(parts) - 1)), '#131313'); y = 0
    for p in parts: o.paste(p, (0, y)); y += p.height + 6
    return o
def new():
    """[(batch, id, kind, title, file, crop, text, model)]; a line whose file is missing is left out and named"""
    out, batch = [], ''
    for l in lines('new-cards.txt'):
        if l.startswith('='): batch = l[1:].strip(); continue
        f = [v.strip() for v in l.split('|')]; assert len(f) in (6, 7), 'wrong number of fields: ' + l
        p = find(f[3])
        if not p: print('LEFT OUT, file not found:', f[0], f[3], file=sys.stderr); continue
        out.append((batch, f[0], f[1], f[2], p, f[4], f[5], f[6] if len(f) == 7 else ''))
    return out
def decided(): return [[v.strip() for v in l.split('|')] for l in lines('decided.txt')]
if __name__ == '__main__':
    c = [x for x in new() if not x[4].endswith('.mp3')]; o = Image.new('RGB', (1960, 250 * -(-len(c) // 7)), 'white')
    for i, x in enumerate(c):
        p = picture(x[4], x[5]); p.thumbnail((270, 225)); X, Y = i % 7 * 280, i // 7 * 250; o.paste(p, (X, Y)); ImageDraw.Draw(o).text((X, Y + 230), x[1], fill='black')
    o.save(sys.argv[1])
