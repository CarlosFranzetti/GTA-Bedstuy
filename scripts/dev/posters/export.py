"""SCREENS seat: writes one poster's layers for the game. python3 export.py <figures dir> <places dir> <poster id>
 -> public/art/posters/<id>-fig.webp (alpha, cropped to the figure, 1300 px high), <id>-bg.webp (1600x900), <id>-bg-p.webp (900x1100).
Quality steps down until a layer is under 250 kB."""
import sys, os, json, numpy as np, cv2
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); OUT = H + '/../../../public/art/posters'
from place import place
fd, pd, i = sys.argv[1:4]; P = next(q for q in json.load(open(H + '/posters.json')) if q['id'] == i); os.makedirs(OUT, exist_ok=True)
def save(n, im, lim=245):
    for q in (88, 82, 76, 70, 62, 54, 46):
        ok, b = cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])
        if len(b) < lim * 1024: break
    open(f'{OUT}/{n}.webp', 'wb').write(b.tobytes()); print(n, im.shape[1], 'x', im.shape[0], 'q', q, round(len(b) / 1024), 'kB')
if 'bg' in sys.argv[4:] or len(sys.argv) < 5:
    g = (place(pd, P['set'], P['place'])[..., ::-1] * 255).astype(np.uint8); h, w = g.shape[:2]
    if P.get('flip'): g = g[:, ::-1]
    save(i + '-bg', cv2.resize(g, (1600, 900), interpolation=cv2.INTER_AREA), 200)
    pw = int(h * 900 / 1100); x = int(np.clip(P.get('px', 0.5) * w - pw / 2, 0, w - pw)); save(i + '-bg-p', cv2.resize(g[:, x:x + pw], (900, 1100), interpolation=cv2.INTER_AREA), 170)
if 'fig' in sys.argv[4:] or len(sys.argv) < 5:
    f = cv2.imread(f"{fd}/{P['figure']}.ink.png", cv2.IMREAD_UNCHANGED); a = f[..., 3] > 8
    n, lab, st, _ = cv2.connectedComponentsWithStats(a.astype(np.uint8)); keep = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 0.004 * a.sum()]); f[~keep, 3] = 0
    ys, xs = np.where(keep); f = f[ys.min():ys.min() + int((ys.max() + 1 - ys.min()) * P.get('cut', 1)), xs.min():xs.max() + 1]
    k = min(1, 1300 / f.shape[0]); al = f[..., 3:].astype(np.float32) / 255; pre = np.concatenate([f[..., :3] * al, al * 255], 2).astype(np.float32)
    r = cv2.resize(pre, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); al = r[..., 3:] / 255; r[..., :3] = np.where(al > 0.004, r[..., :3] / np.maximum(al, 0.004), 0)
    save(i + '-fig', np.clip(r, 0, 255).astype(np.uint8))
