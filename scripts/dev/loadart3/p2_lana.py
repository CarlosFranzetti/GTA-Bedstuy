"""(2) Lana outside a club door at night, neon on wet ground. python p2_lana.py out=x.png [port=1] [s=48] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
sc = reset(); rng = random.Random(33); PORT = bool(arg('port'))
Person.card_tint = (.95, .9, .82)
p = Person('Adults/Female_Adult_01', skin_bones=('Hand', 'Finger'))
# weight on her right leg, left foot out a little, hands behind the hips in the jacket's back, chin up a touch
p.place((0, 0, .03), -62)
p.turn('Pelvis', (0, 1, 0), -4); p.turn('Spine', (0, 1, 0), 6); p.turn('Spine2', (0, 1, 0), 1)
f = p.head_of('L Foot'); p.leg_to('L', (f.x+.10, f.y-.14, .09), (.15, -1, 0))
P = p.head_of('Pelvis')
for sd, k in (('L', 1), ('R', -1)):
    p.arm_to(sd, (P.x+k*.19, P.y+.045, P.z-.015), (k*1.0, .7, -.1)); p.hand(sd, (-k*.28, .1, -1), (-k*1, -.2, 0)); p.curl(sd, (18, 26, 32, 38), 12)
p.turn('Spine1', 'z', -9); p.turn('Neck', 'z', -3); p.turn('Head', 'z', -9); p.turn('Head', 'x', -3); p.turn('Head', 'y', 4)
p.face(EyeBlinkLeft=.24, EyeBlinkRight=.24, EyeSquintLeft=.25, EyeSquintRight=.3, BrowOuterUpLeft=.3, MouthSmileRight=.22, MouthSmileLeft=.05, MouthPressLeft=.2, MouthPressRight=.15)

PINK, TEAL, WARM = (1.0, .06, .36), (.05, .75, .85), (1.0, .55, .22)
def neon(pts, col, e=26, r=.016):
    tube(pts, r, flat('neon', col, .3, emit=e, ecol=col))

if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    M = mats(True)
    wall = textured('clubbrick', f'{W}/ph/brick_wall_006/brick_wall_006', scale=2.2, sat=.55, val=.42, rough=.8)
    walk = textured('wetwalk', f'{W}/ph/concrete_pavement_02/concrete_pavement_02', scale=2.6, val=.42, sat=.4, wet=1.0)
    road = textured('wetroad', f'{W}/ph/asphalt_04/asphalt_04', scale=3.0, val=.4, sat=.5, wet=1.0)
    steel = flat('steel', (.020, .022, .025), .38, .7); frame = flat('dframe', (.012, .011, .012), .5); brass = flat('brass2', (.55, .38, .14), .28, 1)
    WY = .95       # the club's wall
    # wall with a doorway further along it, behind her
    D0, D1 = .80, 1.94
    box(-9, WY, 0, D0-.06, WY+.4, 6, wall); box(D1+.06, WY, 0, 14, WY+.4, 6, wall); box(D0-.06, WY, 2.5, D1+.06, WY+.4, 6, wall)
    for x0 in (D0-.14, D1): box(x0, WY-.06, 0, x0+.14, WY+.1, 2.58, frame, .02)
    box(D0-.14, WY-.06, 2.44, D1+.14, WY+.1, 2.60, frame, .02)
    box(D0, WY+.10, 0, D0+.70, WY+.16, 2.44, steel, .012)                       # one leaf shut
    for zz in (.25, .95, 1.65): box(D0+.06, WY+.085, zz, D0+.64, WY+.10, zz+.5, steel, .01)
    tube([(D0+.63, WY+.05, .95), (D0+.63, WY+.03, 1.0), (D0+.63, WY+.03, 1.35), (D0+.63, WY+.05, 1.4)], .018, brass)
    box(D0+.70, WY+.5, 0, D1, WY+.55, 2.44, flat('inside', (.04, .005, .015), .9, emit=.5, ecol=(.45, .02, .14)))   # the other stands open: red dark inside
    box(D0+.70, WY+.1, -.02, D1, WY+.5, .02, frame)
    light('AREA', (D0+.95, WY+.3, 1.9), 14, (1, .08, .28), .35, target=(D0+.7, -1, .2))
    # neon over the door: a cocktail glass, no words; upright tubes either side
    cx = .02; Y = WY-.08; DZ = -1.12
    neon([(cx-.34, Y, 3.22+DZ), (cx+.34, Y, 3.22+DZ)], PINK, 30, .018)
    for a, c in (((cx-.34, 3.22), (cx, 2.90)), ((cx+.34, 3.22), (cx, 2.90)), ((cx, 2.90), (cx, 2.70)), ((cx-.16, 2.70), (cx+.16, 2.70))):
        neon([(a[0], Y, a[1]+DZ), ((a[0]+c[0])/2, Y, (a[1]+c[1])/2+DZ), (c[0], Y, c[1]+DZ)], PINK, 30, .018)
    neon([(cx-.02, Y-.01, 3.12+DZ), (cx+.14, Y-.01, 3.28+DZ), (cx+.24, Y-.01, 3.40+DZ)], TEAL, 30, .012)
    neon([(-.85, WY-.07, .40), (-.85, WY-.07, 2.55)], PINK, 18, .014)
    neon([(D1+.55, WY-.07, .40), (D1+.55, WY-.07, 2.60)], TEAL, 18, .014); neon([(D1+.72, WY-.07, .40), (D1+.72, WY-.07, 2.30)], TEAL, 12, .010)
    light('AREA', (cx, WY-.25, 1.9), 12, PINK, .5, target=(cx, -.5, 0))
    # a bulb over the door
    box(1.26, WY-.16, 2.50, 1.48, WY, 2.58, frame, .02); light('AREA', (1.37, WY-.12, 2.48), 22, WARM, .18, target=(1.37, WY-.4, 0))
    # posts and a rope
    for x, y in ((.55, .30), (.95, -.25)):
        lathe([(0, 0), (.17, 0), (.16, .025), (.03, .05), (.022, .9), (.038, .93), (.03, .97), (0, .98)], brass, 32, at=(x, y, 0))
    tube([(.55, .30, .9), (.75, .02, .66), (.95, -.25, .9)], .028, flat('rope', (.10, .006, .012), .65))
    box(-9, -1.7, -.3, 14, WY+.4, 0, walk); box(-9, -1.88, -.3, 14, -1.7, -.01, M['curb'], .02)
    box(-30, -30, -.45, 30, -1.88, -.14, road)
    # the street running off on the right: lamps and lit windows, far and soft
    for i in range(9):
        house(M, 15, -14+6*i, -1, rng, lit=.34)
    SO = (1, .50, .16)
    for x, y in ((6.5, -5.5), (11, -1.5)): lamp(M, x, y, -1, on=60, col=SO); light('SPOT', (x-2.1, y, 7.7), 900, SO, .16, target=(x-2.1, y, 0), spot_size=rad(140), spot_blend=.8)
    car('sigil07', (3.6, -3.0, -.14), 90, paint=(.02, .02, .025)); car('ace11', (9.5, -3.0, -.14), 90, paint=(.07, .07, .09))
    for x, y, z, c, s_ in ((8.5, -2.5, .7, (1, .9, .75), .10), (8.5, -3.7, .7, (1, .9, .75), .10), (12.5, -1.2, 1.0, (1, .08, .04), .07), (13.5, -4.6, .9, (1, .08, .04), .07), (10, .2, 2.6, (.2, .8, .9), .09), (14, -.4, 3.4, (1, .55, .2), .14)):
        o = lathe([(.001, 0), (s_, 0)], flat('far', c, emit=60, ecol=c), 24); o.rotation_euler = (0, rad(90), 0); o.location = (x, y, z)
    # light on her: pink from the door side, teal from the other, a soft warm key on the face
    light('AREA', e+Vector((.35, 1.0, .25)), 30, PINK, .6, target=e+Vector((0, 0, -.25)))
    light('AREA', e+Vector((.35, -1.25, .0)), 22, TEAL, .5, target=e+Vector((0, 0, -.2)))
    light('AREA', e+Vector((-1.35, -.20, .55)), 16, (1, .78, .62), .55, target=e+Vector((0, 0, -.1)))
    light('AREA', (2.9, .35, 2.4), 30, TEAL, .4, target=(1.6, -1.2, 0))
    world(None, .02, tint=(.16, .22, .55))
    if PORT:
        camera(e+Vector((-3.55, -1.35, -.14)), e+Vector((0, .02, -.40)), 70, focus=e, fstop=2.0)
    else:
        camera(e+Vector((-3.05, -1.30, -.14)), e+Vector((0, .0, -.34)), 44, focus=e, fstop=2.0, shift=(-.05, 0))
    sc.view_settings.exposure = float(arg('ev', .2))
    out = arg('out', ROOT+'/la4/p2.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(out[:-4], p, w, h)
