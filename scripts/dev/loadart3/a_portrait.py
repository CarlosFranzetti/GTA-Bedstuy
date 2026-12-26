"""(a) A DJ in a cap at late sun on a brownstone street."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
sc = reset(); rng = random.Random(4)
def jacket(nt, col, c, co):
    # the maker's bright blue, black and white top becomes worn dark olive, charcoal and bone; its small chest print goes
    hsv = nt.add('ShaderNodeSeparateColor', mode='HSV', ins={0: col})
    blue = nt.math('MULTIPLY', nt.ramp(hsv.outputs[1], .45, .7), nt.math('MULTIPLY', nt.ramp(hsv.outputs[0], .5, .56), nt.math('SUBTRACT', 1, nt.ramp(hsv.outputs[0], .72, .78))))
    v = nt.add('ShaderNodeRGBToBW', ins={'Color': col}).outputs[0]
    ol = nt.mix(nt.ramp(hsv.outputs[2], .1, .8), (.010, .014, .012), (.10, .115, .085))
    return nt.mix(blue, col, ol)
p = Person('Adults/Male_Adult_17', body_fix=jacket)
p.arm_to('L', (.34, -.02, .98), (.4, 1, 0)); p.arm_to('R', (-.34, -.02, .98), (-.4, 1, 0))
p.turn('Spine1', 'z', 14); p.turn('Neck', 'z', 4); p.turn('Head', 'z', 6); p.turn('Head', 'x', 3)
p.place((0, 0, .145))
p.face(EyeSquintLeft=.6, EyeSquintRight=.75, BrowDownLeft=.4, BrowDownRight=.55, MouthPressLeft=.25, MouthPressRight=.2, MouthSmileLeft=.12, EyeBlinkLeft=.20, EyeBlinkRight=.22)
if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    M = mats()
    beard(p, region=lambda q: (q[:, 2] < .022) & (np.abs(q[:, 0]) < .06) & (q[:, 1] < .06) & (q[:, 2] > -.075))
    beard(p, seed=6, thr=.13, length=(.006, .016), region=lambda q: (q[:, 1] > .045) & (q[:, 2] > -.0) & (q[:, 2] < .10), down=.9)
    for s in (-1, 1):
        y = 3.0
        for i in range(11): house(M, 0-s*0+s*11.2, y, -s, rng, lit=.10); y += 6.0
    ground(M)
    # the far end of the street, thick with low sun
    hz = [flat(f'haze{i}', (0, 0, 0), 1, emit=1, ecol=c) for i, c in enumerate(((.60, .27, .10), (.46, .20, .08), (.72, .36, .14)))]
    dk = flat('hazewin', (0, 0, 0), 1, emit=1, ecol=(.30, .14, .065)); y = 74
    x = -30
    while x < 24:
        w = rng.uniform(4.5, 7); h = rng.uniform(8, 13.5); m = rng.choice(hz); box(x, y, 0, x+w-.1, 80, h, m); box(x-.1, y-.6, h-.5, x+w, y, h, dk); k = int(w/1.5)
        for f in range(int(h/3.2)):
            for i in range(k): cx = x+(i+.5)*w/k; box(cx-.42, y-.05, 1.2+f*3.2, cx+.42, y, 3.1+f*3.2, dk)
        x += w
    for q in ((-2.6, 47), (-6.0, 40), (3.4, 60)): tree(M, *q, rng, h=9, n=2600, col=(.55, .24, .05))
    for cx, cy in ((-1.0, 41), (1.7, 52)):         # cars coming up the street, lamps on
        for d in (-.62, .62): lathe([(.001, 0), (.13, 0)], flat('hl', (1, 1, 1), emit=30, ecol=(1, .78, .5)), 20, at=(0, 0, 0)).matrix_world = Matrix.Translation((cx+d, cy, .7)) @ Matrix.Rotation(rad(90), 4, 'X')
        box(cx-.85, cy+.02, .3, cx+.85, cy+4, .95, flat('fc', (.03, .025, .025), .4), .1); box(cx-.7, cy+1.2, .9, cx+.7, cy+3.2, 1.42, flat('fg', (.05, .04, .04), .2), .15)
    light('AREA', (0, 60, 5), 2600, (1, .55, .24), 12, target=(0, 10, 0))      # the low sun's glow along the road
    for x, y in ((-6.3, 12), (6.3, 17), (-6.3, 25), (6.2, 31), (-6.3, 40), (6.3, 46)): tree(M, x, y, rng, col=(.20, .12, .03))
    lamp(M, 5.9, 11, -1)
    for n, x, y, r in (('fairheaven80', -3.9, 9, 0), ('conquer89_pickup', 3.9, 11, 180), ('sigil07', -3.9, 16, 0), ('ace11', 3.9, 18.5, 180)):
        car(n, (x, y, 0), r)
    world('venice_sunset', float(arg('sky', .45)), float(arg('rot', 0)), sat=.85, cam=((1.0, .56, .24), 1.7))
    light('SUN', (0, 0, 10), float(arg('sun', 7.5)), (1, .62, .33), rad(.8), target=Vector((0, 0, 10))+Vector((-.80, .16, -.36)))   # low, from camera right, a little in front of the profile
    light('AREA', e+Vector((-1.6, -1.2, .3)), 9, (.45, .62, 1.0), 1.6, target=e)       # cool sky fill on the shadow side
    light('AREA', e+Vector((-1.1, 1.3, .6)), 26, (1, .72, .45), .5, target=e)          # thin back edge on the shadow side
    camera(e+Vector((-.30, -1.75, -.06)), e+Vector((.0, 0, -.092)), 77, focus=e+Vector((0, -.05, 0)), fstop=2.0, shift=(-.02, 0))
    render(arg('out', ROOT+'/a.png'), 1920, 1080, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(arg('out', ROOT+'/a.png')[:-4], p)
