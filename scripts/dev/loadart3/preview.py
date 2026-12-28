"""python preview.py scene.py out.png : a numpy point preview of a scene's camera view (no renderer), for posing"""
import sys, os, runpy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, numpy as np, cv2, bpy
from mathutils import Vector
sc_file, out = sys.argv[1:3]; ov = sys.argv[3:]; sys.argv = [sc_file]
def pv(*a, **k):
    sc = bpy.context.scene; cam = sc.camera; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); W, H = 960, 540
    C = np.array(cam.matrix_world.inverted()); f = cam.data.lens/36*W; Z = np.full(W*H, 1e9); I = np.zeros((W*H, 3)); r = np.random.default_rng(1)
    for o in sc.objects:
        if o.type != 'MESH' or o.hide_render: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles)
        if not n: continue
        v = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', v); v = np.c_[v.reshape(-1, 3), np.ones(len(v)//3)] @ np.array(o.matrix_world).T @ C.T
        t = np.empty(n*3, 'i'); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3)
        gone = [i for i, m in enumerate(me.materials) if m and m.name == 'gone']      # LOADART6: polygons a cameo does not draw
        if gone:
            mi = np.empty(n, 'i'); me.loop_triangles.foreach_get('material_index', mi); t = t[~np.isin(mi, gone)]; n = len(t)
            if not n: continue
        a, b, c = v[t[:, 0], :3], v[t[:, 1], :3], v[t[:, 2], :3]
        nn = np.cross(b-a, c-a); ar = np.linalg.norm(nn, axis=1)/2; nn /= ar[:, None]*2+1e-12; d = np.maximum(-(a+b+c)[:, 2]/3, .2)
        m = np.clip(ar*(f/d)**2*2.5, 1, 40000).astype(int); m[(a[:, 2] > 0) & (b[:, 2] > 0)] = 0
        i = np.repeat(np.arange(n), m)
        if not len(i): continue
        q = r.random((len(i), 2)); fl = q.sum(1) > 1; q[fl] = 1-q[fl]; p = a[i]+(b-a)[i]*q[:, :1]+(c-a)[i]*q[:, 1:]
        p, i = p[p[:, 2] < -.1], i[p[:, 2] < -.1]; z = -p[:, 2]; x = (p[:, 0]/z*f+W/2-cam.data.shift_x*W).astype(int); y = (H/2-p[:, 1]/z*f+cam.data.shift_y*W).astype(int); k = (x >= 0) & (x < W) & (y >= 0) & (y < H)
        x, y, z, i = x[k], y[k], z[k], i[k]; s = y*W+x; np.minimum.at(Z, s, z); g = z <= Z[s]+1e-6
        hue = np.array([.75, .85, 1.0]) if o.parent and o.parent.type == 'ARMATURE' else np.array([1, .8, .6])*(.5+.4*((hash(o.name) % 97)/97))
        I[s[g]] = (.25+.75*np.abs(nn[i[g]] @ np.array([.5, .5, .7])))[:, None]*hue
    cv2.imwrite(out, I.reshape(H, W, 3)*255)
lib.render = pv; lib.masks = lambda *a, **k: None
import street; street.render = pv
sys.argv += ov; runpy.run_path(sc_file, run_name='__main__')
