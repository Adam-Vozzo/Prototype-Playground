"""Check evaluated surfaces after modifiers and confirm textures travel with each file."""

from pathlib import Path
import bpy, bmesh
from mathutils.bvhtree import BVHTree


def check_surface(bm, label):
    bm.faces.ensure_lookup_table()
    tree = BVHTree.FromBMesh(bm)
    hits = [
        (a, b)
        for a, b in tree.overlap(tree)
        if a < b and set(bm.faces[a].verts).isdisjoint(bm.faces[b].verts)
    ]
    loose = sum(not v.link_faces for v in bm.verts)
    print(label, len(hits), "self-intersections", loose, "loose vertices")
    return bool(hits or loose)


def check_idle(scene):
    # The last key duplicates the first one, outside the playback range.
    scene.frame_set(0)
    start = {obj: obj.matrix_world.copy() for obj in scene.objects}
    soles = [o for o in scene.objects if o.name.startswith(("Platform trainer", "Ankle boot", "Tapered heel"))]
    # Boots can be stationary and still float. Check each forefoot and heel
    # against the floor before testing that they stay put through the loop.
    assert len(soles) == (4 if "Ankle boot" in scene.objects else 2)
    graph = bpy.context.evaluated_depsgraph_get()
    for sole in soles:
        mesh = sole.evaluated_get(graph)
        points = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
        bottom = min(p.z for p in points)
        assert abs(bottom) < 1e-4, ("ground contact", sole.name, bottom)
        if sole.name.startswith("Platform trainer"):
            planted = [p.y for p in points if abs(p.z) < 1e-4]
            assert max(planted) - min(planted) > 1.25, ("heel or toe raised", sole.name)

    # Lumi's hands now hang very close to the skirt. The lower body stays
    # planted, so build its collision surface once for the entire loop.
    moving = {}
    if "Platform trainer" in scene.objects:
        lower = bmesh.new()
        for obj in scene.objects:
            if obj.name.startswith(("Hand", "Open flight sleeve")):
                part = moving[obj] = bmesh.new()
                part.from_mesh(obj.evaluated_get(graph).data)
            elif obj.name.startswith(("Skirt", "Welt pocket", "Diagonal utility", "Thigh", "Garter", "Overknee", "Buckle")):
                count = len(lower.verts)
                lower.from_mesh(obj.evaluated_get(graph).data)
                lower.verts.ensure_lookup_table()
                bmesh.ops.transform(lower, matrix=obj.matrix_world, verts=lower.verts[count:])
        hips = BVHTree.FromBMesh(lower)
        lower.free()
        assert len(moving) == 4
    chest, lids = scene.objects["Chest"], scene.objects["Eyelids"]
    heights, closures = [], []
    for frame in range(scene.frame_end + 1):
        scene.frame_set(frame)
        assert all(o.matrix_world == start[o] for o in soles), ("foot drift", frame)
        for obj, rest in moving.items():
            posed = rest.copy()
            posed.transform(obj.matrix_world)
            hits = hips.overlap(BVHTree.FromBMesh(posed))
            posed.free()
            assert not hits, ("hip contact", frame, obj.name)
        heights.append(chest.location.z)
        closures.append(lids.scale.z - 1)
    for part in moving.values():
        part.free()
    assert max(heights) - min(heights) > 0.03
    assert closures[0] == 0 and max(closures) > 0.99
    drivers = scene.objects["Face"].active_material.node_tree.animation_data.drivers
    assert len(drivers) == 3 and all(d.driver.is_valid for d in drivers)
    scene.frame_set(scene.frame_end + 1)
    for obj, matrix in start.items():
        delta = obj.matrix_world - matrix
        assert max(abs(value) for row in delta for value in row) < 1e-5, ("loop seam", obj.name)
    scene.frame_set(0)
    print("Verified idle loop,", len(closures), "frames")


for title in ["Lumi", "Vesper"]:
    bpy.ops.wm.open_mainfile(filepath=str(Path(__file__).parent / (title + ".blend")))
    assert all(i.packed_file for i in bpy.data.images if i.source == "FILE" and i.filepath)
    check_idle(bpy.context.scene)
    graph = bpy.context.evaluated_depsgraph_get()
    arms, sleeves = [], []
    total = bad = 0
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        bm = bmesh.new()
        bm.from_mesh(obj.evaluated_get(graph).data)
        total += len(bm.faces)
        edges = sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)
        flat = sum(f.calc_area() < 1e-10 for f in bm.faces)
        is_arm = obj.name.startswith(("Hand", "Fingerless glove"))
        is_sleeve = obj.name.startswith(("Open flight sleeve", "Field sleeve"))
        bad += check_surface(bm, obj.name + " surface")
        if is_arm or is_sleeve:
            bm.transform(obj.matrix_world)
            (arms if is_arm else sleeves).append(BVHTree.FromBMesh(bm))
        if is_arm:
            cage = bmesh.new()
            cage.from_mesh(obj.data)
            bad += check_surface(cage, obj.name + " control mesh")
            assert len(obj["cageEdges"]) == 2 * len(cage.edges)
            assert len(obj["cagePoints"]) == 3 * len(cage.verts)
            cage.free()
        if edges or flat:
            print(obj.name, edges, "bad edges", flat, "degenerate faces")
            bad += 1
        bm.free()
    assert len(arms) == len(sleeves) == 2
    crossings = sum(len(arm.overlap(sleeve)) for arm in arms for sleeve in sleeves)
    print(title, crossings, "crossings between arms and sleeves")
    bad += bool(crossings)
    print(title, total, "evaluated faces;", bad, "flagged objects")
    assert not bad
