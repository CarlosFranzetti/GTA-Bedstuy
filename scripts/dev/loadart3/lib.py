"""LOADART3: helpers for the painted loading pictures (Blender's bpy wheel, Cycles on the CPU).
People: Microsoft Rocketbox avatars (MIT). Textures: Poly Haven and ambientCG (CC0). Cars: see LOADART3.md."""
import bpy, math, os, sys, glob
import numpy as np
from mathutils import Matrix, Vector, Quaternion
ROOT = os.environ.get('LOADART3', '/tmp/claude-0/s/790617274491/scratchpad/loadart3')
S = os.path.dirname(ROOT)
D = bpy.data
rad = math.radians

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 6; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
    sc.view_settings.view_transform = 'AgX'
    return sc

def update(): bpy.context.view_layer.update()

# ---- nodes
def img(path, data=False):
    im = D.images.load(path, check_existing=True)
    if data: im.colorspace_settings.name = 'Non-Color'
    return im

class NT:
    """tiny node builder"""
    def __init__(s, tree): s.t = tree; s.n = tree.nodes; s.l = tree.links
    def add(s, kind, **kw):
        n = s.n.new(kind); ins = kw.pop('ins', {})
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in ins.items():
            sock = n.inputs[k]
            if hasattr(v, 'links') or isinstance(v, bpy.types.NodeSocket): s.l.new(v, sock)
            else: sock.default_value = v
        return n
    def math(s, op, a, b=0.0, clamp=False):
        n = s.n.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, bpy.types.NodeSocket): s.l.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def mix(s, f, a, b, blend='MIX'):
        n = s.n.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): s.l.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v if i == 0 or len(v) == 4 else (*v, 1)
        return n.outputs[2]
    def ramp(s, f, a, b):
        n = s.n.new('ShaderNodeMapRange'); n.clamp = True
        s.l.new(f, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b
        return n.outputs[0]

def material(name):
    m = D.materials.new(name); m.use_nodes = True
    nt = NT(m.node_tree); nt.n.clear()
    out = nt.add('ShaderNodeOutputMaterial'); p = nt.add('ShaderNodeBsdfPrincipled')
    nt.l.new(p.outputs[0], out.inputs[0]); nt.p = p; nt.out = out
    return m, nt

def flat(name, col, rough=.5, metal=0, emit=0, ecol=None, **kw):
    m, nt = material(name); p = nt.p
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = (*(ecol or col), 1); p.inputs['Emission Strength'].default_value = emit
    for k, v in kw.items(): p.inputs[k.replace('_', ' ')].default_value = v
    return m

def textured(name, base, scale=1.0, tint=None, sat=1, val=1, rough=1.0, bump=1.0, wet=0.0, world=True):
    """CC0 photo texture set by path stem, mapped in metres (object box projection)."""
    m, nt = material(name)
    if world:
        co = nt.add('ShaderNodeNewGeometry').outputs['Position']
    else: co = nt.add('ShaderNodeTexCoord').outputs['Object']
    mp = nt.add('ShaderNodeMapping', ins={'Vector': co, 'Scale': (1/scale,)*3}).outputs[0]
    def tx(kind, data):
        c = [f for f in glob.glob(base + '*') if kind in f.lower()]
        if not c: return None
        return nt.add('ShaderNodeTexImage', image=img(c[0], data), projection='BOX', projection_blend=.2, ins={'Vector': mp})
    c = tx('_color', False); col = c.outputs[0]
    col = nt.add('ShaderNodeHueSaturation', ins={'Saturation': sat, 'Value': val, 'Color': col}).outputs[0]
    if tint: col = nt.mix(1.0, col, tint, 'MULTIPLY')
    r = tx('_rough', True); ro = r.outputs[0] if r else None
    if ro: ro = nt.math('MULTIPLY', ro, rough, True)
    # box-projected bump from the picture itself (tangent maps do not survive box projection)
    h = nt.add('ShaderNodeRGBToBW', ins={'Color': c.outputs[0]}).outputs[0]
    if wet:
        n = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': .55, 'Detail': 3.0, 'Roughness': .55}).outputs[0]
        mask = nt.ramp(n, .44, .56)            # puddles
        mask = nt.math('MULTIPLY', mask, wet)
        ro = nt.math('ADD', nt.math('MULTIPLY', nt.math('SUBTRACT', 1, mask), nt.math('MULTIPLY', ro, .42)), .035)
        col = nt.mix(.55, col, (.0, .0, .0))
        bump_s = nt.math('MULTIPLY', nt.math('SUBTRACT', 1, mask), bump)
        nt.p.inputs['Specular IOR Level'].default_value = .6
    else: bump_s = bump
    b = nt.add('ShaderNodeBump', ins={'Height': h, 'Strength': bump_s, 'Distance': .012})
    nt.l.new(col, nt.p.inputs['Base Color'])
    if ro: nt.l.new(ro, nt.p.inputs['Roughness'])
    nt.l.new(b.outputs[0], nt.p.inputs['Normal'])
    return m

# ---- objects
def obj(name, verts, faces, mat=None, smooth=False):
    me = D.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    return o

def box(x0, y0, z0, x1, y1, z1, mat, bevel=0, name='box'):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(name, v, f, mat)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; o.data.shade_smooth()
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o

def lathe(profile, mat, seg=64, name='lathe', at=(0, 0, 0)):
    v = []; f = []
    for r, z in profile:
        for i in range(seg): a = 2*math.pi*i/seg; v.append((r*math.cos(a)+at[0], r*math.sin(a)+at[1], z+at[2]))
    for j in range(len(profile)-1):
        for i in range(seg): k = (i+1) % seg; f.append((j*seg+i, j*seg+k, (j+1)*seg+k, (j+1)*seg+i))
    o = obj(name, v, f, mat, True); return o

def tube(pts, r, mat, name='tube'):
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u = True; sp.order_u = 3
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(mat); return o

def light(kind, loc, energy, col=(1, 1, 1), size=1.0, target=None, **kw):
    l = D.lights.new('l', kind); l.energy = energy; l.color = col
    if kind == 'AREA': l.size = size
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    for k, v in kw.items(): setattr(l, k, v)
    o = D.objects.new('light', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    if target is not None: o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

def camera(loc, target, lens, focus=None, fstop=2.0, roll=0, shift=(0, 0)):
    c = D.cameras.new('cam'); c.lens = lens; c.sensor_width = 36; c.shift_x, c.shift_y = shift; c.clip_end = 500
    o = D.objects.new('cam', c); sc = bpy.context.scene; sc.collection.objects.link(o); sc.camera = o
    o.location = loc; q = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), rad(roll)); o.rotation_euler = q.to_euler()
    if focus is not None:
        c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus)-Vector(loc)).length; c.dof.aperture_fstop = fstop; c.dof.aperture_blades = 7
    return o

def world(hdr=None, strength=1.0, rot=0, sat=1, tint=(1, 1, 1), cam=None):
    w = D.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = NT(w.node_tree); nt.n.clear()
    out = nt.add('ShaderNodeOutputWorld')
    if hdr:
        co = nt.add('ShaderNodeTexCoord').outputs['Generated']
        mp = nt.add('ShaderNodeMapping', ins={'Vector': co, 'Rotation': (0, 0, rad(rot))}).outputs[0]
        c = nt.add('ShaderNodeTexEnvironment', image=img(f'{ROOT}/hdri/{hdr}_2k.hdr'), ins={'Vector': mp}).outputs[0]
        c = nt.add('ShaderNodeHueSaturation', ins={'Saturation': sat, 'Color': c}).outputs[0]
        c = nt.mix(1, c, tint, 'MULTIPLY')
        b = nt.add('ShaderNodeBackground', ins={'Color': c, 'Strength': strength})
    else: b = nt.add('ShaderNodeBackground', ins={'Color': (*tint, 1), 'Strength': strength})
    if cam:
        b2 = nt.add('ShaderNodeBackground', ins={'Color': (*cam[0], 1), 'Strength': cam[1]})
        lp = nt.add('ShaderNodeLightPath').outputs['Is Camera Ray']
        mx = nt.add('ShaderNodeMixShader', ins={0: lp, 1: b.outputs[0], 2: b2.outputs[0]}); b = mx
    nt.l.new(b.outputs[0], out.inputs[0])

# ---- people
class Person:
    card_tint = (.22, .2, .2)   # the hair cards' picture is multiplied by this
    bald_cards = False       # True: the maker's hair cards vanish (lashes stay) and `curls` alone make the hair
    pore = .0                # extra pores on the head's skin (LOADART5)
    shine = .0               # extra small shine on the head's skin (roughness down in patches)
    def __init__(s, path, bald_cards=False, skin_bones=('Hand', 'Finger'), body_fix=None, head_fix=None, sss=.16, subdiv=2, wear=None):
        s.bald_cards = bald_cards; before = set(D.objects)
        fbx = glob.glob(f'{ROOT}/rb/{path}/Export/*_facial.fbx')[0]
        bpy.ops.wm.fbx_import(filepath=fbx, use_anim=False, use_custom_normals=False)
        new = [o for o in D.objects if o not in before]
        s.arm = [o for o in new if o.type == 'ARMATURE'][0]
        s.meshes = [o for o in new if o.type == 'MESH']
        s.path = path; s.tex = glob.glob(f'{ROOT}/rb/{path}/Textures/*_head_color.tga')[0].replace('_head_color.tga', '')
        s.root = D.objects.new('root', None); bpy.context.scene.collection.objects.link(s.root)
        s.arm.parent = s.root
        for o in s.meshes: s._mesh(o, skin_bones, sss, body_fix, head_fix, subdiv)
        update()
    def _mesh(s, o, skin_bones, sss, body_fix, head_fix, subdiv):
        me = o.data; me.shade_smooth()
        names = {g.index: g.name for g in o.vertex_groups}
        skin = np.zeros(len(me.vertices)); eye = np.zeros(len(me.vertices))
        for v in me.vertices:
            for g in v.groups:
                n = names[g.group]
                if any(b in n for b in skin_bones): skin[v.index] += g.weight
                if n.endswith('Eye'): eye[v.index] += g.weight
        a = me.attributes.new('skin', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.clip(skin, 0, 1))
        me.materials.append(s._eye()); ei = len(me.materials)-1
        for p in me.polygons:
            if all(eye[i] > .9 for i in p.vertices): p.material_index = ei
        update(); es = [np.array(s.head_of('LEye')), np.array(s.head_of('REye'))]; M = np.array(o.matrix_world); co = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = np.c_[co.reshape(-1, 3), np.ones(len(co)//3)] @ M.T
        la = np.min([np.linalg.norm(co[:, :3]-e, axis=1) for e in es], axis=0) < .042; a = me.attributes.new('lash', 'FLOAT', 'POINT'); a.data.foreach_set('value', la.astype('f'))
        s.eye_verts = [i for i in range(len(eye)) if eye[i] > .9]
        for i, m in enumerate(me.materials):
            n = m.name.lower()
            if 'eyeball' in n: continue
            if 'opacity' in n: me.materials[i] = s._cards()
            elif 'head' in n: me.materials[i] = s._skin('head', sss, head_fix)
            else: me.materials[i] = s._skin('body', sss, body_fix)
        md = o.modifiers.new('sub', 'SUBSURF'); md.levels = 0; md.render_levels = subdiv; md.use_creases = False
        md.uv_smooth = 'PRESERVE_BOUNDARIES'
    def _t(s, nt, kind, data=False, uv=None):
        p = f'{s.tex}_{kind}.tga'; q = p.replace('.tga', '_fix.png'); p = q if os.path.exists(q) else p
        return nt.add('ShaderNodeTexImage', image=img(p, data), interpolation='Cubic')
    def _eye(s):
        m, nt = material('eyeball'); c = s._t(nt, 'head_color')
        col = nt.add('ShaderNodeBrightContrast', ins={'Color': c.outputs[0], 'Bright': -.02, 'Contrast': .12}).outputs[0]
        col = nt.mix(1, col, (.50, .44, .40), 'MULTIPLY')      # real eyes sit in the shade of the lids
        nt.l.new(col, nt.p.inputs['Base Color']); p = nt.p.inputs
        p['Roughness'].default_value = .25; p['Coat Weight'].default_value = 1; p['Coat Roughness'].default_value = .02; p['Coat IOR'].default_value = 1.4
        p['Subsurface Weight'].default_value = .08; p['Subsurface Scale'].default_value = .004
        return m
    def _cards(s):
        m, nt = material('cards'); c = s._t(nt, 'opacity_color')
        nt.l.new(nt.mix(1, c.outputs[0], s.card_tint, 'MULTIPLY'), nt.p.inputs['Base Color']); la = nt.add('ShaderNodeAttribute', attribute_name='lash').outputs['Fac']; nt.l.new(nt.math('MULTIPLY', c.outputs[1], la if s.bald_cards else 1.0), nt.p.inputs['Alpha'])
        nt.p.inputs['Roughness'].default_value = .8; nt.p.inputs['Specular IOR Level'].default_value = .15
        return m
    def _skin(s, part, sss, fix):
        m, nt = material('p_'+part); c = s._t(nt, part+'_color'); sp = s._t(nt, part+'_specular', True); no = s._t(nt, part+'_normal', True)
        col = c.outputs[0]; co = nt.add('ShaderNodeTexCoord').outputs['Object']
        if part == 'head':
            # skin = reddish and not dark; hair, beard and cap fall out of the mask
            hsv = nt.add('ShaderNodeSeparateColor', mode='HSV', ins={0: col})
            sk = nt.math('MULTIPLY', nt.ramp(hsv.outputs[2], .16, .34), nt.ramp(hsv.outputs[1], .12, .28))
        else: sk = nt.add('ShaderNodeAttribute', attribute_name='skin').outputs['Fac']
        if fix: col = fix(nt, col, c, co)
        p = nt.p.inputs
        nt.l.new(col, p['Base Color'])
        nt.l.new(nt.math('MULTIPLY', sk, sss), p['Subsurface Weight']); p['Subsurface Radius'].default_value = (1, .35, .18); p['Subsurface Scale'].default_value = .012
        spec = nt.add('ShaderNodeRGBToBW', ins={'Color': sp.outputs[0]}).outputs[0]
        # skin .62 (matt) to .36 (oily where the maker's map is bright); cloth .88 to .6
        rs = nt.math('SUBTRACT', .60, nt.math('MULTIPLY', spec, .5)); rc = nt.math('SUBTRACT', .92, nt.math('MULTIPLY', spec, .5))
        r = nt.math('ADD', nt.math('MULTIPLY', sk, rs), nt.math('MULTIPLY', nt.math('SUBTRACT', 1, sk), rc), True)
        if part == 'head' and s.shine:
            z = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': .55, 'Detail': 3.0}).outputs[0]
            r = nt.math('SUBTRACT', r, nt.math('MULTIPLY', sk, nt.math('MULTIPLY', nt.ramp(z, .35, .68), s.shine)), True)
        nt.l.new(r, p['Roughness']); p['Specular IOR Level'].default_value = .42
        n1 = nt.add('ShaderNodeNormalMap', ins={'Color': no.outputs[0], 'Strength': 1.0}).outputs[0]
        # pores and creases on skin, weave on cloth
        po = nt.add('ShaderNodeTexVoronoi', feature='F1', ins={'Vector': co, 'Scale': 95000.0 if False else 9.5}).outputs[0]
        lum = nt.add('ShaderNodeRGBToBW', ins={'Color': c.outputs[0]}).outputs[0]
        nz = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': 7.0, 'Detail': 5.0}).outputs[0]
        h = nt.math('ADD', nt.math('MULTIPLY', lum, 1.0), nt.math('ADD', nt.math('MULTIPLY', po, .25), nt.math('MULTIPLY', nz, .35)))
        b = nt.add('ShaderNodeBump', ins={'Height': h, 'Strength': .35, 'Distance': .0016, 'Normal': n1})
        if part == 'head' and s.pore:
            fine = nt.add('ShaderNodeTexVoronoi', feature='F1', ins={'Vector': co, 'Scale': 6.5}).outputs[0]
            b = nt.add('ShaderNodeBump', ins={'Height': nt.math('ADD', nt.ramp(fine, .12, .5), nt.math('MULTIPLY', po, .5)), 'Strength': nt.math('MULTIPLY', sk, s.pore), 'Distance': .0009, 'Normal': b.outputs[0]})
        nt.l.new(b.outputs[0], p['Normal'])
        sheen = nt.math('MULTIPLY', nt.math('SUBTRACT', 1, sk), .18 if part == 'body' else .02); nt.l.new(sheen, p['Sheen Weight']); p['Sheen Roughness'].default_value = .5
        return m
    # posing, all in world space, metres
    def pb(s, n): return s.arm.pose.bones['Bip01 '+n]
    def head_of(s, n): update(); return s.arm.matrix_world @ s.pb(n).head
    def world_rot(s, n, R):
        update(); A = s.arm.matrix_world; b = s.pb(n); h = A @ b.head
        M = Matrix.Translation(h) @ R.to_4x4() @ Matrix.Translation(-h)
        b.matrix = A.inverted() @ M @ A @ b.matrix; update()
    def turn(s, n, axis, deg):
        ax = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}.get(axis, axis)
        s.world_rot(n, Matrix.Rotation(rad(deg), 3, Vector(ax)))
    def aim(s, n, child, to):
        """turn bone n so that its child's head lies toward the world point `to`"""
        a = s.head_of(child)-s.head_of(n); b = Vector(to)-s.head_of(n)
        s.world_rot(n, a.rotation_difference(b).to_matrix())
    def ik(s, a, b, c, goal, pole):
        """two-bone reach: joint c goes to `goal`, the middle joint bends toward direction `pole`"""
        A, B, C = s.head_of(a), s.head_of(b), s.head_of(c); G = Vector(goal); l1 = (B-A).length; l2 = (C-B).length
        d = G-A; L = min(d.length, (l1+l2)*.999); u = d.normalized(); p = Vector(pole); p = (p-u*p.dot(u)).normalized()
        x = (l1*l1-l2*l2+L*L)/(2*L); y = math.sqrt(max(0, l1*l1-x*x))
        s.aim(a, b, A+u*x+p*y); s.aim(b, c, A+u*L)
        return (d.length-L)
    def arm_to(s, side, goal, pole): return s.ik(f'{side} UpperArm', f'{side} Forearm', f'{side} Hand', goal, pole)
    def leg_to(s, side, goal, pole=(0, -1, .1)): return s.ik(f'{side} Thigh', f'{side} Calf', f'{side} Foot', goal, pole)
    def hand(s, side, fingers, palm=None):
        """orient a hand: `fingers` = direction the fingers point, `palm` = direction the palm faces"""
        w = f'{side} Hand'; f = (s.head_of(f'{side} Finger2')-s.head_of(w)).normalized()
        s.world_rot(w, f.rotation_difference(Vector(fingers)).to_matrix())
        if palm is not None:
            f = (s.head_of(f'{side} Finger2')-s.head_of(w)).normalized()
            k = s.head_of(f'{side} Finger1')-s.head_of(f'{side} Finger4'); n = f.cross(k).normalized()
            if side == 'L': n = -n       # palm normal: toward the curl side
            n = n * -1
            p = Vector(palm); p = (p-f*p.dot(f)).normalized(); n = (n-f*n.dot(f)).normalized()
            ang = math.atan2(n.cross(p).dot(f), n.dot(p)); s.world_rot(w, Matrix.Rotation(ang, 3, f))
    def curl(s, side, deg, thumb=15, only=None):
        for i, base in enumerate(('Finger1', 'Finger2', 'Finger3', 'Finger4')):
            d = deg[i] if isinstance(deg, (list, tuple)) else deg
            f = (s.head_of(f'{side} Finger2')-s.head_of(f'{side} Hand')).normalized(); k = (s.head_of(f'{side} Finger1')-s.head_of(f'{side} Finger4')).normalized()
            for j, g in zip(('', '1', '2'), (.9, 1.1, .8)): s.world_rot(f'{side} {base}{j}', Matrix.Rotation(rad(d*g)*(1 if side == 'R' else -1), 3, k))
        k = (s.head_of(f'{side} Finger1')-s.head_of(f'{side} Finger4')).normalized()
        for j in ('1', '2'): s.world_rot(f'{side} Finger0{j}', Matrix.Rotation(rad(thumb)*(1 if side == 'R' else -1), 3, k))
    def face(s, **kw):
        for o in s.meshes:
            for kb in o.data.shape_keys.key_blocks:
                for k, v in kw.items():
                    if kb.name.split('_')[-1] == k: kb.value = v
    def keys(s): return [k.name for k in s.meshes[0].data.shape_keys.key_blocks]
    def look(s, target):
        for e in ('L', 'R'):
            a = s.head_of(e+'Eye'); fwd = s.eye_fwd(); d = (Vector(target)-a).normalized()
            s.world_rot(e+'Eye', fwd.rotation_difference(d).to_matrix())
    def eye_fwd(s):
        """facing direction of the skull"""
        l, r, n = s.head_of('LEye'), s.head_of('REye'), s.head_of('Head'); x = (l-r).normalized(); up = ((l+r)/2-n); up = (up-x*up.dot(x)).normalized()
        f = up.cross(x) ; f = -f if f.dot(s.head_of('MNose')-n) < 0 else f
        return (Matrix.Rotation(rad(s.pitch0), 3, x) @ f).normalized()
    pitch0 = 0
    def place(s, loc, rotz=0): s.root.location = loc; s.root.rotation_euler = (0, 0, rad(rotz)); update()
    def low(s):
        dg = bpy.context.evaluated_depsgraph_get(); m = 9
        for o in s.meshes:
            e = o.evaluated_get(dg); me = e.to_mesh(); M = o.matrix_world
            co = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ np.array(M.to_3x3()).T + np.array(M.translation); m = min(m, co[:, 2].min())
        return m

LEN = dict(fairheaven80=5.2, fairheaven_cop=5.2, conquer89_pickup=5.0, sigil07=4.5, ace11=4.1, exterminator00=4.8, kiri10=4.5, canyon_taxi=5.0)
def car(name, loc, rotz, paint=None, lit=None):
    # `rotz`: 0 = as the maker's file stands
    import logging; logging.disable(logging.INFO)
    before = set(D.objects); bpy.ops.import_scene.gltf(filepath=f'{S}/hunt-cars/dl/{name}/{name}.glb')
    new = [o for o in D.objects if o not in before]; r = D.objects.new(name, None); bpy.context.scene.collection.objects.link(r)
    for o in new:
        if o.parent is None: o.parent = r
    for o in [o for o in new if 'badge' in o.name.lower() or 'numberplate' in o.name.lower()]: new.remove(o); D.objects.remove(o)
    update(); pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    lo = Vector(map(min, zip(*pts))); hi = Vector(map(max, zip(*pts)))
    r['lo'] = lo; r['hi'] = hi
    if hi.x-lo.x > hi.y-lo.y: rotz += 90        # every car lies along y at rotz 0
    k = LEN[name]/max(hi.x-lo.x, hi.y-lo.y); r.scale = (k,)*3
    r.location = Vector(loc)-Matrix.Rotation(rad(rotz), 3, 'Z') @ Vector(((lo.x+hi.x)/2*k, (lo.y+hi.y)/2*k, lo.z*k)); r.rotation_euler = (0, 0, rad(rotz)); update()
    for m in {m for o in new if o.type == 'MESH' for m in o.data.materials if m}:
        n = m.name.lower(); p = m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
        if not p: continue
        if 'body' in n and paint:
            t = NT(m.node_tree); src = p.inputs['Base Color']; c = src.links[0].from_socket if src.links else None
            t.l.new(t.mix(.12, (*paint, 1), c) if c else t.mix(0, (*paint, 1), (*paint, 1)), src)
            for a in ('Metallic', 'Roughness'):
                for l in list(p.inputs[a].links): m.node_tree.links.remove(l)
            p.inputs['Metallic'].default_value = .15; p.inputs['Roughness'].default_value = .4; p.inputs['Coat Weight'].default_value = 1; p.inputs['Coat Roughness'].default_value = .04
        if 'light' in n and lit: p.inputs['Emission Color'].default_value = (*lit[0], 1); p.inputs['Emission Strength'].default_value = lit[1]
    print('CAR', name, [round(x, 2) for x in (hi-lo)], 'objs', [(o.name, [m.name for m in o.data.materials]) for o in new if o.type == 'MESH'][:40] if os.environ.get('VERB') else len(new))
    return r, new

def strands(o_name_pts, mat, r0=.00009, r1=.00002, name='hair'):
    """list of (k,3) arrays of world points -> one curves object"""
    cu = D.hair_curves.new(name); cu.add_curves([len(p) for p in o_name_pts])
    cu.points.foreach_set('position', np.concatenate(o_name_pts).astype('f').ravel())
    rr = np.concatenate([np.linspace(r0, r1, len(p)) for p in o_name_pts]).astype('f')
    at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', rr)
    o = D.objects.new(name, cu); cu.materials.append(mat); bpy.context.scene.collection.objects.link(o); return o

def render(path, w=1920, h=1080, samples=96, pct=100):
    if os.path.exists(f'{S}/release-lock') and not os.environ.get('NOLOCK'): print('LOCKED: release check running, not rendering'); return
    sc = bpy.context.scene; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = pct
    sc.cycles.samples = samples; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

def masks(path, person, w=1920, h=1080, pct=50):
    """the person alone as an alpha picture, and where the face is, for the paint pass"""
    import json
    from bpy_extras.object_utils import world_to_camera_view as wv
    sc = bpy.context.scene; ps = person if isinstance(person, list) else [person]; out = []
    for p in ps:
        a = (p.head_of('LEye')+p.head_of('REye'))/2; c = wv(sc, sc.camera, a+(p.head_of('MNose')-a)*.8); t = wv(sc, sc.camera, a+Vector((0, 0, .1)))
        out.append([c.x, 1-c.y, abs(t.y-c.y)*1.45])
    json.dump(out, open(path+'.json', 'w'))
    keep = {o for p in ps for o in p.meshes} | {p.jacket for p in ps if hasattr(p, 'jacket')} | {o for o in sc.objects if o.type == 'CURVES'}
    for o in sc.objects: o.hide_render = o not in keep and o.type != 'CAMERA'
    sc.render.film_transparent = True; dof = sc.camera.data.dof.use_dof; sc.camera.data.dof.use_dof = False
    render(path+'-mask.png', w, h, 4, pct); sc.camera.data.dof.use_dof = dof

def arg(k, d=None):
    for a in sys.argv:
        if a.startswith(k+'='): return a.split('=', 1)[1]
    return d

# ---- real hair over the painted hair, so nothing ends in a hard edge
def _sample(p, slot, n, seed):
    """random points on the posed mesh faces whose material name holds `slot`: positions, normals, texture colours"""
    r = np.random.default_rng(seed); update(); dg = bpy.context.evaluated_depsgraph_get(); o = p.meshes[0]; e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
    ids = [i for i, m in enumerate(o.data.materials) if slot in m.name]
    k = len(me.loop_triangles); vi = np.empty(k*3, 'i'); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(k*3, 'i'); me.loop_triangles.foreach_get('loops', li); mi = np.empty(k, 'i'); me.loop_triangles.foreach_get('material_index', mi)
    v = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', v); M = np.array(o.matrix_world); v = np.c_[v.reshape(-1, 3), np.ones(len(v)//3)] @ M.T; v = v[:, :3]
    uv = np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    keep = np.isin(mi, ids); T = vi.reshape(-1, 3)[keep]; L = li.reshape(-1, 3)[keep]; a, b, c = v[T[:, 0]], v[T[:, 1]], v[T[:, 2]]
    N = np.cross(b-a, c-a); A = np.linalg.norm(N, axis=1); i = r.choice(len(A), n, p=A/A.sum()); q = r.random((n, 2)); f = q.sum(1) > 1; q[f] = 1-q[f]; q1, q2 = q[:, :1], q[:, 1:]
    P = a[i]+(b-a)[i]*q1+(c-a)[i]*q2; NN = N[i]/A[i][:, None]; U = uv[L[i, 0]]*(1-q1-q2)+uv[L[i, 1]]*q1+uv[L[i, 2]]*q2; return P, NN, U, r

def _tex(path, U):
    im = img(path); w, h = im.size; px = np.empty(w*h*4, 'f'); im.pixels.foreach_get(px); px = px.reshape(h, w, 4); return px[(U[:, 1] % 1*h).astype(int) % h, (U[:, 0] % 1*w).astype(int) % w]

def hair_mat(name, melanin=.9, red=.35, rough=.35):
    m = D.materials.new(name); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); out = nt.add('ShaderNodeOutputMaterial')
    h = nt.add('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'; h.inputs['Melanin'].default_value = melanin; h.inputs['Melanin Redness'].default_value = red; h.inputs['Roughness'].default_value = rough; h.inputs['Random Color'].default_value = .3
    nt.l.new(h.outputs[0], out.inputs[0]); return m

def curls(p, n=9000, seed=3, length=(.05, .10), r=(.003, .008), keepout=.085):
    P, N, U, g = _sample(p, 'cards', n, seed); no = np.array(p.head_of('MNose')); hd = np.array((p.head_of('LEye')+p.head_of('REye'))/2)+np.array(-p.eye_fwd())*.09+np.array([0, 0, .03])
    ok = (np.linalg.norm(P-no, axis=1) > keepout) & (_tex(f'{p.tex}_opacity_color.tga', U)[:, 3] > .4); P = P[ok]; out = P-hd; out /= np.linalg.norm(out, axis=1)[:, None]; S = []
    for x, d in zip(P, out):
        t = d*g.uniform(.1, .8)+g.normal(0, .55, 3)+np.array([0, 0, -.25]); t /= np.linalg.norm(t); u = np.cross(t, g.normal(0, 1, 3)); u /= np.linalg.norm(u); w = np.cross(t, u)
        L = g.uniform(*length); R = g.uniform(*r); k = 22; s = np.linspace(0, 1, k); ph = g.uniform(0, 6.28)+s*L/(R*4.2)*6.28*.55; e = np.minimum(1, s*4)
        S.append(x-d*.012+np.outer(s*L*.62, t)+np.outer(R*e*np.cos(ph), u)+np.outer(R*e*np.sin(ph), w)-np.outer(s*s*L*.15, [0, 0, 1]))
    return strands(S, hair_mat('curl', .93, .4), .00016, .00005, 'curls')

def beard(p, n=60000, seed=5, thr=.16, length=(.003, .007), region=None, melanin=.95, down=.8, black=False):
    """short hairs wherever the maker's skin picture is dark inside `region(position relative to the mouth)`"""
    P, N, U, g = _sample(p, 'head', n, seed); c = _tex(f'{p.tex}_head_color.tga', U)[:, :3].mean(1); mo = np.array(p.head_of('MUpperLip')); q = P-mo
    ok = (c < thr) & region(q); P, N = P[ok], N[ok]; S = []; print('DBG beard hairs', len(P))
    for x, m in zip(P, N):
        d = m*.55+np.array([0, 0, -down])+g.normal(0, .28, 3); d /= np.linalg.norm(d); L = g.uniform(*length); s = np.linspace(0, 1, 5); b = g.normal(0, .25, 3)
        S.append(x+np.outer(s*L, d)+np.outer(s*s*L, b))
    return strands(S, flat('stub', (.006, .005, .005), .9) if black else hair_mat('beard', melanin, .3, .55), .00006, .000015, 'beard')
