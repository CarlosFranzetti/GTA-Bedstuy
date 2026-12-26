"""(b) Leaning on a parked sedan at night, sodium lamp above, wet road."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
sc = reset(); rng = random.Random(11)
p = Person('Adults/Male_Adult_12')
if __name__ == '__main__':
    # stands with the small of his back against the front wing, weight on the far leg, hands in his jeans pockets
    X = 2.86; p.place((X, 0, 0), -90+18)     # facing -x (into the road), opened a little toward the camera
    lean = 9; p.turn('Pelvis', (0, 1, 0), 0)
    P = p.head_of('Pelvis')
    p.root.location.z = -.045; update()
    for sd, dx, dy in (('L', -.42, -.10), ('R', -.30, .16)):
        f = p.head_of(sd+' Foot'); p.leg_to(sd, (f.x+dx, f.y+dy*.6, .10), (-1, 0, .1))
    p.turn('Spine', (0, 1, 0), lean); p.turn('Spine2', (0, 1, 0), -7)
    p.turn('Neck', 'z', 14); p.turn('Head', 'z', 28); p.turn('Head', (0, 1, 0), -6)
    c = (p.head_of('L Thigh')+p.head_of('R Thigh'))/2; f = Vector((-math.cos(rad(18)), -math.sin(rad(18)), 0)); r = f.cross(Vector((0, 0, 1)))
    for sd, k in (('L', -1), ('R', 1)):
        g = c + r*k*.185 + f*.085 + Vector((0, 0, .085)); p.arm_to(sd, g, r*k*1.0-f*.7); p.hand(sd, Vector((0, 0, -1))-f*.12-r*k*.42, -r*k*.6-f); p.curl(sd, 12)
    p.face(BrowDownLeft=.22, BrowDownRight=.30, EyeSquintLeft=.55, EyeSquintRight=.55, MouthClose=.12, EyeBlinkLeft=.36, EyeBlinkRight=.36)
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    beard(p, n=170000, thr=.20, length=(.003, .006), black=True, region=lambda q: (q[:, 2] > .132-.35*np.clip(q[:, 1]-.05, 0, .3)) & (q[:, 2] > .0) | (q[:, 1] > .10) & (q[:, 2] > .02), down=.25, melanin=.97)
    M = mats(True); M['road'] = textured('wetroad', f'{W}/ph/asphalt_04/asphalt_04', scale=3.0, val=.4, sat=.5, wet=1.0)
    for s in (-1, 1):
        y = -8.0
        for i in range(14): house(M, s*11.2, y, -s, rng, lit=.30); y += 6.0
    ground(M)
    for x, y in ((6.3, 9), (-6.3, 6), (-6.3, 21), (6.3, 25), (-6.3, 38), (6.3, 41)): tree(M, x, y, rng, col=(.10, .09, .03), dens=.6)
    SO = (1, .50, .16)
    for x, y, s in ((6.0, 1.6, -1), (-6.0, 15, 1), (6.0, 30, -1), (-6.0, 46, 1), (6.0, 62, -1)):
        lamp(M, x, y, s, on=70, col=SO); light('SPOT', (x+s*2.1, y, 7.7), 2300 if y > 5 else 1500, SO, .16, target=(x+s*2.1, y, 0), spot_size=rad(140), spot_blend=.8)
    car('fairheaven80', (3.95, 1.05, 0), 0, paint=(.10, .006, .008))
    for n, x, y, r, q in (('conquer89_pickup', 3.9, 7.6, 0, (.02, .03, .035)), ('sigil07', -3.9, 8, 180, (.03, .03, .03)), ('exterminator00', -3.9, 14, 180, (.02, .04, .06)), ('ace11', 3.9, 13.5, 0, (.08, .08, .08))): car(n, (x, y, 0), r, paint=q)
    # a car coming up the street far off: two lamps and their light on the wet road
    for dx in (-.65, .65):
        o = lathe([(.001, 0), (.1, 0)], flat('hl', (1, 1, 1), emit=140, ecol=(1, .93, .8)), 24, at=(0, 0, 0)); o.rotation_euler = (rad(90), 0, 0); o.location = (1.05+dx, 27, .72)
        light('SPOT', (1.05+dx, 26.9, .72), 300, (1, .88, .68), .08, target=(1.0, 0, .2), spot_size=rad(50), spot_blend=.7)
    # one shop window glow far left, the accent
    light('AREA', (-6.5, 3.0, 2.2), 60, (.35, .55, 1.0), 2.4, target=e)       # cool side of the night
    light('AREA', e+Vector((-1.5, -.9, .75)), 26, (1, .62, .34), .5, target=e)  # the lamp across the road, on his face
    light('AREA', (4.6, 1.9, 3.4), 90, SO, .5, target=e)                       # the lamp over the car: rim on head and shoulder
    world(None, .012, tint=(.18, .28, .6))
    PORT = bool(arg('port'))
    cam = Vector((1.75, -2.75, 1.30)); camera(cam, (2.74, .0, 1.22) if PORT else (2.60, .0, 1.285), 54, focus=e, fstop=1.8)
    sc.view_settings.exposure = float(arg('ev', 1.0))
    out = arg('out', ROOT+'/b.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(out[:-4], p, w, h)
