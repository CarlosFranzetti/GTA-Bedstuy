"""(6) Berserker Berkshire at golden hour against a big brick wall, his hand on the handle of the cart of screens.
python p4_berserker.py out=x.png [port=1] [s=32] [pct=100] [mask=1]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
from PIL import Image, ImageDraw, ImageFilter
sc = reset(); rng = random.Random(71); PORT = bool(arg('port'))
Person.card_tint = (.45, .42, .40); Person.pore = .45; Person.shine = .14
who = Cameo('berserker', bald_cards=True, skin_bones=('Hand', 'Finger', 'Forearm'), sss=.18); p = who.body
YAW = float(arg('yaw', -12))
p.place((0, 0, 0), YAW)
yaw = rad(YAW); F = Vector((math.sin(yaw), -math.cos(yaw), 0)); Lf = Vector((math.cos(yaw), math.sin(yaw), 0)); UP = Vector((0, 0, 1))
p.turn('Pelvis', (0, 1, 0), -3); p.turn('Spine', (0, 1, 0), 4)
f = p.head_of('L Foot'); p.leg_to('L', (f.x+.09, f.y-.10, f.z), (.15, -1, 0))
p.turn('Spine1', 'z', 6); p.turn('Neck', 'z', 3); p.turn('Head', 'z', 7); p.turn('Head', 'x', -1); p.turn('Head', 'y', 4)
H = p.head_of('Pelvis'); S = p.head_of('R UpperArm')
# the cart's handle stands at his right hip (our left in the picture); the hand closes over the bar from above
grip = Vector((H.x-.40, H.y-.07, .955))
p.arm_to('R', grip+Vector((.030, .005, .065)), Vector((-.40, .90, .05))); p.hand('R', Vector((-.55, -.25, -.80)), Vector((0, 0, -1))); p.curl('R', (46, 54, 60, 66), 22)
# the left thumb rests in the trousers' pocket
p.arm_to('L', H+Lf*.215+F*.035-UP*.03, Lf*1-F*.5); p.hand('L', -UP+F*.1-Lf*.3, -Lf-F*.15); p.curl('L', (22, 30, 36, 42), 10)
who.attach(); hp = who.head
hp.face(EyeBlinkLeft=.10, EyeBlinkRight=.10, EyeSquintLeft=.34, EyeSquintRight=.38, MouthSmileLeft=.34, MouthSmileRight=.40, BrowOuterUpLeft=.14, CheekSquintLeft=.22, CheekSquintRight=.22)

def screen_picture():
    """what his screens show: a brick wall with a man and a cart (as friendsCart.ts draws it)"""
    path = W2+'/out/screen.png'; w, h = 640, 400
    bg = Image.open(glob.glob(f'{W}/ph/red_brick/*olor*')[0]).convert('RGB').resize((520, 520)).crop((0, 100, 520, 420))
    c = Image.new('RGB', (w, h), (232, 232, 234)); d = ImageDraw.Draw(c); d.rectangle((0, 0, w, 28), fill=(38, 40, 43))
    for i in range(3): d.ellipse((12+i*22, 8, 24+i*22, 20), fill=(110, 112, 116))
    pic = bg.point(lambda v: min(255, int(v*1.25))); q = ImageDraw.Draw(pic)
    q.rectangle((0, 250, 520, 320), fill=(120, 100, 80))
    k = (22, 23, 26)
    for y0, y1 in ((168, 178), (222, 240)): q.rounded_rectangle((250, y0, 420, y1), 3, fill=k)
    for x in (256, 408): q.rectangle((x, 130, x+7, 262), fill=k)
    q.rounded_rectangle((270, 96, 372, 160), 4, fill=(230, 232, 236), outline=k, width=7)
    for x in (270, 400): q.ellipse((x-6, 248, x+30, 284), fill=k); q.ellipse((x+6, 260, x+18, 272), fill=(150, 150, 154))
    q.rounded_rectangle((128, 100, 196, 196), 18, fill=(82, 72, 64)); q.ellipse((140, 56, 184, 104), fill=(196, 148, 116)); q.chord((140, 54, 184, 100), 180, 360, fill=(30, 24, 22))
    q.rectangle((136, 190, 158, 274), fill=(24, 24, 27)); q.rectangle((168, 190, 190, 274), fill=(24, 24, 27)); q.line((188, 118, 238, 150, 252, 172), fill=(82, 72, 64), width=18)
    for x in (130, 166): q.rounded_rectangle((x, 268, x+34, 282), 6, fill=(36, 190, 180))
    shot = W2+'/out/screen_shot.png'      # a crop of a first render of this very scene, when there is one: a wall, a man and a cart
    if os.path.exists(shot): pic = Image.open(shot).convert('RGB')
    c.paste(pic.resize((w-60, h-70), Image.LANCZOS), (30, 48)); c.save(path); return path

def cart(at, spin):
    """the game's cart (src/game/npc/friendsCart.ts) rebuilt: handle at `at`, the frame running to our left (turned back by `spin`)"""
    g = D.objects.new('cart', None); sc.collection.objects.link(g); parts = []
    black = flat('cblack', (.009, .010, .011), .38, .5); rubber = flat('crub', (.006, .006, .006), .85); steel = flat('csteel', (.33, .34, .36), .3, .9)
    base = Matrix.Rotation(math.pi/2, 4, 'X')      # the game's y-up to ours
    def add(o, m): o.parent = g; o.matrix_basis = base @ m; parts.append(o); return o
    def bx(w, h, d, mat, x, y, z, bev=.004, m=None):
        o = box(-w/2, -h/2, -d/2, w/2, h/2, d/2, mat, min(bev, min(w, h, d)*.4)); return add(o, (m or Matrix.Translation((x, y, z))))
    def rod(r, ln, mat, x, y, z, axis='y'):
        o = lathe([(0, -ln/2), (r, -ln/2), (r, ln/2), (0, ln/2)], mat, 24); R = dict(y=Matrix.Rotation(-math.pi/2, 4, 'X'), x=Matrix.Rotation(math.pi/2, 4, 'Y'), z=Matrix())[axis]; return add(o, Matrix.Translation((x, y, z)) @ R)
    for y, h in ((.4, .13), (.9, .07)):
        bx(.6, .02, 1.08, black, 0, y, .75)
        for s in (-1, 1): bx(.02, h, 1.1, black, s*.3, y+h/2, .75); bx(.6, h, .02, black, 0, y+h/2, .75+s*.54)
    for x in (-.27, .27):
        for z in (.26, 1.24): rod(.019, .6, black, x, .66, z)
    for x in (-.31, .31):
        for z in (.36, 1.14):
            t = [];
            prof = [(.105+.047*math.cos(a), .047*math.sin(a)) for a in np.linspace(0, 2*math.pi, 24)]
            add(lathe(prof, rubber, 40), Matrix.Translation((x, .152, z)) @ Matrix.Rotation(math.pi/2, 4, 'Y'))
            rod(.064, .05, black, x, .152, z, 'x'); rod(.02, .07, steel, x, .152, z, 'x'); bx(.05, .1, .05, black, x*.86, .35, z)
    rod(.016, .4, rubber, 0, .95, .1, 'x')
    for x in (-.2, .2): rod(.013, .16, black, x, .95, .18, 'z')
    sm, nt = material('screens'); tx = nt.add('ShaderNodeTexImage', image=img(screen_picture())); nt.p.inputs['Base Color'].default_value = (.01, .01, .012, 1); nt.p.inputs['Roughness'].default_value = .12
    nt.l.new(tx.outputs[0], nt.p.inputs['Emission Color']); nt.p.inputs['Emission Strength'].default_value = float(arg('glow', 1.1))
    def screen(w, h, x, y, z, ya, tilt=0.0):
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ya, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X')
        bx(w, h, .025, black, 0, 0, 0, .006, M)
        a, b = w/2-.014, h/2-.014; o = obj('pane', [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [(0, 1, 2, 3)], sm); uv = o.data.uv_layers.new(name='u')
        for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q
        add(o, M @ Matrix.Translation((0, 0, .0135)))
    o_ = math.pi/2
    rod(.018, .55, black, -.12, 1.15, .62); screen(.62, .38, -.08, 1.5, .62, o_, -.03); rod(.012, .3, black, -.05, 1.08, 1.12)
    screen(.36, .23, .02, 1.32, 1.1, o_, -.16); bx(.26, .014, .38, black, .12, 1.2, 1.1); screen(.27, .2, .2, 1.05, .72, o_, -.28); screen(.17, .25, .22, 1.16, .24, o_+.25, -.1)
    bx(.12, .012, .42, flat('lap', (.55, .56, .58), .3, .8), .2, .945, .98); bx(.24, .17, .2, flat('batt', (.23, .21, .17), .6), .02, .51, 1.12, .02)
    bag = [(0, -.094)]+[(.187*math.cos(a), .094*math.sin(a)) for a in np.linspace(-math.pi/2, math.pi/2, 12)[1:]]
    add(lathe(bag, flat('bag', (.008, .008, .01), .9), 32), Matrix.Translation((0, .5, .68)) @ Matrix.Rotation(-math.pi/2, 4, 'X') @ Matrix.Diagonal((1, 1.5, 1, 1)))
    for col, pts in (((.75, .18, .02), ((.29, .98, 1.2), (.34, .7, 1.26), (.33, .35, 1.32), (.3, .44, 1.05))), ((.6, .6, .6), ((.2, .96, .4), (.33, .75, .46), (.24, .52, .62))), ((.006, .006, .006), ((-.08, 1.33, .62), (.05, 1.1, .8), (.1, .95, 1.05)))):
        o = tube(pts, .006, flat('cable', col, .5)); add(o, Matrix())
    # the frame's length (game z) runs to -x, the screens' side (game +x) toward the camera
    R = Matrix.Rotation(rad(spin), 4, 'Z') @ Matrix.Rotation(-math.pi/2, 4, 'Z')
    g.matrix_world = Matrix.Translation(Vector((at.x, at.y, 0))) @ R @ Matrix.Translation((0, .1, 0))
    update(); return parts

if __name__ == '__main__':
    e = (hp.head_of('LEye')+hp.head_of('REye'))/2
    cart(grip, float(arg('spin', -22 if not PORT else -52)))
    # short beard with grey in it, and short black hair grown over the painted scalp (the maker's cards stand up in a ragged crest)
    side = np.array((hp.head_of('LEye')-hp.head_of('REye')).normalized()); fwd = np.array(hp.eye_fwd()); ex = np.array(e)-np.array(hp.head_of('MUpperLip'))
    lips = lambda q: (np.abs(q @ side) < .027) & (q[:, 2] > -.014) & (q[:, 2] < .006)
    ragged = np.random.default_rng(3)      # the cheek line thins out, it is not ruled
    jaw = lambda q: ((q[:, 2] < -.004+.020*ragged.random(len(q))**2) | ((np.abs(q @ side) < .030) & (q[:, 2] < .019))) & (q[:, 2] > -.07) & (np.abs(q @ side) < .070) & (q @ fwd > -.075) & ~lips(q)
    beard(hp, n=150000, seed=5, thr=.80, length=(.003, .0065), melanin=.93, region=jaw)
    beard(hp, n=30000, seed=8, thr=.80, length=(.0035, .0072), melanin=.03, region=jaw)
    crown = lambda q: ((q[:, 2] > ex[2]+.062) | ((q[:, 2] > ex[2]+.02) & (q @ fwd < -.06)))
    beard(hp, n=90000, seed=9, thr=.30, length=(.005, .011), melanin=1.0, down=-.25, region=crown)
    M = mats()
    brick = textured('bigbrick', f'{W}/ph/red_brick/red_brick', scale=2.0, sat=.95, val=.85, rough=.85)
    stone = textured('lintel', f'{W}/ph/old_sandstone_02/old_sandstone_02', scale=1.4, tint=(.75, .62, .48))
    walk = textured('gwalk', f'{W}/ph/concrete_pavement_02/concrete_pavement_02', scale=2.4, val=.75, sat=.6)
    WY = float(arg('wy', 2.1))
    box(-12, WY, 0, 12, WY+.3, 8, brick); box(-12, -10, -.3, 12, WY+.3, 0, walk)
    for x0 in (-3.3, 1.55):      # two tall windows, one each side of him, far enough to go soft
        box(x0, WY-.02, .9, x0+1.0, WY, 2.75, flat('wg', (.010, .012, .016), .08))
        for a, b, c, d in ((x0-.05, .9, x0+.03, 2.75), (x0+.97, .9, x0+1.05, 2.75), (x0+.48, .9, x0+.52, 2.75), (x0, 1.8, x0+1.0, 1.85), (x0, 2.7, x0+1.0, 2.75)): box(a, WY-.06, b, c, WY, d, flat('wfr', (.035, .03, .028), .5), .006)
        box(x0-.12, WY-.14, 2.75, x0+1.12, WY, 2.98, stone, .02); box(x0-.1, WY-.16, .76, x0+1.1, WY, .9, stone, .02)
    tube([(1.22, WY-.08, 0), (1.22, WY-.08, 6)], .045, flat('pipe', (.04, .035, .03), .5, .6))
    # golden hour: a low orange sun from the front left, the open sky as cool fill
    world('venice_sunset', float(arg('sky', .28)), float(arg('rot', 0)), sat=.8)
    travel = lambda v: dict(target=Vector((0, 0, 10))+Vector(v))
    light('SUN', (0, 0, 10), float(arg('sun', 7.0)), (1, .46, .15), rad(1.0), **travel((.80, .42, -.36)))
    box(-7.0, -1.0, 1.9, -6.8, 1.2, 7, flat('neighbour', (.02, .01, .01), .9))      # the house next door: its shade lies across the top of the wall
    light('AREA', e+Vector((-1.1, -.9, .25)), 14, (1, .66, .38), .6, target=e+Vector((0, 0, -.1)))
    light('AREA', e+Vector((1.0, .55, .35)), 36, (1, .58, .22), .3, target=e+Vector((0, 0, -.1)))
    light('AREA', e+Vector((1.3, -1.0, -.1)), 6, (.60, .70, 1.0), 1.2, target=e+Vector((0, 0, -.3)))
    light('AREA', e+Vector((-.3, -1.6, .15)), 1.5, (1, .9, .78), .1, target=e)
    if PORT:
        camera(e+Vector((-.42, -3.60, -.02)), e+Vector((-.19, 0, -.34)), 72, focus=e, fstop=1.6)
    else:
        camera(e+Vector((-.42, -3.05, .0)), e+Vector((-.36, 0, -.35)), float(arg('lens', 58)), focus=e, fstop=1.6)
    for m_ in D.materials:
        if m_.name.startswith('eyeball'): m_.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .08
    sc.view_settings.exposure = float(arg('ev', .1))
    out = arg('out', W2+'/ren/berserker.png'); w, h = (1080, 1920) if PORT else (1920, 1080)
    render(out, w, h, int(arg('s', 32)), int(arg('pct', 40)))
    if arg('mask'): who.mask(out[:-4], w, h)
