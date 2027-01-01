#!/usr/bin/env python3
"""
PHOTOTEX: seamless surface tiles from small patches of the owner's own street photos (docs/swarm/tasks/PHOTOTEX.md).

    python3 -I scripts/dev/phototex/make.py <photo folder> <out folder> [key ...]

The photos never enter the repository: they are read from the folder given. Nothing of a whole photo is written: every tile
is rebuilt from brick-face sized (or smaller than 1 m) samples of plain surface. Output is written from fresh pixel arrays,
so the JPEGs carry no EXIF, place, time or device data. Rectangles below are in the pixels of the upright photo.
Sizes are ASSUMED from standard parts: a brick course 68 mm with its joint, a stretcher 203 mm with its joint, a sidewalk flag 5 ft.
"""
import json, os, sys, glob
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import gaussian_filter

SIDE = 512
COURSE, STRETCH, JOINT = 0.068, 0.203, 0.011
_cache = {}
TURN = (7, 11)                                                             # rows, columns (see `cells`)

def photo(folder, pid):
    if pid not in _cache:
        path = (glob.glob(os.path.join(folder, pid + '*-image.jpg')) or [os.path.join(folder, pid + '.jpg')])[0]
        _cache[pid] = np.asarray(ImageOps.exif_transpose(Image.open(path)).convert('RGB'), np.float32)
    return _cache[pid]

def crop(folder, pid, r):
    return photo(folder, pid)[r[1]:r[3], r[0]:r[2]].copy()

def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114

def flatten(a, sigma=None):
    """divides the slow light out of a patch (shadow edges softer than sigma stay; rects are chosen clear of them)"""
    l = lum(a)
    s = sigma or max(8, min(a.shape[:2]) / 4)
    low = gaussian_filter(l, s, mode='reflect')
    return a * (np.median(l) / np.maximum(low, 1))[..., None]

def resize(a, w, h, how=Image.BICUBIC):
    return np.stack([np.asarray(Image.fromarray(a[..., c], 'F').resize((w, h), how)) for c in range(a.shape[2])], -1) if a.ndim == 3 \
        else np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), how))

def torus_noise(rng, sigma, shape=(SIDE, SIDE)):
    n = gaussian_filter(rng.standard_normal(shape).astype(np.float32), sigma, mode='wrap')
    return n / max(1e-6, n.std())

def splat(rng, patches, size, shape=(SIDE, SIDE), size_h=None, contrast=1.0):
    """Seamless stochastic synthesis on a torus: windowed samples of `patches`, blended so the variance survives."""
    H, W = shape
    sw, sh = size, size_h or size
    ps = [p for p in patches if p.shape[0] >= 8 and p.shape[1] >= 8]
    mean = np.mean(np.concatenate([p.reshape(-1, 3) for p in ps]), axis=0)
    acc = np.zeros((H, W, 3), np.float32)
    w2 = np.zeros((H, W), np.float32)
    weights = np.array([p.shape[0] * p.shape[1] for p in ps], np.float64); weights /= weights.sum()
    stepx, stepy = max(4, sw // 3), max(4, sh // 3)
    for gy in range(0, H, stepy):
        for gx in range(0, W, stepx):
            p = ps[rng.choice(len(ps), p=weights)]
            ph, pw = min(sh, p.shape[0]), min(sw, p.shape[1])
            y = rng.integers(0, p.shape[0] - ph + 1); x = rng.integers(0, p.shape[1] - pw + 1)
            s = p[y:y + ph, x:x + pw]
            if rng.random() < 0.5: s = s[:, ::-1]
            s = s - s.reshape(-1, 3).mean(0) * 0.8 - mean * 0.2          # most of each sample's own tone goes (lighting)
            win = (np.outer(np.hanning(ph + 2)[1:-1], np.hanning(pw + 2)[1:-1])).astype(np.float32) ** 1.5
            ys = (np.arange(ph) + gy + rng.integers(0, stepy)) % H
            xs = (np.arange(pw) + gx + rng.integers(0, stepx)) % W
            ix = np.ix_(ys, xs)
            acc[ix] += s * win[..., None]
            w2[ix] += win * win
    return mean + contrast * acc / np.sqrt(np.maximum(w2, 1e-6))[..., None]

# ------------------------------------------------------------------------------------------------------------- brick bond

def samples(folder, spec, rng):
    """plain brick-face samples (no joint in them) and the joint pixels of the listed wall rectangles"""
    ppm = spec['ppm']                                                      # source pixels per metre, estimated by eye from windows
    bw, bh = max(5, int(0.10 * ppm)), max(3, int(0.040 * ppm))
    faces, joints = [], []
    for pid, *r in spec['rects']:
        a = flatten(crop(folder, pid, r))
        l = lum(a)
        lo, hi = np.percentile(l, [spec.get('lo', 1), spec.get('hi', 99)])
        light = spec.get('joint', 'light') == 'light'
        jm = (l > np.percentile(l, 86)) if light else (l < np.percentile(l, 14))
        joints.append(a[jm & (l < np.percentile(l, 98)) if light else jm & (l > np.percentile(l, 1))])
        thr = np.percentile(l, spec.get('cut', 80) if light else 100 - spec.get('cut', 80))
        H, W = l.shape
        for _ in range(9000):
            y = rng.integers(0, H - bh); x = rng.integers(0, W - bw)
            s = l[y:y + bh, x:x + bw]
            m = s.mean()
            if m < lo or m > hi: continue
            if light and (np.percentile(s, 85) > thr or s.std() > spec.get('std', 22)): continue
            if not light and (np.percentile(s, 15) < thr or s.std() > spec.get('std', 22)): continue
            if 'warm' in spec:
                c = a[y:y + bh, x:x + bw].reshape(-1, 3).mean(0)
                if c[0] < c[2] * spec['warm']: continue
            faces.append(a[y:y + bh, x:x + bw])
    return faces, np.concatenate(joints)

def brick(folder, spec, rng):
    nx, ny = spec.get('nx', 12), spec.get('ny', 36)
    wm, hm = nx * STRETCH, ny * COURSE
    S = SIDE * 4
    faces, joints = samples(folder, spec, rng)
    jc = np.median(joints, axis=0); js = joints.std(axis=0).mean()
    if spec.get('jointTone'): jc = jc * spec['jointTone']
    col = np.zeros((S, S, 3), np.float32) + jc
    col += (torus_noise(rng, 2.5, (S, S)) * min(js, 14) * 0.6)[..., None]
    hgt = np.zeros((S, S), np.float32) + 0.15
    hgt += torus_noise(rng, 4, (S, S)) * 0.04
    px, py = S / wm, S / hm
    means = np.array([lum(f).mean() for f in faces])
    order = np.argsort(means)
    dark = order[:int(len(order) * spec.get('darkShare', 0.2))]; rest = order[len(dark):]
    for row in range(ny):
        off = (row % 2) * 0.5
        for k in range(nx):
            pool = None
            if spec.get('banded'): pool = dark if row % 2 else rest
            i = rng.choice(pool) if pool is not None else rng.integers(len(faces))
            f = faces[i]
            j = JOINT * rng.uniform(0.85, 1.2)
            x0 = int(round(((k + off) * STRETCH + j / 2) * px)); x1 = int(round(((k + off + 1) * STRETCH - j / 2) * px))
            y0 = int(round((row * COURSE + j / 2) * py)); y1 = int(round(((row + 1) * COURSE - j / 2) * py))
            w, h = x1 - x0, y1 - y0
            face = resize(np.ascontiguousarray(f[:, ::-1] if rng.random() < 0.5 else f), w, h)
            face = face * (1 + rng.normal(0, spec.get('jitter', 0.04)))
            face += (torus_noise(rng, 3, (h, w)) * spec.get('grain', 4))[..., None]
            ys = np.arange(y0, y1) % S; xs = np.arange(x0, x1) % S
            ix = np.ix_(ys, xs)
            edge = np.ones((h, w), np.float32)
            rough_edge = torus_noise(rng, 5, (h, w)) * spec.get('ragged', 0.0)
            ex = np.minimum(np.arange(w), w - 1 - np.arange(w)); ey = np.minimum(np.arange(h), h - 1 - np.arange(h))
            edge = np.clip((np.minimum.outer(ey, ex) + 2 + rough_edge) / 4, 0, 1)
            col[ix] = col[ix] * (1 - edge[..., None]) + face * edge[..., None]
            hgt[ix] = np.maximum(hgt[ix], edge * (0.82 + rng.normal(0, spec.get('depthJitter', 0.05))) + 0.02 * torus_noise(rng, 6, (h, w)))
    col = resize(col, SIDE, SIDE, Image.LANCZOS)
    hgt = resize(hgt, SIDE, SIDE, Image.LANCZOS)
    return col, hgt, wm, hm

# ------------------------------------------------------------------------------------------------------------- other kinds

def stochastic(folder, spec, rng):
    wm = hm = spec['tile']
    ppm = SIDE / wm
    def load(rects):
        out = []
        for pid, *r in rects:
            a = flatten(crop(folder, pid, r[:4]), 40)
            sx, sy = r[4], r[5] if len(r) > 5 else r[4]                   # source pixels per metre across and along (ground: foreshortened)
            out.append(resize(a, max(8, int(a.shape[1] / sx * ppm)), max(8, int(a.shape[0] / sy * ppm))))
        return out
    patches = load(spec['rects'])
    size = spec.get('size', 96)
    col = splat(rng, patches, size, size_h=spec.get('sizeH'), contrast=spec.get('contrast', 1.0))
    if 'blotch' in spec:                                                   # patches of repair or flaking, their own samples, noise-shaped
        b = spec['blotch']
        other = splat(rng, load(b['rects']), b.get('size', 48))
        n = torus_noise(rng, b['sigma']) + 0.35 * torus_noise(rng, 4)
        m = np.clip((n - np.quantile(n, 1 - b['share'])) * 4, 0, 1)
        col = col * (1 - m[..., None]) + other * m[..., None]
    else:
        m = np.zeros((SIDE, SIDE), np.float32)
    if spec.get('streaks'):                                                # rain marks running down
        s = gaussian_filter(rng.standard_normal((SIDE, SIDE)).astype(np.float32), (45, 2.0), mode='wrap'); s /= s.std()
        col *= 1 - spec['streaks'] * np.clip(s - 0.6, 0, 2)[..., None]
    l = lum(col)
    hi = l - gaussian_filter(l, 3, mode='wrap')
    hgt = 0.6 + np.clip(hi / 80, -0.3, 0.3) * spec.get('tooth', 1.0) - 0.15 * m
    col += (torus_noise(rng, 0.6) * spec.get('grain', 2.0))[..., None]
    yy, xx = np.mgrid[0:SIDE, 0:SIDE].astype(np.float32)
    def groove(d, width, depth, dark):
        nonlocal col, hgt
        g = np.clip(1 - (np.abs(d) - width / 2), 0, 1)
        col = col * (1 - dark * g[..., None]); hgt = hgt - depth * g
    if spec.get('flags'):                                                  # 2 x 2 sidewalk flags with saw cuts
        half = SIDE / 2
        for fy in range(2):
            for fx in range(2):
                col[int(fy * half):int((fy + 1) * half), int(fx * half):int((fx + 1) * half)] *= 1 + rng.normal(0, 0.022)
        for d in (xx - np.round(xx / half) * half, yy - np.round(yy / half) * half):
            groove(d, max(1.0, 0.012 * ppm), 0.45, 0.38)
    if spec.get('bond'):                                                   # painted brick: the joints only show as relief
        cy = COURSE * ppm * (hm / (round(hm / COURSE) * COURSE))
        ny = int(round(hm / COURSE)); cy = SIDE / ny
        nx = int(round(wm / STRETCH)); cx = SIDE / nx
        row = np.floor(yy / cy)
        dy = yy - np.round(yy / cy) * cy
        ux = xx + (row % 2) * cx / 2
        dx = ux - np.round(ux / cx) * cx
        wob = torus_noise(rng, 2) * 0.35
        groove(dy + wob, max(1.0, 0.008 * ppm), 0.3, spec['bond'])
        groove(dx + wob, max(1.0, 0.008 * ppm), 0.25, spec['bond'] * 0.6)
    return col, hgt, wm, hm

# ------------------------------------------------------------------------------------------------------- PHOTOTEX2: whole bricks, whole patches

def cells(folder, spec, rng):
    """
    Running bond laid from WHOLE bricks of one photo, each with half its mortar bed (the thick joints are the point). A cell is listed
    as [xl, xr, top_l, top_r, bottom_l, bottom_r]: the joint centres in the photo, in halves of a pixel. Seams fall in the mortar.
    """
    nx, ny = spec.get('nx', 12), spec.get('ny', 36)
    wm, hm = nx * STRETCH, ny * COURSE
    S = SIDE * 4
    px, py = S / wm, S / hm
    a = photo(folder, spec['photo'])
    a = flatten(a, spec.get('flat', 45))
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    cw, ch, m = int(round(STRETCH * px)), int(round(COURSE * py)), spec.get('lap', 18)
    got = []
    for xl, xr, tl, tr, bl, br in spec['cells']:
        xl, xr, tl, tr, bl, br = [v / 2 for v in (xl, xr, tl, tr, bl, br)]
        ex = (xr - xl) * m / cw; ey = ((bl - tl) + (br - tr)) / 2 * m / ch
        quad = (xl - ex, tl - ey, xl - ex, bl + ey, xr + ex, br + ey, xr + ex, tr - ey)      # UL, LL, LR, UR
        c = np.asarray(img.transform((cw + 2 * m, ch + 2 * m), Image.QUAD, quad, Image.BICUBIC), np.float32)
        got.append(c * (a.reshape(-1, 3).mean(0) * 0.6 + c.reshape(-1, 3).mean(0) * 0.4) / c.reshape(-1, 3).mean(0))
    rampx = np.clip(np.minimum(np.arange(cw + 2 * m), np.arange(cw + 2 * m)[::-1]) / (2 * m), 0.001, 1)
    rampy = np.clip(np.minimum(np.arange(ch + 2 * m), np.arange(ch + 2 * m)[::-1]) / (2 * m), 0.001, 1)
    win = np.outer(rampy, rampx).astype(np.float32) ** 2
    acc = np.zeros((S, S, 3), np.float32); wsum = np.zeros((S, S), np.float32)
    bag = []
    for row in range(ny):
        off = (row % 2) * 0.5
        for k in range(nx):
            if not bag: bag = list(rng.permutation(len(got) * 2))
            i = bag.pop()
            c = got[i // 2][:, ::-1] if i % 2 else got[i // 2]
            ys = (np.arange(ch + 2 * m) + row * ch - m) % S
            xs = (np.arange(cw + 2 * m) + int(round((k + off) * STRETCH * px)) - m) % S
            ix = np.ix_(ys, xs)
            acc[ix] += c * (1 + rng.normal(0, spec.get('jitter', 0.02))) * win[..., None]
            wsum[ix] += win
    col = resize(acc / np.maximum(wsum, 1e-6)[..., None], SIDE, SIDE, Image.LANCZOS)
    l = lum(col)
    hgt = 0.65 + np.clip((l - gaussian_filter(l, 5, mode='wrap')) / 70, -0.45, 0.3) + np.clip((gaussian_filter(l, 1.5, mode='wrap') - np.median(l)) / 300, -0.1, 0.1)
    # no joint along the tile's edge: the picture is turned a quarter brick and half a course on its own torus (`peel` does the same)
    col, hgt = np.roll(col, TURN, axis=(0, 1)), np.roll(hgt, TURN, axis=(0, 1))
    return col, hgt, wm, hm

def peel(folder, spec, rng, out):
    """
    The SAME paint tile with ragged patches of bare brick, both on one bond. Every patch stays inside one of `boxes` (tile pixels,
    [x0, y0, x1, y1] with y up), so a wall can lay a box of this tile over the paint tile at the same UV and no edge shows.
    """
    load = lambda k, s: np.asarray(Image.open(os.path.join(out, k + '_' + s + '.jpg')), np.float32)
    paint, brickc = load(spec['paint'], 'c'), load(spec['brick'], 'c')
    ph, bh = load(spec['paint'], 'h') / 255, load(spec['brick'], 'h') / 255
    brickc = brickc * np.array(spec.get('brickTone', (1, 1, 1)), np.float32)
    brickc, bh = np.roll(brickc, TURN, axis=(0, 1)), np.roll(bh, TURN, axis=(0, 1))
    yy, xx = np.mgrid[0:SIDE, 0:SIDE].astype(np.float32)
    wx = torus_noise(rng, 9) * 11 + torus_noise(rng, 2.5) * 4
    wy = torus_noise(rng, 9) * 11 + torus_noise(rng, 2.5) * 4
    field = np.full((SIDE, SIDE), -10.0, np.float32)                       # > 0: the paint is gone
    flake = 0.55 * torus_noise(rng, 7) + 0.35 * torus_noise(rng, 2.5) + 0.15 * torus_noise(rng, 1)
    for x0, y0, x1, y1 in spec['boxes']:
        top, bot = SIDE - y1, SIDE - y0                                    # picture rows
        cx, cy, rx, ry = (x0 + x1) / 2, (top + bot) / 2, (x1 - x0) / 2, (bot - top) / 2
        inside = (xx >= x0) & (xx < x1) & (yy >= top) & (yy < bot)
        d = np.sqrt(((xx + wx - cx) / (rx * 0.9)) ** 2 + ((yy + wy - cy) / (ry * 0.9)) ** 2)
        margin = np.minimum(np.minimum(xx - x0, x1 - 1 - xx), np.minimum(yy - top, bot - 1 - yy))
        v = (1 - d) * 2.2 + flake * 0.9 - np.clip((14 - margin) / 14, 0, 1) * 4
        field = np.where(inside, np.maximum(field, v), field)
    field = field + (ph - ph.mean()) * -0.6                                # paint holds on longer in the proud places
    gone = np.clip(field * 2.2 + 0.1, 0, 1)                                # soft over a few pixels
    crumbs = np.clip((torus_noise(rng, 1.6) - 1.1) * 2, 0, 1) * np.clip(1 + field * 1.4, 0, 1)   # chips round the edge
    gone = np.maximum(gone, crumbs * (field > -0.9))
    thin = np.clip(1 + field * 1.8, 0, 1) * (1 - gone)                     # the paint thins and stains before it goes
    col = paint * (1 - thin[..., None] * 0.22) + brickc * (thin[..., None] * 0.22)
    col = col * (1 - gone[..., None]) + brickc * gone[..., None]
    lip = np.clip(gone - np.roll(gone, -3, axis=0), 0, 1)                  # the shadow under the lip of the paint
    lift = np.clip(gone - np.roll(gone, 3, axis=0), 0, 1)                  # and the light on its lower lip
    col = col * (1 - 0.35 * lip[..., None]) + 38 * lift[..., None]
    hgt = (ph * 0.75 + 0.25) * (1 - gone) + bh * 0.6 * gone
    return col, hgt, spec['wm'], spec['hm']

KINDS = {'brick': brick, 'flat': stochastic, 'cells': cells}

def finish(col, spec):
    """colour to daylight: the low winter sun is taken back a little (less red, more blue) and the mean set to `lum`"""
    mean = col.reshape(-1, 3).mean(0)
    want = mean * np.array(spec.get('wb', (0.98, 1.0, 1.03)))
    if spec.get('rgb'): want = np.array(spec['rgb'], np.float32)
    elif spec.get('lum'): want *= spec['lum'] / lum(want[None, None])[0, 0]
    col = col * (want / np.maximum(mean, 1))
    return np.clip(col, 0, 255).astype(np.uint8)

def main():
    folder, out = sys.argv[1], sys.argv[2]
    here = os.path.dirname(os.path.abspath(__file__))
    specs = json.load(open(os.path.join(here, 'tiles.json')))
    only = sys.argv[3:]
    os.makedirs(out, exist_ok=True)
    meta_path = os.path.join(out, 'meta.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for key, spec in specs.items():
        if only and key not in only: continue
        rng = np.random.default_rng(spec.get('seed', 7))
        if spec['kind'] == 'peel':
            col, hgt, wm, hm = peel(folder, spec, rng, out)
            c8 = np.clip(col, 0, 255).astype(np.uint8)                     # both inputs are finished colours: no second correction
        else:
            col, hgt, wm, hm = KINDS[spec['kind']](folder, spec, rng)
            c8 = finish(col, spec)
        h8 = np.clip(hgt * 255, 0, 255).astype(np.uint8)
        Image.fromarray(c8, 'RGB').save(os.path.join(out, key + '_c.jpg'), quality=spec.get('q', 80), optimize=True, subsampling=2)
        Image.fromarray(np.clip(gaussian_filter(h8.astype(np.float32), 0.6, mode='wrap'), 0, 255).astype(np.uint8), 'L').save(os.path.join(out, key + '_h.jpg'), quality=spec.get('hq', 68), optimize=True)
        meta[key] = {'w': round(wm, 3), 'h': round(hm, 3), 'depth': spec['depth'], 'rough': spec['rough'], 'mortarRough': spec.get('mortarRough', 0),
                     'mean': [int(v) for v in c8.reshape(-1, 3).mean(0)], 'use': spec['use'], 'ground': bool(spec.get('ground'))}
        print(key, os.path.getsize(os.path.join(out, key + '_c.jpg')), os.path.getsize(os.path.join(out, key + '_h.jpg')), meta[key]['mean'])
    meta = {k: meta[k] for k in specs if k in meta}
    # (a `peel` tile is made from tiles already in the out folder, so it is listed after them in tiles.json)
    with open(meta_path, 'w') as f:
        json.dump(meta, f, indent=1)

if __name__ == '__main__':
    main()
