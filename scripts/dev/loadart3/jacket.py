"""LOADART5: a zipped-open leather jacket made from the person's own body mesh, so it follows any pose.
`jacket(person)` once, after the Person is made and BEFORE posing (the V is cut in the rest pose)."""
import bmesh
from lib import *

def leather(name, col, rough=.34):
    m, nt = material(name); co = nt.add('ShaderNodeTexCoord').outputs['Object']
    grain = nt.add('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', ins={'Vector': co, 'Scale': 3.2}).outputs[0]
    crease = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': .13, 'Detail': 2.0}).outputs[0]
    big = nt.add('ShaderNodeTexNoise', ins={'Vector': co, 'Scale': .09, 'Detail': 5.0}).outputs[0]
    nt.l.new(nt.mix(nt.ramp(big, .35, .7), col, tuple(c*2.1 for c in col)), nt.p.inputs['Base Color'])
    nt.l.new(nt.math('ADD', rough-.08, nt.math('MULTIPLY', nt.ramp(big, .3, .7), .2)), nt.p.inputs['Roughness'])
    b = nt.add('ShaderNodeBump', ins={'Height': nt.ramp(grain, 0, .12), 'Strength': .25, 'Distance': .0008})
    b2 = nt.add('ShaderNodeBump', ins={'Height': crease, 'Strength': .28, 'Distance': .012, 'Normal': b.outputs[0]})
    nt.l.new(b2.outputs[0], nt.p.inputs['Normal']); return m

def jacket(p, col=(.012, .010, .013), open_top=.078, open_low=.028, thick=.017):
    o = p.meshes[0]; me = o.data.copy(); j = o.copy(); j.data = me; j.name = 'jacket'; bpy.context.scene.collection.objects.link(j)
    j.shape_key_clear(); [j.modifiers.remove(m) for m in list(j.modifiers) if m.type == 'SUBSURF']
    lea = leather('leather', col); trim = leather('leathertrim', tuple(c*1.6 for c in col), .28); zipm = flat('zip', (.55, .52, .48), .3, 1)
    names = {g.index: g.name.replace('Bip01 ', '') for g in j.vertex_groups}
    keepn = lambda n: any(k in n for k in ('Spine', 'Clavicle', 'UpperArm', 'UpArm', 'Forearm', 'ForeArm', 'ForeTwist', 'UpArmTwist'))
    bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.verify()
    M = o.matrix_world; rest = {v: M @ v.co for v in bm.verts}
    neck = p.head_of('Neck'); pel = p.head_of('Pelvis'); cx = neck.x; top = neck.z
    wt = {v: sum(w for i, w in v[dl].items() if keepn(names[i])) for v in bm.verts}
    body = {i for i, m in enumerate(me.materials) if m.name.startswith('p_body')}
    low = pel.z-.06
    drop = [f for f in bm.faces if f.material_index not in body or min(wt[v] for v in f.verts) < .45 or min(rest[v].z for v in f.verts) < low]
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    bm.normal_update()
    def half(z):      # half width of the opening at height z (rest pose)
        t = max(0.0, min(1.0, (z-(top-.30))/.30)); return open_low+(open_top-open_low)*t**1.3
    nm = M.to_3x3()
    front = lambda f: (nm @ f.normal).y < -.1
    drop = [f for f in bm.faces if front(f) and abs((M @ f.calc_center_median()).x-cx) < half((M @ f.calc_center_median()).z)]
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    Mi = M.inverted()
    # snap the cut to a clean line
    edge = [e for e in bm.edges if e.is_boundary and all(abs((M @ v.co).x-cx) < half((M @ v.co).z)+.035 and (M @ v.co).y < neck.y and (M @ v.co).z > low+.02 for v in e.verts) and abs((M @ e.verts[0].co).z-(M @ e.verts[1].co).z) > .6*abs((M @ e.verts[0].co).x-(M @ e.verts[1].co).x)]
    for v in {v for e in edge for v in e.verts}:
        w = M @ v.co; w.x = cx+math.copysign(half(w.z), w.x-cx); v.co = Mi @ w
    bm.normal_update()
    def strip(edges, move, mat):
        r = bmesh.ops.extrude_edge_only(bm, edges=edges); new = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
        for v in new:
            w = M @ v.co; v.co = Mi @ (w+move(w))
        for g in r['geom']:
            if isinstance(g, bmesh.types.BMEdge):
                for f in g.link_faces: f.material_index = mat; f.smooth = True
        return new
    me.materials.clear()
    for m in (lea, trim, zipm): me.materials.append(m)
    for f in bm.faces: f.material_index = 0; f.smooth = True
    side = lambda w: math.copysign(1, w.x-cx)
    # zip teeth on the cut edge, then the lapels laid back over the chest
    strip(edge, lambda w: Vector((-side(w)*.009, -.004, 0)), 2)
    def lap(w):
        t = max(0.0, min(1.0, (w.z-(top-.27))/.22)); notch = .45 if top-.075 < w.z < top-.05 else 1.0
        return Vector((side(w)*(.012+.062*t)*notch, -.010-.004*t, .012*t))
    strip(edge, lap, 1)
    # a stand-and-fall collar round the neck
    nk = [e for e in bm.edges if e.is_boundary and all((M @ v.co).z > top-.10 and abs((M @ v.co).x-cx) < .11 for v in e.verts)]
    def coll(w):
        d = Vector((w.x-cx, w.y-neck.y, 0)).normalized(); return d*.027+Vector((0, 0, .017))
    if nk: strip(nk, coll, 1)
    bm.verts.ensure_lookup_table()
    vg = j.vertex_groups.new(name='thick'); bm.to_mesh(me); bm.free()
    for v in me.vertices:
        fa = sum(g.weight for g in v.groups if 'Forearm' in names.get(g.group, ''))
        vg.add([v.index], min(1.0, .68+.32*fa*2), 'REPLACE')
    sm = j.modifiers.new('sm', 'SMOOTH'); sm.iterations = 5; sm.factor = .55
    dp = j.modifiers.new('dp', 'DISPLACE'); sc_ = o.matrix_world.to_scale().x; print('DBG scale', sc_); dp.strength = thick/sc_; dp.mid_level = 0; dp.direction = 'NORMAL'; dp.vertex_group = 'thick'
    so = j.modifiers.new('so', 'SOLIDIFY'); so.thickness = .004/sc_; so.offset = 1
    su = j.modifiers.new('su', 'SUBSURF'); su.levels = 1; su.render_levels = 2; su.boundary_smooth = 'PRESERVE_CORNERS'
    update(); p.meshes.append(j) if False else None; p.jacket = j
    return j
