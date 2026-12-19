"""Measure the same control cages in neutral and seated poses, then audit the surfaces."""
from pathlib import Path
import runpy

import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
set_pose = runpy.run_path(str(here / 'set_pose.py'))['set_pose']

bpy.ops.wm.open_mainfile(filepath=str(here / 'Rin.blend'))
assert all(i.packed_file for i in bpy.data.images if i.source == 'FILE' and i.filepath)
scene = bpy.context.scene
objects = scene.objects
scene.frame_set(0)
start = {o:o.matrix_world.copy() for o in objects}
for frame in range(121):
    scene.frame_set(frame)
    for obj, matrix in start.items():
        if frame == 120 or obj.name.startswith(('Palm', 'Tread', 'Knife pleats', 'Rubber outsole')):
            assert matrix == obj.matrix_world, (obj.name, frame)
scene.frame_set(0)


def measure(neutral):
    """Recover joint centers independently by extrapolating actual cross sections."""
    def center(name, sides, row):
        obj = objects[name]
        key = obj.data.shape_keys.key_blocks[1 if neutral else 0]
        start = sides * row
        return 200 * (obj.matrix_world @ (sum(
            (key.data[i].co for i in range(start, start+sides)), Vector()) / sides))

    # Anchor the section measurements to the evaluated pose, not just the key data.
    for obj in objects:
        if obj.type == 'MESH' and obj.data.shape_keys:
            assert obj.data.shape_keys.key_blocks[1].value == float(neutral), obj.name
    for sign, suffix in ((-1, ''), (1, '.001')):
        def arm(i): return center('Bracing arm' + suffix, 16, i)
        def leg(i): return center('Leg' + suffix, 20, i)
        upper = (arm(7) - arm(3)) / (.97 - .17)
        S = arm(3) - upper * .17
        E, W = S + upper, arm(13)
        thigh = (leg(6) - leg(2)) / (.88 - .10)
        H = leg(2) - thigh * .10
        K = H + thigh
        A = K + (leg(16) - K) / .89
        for vec, target in ((upper, 180), (W-E, 167), (thigh, 404), (A-K, 360)):
            assert abs(vec.length - target) < .002, (suffix, vec.length, target)
        for part in ('Glove', 'Wrist', 'Boot'):
            origin = objects[part + suffix].matrix_world.translation * 200
            expected = A - Vector((0, 0, 98)) if part == 'Boot' else W
            assert (origin - expected).length < .002, (part, origin, expected)
        if neutral:
            for p, width in ((S,106), (E,286), (W,453)):
                assert (p - Vector((sign*width, 0, 310))).length < .002, p
            assert (H - Vector((sign*56,0,0))).length < .002, H
            assert abs(K.y) < .002 and abs(A.y) < .002
        print('Neutral' if neutral else 'Seated', sign, 'S E W H K A in Blender axes',
              *[tuple(round(v, 2) for v in p) for p in (S,E,W,H,K,A)])


def inspect(neutral, frame):
    set_pose(neutral)
    scene.frame_set(frame)
    if frame in (0, 1): measure(neutral)
    graph = bpy.context.evaluated_depsgraph_get()
    trees, adj, verts = {}, {}, {}
    soles = []
    for obj in objects:
        if obj.type != 'MESH': continue
        n = obj.name
        result = obj.evaluated_get(graph)
        b = bmesh.new()
        b.from_mesh(result.data)
        b.transform(result.matrix_world)
        b.faces.ensure_lookup_table()
        tree = BVHTree.FromBMesh(b)
        hits = sum(1 for i,j in tree.overlap(tree)
                   if i < j and set(b.faces[i].verts).isdisjoint(b.faces[j].verts))
        bad = sum(not e.is_manifold or not e.is_contiguous for e in b.edges)
        flat = sum(f.calc_area() < 1e-11 for f in b.faces)
        assert not (hits or bad or flat), (n, 'self crossings',hits,'bad edges',bad,'flat',flat)
        if n.startswith('Tread'):
            soles.append(min(v.co.z * 200 for v in b.verts))
        if neutral:
            verts[n] = [v.co * 200 for v in b.verts]
        adj[n] = set()
        for name,t in trees.items():
            if t.overlap(tree):
                adj[n].add(name)
                adj[name].add(n)
        trees[n] = tree
        b.free()

    assert len(soles) == 18 and max(soles) - min(soles) < .002, soles
    connected = set()
    active = ['Torso']
    while active:
        n = active.pop()
        if n in connected: continue
        connected.add(n)
        active.extend(adj[n])
    assert connected == set(trees), ('Isolated parts', set(trees) - connected)
    for part in ('Leg', 'Leg.001', 'Bracing arm', 'Bracing arm.001', 'Torso'):
        assert not adj[part].intersection(('Cutoff tee', 'Knife pleats')), part
    assert 'Leg.001' not in adj['Leg']
    if neutral:
        def bounds(names):
            return [(min(q), max(q)) for q in zip(*(p for n in names for p in verts[n]))]
        groups = {'Head': ['Face', 'Crown'], 'Torso': ['Torso'], 'Neck': ['Neck'],
                  'Shirt': ['Cutoff tee'], 'Figure': list(verts)}
        for part in ('Boot', 'Boot.001', 'Glove', 'Glove.001'):
            groups[part] = [n for n in verts if objects[n].parent.name == part]
        sizes = {}
        for label,names in groups.items():
            sizes[label] = Vector([b-a for a,b in bounds(names)])
            print(label, 'W/D/H', [round(u, 2) for u in sizes[label]])
        for label in ('Boot', 'Glove'):
            assert (sizes[label] - sizes[label+'.001']).length < .002
        hands = bounds(groups['Glove']+groups['Glove.001'])[0]
        assert abs(sum(hands)) < .002
        print('Wrist to fingertip', round(hands[1]-453, 2))
    print(f'Inspected {len(trees)} meshes, neutral={neutral}, frame={frame}, ground={min(soles):.2f}.')


inspect(False, 0)
inspect(False, 60)
inspect(True, 1)
set_pose(False)
for obj, matrix in start.items():
    assert matrix == obj.matrix_world, ('Did not return from neutral', obj.name)
    if obj.type == 'MESH' and obj.data.shape_keys:
        assert obj.data.shape_keys.key_blocks[1].value == 0, obj.name
print('Verified neutral return and idle loop.')
