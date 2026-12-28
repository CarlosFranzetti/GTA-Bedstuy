"""(5) Los Fiesta at night outside Coyotto, two records in his hand. python p3_los.py out=x.png [port=1] [s=32] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
sc = reset(); rng = random.Random(51); PORT = bool(arg('port'))
Person.card_tint = (.55, .50, .46); Person.pore = .35; Person.shine = .10
los = Cameo('los', skin_bones=('Hand', 'Finger'), sss=.17); p = los.body
# three-quarter, weight on his left leg, shoulders easy; the records held in front of him in his left hand, right hand loose
p.place((0, 0, 0), float(arg('yaw', 24)))
p.turn('Pelvis', (0, 1, 0), 3); p.turn('Spine', (0, 1, 0), -4)
f = p.head_of('R Foot'); p.leg_to('R', (f.x-.07, f.y-.10, f.z), (-.15, -1, 0))
p.turn('Spine1', 'z', -6); p.turn('Neck', 'z', -6); p.turn('Head', 'z', -12); p.turn('Head', 'x', -1); p.turn('Head', 'y', -4)
yaw = rad(float(arg('yaw', 24))); F = Vector((math.sin(yaw), -math.cos(yaw), 0)); Lf = Vector((math.cos(yaw), math.sin(yaw), 0)); UP = Vector((0, 0, 1))
chest = p.head_of('Spine2')
# the sleeves' lower edge, at the bottom of the ribs, a hand's width in front
at = chest+F*.235+Lf*.075-UP*.275
p.arm_to('L', at+Lf*.165+F*.045+UP*.035, Lf*1.0-F*.45-UP*.35)
p.hand('L', -Lf*1-UP*.12, -F+UP*.1); p.curl('L', (14, 20, 26, 32), -20)
S = p.head_of('R UpperArm'); H = p.head_of('Pelvis')
p.arm_to('R', Vector((H.x, H.y, H.z-.02))-Lf*.245+F*.045, -Lf*.6-F*.8+UP*.1); p.hand('R', -UP+F*.2-Lf*.05, Lf-F*.2); p.curl('R', (20, 28, 34, 40), 8)
los.attach(); hp = los.head
hp.face(EyeBlinkLeft=.10, EyeBlinkRight=.10, EyeSquintLeft=.28, EyeSquintRight=.34, MouthSmileLeft=.30, MouthSmileRight=.46, MouthClose=.04, MouthPressLeft=.18, MouthPressRight=.14, BrowOuterUpRight=.22, CheekSquintLeft=.18, CheekSquintRight=.26)

ORANGE, PINK, BLUE, WARM = (1.0, .30, .03), (1.0, .07, .33), (.12, .55, 1.0), (1.0, .56, .18)
def neon(pts, col, e=22, r=.011): tube(pts, r, flat('neon', col, .3, emit=e, ecol=col))

def sleeve(c, lean, turn, col, art):
    """a record in its sleeve: a plain card with one invented shape, no words"""
    g = D.objects.new('slv', None); sc.collection.objects.link(g)
    parts = [box(-.145, -.0016, 0, .145, .0016, .29, flat('slv', col, .45), .0012)]
    d = lathe([(.001, 0), (.074, 0)], flat('slva', art, .5), 48); d.rotation_euler = (rad(90), 0, 0); d.location = (.012, -.0022, .172); parts.append(d)
    for k in range(3): parts.append(box(-.125, -.0024, .052+k*.017, -.125+.25-.05*k, -.0018, .059+k*.017, flat('slvb', art, .5)))
    for o in parts: o.parent = g
    g.location = c; g.rotation_euler = (rad(lean), rad(turn), float(yaw)*.35)
    return parts

if __name__ == '__main__':
    e = (hp.head_of('LEye')+hp.head_of('REye'))/2
    los.extra = sleeve(at-F*.004+Lf*.01-UP*.04, -5, 4, (.045, .075, .10), (.90, .42, .06)) + sleeve(at-F*.016-Lf*.035-UP*.028, -6, -9, (.55, .50, .40), (.45, .04, .03))
    beard(hp, n=14000, thr=.30, length=(.0012, .0032), melanin=.9, region=lambda q: (q[:, 2] < .012) & (q[:, 2] > -.07) & (np.abs(q[:, 1]) < .07) & (q[:, 0] > -9))
    M = mats(True)
    brick = textured('clubbrick', f'{W}/ph/brick_wall_006/brick_wall_006', scale=2.0, sat=.9, val=.55, rough=.8)
    wood = textured('saloon', f'{W}/ph/old_sandstone_02/old_sandstone_02', scale=1.0, tint=(.30, .13, .06), val=.6)
    board = flat('board', (.075, .030, .014), .6); gold = flat('gold', (.42, .24, .07), .35, .6); dark = flat('pane', (.012, .006, .005), .12)
    walk = textured('nwalk', f'{W}/ph/concrete_pavement_02/concrete_pavement_02', scale=2.4, val=.5, sat=.5, wet=.6)
    WY = float(arg('wy', 1.15)); eh = float(e.z)
    # the wall: brick, with the saloon's boards where the window is
    box(-9, WY, 0, 9, WY+.3, 6, brick)
    WX0, WX1 = (-.40, .38) if PORT else (.16, 1.20); Z0, Z1 = (eh+.15, eh+.73) if PORT else (eh-.55, eh+.20)      # upright: the sign over his head
    top = eh+.86 if PORT else eh+.40
    for i in range(22): x = (-1.15 if PORT else WX0-.34)+i*.105; box(x, WY-.04, 0, x+.098, WY, top, board, .006)
    box(-1.2 if PORT else WX0-.40, WY-.075, top, WX1+.75, WY, top+.07, gold, .012)
    box(WX0, WY-.06, Z0, WX1, WY-.042, Z1, dark)
    for a, b, c, d in ((WX0-.045, Z0-.045, WX1+.045, Z0), (WX0-.045, Z1, WX1+.045, Z1+.045), (WX0-.045, Z0, WX0, Z1), (WX1, Z0, WX1+.045, Z1)): box(a, WY-.08, b, c, WY-.04, d, gold, .006)
    # the neon: the game's own coyote (crowdFront.ts), nose up, howling at a mirror ball
    Y = WY-.085; k = (Z1-Z0)/380.0; ox = WX0+.02
    
    P = lambda i, j: (ox+i*k, Y, Z1-j*k)
    def path(cmds):
        pts = [cmds[0]]
        for c in cmds[1:]:
            if len(c) == 2: pts += [tuple(np.array(pts[-1])+(np.array(c)-pts[-1])*t) for t in (.04, .5, .96)]+[c]
            else:
                a = np.array(pts[-1]); q = np.array(c[:2]); b = np.array(c[2:])
                pts += [tuple((1-t)**2*a+2*t*(1-t)*q+t*t*b) for t in np.linspace(0, 1, 12)[1:]]
        return [P(*q) for q in pts]
    def run(pts, col, e_, r):
        cu = D.curves.new('n', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; s = cu.splines.new('POLY'); s.points.add(len(pts)-1)
        for a, q in zip(s.points, pts): a.co = (*q, 1)
        o = D.objects.new('neon', cu); sc.collection.objects.link(o); cu.materials.append(flat('neon', col, .3, emit=e_, ecol=col)); return o
    run(path([(132, 292), (120, 214, 188, 188), (214, 172, 214, 140), (186, 92), (238, 122), (268, 112, 312, 52), (328, 62), (290, 108), (326, 104), (312, 128, 268, 144),
              (268, 200, 252, 238), (256, 322), (280, 326), (276, 338), (232, 338), (228, 270), (222, 286, 206, 296), (216, 334, 204, 338), (146, 338), (128, 322), (60, 352, 32, 300), (24, 268, 56, 252), (62, 304, 132, 292)]), ORANGE, 9, .0085)
    run(path([(234, 134), (244, 128, 254, 132)]), ORANGE, 9, .005)
    bx, by, r = 388, 120, 66
    ang = np.linspace(0, 2*math.pi, 60)
    run([P(bx+r*math.cos(a), by+r*math.sin(a)) for a in ang], BLUE, 9, .006)
    for q in (-.55, 0, .55): run([P(bx-r*math.cos(q), by+r*q), P(bx+r*math.cos(q), by+r*q)], BLUE, 8, .0045)
    for q in (.0, .55, .9): run([P(bx+r*q*math.cos(a), by+r*math.sin(a)) for a in ang], BLUE, 8, .0045)
    run([P(bx, by-r), P(bx, 12)], BLUE, 6, .003)
    for i, j, s_ in ((318, 66, 15), (468, 204, 18), (334, 190, 11), (462, 44, 13)): run([P(i-s_, j), P(i+s_, j)], PINK, 10, .0045); run([P(i, j-s_), P(i, j+s_)], PINK, 10, .0045)
    # string lights: two sagging wires with warm bulbs, one near the wall, one over the pavement
    bulb = flat('bulb', WARM, .4, emit=38, ecol=WARM); wire = flat('wire', (.01, .008, .006), .6)
    for x0, x1, y, z, sag, n in ((-2.6, 2.6, WY-.16, eh+(1.02 if PORT else .34), .08, 25), (-2.3, 2.5, WY-.50, eh+(.84 if PORT else .40), .11, 17)):
        pts = [(x0+(x1-x0)*t, y, z-sag*math.sin(math.pi*((t*2) % 1))) for t in np.linspace(0, 1, 60)]
        tube(pts, .004, wire)
        for i in range(n):
            t = (i+.5)/n; q = (x0+(x1-x0)*t, y, z-sag*math.sin(math.pi*((t*2) % 1))-.035)
            lathe([(0, -.022), (.016, -.014), (.021, 0), (.014, .016), (0, .02)], bulb, 12, at=q)
    # a window and a lamp down the wall on the other side, far off the face
    box(-2.05, WY-.03, eh-.55, -1.25, WY, eh+.35, dark)
    for a, b, c, d in ((-2.1, -.6, -1.2, -.55), (-2.1, .35, -1.2, .42), (-2.1, -.55, -2.05, .35), (-1.25, -.55, -1.2, .35), (-1.66, -.55, -1.63, .35)): box(a, WY-.06, eh+b, c, WY, eh+d, flat('wf', (.35, .32, .28), .6), .006)
    box(-9, -6, -.3, 9, WY+.3, 0, walk)
    # light: the neon's own colours on the wall, a soft warm key, a blue fill, an orange rim from the window side
    light('AREA', e+Vector((-.95, -1.0, .35)), 14, (1, .80, .62), .7, target=e+Vector((0, 0, -.2)))
    light('AREA', e+Vector((.80, .50, .15)), 26, (1, .42, .08), .3, target=e+Vector((0, 0, -.12)))
    light('AREA', e+Vector((-.80, .55, .30)), 9, (.25, .45, 1.0), .35, target=e+Vector((0, 0, -.1)))
    light('AREA', e+Vector((.9, -.9, -.25)), 2.6, (.45, .65, 1.0), .8, target=e+Vector((0, 0, -.3)))
    light('AREA', e+Vector((-.35, -1.6, .15)), 1.6, (1, .93, .86), .1, target=e)
    world(None, .05, tint=(.10, .14, .35))
    if PORT:
        camera(e+Vector((-.05, -2.55, -.02)), e+Vector((.02, 0, -.12)), 75, focus=e, fstop=1.8)
    else:
        camera(e+Vector((-.05, -2.60, .02)), e+Vector((0, 0, -.235)), float(arg('lens', 62)), focus=e, fstop=1.8, shift=(-.02, 0))
    for sd in ('L', 'R'): hp.turn(sd+'Eye', tuple(Lf), -2)
    for m_ in D.materials:
        if m_.name.startswith('eyeball'): m_.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .2      # no blue light lying on the eye
    sc.view_settings.exposure = float(arg('ev', .15))
    out = arg('out', W2+'/ren/los.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): los.mask(out[:-4], w, h)
