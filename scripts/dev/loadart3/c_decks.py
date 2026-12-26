"""(c) A DJ at two turntables in a small warm room."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
sc = reset(); rng = random.Random(7)
p = Person('Adults/Female_Party_02', bald_cards=True, skin_bones=('Hand', 'Finger', 'Forearm'))
T = .93            # table height
def vinyl():
    m, nt = material('vinyl'); co = nt.add('ShaderNodeTexCoord').outputs['Object']; r = nt.add('ShaderNodeVectorMath', operation='LENGTH', ins={0: co}).outputs['Value']
    g = nt.math('SINE', nt.math('MULTIPLY', r, 5200.0)); band = nt.add('ShaderNodeTexNoise', noise_dimensions='1D', ins={'W': nt.math('MULTIPLY', r, 90.0), 'Detail': 2.0}).outputs[0]
    b = nt.add('ShaderNodeBump', ins={'Height': nt.math('ADD', nt.math('MULTIPLY', g, .4), band), 'Strength': .5, 'Distance': .0006}); nt.l.new(b.outputs[0], nt.p.inputs['Normal'])
    nt.p.inputs['Base Color'].default_value = (.006, .006, .007, 1); nt.p.inputs['Roughness'].default_value = .22; nt.p.inputs['Anisotropic'].default_value = .8; return m
def deck(cx, cy, M, label, arm=1):
    z = T; box(cx-.225, cy-.175, z, cx+.225, cy+.175, z+.10, M['body'], .012)
    px = cx-.035; q = z+.10
    lathe([(.0, 0), (.166, 0), (.168, .004), (.168, .020), (.164, .026), (.0, .026)], M['alu'], 96, at=(px, cy, q))
    for i in range(90): a = 2*math.pi*i/90; box(-.002, -.002, 0, .002, .002, .004, M['dot']).matrix_world = Matrix.Translation((px+.1685*math.cos(a), cy+.1685*math.sin(a), q+.011))
    o = lathe([(.0035, 0), (.149, 0), (.151, .0012), (.149, .0024), (.0035, .0024)], M['vinyl'], 128); o.location = (px, cy, q+.028)
    o = lathe([(.0035, .0026), (.05, .0028), (.0502, .0026)], label, 64); o.location = (px, cy, q+.028)
    lathe([(0, 0), (.0033, 0), (.0033, .012), (0, .014)], M['alu'], 16, at=(px, cy, q+.028))
    ax, ay = cx+.175, cy+.115
    lathe([(0, 0), (.036, 0), (.036, .02), (.022, .024), (.022, .05), (0, .052)], M['alu'], 40, at=(ax, ay, q))
    tube([(ax, ay+.05, q+.055), (ax, ay, q+.055), (ax-.005, ay-.10, q+.052), (ax-.055, ay-.19, q+.042), (ax-.075, ay-.215, q+.036)], .0045, M['chrome'])
    lathe([(0, 0), (.016, 0), (.016, .03), (0, .03)], M['black'], 24, at=(ax, ay+.055, q+.04)); box(ax-.092, ay-.245, q+.031, ax-.068, ay-.212, q+.043, M['black'], .003)
    box(cx+.165, cy-.15, q, cx+.185, cy-.02, q+.002, M['black']); box(cx+.160, cy-.09, q+.002, cx+.19, cy-.075, q+.012, M['alu'], .002)
    lathe([(0, 0), (.017, 0), (.017, .008), (0, .009)], M['alu'], 24, at=(cx-.195, cy-.145, q))
if __name__ == '__main__':
    M = mats(); M.update(body=flat('deckbody', (.012, .012, .013), .42), alu=flat('alu', (.55, .54, .52), .28, 1), chrome=flat('chrome', (.8, .78, .75), .12, 1), dot=flat('dot', (.8, .78, .75), .3, .8), black=flat('blk', (.012, .012, .012), .5), vinyl=vinyl())
    wood = textured('wood', f'{W}/acg/WoodSiding009/WoodSiding009', scale=1.2, tint=(.30, .15, .08), rough=.7)
    box(-1.3, -.32, T-.05, 1.3, .42, T, wood, .006); box(-1.28, -.30, 0, 1.28, -.27, T-.05, wood)
    dz = -.04; L = flat('lab1', (.55, .05, .02), .5); L2 = flat('lab2', (.62, .42, .12), .5)
    deck(-.43, 0, M, L); deck(.43, 0, M, L2)
    # mixer between them, faders and knobs, no words
    box(-.16, -.17, T, .16, .17, T+.09, M['body'], .01); z = T+.09
    for x in (-.09, -.03, .03, .09):
        for y in (.13, .085, .04): lathe([(0, 0), (.011, 0), (.010, .017), (0, .018)], M['black'], 24, at=(x, y, z)); box(x-.001, y, z+.018, x+.001, y+.010, z+.0186, M['dot'])
    for x in (-.06, .06): box(x-.002, -.10, z, x+.002, 0, z+.001, M['black']); box(x-.012, -.06, z, x+.012, -.045, z+.014, M['alu'], .002)
    box(-.05, -.142, z, .05, -.138, z+.001, M['black']); box(-.02, -.15, z, -.008, -.13, z+.014, M['alu'], .002)
    for i in range(8): box(-.004, -.03+i*.012, z, .004, -.022+i*.012, z+.003, flat('led', (0, 0, 0), .3, emit=8 if i < 6 else 0, ecol=(.2, 1, .25) if i < 5 else (1, .2, .05)))
    # the person: right hand on the left record, left hand on the mixer, listening
    p.place((-.04, .56, 0), 0)
    p.turn('Spine', 'x', 19); p.turn('Spine2', 'x', 9); p.turn('Spine1', 'z', -10); p.turn('Neck', 'x', 4); p.turn('Head', 'x', 6); p.turn('Head', 'z', -18); p.turn('Head', 'y', -5)
    q = T+.13
    p.arm_to('R', (-.40, .15, q+.07), (-.6, .7, -.5)); p.hand('R', (-.05, -1, -.28), (0, 0, -1)); p.curl('R', (16, 24, 31, 40), 16)
    p.arm_to('L', (.10, .115, z+.105), (.55, .5, -.65)); p.hand('L', (-.42, -.8, -.45), (0, 0, -1)); p.curl('L', (18, 30, 39, 46), 16)
    p.face(EyeBlinkLeft=.26, EyeBlinkRight=.26, MouthSmileLeft=.22, MouthSmileRight=.32, BrowInnerUp=.40, BrowOuterUpLeft=.18, BrowOuterUpRight=.18, EyeLookDownLeft=.42, EyeLookDownRight=.42)
    curls(p, n=62000, keepout=.118)
    # room: brick wall, shelves of records, bulbs
    br = textured('brickin', f'{W}/ph/brick_wall_006/brick_wall_006', scale=2.0, sat=.8, val=.6); box(-5, 3.4, 0, 5, 3.6, 4, br); box(-5, -4, -.1, 5, 4, 0, wood)
    for zz in (.55, .95, 1.35, 1.75, 2.15): box(-3.2, 2.95, zz-.02, 3.2, 3.38, zz, wood, .004)
    pal = [(.35, .05, .03), (.55, .42, .25), (.04, .07, .09), (.6, .56, .48), (.02, .02, .02), (.28, .16, .05), (.10, .16, .13), (.5, .20, .05)]; sm = [flat(f's{i}', tuple(v*.45 for v in c), .6) for i, c in enumerate(pal)]
    for zz in (.55, .95, 1.35, 1.75):
        x = -3.15
        while x < 3.1:
            w = rng.uniform(.006, .02)
            if rng.random() > .02: box(x, 2.98+rng.random()*.03, zz, x+w*.92, 3.3, zz+.315, rng.choice(sm))
            x += w if rng.random() > .015 else .12
    for i, x in enumerate((-2.3, -1.25, -.45, .75, 1.6, 2.5)):
        zz = 2.35+.12*math.sin(i*2.1); y = 2.2+.3*math.cos(i*1.7); tube([(x, y, zz+.04), (x, y, 4)], .004, M['black']); lathe([(0, -.045), (.022, -.036), (.032, -.01), (.02, .03), (.012, .045)], flat('bulb', (1, 1, 1), emit=55, ecol=(1, .52, .18)), 24, at=(x, y, zz)); light('POINT', (x, y, zz), 8, (1, .52, .2), .04)
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    light('AREA', (.62, -1.35, 1.80), 30, (1, .68, .40), .5, target=e)                 # key: a warm shade, high to camera left
    light('AREA', (.10, -.62, 1.24), 5.5, (1, .60, .30), .28, target=e)                # a small work lamp on the table: lights the lowered face from below
    light('AREA', (-1.5, 1.5, 2.0), 75, (1, .18, .08), .5, target=e+Vector((0, 0, -.1)))   # red edge from the room
    light('AREA', (-1.3, -1.2, 1.3), 5, (.4, .55, 1), 1.4, target=e)                         # faint cool fill
    world(None, .02, tint=(.5, .35, .3))
    PORT = bool(arg('port'))
    if PORT: camera((-.62, -1.45, 1.42), (-.04, .35, 1.23), 45, focus=e, fstop=1.8)
    else: camera((-.66, -1.36, 1.46), (-.03, .3, 1.30), 41, focus=e, fstop=1.8)
    from bpy_extras.object_utils import world_to_camera_view as wv
    sc.render.resolution_x, sc.render.resolution_y = (1080, 1920) if PORT else (1920, 1080); update()
    for n, q_ in (('eye', e), ('top', e+Vector((0, 0, .2))), ('rh', p.head_of('R Hand')), ('lh', p.head_of('L Hand'))): c_ = wv(sc, sc.camera, q_); print('AT', n, round(c_.x, 2), round(1-c_.y, 2))
    sc.view_settings.exposure = float(arg('ev', .4))
    out = arg('out', ROOT+'/c.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(out[:-4], p, w, h)
