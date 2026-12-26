"""(2) Lana outside a club door at night, chest up, leather jacket, two neon rims, neon on the wet ground. python p2_lana.py out=x.png [port=1] [s=48] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
from jacket import jacket
from hair import fair_hair
sc = reset(); rng = random.Random(33); PORT = bool(arg('port'))
Person.card_tint = (.95, .9, .82)
Person.pore = .55; Person.shine = .17
p = Person('Adults/Female_Adult_01', skin_bones=('Hand', 'Finger'), sss=.2)
jacket(p)
# weight on her right leg, left foot out a little, hands behind the hips in the jacket's back, chin up a touch
p.place((0, 0, .03), -62)
p.turn('Pelvis', (0, 1, 0), -4); p.turn('Spine', (0, 1, 0), 6); p.turn('Spine2', (0, 1, 0), 1)
f = p.head_of('L Foot'); p.leg_to('L', (f.x+.10, f.y-.14, .09), (.15, -1, 0))
P = p.head_of('Pelvis')
for sd, k in (('L', 1), ('R', -1)):
    p.arm_to(sd, (P.x+k*.19, P.y+.045, P.z-.015), (k*1.0, .7, -.1)); p.hand(sd, (-k*.28, .1, -1), (-k*1, -.2, 0)); p.curl(sd, (18, 26, 32, 38), 12)
p.turn('Spine1', 'z', -9); p.turn('Neck', 'z', -3); p.turn('Head', 'z', -9); p.turn('Head', 'x', 2); p.turn('Head', 'y', 7)
p.face(EyeBlinkLeft=.24, EyeBlinkRight=.24, EyeSquintLeft=.25, EyeSquintRight=.3, BrowOuterUpLeft=.3, MouthSmileRight=.22, MouthSmileLeft=.05, MouthPressLeft=.2, MouthPressRight=.15)

PINK, TEAL, WARM = (1.0, .06, .36), (.05, .75, .85), (1.0, .55, .22)
def neon(pts, col, e=26, r=.016):
    tube(pts, r, flat('neon', col, .3, emit=e, ecol=col))

if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    M = mats(True)
    wall = textured('clubbrick', f'{W}/ph/brick_wall_006/brick_wall_006', scale=2.2, sat=.55, val=.42, rough=.75)
    walk = textured('wetwalk', f'{W}/ph/concrete_pavement_02/concrete_pavement_02', scale=2.6, val=.42, sat=.4, wet=1.0)
    road = textured('wetroad', f'{W}/ph/asphalt_04/asphalt_04', scale=3.0, val=.4, sat=.5, wet=1.0)
    steel = flat('steel', (.020, .022, .025), .38, .7); frame = flat('dframe', (.012, .011, .012), .5); brass = flat('brass2', (.55, .38, .14), .28, 1)
    d = 2.35 if PORT else 2.62
    off = Vector((-d, -.19*d, .02))
    cam = e+off; tgt = e+Vector((0, 0, -.19 if PORT else -.205)); shift = (0, 0) if PORT else (-.055, 0); lens = 72 if PORT else 65
    WY = .95       # the club's wall
    D0, D1 = 1.55, 2.69
    box(-9, WY, 0, D0-.06, WY+.4, 6, wall); box(D1+.06, WY, 0, 16, WY+.4, 6, wall); box(D0-.06, WY, 2.5, D1+.06, WY+.4, 6, wall)
    for x0 in (D0-.14, D1): box(x0, WY-.06, 0, x0+.14, WY+.1, 2.58, frame, .02)
    box(D0-.14, WY-.06, 2.44, D1+.14, WY+.1, 2.60, frame, .02)
    box(D0, WY+.10, 0, D0+.70, WY+.16, 2.44, steel, .012)
    for zz in (.25, .95, 1.65): box(D0+.06, WY+.085, zz, D0+.64, WY+.10, zz+.5, steel, .01)
    tube([(D0+.63, WY+.05, .95), (D0+.63, WY+.03, 1.0), (D0+.63, WY+.03, 1.35), (D0+.63, WY+.05, 1.4)], .018, brass)
    box(D0+.70, WY+.5, 0, D1, WY+.55, 2.44, flat('inside', (.04, .005, .015), .9, emit=.6, ecol=(.45, .02, .14)))
    box(D0+.70, WY+.1, -.02, D1, WY+.5, .02, frame)
    light('AREA', (D0+.95, WY+.3, 1.9), 14, (1, .08, .28), .35, target=(D0+.7, -1, .2))
    for x0, c, en in ((D0-.20, PINK, 16), (D1+.55, TEAL, 16), (D1+.75, TEAL, 10)): neon([(x0, WY-.07, .40), (x0, WY-.07, 2.55)], c, en, .012)
    # the cocktail glass, whole, or not at all: its corners are checked against the camera below
    Y = WY-.08; gx = float(arg('gx', .95)); zt = float(e.z)-.02; glass = []
    before = set(sc.objects)
    neon([(gx-.30, Y, zt), (gx+.30, Y, zt)], PINK, 22, .012)
    for a_, c_ in (((gx-.30, zt), (gx, zt-.20)), ((gx+.30, zt), (gx, zt-.20)), ((gx, zt-.20), (gx, zt-.36)), ((gx-.16, zt-.36), (gx+.16, zt-.36))):
        neon([(a_[0], Y, a_[1]), ((a_[0]+c_[0])/2, Y, (a_[1]+c_[1])/2), (c_[0], Y, c_[1])], PINK, 22, .012)
    neon([(gx-.01, Y-.01, zt-.06), (gx+.09, Y-.01, zt+.04), (gx+.15, Y-.01, zt+.11)], TEAL, 22, .008)
    glass = [o for o in sc.objects if o not in before]
    # posts and a rope by the door
    for x, y in ((1.35, .42), (1.7, -.25)):
        lathe([(0, 0), (.17, 0), (.16, .025), (.03, .05), (.022, .9), (.038, .93), (.03, .97), (0, .98)], brass, 32, at=(x, y, 0))
    tube([(1.35, .42, .9), (1.52, .1, .66), (1.7, -.25, .9)], .028, flat('rope', (.10, .006, .012), .65))
    box(-9, -1.7, -.3, 16, WY+.4, 0, walk); box(-9, -1.88, -.3, 16, -1.7, -.01, M['curb'], .02)
    box(-30, -30, -.45, 60, -1.88, -.14, road)
    for i in range(9): house(M, 17, -14+6*i, -1, rng, lit=.34)
    SO = (1, .50, .16)
    for x, y in ((9, -5.5), (13.5, -2.2)): lamp(M, x, y, -1, on=60, col=SO); light('SPOT', (x-2.1, y, 7.7), 900, SO, .16, target=(x-2.1, y, 0), spot_size=rad(140), spot_blend=.8)
    car('sigil07', (7.4, -3.1, -.14), 90, paint=(.02, .02, .025)); car('ace11', (13.0, -3.1, -.14), 90, paint=(.07, .07, .09))
    # signs far up the street: two colours that lie on the wet ground
    for x, y, z0, z1, c, en in ((12, .85, .5, 2.4, PINK, 26), (15.5, .80, .9, 2.0, TEAL, 30), (16.4, -.6, .6, 3.0, PINK, 30), (16.4, -3.4, .4, 2.6, TEAL, 30), (16.4, -1.7, 1.4, 2.2, (1, .5, .12), 30)):
        neon([(x, y, z0), (x, y, z1)], c, en, .03)
    for x, y, z, c, s_ in ((10.5, -2.6, .7, (1, .9, .75), .09), (10.5, -3.7, .7, (1, .9, .75), .09), (15, -.9, 1.0, (1, .08, .04), .07), (16, -4.6, .9, (1, .08, .04), .07)):
        o = lathe([(.001, 0), (s_, 0)], flat('far', c, emit=60, ecol=c), 24); o.rotation_euler = (0, rad(90), 0); o.location = (x, y, z)
    # her: two neon rims from behind, a soft key on the face, a little light for the eyes
    light('AREA', e+Vector((.55, .75, .15)), 34, PINK, .28, target=e+Vector((0, 0, -.12)))
    light('AREA', e+Vector((.85, -.62, .18)), 34, TEAL, .28, target=e+Vector((0, 0, -.12)))
    light('AREA', e+Vector((-1.20, .30, .45)), 24, (1, .80, .66), .5, target=e+Vector((0, 0, -.08)))
    light('AREA', e+Vector((-.45, -1.10, -.05)), 3, (.55, .80, 1.0), .7, target=e+Vector((0, 0, -.2)))
    light('AREA', e+Vector((-1.6, -.45, .22)), 2.2, (1, .93, .86), .09, target=e)
    world(None, .02, tint=(.16, .22, .55))
    camera(cam, tgt, lens, focus=e, fstop=2.0, shift=shift)
    fair_hair(p)
    # pocket zips and a yoke seam, laid onto the jacket along the camera's own rays
    from bpy_extras.object_utils import world_to_camera_view as wv
    sc.render.resolution_x, sc.render.resolution_y = (1080, 1920) if PORT else (1920, 1080); update()
    dg = bpy.context.evaluated_depsgraph_get(); zipm = flat('zipb', (.42, .40, .37), .28, 1); seam = flat('seam', (.028, .025, .03), .3)
    def lay(a_, b_, mat, rad_, n=14):
        run = []
        for t in range(n+1):
            q = a_.lerp(b_, t/n); o_ = Vector(cam); dv = (q-o_).normalized(); hit = None
            for _ in range(8):
                ok, loc, nor, _i, ob, _m = sc.ray_cast(dg, o_, dv)
                if not ok: break
                if ob.name.startswith('jacket'): hit = loc-dv*.0025; break
                o_ = loc+dv*.001
            if hit is not None: run.append(tuple(hit))
        print('DBG lay', len(run))
        if len(run) > 3: tube(run, rad_, mat, 'trim')
    ch = p.head_of('Spine2'); ls, rs = p.head_of('L UpperArm'), p.head_of('R UpperArm')
    for sh, k in ((ls, 1), (rs, -1)):
        m_ = (ls+rs)/2; a_ = m_.lerp(sh, .42)+Vector((0, 0, -.19)); b_ = m_.lerp(sh, .72)+Vector((0, 0, -.14))
        lay(a_, b_, zipm, .0022); lay(a_+Vector((0, 0, -.009)), b_+Vector((0, 0, -.009)), seam, .0022)
        lay(m_.lerp(sh, .28)+Vector((0, 0, -.075)), sh+Vector((0, 0, -.06)), seam, .0016)
        lay(m_.lerp(sh, .36)+Vector((0, 0, -.22)), m_.lerp(sh, .30)+Vector((0, 0, -.38)), seam, .0018)
    p.look(cam) if arg('look') else None
    from bpy_extras.object_utils import world_to_camera_view as wv
    sc.render.resolution_x, sc.render.resolution_y = (1080, 1920) if PORT else (1920, 1080); update()
    pts = [wv(sc, sc.camera, Vector(q)) for q in ((gx-.32, Y, zt+.13), (gx+.32, Y, zt+.13), (gx-.32, Y, zt-.38), (gx+.32, Y, zt-.38))]
    print('GLASS', [(round(q.x, 2), round(1-q.y, 2)) for q in pts])
    if not all(.02 < q.x < .98 and .02 < q.y < .98 for q in pts):
        for o in glass: D.objects.remove(o)
        print('GLASS removed: it would be cut')
    for n, q in (('eye', e), ('chin', p.head_of('MNose')-Vector((0, 0, .075))), ('top', e+Vector((0, 0, .12)))): c_ = wv(sc, sc.camera, q); print('AT', n, round(c_.x, 2), round(1-c_.y, 2))
    sc.view_settings.exposure = float(arg('ev', .2))
    out = arg('out', ROOT+'/la5/p2.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(out[:-4], p, w, h)
