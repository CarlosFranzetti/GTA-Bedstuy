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
p.face(EyeSquintLeft=.45, EyeSquintRight=.6, BrowDownLeft=.35, BrowDownRight=.5, MouthPressLeft=.25, MouthPressRight=.2, MouthSmileLeft=.12, EyeBlinkLeft=.10, EyeBlinkRight=.12)
if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    M = mats()
    for s in (-1, 1):
        y = 3.0
        for i in range(11): house(M, 0-s*0+s*11.2, y, -s, rng, lit=.10); y += 6.0
    ground(M)
    for x, y in ((-6.3, 12), (6.3, 17), (-6.3, 25), (6.2, 31), (-6.3, 40), (6.3, 46)): tree(M, x, y, rng, col=(.20, .12, .03))
    lamp(M, 5.9, 11, -1)
    for n, x, y, r in (('fairheaven80', -3.9, 9, 0), ('conquer89_pickup', 3.9, 11, 180), ('sigil07', -3.9, 16, 0), ('ace11', 3.9, 18.5, 180)):
        car(n, (x, y, 0), r)
    world('venice_sunset', float(arg('sky', .55)), float(arg('rot', 0)), sat=.85)
    light('SUN', (0, 0, 10), float(arg('sun', 5.5)), (1, .62, .33), rad(.8), target=Vector((0, 0, 10))+Vector((-.80, .16, -.36)))   # low, from camera right, a little in front of the profile
    light('AREA', e+Vector((-1.6, -1.2, .3)), 9, (.45, .62, 1.0), 1.6, target=e)       # cool sky fill on the shadow side
    light('AREA', e+Vector((-1.1, 1.3, .6)), 26, (1, .72, .45), .5, target=e)          # thin back edge on the shadow side
    camera(e+Vector((-.30, -1.75, -.06)), e+Vector((.0, 0, -.105)), 78, focus=e+Vector((0, -.05, 0)), fstop=2.0, shift=(-.02, 0))
    render(arg('out', ROOT+'/a.png'), 1920, 1080, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(arg('out', ROOT+'/a.png')[:-4], p)
