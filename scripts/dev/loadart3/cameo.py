"""LOADART6: a baked cameo (Los Fiesta, Berserker Berkshire, McBibbims) as a posable person for a loading picture. The body and head are
the maker's facial files (finger bones, eyelids), wearing the pictures our bake paints, at the maker's own size, with our change of shape.
First: DUMP=<W>/dump node scripts/rocketbox-bake.mjs <W>/src <W>/thrown LosFiesta_Male Berserker_Male McBibbims_Male"""
import os, glob, json, shutil
from street import *
from mathutils import kdtree
import random
W2 = os.environ.get('LOADART6', os.path.dirname(ROOT)+'/loadart6')
PEOPLE = dict(      # our name: the baked name, the body avatar, the head avatar (None: its own)
    los=('LosFiesta_Male', 'Male_Adult_10', 'Male_Adult_20'), berserker=('Berserker_Male', 'Male_Adult_20', 'Male_Adult_08'),
    mcbibbims=('McBibbims_Male', 'Delivery_Male_01', None))
WHERE = {'Male_Adult_08': W2+'/rb/dl08', 'Male_Adult_10': ROOT+'/rb/Adults/Male_Adult_10', 'Male_Adult_20': ROOT+'/rb/Adults/Male_Adult_20',
         'Delivery_Male_01': ROOT+'/rb/Professions/Delivery_Male_01'}

def folder(name, avatar, part, paint):
    """a folder `Person` can read: the maker's files linked in, our painted pictures beside them as *_fix.png"""
    d = f'{W2}/rb/{name}_{part}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d+'/Export'); os.makedirs(d+'/Textures')
    for f in glob.glob(WHERE[avatar]+'/Export/*_facial.fbx'): os.symlink(f, d+'/Export/'+os.path.basename(f))
    for f in glob.glob(WHERE[avatar]+'/Textures/*.tga'): os.symlink(f, d+'/Textures/'+os.path.basename(f))
    pre = os.path.basename(glob.glob(d+'/Textures/*_head_color.tga')[0]).replace('_head_color.tga', '')
    for kind, src in paint.items():
        shutil.copy(src, f'{d}/Textures/{pre}_{kind}_color_fix.png')
        if not os.path.exists(f'{d}/Textures/{pre}_{kind}_color.tga'): shutil.copy(src, f'{d}/Textures/{pre}_{kind}_color.tga')
    return os.path.relpath(d, ROOT+'/rb')

def gone():
    m = D.materials.get('gone')
    if not m:
        m, nt = material('gone'); t = nt.add('ShaderNodeBsdfTransparent'); nt.l.new(t.outputs[0], nt.out.inputs[0])
    return m

def drop(p, names):
    """the polygons of these materials are not drawn"""
    for o in p.meshes:
        me = o.data; ids = [i for i, m in enumerate(me.materials) if m.name.split('.')[0] in names]; me.materials.append(gone()); g = len(me.materials)-1
        for f in me.polygons:
            if f.material_index in ids: f.material_index = g

def reshape(p, dump):
    """our bake's change of shape, carried to the maker's mesh: nearest point of the baked copy, matched by the left eye"""
    pts, delta = [], []
    for k in dump['orig']:
        a = np.array(dump['orig'][k]).reshape(-1, 3); b = np.array(dump['shaped'][k]).reshape(-1, 3); pts.append(a); delta.append(b-a)
    pts = np.concatenate(pts); delta = np.concatenate(delta)
    tree = kdtree.KDTree(len(pts))
    for i, q in enumerate(pts): tree.insert(q, i)
    tree.balance()
    eye = p.head_of('LEye'); s = dump['k']*100      # baked metres per metre of the maker's file
    face = Vector([dump['face']['LEye'][c] for c in 'xyz'])
    to = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))*s      # their world (z up) to the bake's (y up, facing +z)
    back = to.inverted(); far = []
    for o in p.meshes:
        M = o.matrix_world; Mi = M.inverted().to_3x3(); basis = o.data.shape_keys.key_blocks[0].data
        move = []
        for v in basis:
            q = to @ (M @ v.co - eye) + face; _, i, d = tree.find(q); far.append(d)
            move.append(Mi @ (back @ Vector(delta[i])) if d < .02 else Vector())
        for kb in o.data.shape_keys.key_blocks:
            for j, v in enumerate(kb.data): v.co = v.co + move[j]
        o.data.update()
    print('DBG reshape: mean distance to the baked copy', round(float(np.mean(far)), 5), 'share off', round(float(np.mean(np.array(far) > .02)), 3))
    update()

class Cameo:
    def __init__(s, who, **kw):
        name, body, head = PEOPLE[who]; dump = json.load(open(f'{W2}/dump/{name}.json')); pic = lambda k: f'{W2}/dump/{name}-{k}.png'
        s.dump, s.name = dump, name
        if head:
            s.body = Person(folder(who, body, 'body', dict(body=pic('body'))), **kw)
            paint = dict(head=pic('head'))
            if os.path.exists(pic('opacity')): paint['opacity'] = pic('opacity')
            s.head = Person(folder(who, head, 'head', paint), **kw)
            reshape(s.body, dump); reshape(s.head, dump)
            drop(s.body, ('p_head', 'cards', 'eyeball')); drop(s.head, ('p_body',))
        else:
            paint = {k: pic(k) for k in ('body', 'head', 'opacity') if os.path.exists(pic(k))}
            s.body = s.head = Person(folder(who, body, 'body', paint), **kw)
            reshape(s.body, dump)
        s.rest = {b.name: (s.body.arm.matrix_world @ b.matrix).copy() for b in s.body.arm.pose.bones}
        s.body.rest_wrist = {sd: s.rest[f'Bip01 {sd} Hand'].translation.copy() for sd in 'LR'}
    def attach(s):
        """after the body is posed: the head's own rig is carried, rigid, onto the body's head bone"""
        if s.head is s.body: return
        def frame(p):
            update(); M = p.arm.matrix_world @ p.pb('Head').matrix
            return Matrix.LocRotScale(M.translation, M.to_quaternion(), None)
        s.head.root.matrix_world = frame(s.body) @ frame(s.head).inverted() @ s.head.root.matrix_world; update()
    def mask(s, out, w, h):
        hp = s.head; own = hp.meshes
        if hp is not s.body: hp.meshes = own+s.body.meshes+getattr(s, 'extra', [])
        else: hp.meshes = own+getattr(s, 'extra', [])
        masks(out, hp, w, h); hp.meshes = own

# the pieces our bake adds in code (McBibbims's coat, hat and the rest), posed with the maker's skeleton
BONES = {1: 'Pelvis', 2: 'Spine', 3: 'Head', 4: 'L UpperArm', 5: 'L Forearm', 6: 'R UpperArm', 7: 'R Forearm', 8: 'L Thigh', 9: 'L Calf', 10: 'R Thigh', 11: 'R Calf', 12: 'L Foot', 13: 'R Foot'}
ENDS = {4: 5, 5: 'handL', 6: 7, 7: 'handR', 8: 9, 9: 12, 10: 11, 11: 13}
def pieces(s, mats):
    """`mats`: swatch name -> material. Returns the objects, built in the pose the body holds now."""
    p = s.body; k = json.load(open(f'{W2}/dump/{s.name}-kit.json')); eye = s.rest['Bip01 LEye'].translation; sc_ = s.dump['k']*100
    face = Vector([s.dump['face']['LEye'][c] for c in 'xyz']); to = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))*sc_; back = to.inverted()
    world_of = lambda q: back @ (Vector(q)-face) + eye
    J = {}
    for key, v in k['joints'].items(): J[int(key) if key.isdigit() else key] = world_of([v[c] for c in 'xyz'])
    # our bake's 'L' is the figure's left after its half turn: take each limb from the bone on the same side
    side = {}
    for i, n in BONES.items():
        if i not in J: continue
        if n[:2] in ('L ', 'R '):
            other = ('R ' if n[0] == 'L' else 'L ')+n[2:]
            a, b = s.rest['Bip01 '+n].translation, s.rest['Bip01 '+other].translation
            side[i] = n if abs(a.x-J[i].x) <= abs(b.x-J[i].x) else other
        else: side[i] = n
    def child(n):
        part = n[2:]; nxt = dict(UpperArm='Forearm', Forearm='Hand', Thigh='Calf', Calf='Foot').get(part)
        return n[:2]+nxt if nxt else None
    T = {}
    for i, n in side.items():
        b = p.pb(n); M = p.arm.matrix_world @ b.matrix; R0 = s.rest['Bip01 '+n]
        c = child(n)
        if c and i in ENDS and ENDS[i] in J:
            a = J[ENDS[i]]-J[i]; d = p.head_of(c)-p.head_of(n); R = a.rotation_difference(d).to_matrix().to_4x4(); ln = d.length/max(a.length, 1e-6)
        else: R = (M.to_quaternion() @ R0.to_quaternion().inverted()).to_matrix().to_4x4()
        # the joint of our bake goes where the maker's joint went
        T[i] = Matrix.Translation(M.translation) @ R @ Matrix.Translation(-J[i])
    P = np.array(k['pos']).reshape(-1, 3); ji = np.array(k['ji']).reshape(-1, 4); jw = np.array(k['jw']).reshape(-1, 4)
    uv = np.array(k['uv']).reshape(-1, 2); tris = np.array(k['tris']).reshape(-1, 3); rx, ry, rw, rh = k['rect']; AW, AH = k['atlas']
    px = (uv*[AW, AH]-[rx, ry])*[256/rw, 384/rh]
    SW = dict(coat=[2, 2, 254, 222], sleeve=[2, 228, 150, 332], dark=[154, 228, 200, 280], felt=[204, 228, 254, 280], band=[154, 286, 180, 332], frame=[184, 286, 212, 332], lens=[218, 286, 254, 332],      # rocketbox-mcbibbims.mjs
              gold=[2, 338, 40, 374], brass=[46, 338, 84, 374], lining=[90, 338, 200, 374], flap=[206, 338, 254, 374])
    V = {}
    def place(v):
        if v not in V:
            q = world_of(P[v]); out = Vector(); tot = 0
            for c in range(4):
                i, w = int(ji[v, c]), float(jw[v, c])
                if w <= 0: continue
                out += (T.get(i) or T[1]) @ q * w; tot += w
            V[v] = out/tot
        return V[v]
    by = {}
    for t in tris:
        m = px[t].mean(0); name = 'other'
        for n, (x0, y0, x1, y1) in SW.items():
            if x0-3 <= m[0] <= x1+3 and y0-3 <= m[1] <= y1+3: name = n; break
        by.setdefault(name, []).append(t)
    out = []
    # the coat is one soft thing and the hat another: welded and smoothed; glasses, chain and snaps stay as made
    groups = dict(coat=('coat', 'sleeve', 'flap', 'lining', 'dark'), hat=('felt', 'band'))
    for g, names in list(groups.items())+[(n, (n,)) for n in by if not any(n in v for v in groups.values())]:
        ts = [(t, n) for n in names for t in by.get(n, [])]
        if not ts: continue
        used = sorted({int(v) for t, _ in ts for v in t}); at = {v: i for i, v in enumerate(used)}
        slots = [n for n in names if n in by]
        o = obj('kit_'+g, [tuple(place(v)) for v in used], [tuple(at[int(v)] for v in t) for t, _ in ts], None, True)
        for n in slots: o.data.materials.append(mats.get(n) or mats['other'])
        for f, (_, n) in zip(o.data.polygons, ts): f.material_index = slots.index(n)
        if g in groups:
            import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bm.to_mesh(o.data); bm.free()
            md = o.modifiers.new('soft', 'SUBSURF'); md.levels = 2; md.render_levels = 2
        print('DBG kit', g, len(ts)); out.append(o)
    # the shirt's arms are inside the sleeves: what the coat covers is not drawn (the cuff and hand stay)
    for o in p.meshes:
        me = o.data; names = {g.index: g.name for g in o.vertex_groups}; me.materials.append(gone()); g = len(me.materials)-1
        M = o.matrix_world; wrist = {sd: p.rest_wrist[sd] for sd in 'LR'}
        under = [sum(x.weight for x in v.groups if names[x.group].endswith(('UpperArm', 'Forearm'))) > .55 and min((M @ v.co - wrist[sd]).length for sd in 'LR') > .085 for v in me.vertices]
        n = 0
        for f in me.polygons:
            if all(under[i] for i in f.vertices): f.material_index = g; n += 1
        print('DBG covered', n)
    s.extra = out
    return out
