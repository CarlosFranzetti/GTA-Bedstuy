"""LOADART5: loose strands of fair hair over the maker's cap of hair: fine flyaways and a few locks by the face."""
from lib import *
from lib import _sample, _tex

def fair_hair(p, seed=9, melanin=.16, red=.35, fly=2600):
    update(); e = (p.head_of('LEye')+p.head_of('REye'))/2; fw = p.eye_fwd(); fw = Vector((fw.x, fw.y, 0)).normalized()
    sd = (p.head_of('LEye')-p.head_of('REye')).normalized(); up = Vector((0, 0, 1)); E = np.array(e); F, S, U = map(np.array, (fw, sd, up))
    m = hair_mat('fair', melanin, red, .3)
    P, N, uv, g = _sample(p, 'head', 60000, seed); c = _tex(f'{p.tex}_head_color.tga', uv)[:, :3]
    q = P-E; qu = q @ U; qf = q @ F
    hairy = ((c[:, 0]-c[:, 2]) > .12) & (qu > .045) & ((qu > .075) | (qf < -.02))
    idx = np.flatnonzero(hairy); idx = idx[g.permutation(len(idx))[:fly]]; out = []
    for i in idx:
        x, n = P[i], N[i]; d = -F*g.uniform(.5, 1.0)+U*g.uniform(-.2, .5)+n*g.uniform(.05, .35)+g.normal(0, .25, 3); d /= np.linalg.norm(d)
        L = g.uniform(.015, .05); s = np.linspace(0, 1, 8); b = g.normal(0, .3, 3)-U*.3
        out.append(x+np.outer(s*L, d)+np.outer(s*s*L*.5, b))
    strands(out, m, .00006, .00001, 'flyaway')
    print('DBG flyaways', len(out))
    # locks: start at the temple hairline, swing out, fall past the cheek to the jaw
    out = []
    for k, side, n_, end, fwd in ((0, 1, 45, -.15, .006), (1, -1, 70, -.19, .016), (2, -1, 12, -.075, .032)):
        a = E+S*side*.048+U*.074+F*.000
        near = P[np.argsort(np.linalg.norm(P-(a+F*.03), axis=1))[:40]]
        root = near[np.argmax((near-E) @ F)]
        c1 = root+S*side*.026+F*(.024+fwd)-U*.015; c2 = E+S*side*(.082)+F*(.0+fwd)-U*.055; c3 = E+S*side*.066+F*(.005+fwd)+U*end
        for i in range(n_):
            j = lambda s: g.normal(0, s, 3)
            a0, a1, a2, a3 = root+j(.003), c1+j(.005), c2+j(.008), c3+j(.012)
            t = np.linspace(0, g.uniform(.7, 1.0), 20)[:, None]; u = 1-t
            path = u**3*a0+3*u*u*t*a1+3*u*t*t*a2+t**3*a3; ph = g.uniform(0, 6.28)
            out.append(path+np.outer(np.sin(t[:, 0]*11+ph)*.0025*t[:, 0], S))
    strands(out, m, .00016, .00004, 'locks')
