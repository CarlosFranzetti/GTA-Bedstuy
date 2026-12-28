"""(7) McBibbims at the Afterloft door at sunrise, a flyer held out. python p5_mcbibbims.py out=x.png [port=1] [s=32] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
from PIL import Image, ImageDraw, ImageFont
sc = reset(); rng = random.Random(91); PORT = bool(arg('port'))
Person.card_tint = (.20, .18, .18); Person.pore = .45; Person.shine = .14
REPO = os.path.dirname(os.path.abspath(__file__))+'/../../..'
who = Cameo('mcbibbims', skin_bones=('Hand', 'Finger'), sss=.17); p = who.body
YAW = float(arg('yaw', -16))
p.place((0, 0, 0), YAW)
yaw = rad(YAW); F = Vector((math.sin(yaw), -math.cos(yaw), 0)); Lf = Vector((math.cos(yaw), math.sin(yaw), 0)); UP = Vector((0, 0, 1))
p.turn('Pelvis', (0, 1, 0), 3); p.turn('Spine', (0, 1, 0), -4)
p.turn('Spine1', 'z', 4); p.turn('Neck', 'z', 4); p.turn('Head', 'z', 9); p.turn('Head', 'x', -2); p.turn('Head', 'y', -5)
chest = p.head_of('Spine2'); H = p.head_of('Pelvis')
# a flyer held out from the chest in his right hand, pinched by its lower corner
pinch = chest+F*.33-Lf*.135-UP*.135
p.arm_to('R', pinch-Lf*.062-F*.035-UP*.042, -Lf*1-F*.1-UP*.55); p.hand('R', Lf*.55+F*.30+UP*.62, -F*.35+Lf*.60-UP*.2); p.curl('R', (34, 46, 54, 62), 4)
# the left hand holds the rest of the stack down by his hip
p.arm_to('L', H+Lf*.27+F*.10+UP*.02, Lf*1-F*.6); p.hand('L', -UP*.8+F*.5, -Lf+F*.2); p.curl('L', (30, 40, 46, 52), 14)
who.attach(); hp = who.head
hp.face(MouthSmileLeft=.30, MouthSmileRight=.46, CheekSquintLeft=.22, CheekSquintRight=.3, BrowOuterUpRight=.3)

SW_ = dict(coat=(246, 206, 58), sleeve=(246, 206, 58), flap=(234, 190, 48), dark=(138, 118, 62), lining=(176, 144, 52), felt=(248, 212, 74), band=(150, 112, 40))
lin = lambda c: tuple((v/255)**2.2 for v in c)
def kit_mats():
    m = {}
    for n, c in SW_.items():
        mm, nt = material('k'+n); co = nt.add('ShaderNodeNewGeometry').outputs['Position']
        big = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 7.0, 'Detail': 4.0}).outputs[0]
        weave = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 420.0, 'Detail': 2.0}).outputs[0]
        col = lin(c); nt.l.new(nt.mix(nt.ramp(big, .3, .7), tuple(v*.84 for v in col), col), nt.p.inputs['Base Color'])
        nt.p.inputs['Roughness'].default_value = .85; nt.p.inputs['Sheen Weight'].default_value = .25; nt.p.inputs['Specular IOR Level'].default_value = .25
        folds = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 16.0, 'Detail': 2.0, 'Distortion': 1.2}).outputs[0]
        b1 = nt.add('ShaderNodeBump', ins={'Height': folds, 'Strength': .5, 'Distance': .018}).outputs[0]
        b = nt.add('ShaderNodeBump', ins={'Height': weave, 'Strength': .35, 'Distance': .0012, 'Normal': b1}); nt.l.new(b.outputs[0], nt.p.inputs['Normal']); m[n] = mm
    m['frame'] = flat('kframe', (.008, .005, .004), .18); m['lens'] = flat('klens', (.006, .007, .009), .03, 0, Coat_Weight=1.0)
    m['gold'] = flat('kgold', (.80, .52, .16), .25, 1); m['brass'] = flat('kbrass', (.42, .28, .08), .3, 1); m['other'] = m['coat']
    return m

def flyer(at):
    src = Image.open(REPO+'/docs/swarm/teams/sheets/mcbibbims3-flyer.png').convert('RGB'); path = W2+'/out/flyer.png'; src.save(path)
    m, nt = material('paper'); tx = nt.add('ShaderNodeTexImage', image=img(path)); nt.l.new(tx.outputs[0], nt.p.inputs['Base Color']); nt.p.inputs['Roughness'].default_value = .6
    back = flat('paperb', (.55, .48, .36), .7)
    def card(c, turn, lean, roll, wid=.135):
        h = wid*1.4; o = obj('flyer', [(-wid/2, 0, 0), (wid/2, 0, 0), (wid/2, 0, h), (-wid/2, 0, h)], [(0, 1, 2, 3)], m)
        uv = o.data.uv_layers.new(name='u')
        for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q
        o.location = c; o.rotation_euler = (rad(lean), rad(roll), rad(turn)); return o
    H_ = p.head_of('L Hand'); f = (p.head_of('L Finger2')-H_).normalized()
    stack = [card(H_+f*.06+Vector((0, -.03, -.10))+Vector((0, -.0015*i, 0)), -12+i*4, -8, 6+i*5, .11) for i in range(3)]
    return [card(at+Vector((0, -.012, -.025)), YAW*.5, -6, -7)]+stack

def poster_text(path, w, h, lines, bg, fg):
    c = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(c); y = 0
    for s, size, col in lines:
        f = ImageFont.truetype(REPO+'/public/fonts/Anton-Regular.woff2', size); d.text((w/2, y+size*.7), s, font=f, fill=col or fg, anchor='mm'); y += int(size*1.35)
    c.save(path); return path

def panel(path, x0, z0, x1, z1, y, emit=0.0):
    m, nt = material('panel'); tx = nt.add('ShaderNodeTexImage', image=img(path)); nt.l.new(tx.outputs[0], nt.p.inputs['Base Color']); nt.p.inputs['Roughness'].default_value = .5
    if emit: nt.l.new(tx.outputs[0], nt.p.inputs['Emission Color']); nt.p.inputs['Emission Strength'].default_value = emit
    o = obj('panel', [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 1, 2, 3)], m); uv = o.data.uv_layers.new(name='u')
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q

def sky():
    """sunrise: orange low down, then rose, then purple"""
    w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = NT(w.node_tree); nt.n.clear(); out = nt.add('ShaderNodeOutputWorld')
    co = nt.add('ShaderNodeTexCoord').outputs['Generated']; sep = nt.add('ShaderNodeSeparateXYZ', ins={0: co})
    noise = nt.add('ShaderNodeTexNoise', ins={'Vector': nt.add('ShaderNodeMapping', ins={'Vector': co, 'Scale': (2, 2, 14)}).outputs[0], 'Scale': 1.6, 'Detail': 6.0}).outputs[0]
    z = sep.outputs[2]
    col = nt.mix(nt.ramp(z, -.01, .06), (1.0, .42, .08), (.72, .13, .18)); col = nt.mix(nt.ramp(z, .05, .14), col, (.17, .048, .28)); col = nt.mix(nt.ramp(z, .15, .5), col, (.035, .02, .12))
    cl = nt.math('MULTIPLY', nt.ramp(noise, .50, .68), nt.ramp(z, .18, .05)); col = nt.mix(cl, col, (1.3, .46, .24))
    b = nt.add('ShaderNodeBackground', ins={'Color': col, 'Strength': float(arg('sky', .95))}); nt.l.new(b.outputs[0], out.inputs[0])

if __name__ == '__main__':
    e = (p.head_of('LEye')+p.head_of('REye'))/2
    m = kit_mats(); who.extra = pieces(who, m)
    who.extra += flyer(pinch)
    beard(p, n=70000, thr=.14, length=(.002, .006), melanin=.95, region=lambda q: (q[:, 2] < .022) & (q[:, 2] > -.075) & (np.abs(q[:, 1]) < .040), black=True)
    M = mats()
    brick = textured('dbrick', f'{W}/ph/brick_wall_006/brick_wall_006', scale=2.0, sat=.6, val=.45, rough=.85)
    stone = textured('dstone', f'{W}/ph/old_sandstone_02/old_sandstone_02', scale=1.4, tint=(.45, .34, .30))
    steel = flat('dsteel', (.030, .012, .045), .35, .6); frame = flat('dframe', (.010, .008, .010), .45); brass = flat('dbrass', (.55, .38, .14), .28, 1)
    walk = textured('dwalk', f'{W}/ph/concrete_pavement_02/concrete_pavement_02', scale=2.4, val=.5, sat=.5, wet=.45)
    road = textured('droad', f'{W}/ph/asphalt_04/asphalt_04', scale=3.0, val=.5, sat=.6, wet=.5)
    # the building with the door fills the right of the picture; on the left the street runs off under the sky
    WY = float(arg('wy', 1.35)); eh = float(e.z)
    X0 = float(arg('x0', -.35))
    box(X0, WY, 0, .16, WY+.4, 7, brick); box(1.30, WY, 0, 12, WY+.4, 7, brick); box(.16, WY, 2.32, 1.30, WY+.4, 7, brick)
    box(.20, WY+.10, 0, 1.26, WY+.16, 2.20, steel, .012)
    for zz in (.25, .95, 1.62): box(.32, WY+.085, zz, 1.14, WY+.10, zz+.45, steel, .012)
    for x0 in (.10, 1.26): box(x0, WY-.06, 0, x0+.10, WY+.12, 2.32, frame, .015)
    box(.06, WY-.10, 2.20, 1.40, WY+.12, 2.34, stone, .02)
    tube([(.31, WY+.05, .95), (.31, WY+.02, 1.0), (.31, WY+.02, 1.3), (.31, WY+.05, 1.35)], .017, brass)
    panel(poster_text(W2+'/out/doorsign.png', 900, 400, [('AFTERLOFT', 165, (255, 214, 150)), ('4 - 10 AM', 125, (255, 150, 70))], (22, 12, 34), None), .34, eh-.01, 1.12, eh+.25, WY+.07, 1.1)
    # a small lamp over the door
    lathe([(0, -.05), (.05, -.035), (.06, .03), (0, .05)], flat('dlamp', (1, .66, .3), .4, emit=14, ecol=(1, .55, .2)), 20, at=(.73, WY-.10, 2.45))
    light('AREA', (.73, WY-.18, 2.38), 9, (1, .55, .22), .15, target=(.73, WY-.5, 1.0))
    # the flyers he has already pasted
    for i, (x, z) in enumerate(((.42, .70), (.80, .76))): panel(W2+'/out/flyer.png', x, z, x+.30, z+.42, WY+.08-i*.001)
    box(-30, -12, -.3, 12, WY+.4, 0, walk)
    # up the street: dark blocks against the sky, lit windows, street lamps still on
    dark = [flat(f'far{i}', c, .9) for i, c in enumerate(((.040, .016, .045), (.065, .025, .040), (.028, .012, .040)))]
    lit = flat('farlit', (1, .6, .25), .5, emit=3.5, ecol=(1, .55, .2))
    for x, y, wd, h in ((-15.5, 30, 4, 3.4), (-11.2, 34, 4, 4.4), (-19.0, 40, 5, 4.6), (-6.5, 44, 4, 4.9), (-13.0, 52, 6, 6.0), (.5, 52, 5, 5.2), (-24, 48, 6, 5.0)):
        box(x, y, 0, x+wd, y+3, h, rng.choice(dark))
        box(x-.12, y-.15, h-.22, x+wd+.12, y+3, h, dark[0])      # a cornice
        for i in range(int((wd-.3)/.8)):
            for j in range(int((h-1.2)/1.15)):
                box(x+.3+i*.8, y-.012, .9+j*1.15, x+.72+i*.8, y, 1.62+j*1.15, lit if rng.random() < .14 else dark[2])
    for x, y in ((-3.1, 7), (-4.6, 16), (-5.4, 28)):
        tube([(x, y, 0), (x, y, 4.6), (x+.6, y, 4.9)], .05, frame)
        lathe([(0, -.08), (.11, -.04), (.09, .06), (0, .08)], flat('slamp', (1, .7, .35), .4, emit=18, ecol=(1, .6, .25)), 20, at=(x+.6, y, 4.82))
    car('sigil07', (-4.6, 9.0, 0), 0, paint=(.05, .02, .07))
    sky()
    travel = lambda v: dict(target=Vector((0, 0, 10))+Vector(v))
    light('SUN', (0, 0, 10), float(arg('sun', 2.2)), (1, .46, .20), rad(1.0), **travel((.70, .30, -.20)))
    light('AREA', e+Vector((-1.05, -.85, .2)), 20, (1, .74, .45), .5, target=e+Vector((0, 0, -.2)))      # the sun on him
    light('AREA', e+Vector((-.85, .70, .25)), 30, (1, .40, .14), .3, target=e+Vector((0, 0, -.1)))       # its rim
    light('AREA', e+Vector((1.15, -.6, .1)), 9, (.50, .25, 1.0), .8, target=e+Vector((0, 0, -.25)))     # the purple sky on the other side
    light('AREA', e+Vector((-.1, -1.6, .0)), 3.2, (1, .88, .8), .2, target=e)
    if PORT:
        camera(e+Vector((-.02, -2.75, -.12)), e+Vector((.0, 0, -.20)), 75, focus=e, fstop=1.8)
    else:
        camera(e+Vector((-.02, -2.80, -.14)), e+Vector((0, 0, -.20)), float(arg('lens', 63)), focus=e, fstop=1.8, shift=(.0, 0))
    sc.view_settings.exposure = float(arg('ev', .1))
    out = arg('out', W2+'/ren/mcbibbims.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): who.mask(out[:-4], w, h)
