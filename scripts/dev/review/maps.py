"""Maps for the review deck, drawn from the game's own street network (NYC Open Data centrelines, docs/CREDITS.md) and its landmark table."""
import json
from PIL import Image, ImageDraw, ImageFont
D = json.load(open('src/world/data/roadnet-r4.json')); Q = 10.0; N = D['n']; HOME = (77, -24)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BIG = ('Throop Ave', 'Dekalb Ave', 'Kosciuszko St', 'Lafayette Ave', 'Tompkins Ave', 'Marcus Garvey Blvd', 'Myrtle Ave', 'Broadway', 'Nostrand Ave', 'Bedford Ave', 'Fulton St', 'Gates Ave', 'Malcolm X Blvd', 'Flushing Ave', 'Bushwick Ave', 'Marcy Ave')
COL = dict(park='#3f6b45', pool='#3f6b45', playground='#3f6b45', garden='#3f6b45')
def edges():
    for e in D['e']:
        x, z = N[2 * e[0]], N[2 * e[0] + 1]; p = [(x / Q, z / Q)]
        for k in range(11, len(e) - 1, 2): x += e[k]; z += e[k + 1]; p.append((x / Q, z / Q))
        yield D['names'][e[2]], p + [(N[2 * e[1]] / Q, N[2 * e[1] + 1] / Q)]
E = list(edges())
def draw(path, cx, cz, half_w, half_h, width, places=(), names=False, focus=None, label=False):
    s = width / (2 * half_w) * 2; W, H = width * 2, round(half_h * s * 2)  # drawn at twice the size, then reduced
    im = Image.new('RGB', (W, H), '#1b1712'); d = ImageDraw.Draw(im); f = lambda x, z: ((x - cx + half_w) * s, (z - cz + half_h) * s)
    road = max(2, round(9 * s))
    for w, c in ((road + max(2, road // 3), '#0f0c09'), (road, '#6d6355')):
        for name, p in E:
            q = [f(*v) for v in p]
            if all(v[0] < 0 for v in q) or all(v[0] > W for v in q) or all(v[1] < 0 for v in q) or all(v[1] > H for v in q): continue
            big = name in BIG; d.line(q, fill=('#a08a5e' if big and c != '#0f0c09' else c), width=w + (w // 2 if big else 0), joint='curve')
    r = max(7, round(W / 150))
    for p in places:
        x, y = f(p['x'], p['z']); on = p['id'] == focus; k = r * (2 if on else 1)
        d.ellipse((x - k, y - k, x + k, y + k), fill='#ffc21a' if on or focus is None else COL.get(p['kind'], '#8f6a3a'), outline='#1b1712', width=max(2, k // 4))
    if label:
        for i, p in enumerate(sorted(places, key=lambda p: p['x'])):
            x, y = f(p['x'], p['z'])
            if 0 < x < W and 0 < y < H: d.text((min(max(x, 190), W - 190), y + r * (2.1 if i % 2 else -2.1)), p['name'], fill='#ffc21a', font=ImageFont.truetype(FONT, W // 105), anchor='mm', stroke_width=5, stroke_fill='#1b1712')
    if names:
        fnt = ImageFont.truetype(FONT, max(20, W // 85)); done = []
        for name in dict.fromkeys(BIG + tuple(n for n, _ in E) if names == 'all' else BIG):
            best = None
            for n, p in E:
                if n != name: continue
                m = f((p[0][0] + p[-1][0]) / 2, (p[0][1] + p[-1][1]) / 2)
                if not (W * .08 < m[0] < W * .92 and H * .05 < m[1] < H * .95): continue
                if any(abs(m[0] - o[0]) < W * .16 and abs(m[1] - o[1]) < H * .045 for o in done): continue
                q = abs(m[0] - W / 2) + abs(m[1] - H / 2)
                if best is None or q < best[0]: best = (q, m)
            if best: done.append(best[1]); d.text(best[1], name, fill='#f6ead2', font=fnt, anchor='mm', stroke_width=max(3, W // 500), stroke_fill='#1b1712')
    im.resize((width, H // 2), Image.LANCZOS).save(path, quality=84)
    return lambda x, z: (round((x - cx + half_w) / (2 * half_w) * 100, 2), round((z - cz + half_h) / (2 * half_h) * 100, 2))
