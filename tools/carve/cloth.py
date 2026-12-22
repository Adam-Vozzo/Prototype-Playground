"""Simulate one garment and save it as .npz:  python cloth.py jacket|pants out.npz

The garment starts as a loose shell around the body. The solver is told the cut is larger than
the shell, so the spare fabric has to buckle, and that is where the folds come from.
"""
import sys
import time
import bpy
import numpy as np
from body import *

kind, out = sys.argv[1], sys.argv[2]
J = joints()


def pants(P):
    d = capsule(P, J['pelvis'] + V(-.005, .055, 0), J['pelvis'] + V(-.005, -.055, 0), .146, .146)
    d = smin(d, capsule(P, J['spine'] + V(0, .05, .06), J['spine'] - V(0, .05, -.06), .13, .13), .06)
    for k in 'LR':
        a, m, e = J['hip' + k], J['knee' + k], J['ankle' + k]
        d = smin(d, smin(capsule(P, a, m, .132, .104), capsule(P, m, e + V(.02, 0, -.045), .105, .120), .05), .045)
    return smax(smax(d, P[..., 2] - 1.03, .002), .075 - P[..., 2], .002)


def jacket(P):
    d = ellipsoid(P, V(-.040, 0, .97), V(.182, .232, .40))
    d = smin(d, ellipsoid(P, V(-.030, 0, .80), V(.215, .272, .24)), .06)
    d = smin(d, ellipsoid(P, J['chest'] + V(0, 0, .055), V(.166, .232, .24)), .09)
    d = smin(d, capsule(P, J['neck'] - V(.0, 0, .08), J['neck'] + V(.012, 0, .10), .098, .090), .05)
    for k in 'LR':
        a, m, e = J['shoulder' + k], J['elbow' + k], J['wrist' + k]
        d = smin(d, capsule(P, J['clav' + k], a, .10, .098), .06)
        d = smin(d, smin(capsule(P, a, m, .098, .088), capsule(P, m, e, .088, .072), .03), .035)
        n = unit(e - m)
        d = smax(d, (P - e) @ n - .005 - 10 * (np.abs(P[..., 1]) < .28), .002)
    return smax(smax(d, .715 - P[..., 2], .002), P[..., 2] - 1.475, .002)


f, lo, hi = (pants, (-.36, -.52, .04), (.42, .52, 1.07)) if kind == 'pants' else (jacket, (-.36, -.62, .67), (.42, .62, 1.50))
v, t = mesh_sdf(f, lo, hi, .015)


def make(name, v, t):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], t.tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


bpy.ops.wm.read_factory_settings(use_empty=True)
# Collide with the lining rather than the skin: padding keeps the volume, so folds stay broad.
PAD = .030 if kind == 'jacket' else .034
bv, bt = mesh_sdf(lambda P: np.minimum(np.minimum(f(P) + PAD, body_sdf(P, J)), pants(P) - .014 if kind == 'jacket' else 1), (-.4, -.62, .03), (.45, .62, 1.6), .022)
body = make('body', bv, bt)
c = body.modifiers.new('c', 'COLLISION')
body.collision.thickness_outer = .010
body.collision.cloth_friction = 12

ob = make(kind, v, t)
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
# Even quads fold far better than marching-cubes slivers. The caps come off after remeshing.
ob.data.remesh_voxel_size = .0142
bpy.ops.object.voxel_remesh()
n = len(ob.data.vertices)
co = np.empty(n * 3)
ob.data.vertices.foreach_get('co', co)
co = co.reshape(-1, 3)
if kind == 'pants':
    cap = (co[:, 2] > 1.022) | (co[:, 2] < .083)
    pin = np.clip((co[:, 2] - .985) / .03, 0, 1)
    pin = np.maximum(pin, np.clip((.115 - co[:, 2]) / .02, 0, 1))
else:
    neck = np.hypot(co[:, 0] - J['neck'][0], co[:, 1])
    cap = (co[:, 2] < .723) | ((co[:, 2] > 1.468) & (neck < .12))
    pin = np.clip((co[:, 2] - 1.42) / .03, 0, 1) * (neck < .125)
    for k in 'LR':
        e = J['wrist' + k]
        a = (co - e) @ unit(e - J['elbow' + k])
        near = np.linalg.norm(co - e, axis=1) < .12
        cap |= near & (a > -.004)
        pin = np.maximum(pin, near * np.clip((a + .045) / .025, 0, 1))
    pin = np.maximum(pin, .35 * np.clip((.765 - co[:, 2]) / .03, 0, 1))
import bmesh
bm = bmesh.new()
bm.from_mesh(ob.data)
bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(cap)[0]], context='VERTS')
bm.to_mesh(ob.data)
pin = pin[~cap]
vg = ob.vertex_groups.new(name='pin')
for i, p in enumerate(pin):
    if p > 0:
        vg.add([i], float(p), 'REPLACE')
print(kind, 'verts', len(ob.data.vertices), flush=True)

m = ob.modifiers.new('cloth', 'CLOTH')
s = m.settings
s.quality = 5
s.mass = .15
s.air_damping = 1.5
s.tension_stiffness = s.compression_stiffness = 22
s.shear_stiffness = 9
s.bending_stiffness = 9 if kind == 'jacket' else 5
s.tension_damping = s.compression_damping = 12
s.bending_damping = 1.5
s.use_pressure = True
s.uniform_pressure_force = 1.6 if kind == 'jacket' else .7
s.vertex_group_mass = 'pin'
s.pin_stiffness = 6
s.shrink_min = -.085 if kind == 'jacket' else -.10
m.collision_settings.distance_min = .006
m.collision_settings.collision_quality = 2
m.collision_settings.use_self_collision = True
m.collision_settings.self_distance_min = .005
FR = 40
m.point_cache.frame_end = FR
sc = bpy.context.scene
sc.frame_end = FR
rest = np.empty(len(ob.data.vertices) * 3)
ob.data.vertices.foreach_get('co', rest)


def save():
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co = np.empty(len(ev.vertices) * 3)
    ev.vertices.foreach_get('co', co)
    ev.calc_loop_triangles()
    tri = np.empty(len(ev.loop_triangles) * 3, int)
    ev.loop_triangles.foreach_get('vertices', tri)
    np.savez(out, v=co.reshape(-1, 3), t=tri.reshape(-1, 3), rest=rest.reshape(-1, 3))


t0 = time.time()
for i in range(1, FR + 1):
    sc.frame_set(i)
    if i % 4 == 0 or i == FR:
        save()
        print(kind, 'frame', i, round(time.time() - t0, 1), 's', flush=True)
