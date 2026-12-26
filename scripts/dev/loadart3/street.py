"""An invented brownstone block: simple shapes, CC0 photo surfaces. x is across the street, y along it."""
import random
from lib import *
W = f'{S}/hunt-walls'
def mats(night=False):
    M = {}
    T = lambda n, p, **k: textured(n, f'{W}/{p}', **k)
    M['brown'] = [T('brown1', 'ph/old_sandstone_02/old_sandstone_02', scale=2.6, tint=(.62, .40, .30), sat=.8), T('brown2', 'ph/red_sandstone_wall/red_sandstone_wall', scale=3, tint=(.75, .55, .47), sat=.7),
                  T('brick1', 'ph/red_brick/red_brick', scale=2.2, sat=.85, val=.8), T('brick2', 'ph/brick_wall_006/brick_wall_006', scale=2.4, sat=.8), T('stone', 'ph/white_sandstone_blocks_02/white_sandstone_blocks_02', scale=3, tint=(.75, .66, .55))]
    M['trim'] = flat('trim', (.16, .10, .075), .7); M['cornice'] = [flat('c1', (.05, .06, .055), .6), flat('c2', (.17, .10, .07), .6), flat('c3', (.22, .20, .17), .6)]
    M['frame'] = flat('frame', (.045, .04, .038), .45); M['iron'] = flat('iron', (.012, .012, .013), .4)
    M['glass'] = flat('glass', (.012, .014, .018), .06)
    M['lit'] = [flat(f'lit{i}', (.3, .2, .1), .3, emit=e, ecol=c) for i, (e, c) in enumerate(((.55, (1, .50, .16)), (.28, (1, .40, .12)), (.42, (1, .62, .28))))]
    M['door'] = [flat('d1', (.10, .03, .02), .35), flat('d2', (.02, .045, .04), .35), flat('d3', (.05, .03, .02), .35)]
    M['walk'] = T('walk', 'ph/concrete_pavement_02/concrete_pavement_02', scale=2.4, sat=.7, val=.7); M['road'] = T('road', 'ph/asphalt_04/asphalt_04', scale=3.0, val=.55, sat=.6)
    M['bark'] = flat('bark', (.05, .035, .025), .9); M['curb'] = flat('curb', (.2, .19, .18), .8)
    return M

def house(M, x, y, s, rng, lit=0.0, wid=6.0):
    """front wall plane at x, facing direction s (+1 or -1) along x; y..y+wid"""
    B = lambda a, y0, z0, b, y1, z1, m, bev=0: box(min(x+s*a, x+s*b), y0, z0, max(x+s*a, x+s*b), y1, z1, m, bev)
    fl = rng.choice((3, 3, 4)); gh = 1.5; H = gh+fl*3.35+.9; wall = rng.choice(M['brown'])
    B(-9, y+.01, 0, 0, y+wid-.01, H, wall)
    B(0, y, gh-.12, .10, y+wid, gh+.10, M['trim'], .02)
    c = rng.choice(M['cornice']); B(0, y+.05, H-.75, .28, y+wid-.05, H-.45, c); B(0, y, H-.45, .62, y+wid, H-.12, c, .03); B(0, y+.02, H-.12, .42, y+wid-.02, H, c)
    for i in range(9): B(.02, y+.25+i*(wid-.7)/8, H-.85, .5, y+.45+i*(wid-.7)/8, H-.45, c)
    for f in range(-1, fl):
        for i in range(3):
            if f <= 0 and i == 0: continue
            cy = y+wid*(i+.5)/3; z0 = gh+.75+f*3.35; h = 2.15 if f > 0 else 2.45; w = .56
            if f < 0: z0, h = .35, 1.0
            g = rng.choice(M['lit']) if rng.random() < lit else M['glass']
            B(.012, cy-w, z0, .02, cy+w, z0+h, g)
            for a, b in ((-w-.05, -w+.05), (w-.05, w+.05)): B(.0, cy+a, z0, .09, cy+b, z0+h, M['frame'])
            B(0, cy-w, z0+h*.5-.03, .08, cy+w, z0+h*.5+.03, M['frame']); B(0, cy-w, z0+h-.06, .09, cy+w, z0+h, M['frame'])
            if f >= 0: B(0, cy-w-.2, z0+h, .20, cy+w+.2, z0+h+.30, M['trim'], .02); B(0, cy-w-.15, z0-.16, .17, cy+w+.15, z0, M['trim'], .02)
    # stoop and door
    cy = y+wid/6
    B(.03, cy-.55, gh, .05, cy+.55, gh+2.6, rng.choice(M['door'])); B(0, cy-.85, gh, .2, cy-.6, gh+2.8, M['trim'], .02); B(0, cy+.6, gh, .2, cy+.85, gh+2.8, M['trim'], .02); B(0, cy-1.0, gh+2.8, .38, cy+1.0, gh+3.2, M['trim'], .03)
    n = 8
    for i in range(n): B(0, cy-.8, 0, .9+(n-i)*.28, cy+.8, gh*(i+1)/n, M['trim'], .012)
    for t in (-.86, .86):
        for i in range(7): xx = x+s*(.9+i*.36); z = gh-(i*.36/.28)*gh/n; tube([(xx, cy+t, z-.1), (xx, cy+t, z+.95)], .013, M['iron'])
        tube([(x+s*.2, cy+t, gh+.95), (x+s*.9, cy+t, gh+.95), (x+s*3.2, cy+t, .75), (x+s*3.3, cy+t, .7)], .028, M['iron'])

def tree(M, x, y, rng, h=8.5, n=5200, col=(.12, .13, .03), dens=1):
    tube([(x, y, 0), (x+.08, y, 1.8), (x-.05, y+.1, 3.4), (x+.2, y, 5.5)], .15, M['bark'])
    cl = [(Vector((x, y, h*.72))+Vector((rng.gauss(0, 1.35), rng.gauss(0, 1.35), rng.gauss(0, 1.1))), rng.uniform(.8, 1.5)) for _ in range(9)]
    for c, r in cl: tube([(x, y, 3), tuple((c+Vector((x, y, 3.6)))/2), tuple(c)], .045, M['bark'])
    m, nt = material('leaf'); c = nt.add('ShaderNodeObjectInfo'); g = nt.add('ShaderNodeNewGeometry')
    k = nt.mix(g.outputs['Random Per Island'], (col[0]*.5, col[1]*.6, col[2]*.6), (col[0]*2.0, col[1]*1.4, col[2]*1.2)); nt.l.new(k, nt.p.inputs['Base Color']); nt.p.inputs['Roughness'].default_value = .5; nt.p.inputs['Transmission Weight'].default_value = 0
    tr = nt.add('ShaderNodeBsdfTranslucent', ins={'Color': k}); mx = nt.add('ShaderNodeMixShader', ins={0: .45, 1: nt.p.outputs[0], 2: tr.outputs[0]}); nt.l.new(mx.outputs[0], nt.out.inputs[0])
    v = []; f = []
    for i in range(int(n*dens)):
        c, r = rng.choice(cl); d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()*r*rng.random()**.4
        q = Quaternion((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized(); b = len(v)
        for a in ((-.07, 0, 0), (0, -.035, 0), (.07, 0, 0), (0, .035, 0)): v.append(tuple(c+d+q @ Vector(a)))
        f.append((b, b+1, b+2, b+3))
    obj('leaves', v, f, m)

def lamp(M, x, y, s, on=0, col=(1, .55, .2), h=7.6):
    tube([(x, y, 0), (x, y, h)], .075, M['iron']); tube([(x, y, h-.6), (x+s*.4, y, h+.2), (x+s*2.1, y, h+.35)], .045, M['iron'])
    box(x+s*2.1-.32, y-.13, h+.24, x+s*2.1+.32, y+.13, h+.42, M['iron'], .05)
    if on: box(x+s*2.1-.25, y-.1, h+.2, x+s*2.1+.25, y+.1, h+.245, flat('bulb', (1, 1, 1), .5, emit=on, ecol=col))

def ground(M, L0=-30, L1=120, road=None):
    box(-5, L0, -.3, 5, L1, 0, road or M['road'])
    for s in (-1, 1):
        a, b = sorted((5*s, 5.2*s)); box(a, L0, -.3, b, L1, .15, M['curb'], .02)
        a, b = sorted((5.2*s, 12*s)); box(a, L0, -.3, b, L1, .145, M['walk'])
