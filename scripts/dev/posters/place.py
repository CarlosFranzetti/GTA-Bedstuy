"""SCREENS seat: turns a frame of our own street (places.mjs) or a built set (figures.mjs --list sets.json) into a flat poster background.
   python3 place.py <dir> <name> <out.png> <posters.json entry name>
Luminance is cut into a handful of steps and painted from a short colour ramp, distance fades into the sky, contours come from depth and faces."""
import sys, os, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ink import rd, blur, step, hexc, dil

def ramp(cols, x):
    c = np.stack([hexc(q) for q in cols]); x = np.clip(x, 0, 1) * (len(c) - 1); i = np.minimum(x.astype(int), len(c) - 2); f = (x - i)[..., None]
    return c[i] * (1 - f) + c[i + 1] * f
def terrace(x, n, soft=0.08):
    y = np.clip(x, 0, 0.9999) * n; b = np.floor(y); f = y - b; return (b + np.clip((f - 1 + soft) / soft, 0, 1)) / (n - 1) if n > 1 else y

def open_sky(col, sky, tol):
    # leaf cards are solid in the depth pass: a pixel whose colour is the sky's own colour at that spot is sky seen between the leaves
    H, W = sky.shape
    if sky.mean() < 0.01: return sky
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x, y = xx / W - 0.5, yy / H - 0.3
    B = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, y * y * y], -1); ii = np.flatnonzero(sky.ravel())[:: max(1, int(sky.sum() // 40000))]
    c, *_ = np.linalg.lstsq(B.reshape(-1, 7)[ii], col.reshape(-1, 3)[ii], rcond=None); d = np.abs(B @ c - col).max(-1)
    return sky | ((d < tol) & (yy < H * 0.62) & (blur(sky.astype(np.float32), 60) > 0.02))

def place(d, n, p):
    game = os.path.exists(f'{d}/{n}.frame.png')
    if 'photo' in p:  # one of our own title pictures, no depth pass: tones and lines come from the picture alone, its sky included
        im = cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/art', p['photo'])).astype(np.float32)[..., ::-1] / 255; h, w = im.shape[:2]; x0, y0, x1, y1 = p.get('crop', [0, 0, 1, 1])
        im = im[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]; col = np.clip(cv2.resize(im, (1920, 1080), interpolation=cv2.INTER_CUBIC), 0, 1); col = col[:, ::-1] if p.get('mirror') else col
        sky = np.zeros(col.shape[:2], bool); z = np.full(sky.shape, 20.0, np.float32); nor = np.zeros_like(col); game = True; L = blur(col.mean(2), 0.8)
    elif game:
        col = rd(f'{d}/{n}.frame.png')[..., :3]; dp = rd(f'{d}/{n}.depth.png'); q = np.round(dp[..., 0] * 255) + dp[..., 1]; z = np.exp(q / 255 * 7) - 1; sky = (dp[..., 0] + dp[..., 1]) <= 0.001
        nor = rd(f'{d}/{n}.normal.png')[..., :3] * 2 - 1; L = blur(col.mean(2), 0.8); sky = open_sky(col, sky, p.get('skytol', 0.075)); nor[sky] = 0
    else:
        col = rd(f'{d}/{n}.color.png'); sky = col[..., 3] < 0.5; col = col[..., :3]; lit = rd(f'{d}/{n}.lit.png'); idd = rd(f'{d}/{n}.id.png')
        z = 0.5 + (np.round(idd[..., 1] * 255) + idd[..., 2]) / 255 * 150; nor = rd(f'{d}/{n}.normal.png')[..., :3] * 2 - 1
        L = col.mean(2) * (0.42 + 0.62 * step(lit[..., 0], 0.25, 0.05) + 0.12 * (lit[..., 1] > 0.5))
    H, W = L.shape; s = W / 1920; z = np.where(sky, 2000, z)
    f8 = (np.clip(col, 0, 1) * 255).astype(np.uint8)
    for _ in range(2): f8 = cv2.bilateralFilter(f8, 0, 34, 6 * s)
    flat = cv2.pyrMeanShiftFiltering(f8, int(10 * s) + 2, 22, maxLevel=2).astype(np.float32) / 255
    if game: L = flat.mean(2)
    g = L[~sky]; lo, hi = np.percentile(g, p.get('lohi', [3, 97])); x = np.clip((L - lo) / (hi - lo + 1e-4), 0, 1) ** p.get('gamma', 1.0)
    xs = cv2.medianBlur((x * 255).astype(np.uint8), 5).astype(np.float32) / 255
    out = ramp(p['ramp'], terrace(xs, p.get('steps', 6)))
    own = p.get('own', 0.18); gm = flat.mean(2, keepdims=True); chroma = flat - gm; out = np.clip(out + chroma * own * 2.2, 0, 1)
    # a sky of a few hard bands, with an optional low sun
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = yy / H + 0.010 * np.sin(xx / W * 9 + 1) * p.get('wave', 1)
    sk = ramp(p['sky'], terrace(np.clip(v / p.get('horizon', 0.62), 0, 1), p.get('bands', 7), 0.12))
    if 'sun' in p:
        sx, sy, sr = p['sun'][0] * W, p['sun'][1] * H, p['sun'][2] * W; r = np.hypot(xx - sx, yy - sy)
        for k, a in ((3.0, 0.16), (2.1, 0.2), (1.45, 0.28)): m = step(-r, -sr * k, 1.5)[..., None]; sk = sk * (1 - m * a) + hexc(p['sunc']) * m * a
        m = step(-r, -sr, 1.5)[..., None]; sk = sk * (1 - m) + hexc(p.get('sunc2', '#fff1c4')) * m
    for (cx, cy, cw, ch) in p.get('clouds', []):
        e = np.float32(-1)
        for i in range(9): u = (i - 4) / 4; e = np.maximum(e, 1 - np.hypot((xx - (cx + u * cw) * W) / (cw * W * 0.34), (yy - cy * H) / (ch * H * (1 - 0.7 * abs(u)) * (0.75 + 0.35 * ((i * 37) % 5) / 4))))
        m = (step(e, 0, 0.03) * (yy < (cy + ch * 0.35) * H))[..., None] * 0.8; sk = sk * (1 - m) + hexc(p['cloudc']) * m
    # air: distance in three steps towards the haze colour
    a = np.clip((np.log(np.maximum(z, 1)) - np.log(p.get('near', 14))) / (np.log(p.get('far', 220)) - np.log(p.get('near', 14))), 0, 1); a = terrace(a, 5, 0.25)[..., None] * p.get('air', 0.7)
    out = out * (1 - a) + hexc(p['haze']) * a
    # contours
    lz = np.log(np.maximum(z, 0.3)); gx = np.abs(cv2.Sobel(lz.astype(np.float32), cv2.CV_32F, 1, 0, ksize=3)) / 8; gy = np.abs(cv2.Sobel(lz.astype(np.float32), cv2.CV_32F, 0, 1, ksize=3)) / 8
    lap = np.abs(cv2.Laplacian(lz.astype(np.float32), cv2.CV_32F, ksize=3)) / 4; big = (np.maximum(gx, gy) > 0.012) & (lap > 0.006)
    nn = sum(np.abs(cv2.Sobel(blur(nor[..., i], 0.7), cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(blur(nor[..., i], 0.7), cv2.CV_32F, 0, 1)) for i in range(3)) / 8; nn = nn * (z < p.get('detail', 60)) > 0.16
    fl = flat.mean(2); fe = np.hypot(cv2.Sobel(blur(fl, 1.0), cv2.CV_32F, 1, 0), cv2.Sobel(blur(fl, 1.0), cv2.CV_32F, 0, 1)) / 8 * (z < p.get('detail', 60)) > p.get('fl', 0.05)
    def ln(e, w): dd = cv2.distanceTransform((~e).astype(np.uint8), cv2.DIST_L2, 5); return 1 - np.clip(dd - w * s, 0, 1.2) / 1.2
    for x0, y0, x1, y1 in p.get('blank', []):  # no lines here (an unseen helper mesh in the depth pass)
        for e in (big, nn, fe): e[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    lw = p.get('line', 1.0); K = np.maximum.reduce([ln(big, 1.0) * lw, ln(nn, 0.3) * 0.75 * lw, ln(fe, 0.2) * 0.55 * lw]); K = np.clip(blur(K, 0.7), 0, 1)[..., None] * (1 - a * 0.75)
    out = out * (1 - K) + hexc(p['line_c']) * K
    m = blur((~sky).astype(np.float32), 0.8)[..., None]; out = out * m + sk * (1 - m)
    for b in p.get('beams', []):    # stage or street light: hard-edged fans, x0 y0 x1 y1 half-width end
        x0, y0, x1, y1, w1 = [b[i] * (W if i in (0, 2, 4) else H) for i in range(5)]; dx, dy = x1 - x0, y1 - y0; l2 = dx * dx + dy * dy; t = ((xx - x0) * dx + (yy - y0) * dy) / l2; dist = np.abs((xx - x0) * dy - (yy - y0) * dx) / np.sqrt(l2)
        m = (step(t * w1 + 5 * s - dist, 0, 1.5) * (t > 0) * np.clip(1.15 - t, 0, 1))[..., None] * b[6]; out = out * (1 - m) + hexc(b[5]) * m
    out = out * (1 - p.get('foot', 0.35) * step(yy / H, 0.80, 0.5)[..., None])
    return np.clip(out, 0, 1)
if __name__ == '__main__':
    d, n, o, e = sys.argv[1:5]; P = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/posters.json'))
    cv2.imwrite(o, (place(d, n, next(q for q in P if q['id'] == e)['place'])[..., ::-1] * 255).astype(np.uint8))
