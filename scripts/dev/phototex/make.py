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

def photo(folder, pid):
    if pid not in _cache:
        path = glob.glob(os.path.join(folder, pid + '*-image.jpg'))[0]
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

KINDS = {'brick': brick, 'flat': stochastic}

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
        col, hgt, wm, hm = KINDS[spec['kind']](folder, spec, rng)
        c8 = finish(col, spec)
        h8 = np.clip(hgt * 255, 0, 255).astype(np.uint8)
        Image.fromarray(c8, 'RGB').save(os.path.join(out, key + '_c.jpg'), quality=spec.get('q', 80), optimize=True, subsampling=2)
        Image.fromarray(np.clip(gaussian_filter(h8.astype(np.float32), 0.6, mode='wrap'), 0, 255).astype(np.uint8), 'L').save(os.path.join(out, key + '_h.jpg'), quality=spec.get('hq', 68), optimize=True)
        meta[key] = {'w': round(wm, 3), 'h': round(hm, 3), 'depth': spec['depth'], 'rough': spec['rough'], 'mortarRough': spec.get('mortarRough', 0),
                     'mean': [int(v) for v in c8.reshape(-1, 3).mean(0)], 'use': spec['use'], 'ground': bool(spec.get('ground'))}
        print(key, os.path.getsize(os.path.join(out, key + '_c.jpg')), os.path.getsize(os.path.join(out, key + '_h.jpg')), meta[key]['mean'])
    meta = {k: meta[k] for k in specs if k in meta}
    with open(meta_path, 'w') as f:
        json.dump(meta, f, indent=1)

if __name__ == '__main__':
    main()
