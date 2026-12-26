"""(1) Pedro on a brownstone stoop at sunset, his record bag beside him. python p1_pedro.py out=x.png [port=1] [s=48] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from street import *
sc = reset(); rng = random.Random(21); PORT = bool(arg('port'))
p = Person('Adults/Male_Adult_04', bald_cards=True, skin_bones=('Hand', 'Finger'))   # the owner's Pedro (rp-named-3q.jpg): the maker's own afro and beard
SEAT = .5625       # third step of the stoop
# sits half turned from the steps toward us: `F` is the way he faces, `Lf` his left
YAW = 48; p.place((0, 0, 0), YAW)
F = Vector((math.sin(rad(YAW)), -math.cos(rad(YAW)), 0)); Lf = Vector((math.cos(rad(YAW)), math.sin(rad(YAW)), 0))
p.root.location.z = SEAT+.115-p.head_of('Pelvis').z; p.root.location.x = -.04; update()
P0 = p.head_of('Pelvis'); P0.z = 0
for sd, k in (('L', 1), ('R', -1)): p.leg_to(sd, P0+F*(.47 if k > 0 else .53)+Lf*k*.23+Vector((0, 0, .31)), F+Lf*k*.35+Vector((0, 0, .55)))
for sd, k in (('L', 1), ('R', -1)):
    f = p.head_of(sd+' Foot'); p.aim(sd+' Foot', sd+' Toe0', f+F*.14+Lf*k*.05+Vector((0, 0, -.085)))
p.turn('Spine', tuple(Lf), 15); p.turn('Spine1', tuple(Lf), 9); p.turn('Spine2', tuple(Lf), 3)
p.turn('Neck', tuple(Lf), -9); p.turn('Head', tuple(Lf), -15); p.turn('Neck', 'z', -10); p.turn('Head', 'z', -17); p.turn('Head', tuple(F), 4)
kl, kr = p.head_of('L Calf'), p.head_of('R Calf')
p.arm_to('L', kl-Lf*.09+F*.05+Vector((0, 0, .06)), Lf-F*.2-Vector((0, 0, .2))); p.hand('L', F*.45-Lf*.55-Vector((0, 0, .7)), -F*.4-Lf*.8-Vector((0, 0, .3))); p.curl('L', (16, 24, 32, 40), 8)
p.arm_to('R', kr+Lf*.10+F*.04+Vector((0, 0, .06)), -Lf-F*.2-Vector((0, 0, .2))); p.hand('R', F*.5+Lf*.45-Vector((0, 0, .7)), -F*.4+Lf*.8-Vector((0, 0, .3))); p.curl('R', (20, 30, 38, 44), 10)
p.face(EyeSquintLeft=.5, EyeSquintRight=.55, MouthSmileLeft=.34, MouthSmileRight=.46, BrowDownLeft=.12, BrowDownRight=.1, BrowOuterUpRight=.2, EyeBlinkLeft=.06, EyeBlinkRight=.06, CheekSquintLeft=.25, CheekSquintRight=.3)

def sleeve(at, rz, tilt, col, label):
    """one record in its sleeve, plain colours, no words"""
    o = box(-.158, -.002, -.158, .158, .002, .158, flat('slv', col, .55), .0015)
    o2 = lathe([(.001, 0), (.055, 0)], flat('slvlab', label, .6), 40); o2.parent = o; o2.rotation_euler = (rad(90), 0, 0); o2.location = (0, -.0025, .01)
    o.location = at; o.rotation_euler = (rad(tilt), rad(3), rad(rz))

def bag(cx, cy, z):
    cv, nt = material('canvas'); co = nt.add('ShaderNodeTexCoord').outputs['Object']
    w = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 260.0, 'Detail': 3.0}).outputs[0]
    big = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 9.0, 'Detail': 5.0}).outputs[0]
    nt.l.new(nt.mix(big, (.016, .013, .010), (.055, .044, .032)), nt.p.inputs['Base Color']); nt.p.inputs['Roughness'].default_value = .78
    b = nt.add('ShaderNodeBump', ins={'Height': nt.math('ADD', w, big), 'Strength': .6, 'Distance': .004}); nt.l.new(b.outputs[0], nt.p.inputs['Normal'])
    strap = flat('strap', (.03, .022, .014), .7); brass = flat('brass', (.45, .30, .10), .3, 1)
    box(cx-.085, cy-.19, z, cx+.085, cy+.19, z+.30, cv, .035)
    for i, (c, l) in enumerate((((.50, .08, .04), (.72, .66, .5)), ((.05, .09, .11), (.62, .30, .05)), ((.60, .55, .44), (.05, .05, .05)))):
        sleeve((cx-.035+i*.035, cy+.02-i*.03, z+.245+i*.012), 90+(i-1)*5, (i-1)*5, c, l)
    box(cx+.082, cy-.17, z+.08, cx+.10, cy+.17, z+.25, cv, .009); box(cx+.098, cy-.02, z+.17, cx+.108, cy+.02, z+.215, brass, .004)
    for dy in (-.14, .14): box(cx+.099, cy+dy-.016, z+.075, cx+.105, cy+dy+.016, z+.25, strap, .002)
    tube([(cx, cy-.19, z+.24), (cx+.03, cy-.29, z+.14), (cx+.12, cy-.27, z+.012), (cx+.19, cy-.05, z+.008), (cx+.23, cy+.12, z+.006)], .012, strap)

if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    beard(p, n=90000, thr=.17, length=(.0025, .006), melanin=.95, region=lambda q: (q[:, 2] < .028) & (np.abs(q[:, 1]) < .075) & (q[:, 2] > -.085) & (q[:, 0] > -.02))
    curls(p, n=60000, keepout=.128, length=(.022, .05), r=(.003, .006))   # his afro grown curl by curl (the maker's cards render as stripes up close)
    M = mats()
    M['trim'] = textured('stoopstone', f'{W}/ph/old_sandstone_02/old_sandstone_02', scale=1.6, tint=(.55, .36, .27), sat=.7, val=.8, bump=.8)
    bag(.02, -.50, SEAT)
    X0 = -2.45
    house(M, X0, -1.0, 1, rng, lit=.12)
    # the near handrail on our side of his stoop would cross him: taken out
    update()
    for o in list(sc.objects):
        if o.type == 'CURVE' and all(abs((o.matrix_world @ Vector(pt.co[:3])).y+.86) < .03 for pt in o.data.splines[0].points): D.objects.remove(o)
    for i in range(1, 9): house(M, X0, -1.0+6*i, 1, rng, lit=.16)
    for i in range(1, 3): house(M, X0, -1.0-6*i, 1, rng, lit=.16)
    for i in range(-3, 14): house(M, 30, -1.0+6*i, -1, rng, lit=.10)
    box(X0, -30, -.3, 3.0, 110, .145, M['walk']); box(3.0, -30, -.3, 3.2, 110, .15, M['curb'], .02); box(3.2, -30, -.3, 11.2, 110, 0, M['road']); box(11.2, -30, -.3, 30, 110, .145, M['walk'])
    for n, y, x, r in (('fairheaven80', 7.5, 4.3, 0), ('sigil07', 13.5, 4.3, 0), ('conquer89_pickup', 20.5, 4.3, 0), ('ace11', 9.0, 10.0, 180), ('exterminator00', 17, 10.0, 180), ('sigil07', -5, 4.3, 0)):
        car(n, (x, y, 0), r)
    for x, y in ((2.3, 6.5), (2.4, 15), (2.3, 26), (2.4, 40), (11.9, 9), (11.9, 22), (11.9, 38)): tree(M, x, y, rng, col=(.20, .12, .03), dens=.8)
    for q in ((2.4, 58), (8, 70)): tree(M, *q, rng, h=10, n=2600, col=(.55, .24, .05))
    lamp(M, 3.3, 11.5, 1)
    hz = [flat(f'haze{i}', (0, 0, 0), 1, emit=1, ecol=c) for i, c in enumerate(((.62, .28, .10), (.48, .21, .085), (.75, .38, .15)))]
    x = -14
    while x < 30:
        w = rng.uniform(4.5, 7); box(x, 92, 0, x+w-.1, 98, rng.uniform(7, 13), rng.choice(hz)); x += w
    world('venice_sunset', float(arg('sky', .5)), float(arg('rot', 0)), sat=.85, cam=((1.0, .56, .24), 1.6))
    travel = lambda v: dict(target=Vector((0, 0, 10))+Vector(v))
    light('SUN', (0, 0, 10), float(arg('sun', 5.2)), (1, .60, .30), rad(1.2), **travel((-.66, -.50, -.46)))     # low, from the street, a little up the block
    light('AREA', e+Vector((1.5, -1.5, .1)), 15, (.62, .70, 1.0), 1.4, target=e)         # cool sky fill on the camera side
    light('AREA', e+Vector((1.3, -.35, .75)), 30, (1, .58, .28), .35, target=e)             # warm bounce on the face
    light('AREA', e+Vector((-.75, .95, .55)), 55, (1, .62, .30), .35, target=e)           # hard warm edge from behind
    if PORT:
        cam = e+Vector((.82, -2.85, -.10)); camera(cam, e+Vector((.0, 0, -.16)), 75, focus=e, fstop=1.8, shift=(0, 0))
    else:
        cam = e+Vector((.80, -2.80, -.06)); camera(cam, e+Vector((.0, 0, -.22)), 56, focus=e, fstop=1.8, shift=(.03, 0))
    for sd in ('L', 'R'): p.turn(sd+'Eye', tuple(Lf), -3)     # eyes up to the viewer
    m = D.materials['eyeball'].node_tree.nodes['Principled BSDF'].inputs; m['Coat Weight'].default_value = .25     # no blue sky lying on the eye
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    sc.view_settings.exposure = float(arg('ev', .2))
    out = arg('out', ROOT+'/la4/p1.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): masks(out[:-4], p, w, h)
