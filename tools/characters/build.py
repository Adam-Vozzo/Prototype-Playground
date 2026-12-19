"""blender --background --factory-startup --python tools/characters/build.py
Local design coordinates are (lateral, height, forward). One unit = one head.
"""

from pathlib import Path
import sys
from math import sin, cos, pi, sqrt, asin, atan2, radians, copysign
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "src/prototypes/characters"
sys.path.insert(0, str(HERE))
from idle import add_idle, add_lid_material
TAU = 2 * pi


def vec(p):
    x, h, z = p
    return x, -z, h


def material(key):
    if key in palette:
        return palette[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = 0.83
    if key.startswith("#"):
        col = [(int(key[i : i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)] + [1]
        mat.diffuse_color = col
        bs.inputs["Base Color"].default_value = col
    else:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(str(HERE / (key + ".png")))
        node.image.pack()
        node.location = (-460, 200)
        mat.node_tree.links.new(node.outputs["Color"], bs.inputs["Base Color"])
    palette[key] = mat
    return mat


def mesh(name, pts, faces, paint, smooth=True, bevel=0, sub=0, uv=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([vec(p) for p in pts], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    if parent:
        obj.location.z = -pivot
    colors = paint if isinstance(paint, list) else [paint] * len(faces)
    keys = list(dict.fromkeys(colors))
    for c in keys:
        data.materials.append(material(c))
    for f, c in zip(data.polygons, colors):
        f.material_index = keys.index(c)
        f.use_smooth = smooth
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges), name
    if not sub:
        for e in bm.edges:
            if e.calc_face_angle(0) > radians(48):
                e.smooth = False
    bm.to_mesh(data)
    bm.free()
    if uv:
        layer = data.uv_layers.new()
        for f in data.polygons:
            pairs = [uv(*pts[j]) for j in f.vertices]
            wrap = max(u for u, v in pairs) - min(u for u, v in pairs) > 0.5
            for k, (u, v) in zip(f.loop_indices, pairs):
                layer.data[k].uv = (u + int(wrap and u < 0.5), v)
    if bevel:
        b = obj.modifiers.new("Edge radius", "BEVEL")
        b.width = bevel
        b.segments = 2
        b.harden_normals = True
        b.angle_limit = 0.61
        obj.modifiers.new("Planar highlights", "WEIGHTED_NORMAL")
    if sub:
        b = obj.modifiers.new("Surface", "SUBSURF")
        b.levels = b.render_levels = sub
    # Export the actual pre-modifier loops, including coplanar phalanx edges.
    if name in ("Hand", "Fingerless glove", "Glove binding"):
        obj["cagePoints"] = [round(v, 6) for pt in pts for v in pt]
        obj["cageEdges"] = [i for e in data.edges for i in e.vertices]
        data.calc_loop_triangles()
        obj["cageFill"] = [i for tri in data.loop_triangles for i in tri.vertices]
    # Preserve the sparse quad guides on the head. The glTF triangle
    # tessellation otherwise erases the wire view of its smooth surfaces.
    if name in ("Blunt bob", "Feathered crop", "Face"):
        guides = []
        for edge in data.edges:
            i, j = edge.vertices
            if name == "Face":
                if i // 20 != j // 20 and i % 2:
                    continue
            else:
                count = len(pts) // 12
                if max(i, j) >= count * 9:
                    continue
                if i // count != j // count and i % 3 and min(i, j) < count * 7:
                    continue
                if i // count == j // count and i // count in (1, 4, 6, 7):
                    continue
            for k in (i, j):
                guides.extend(round(v, 5) for v in pts[k])
        obj["guides"] = guides
    return obj


def loft(name, rings, col, closed=False, base=None, **kw):
    n = len(rings[0])
    m = len(rings)
    faces = []
    paints = []
    for j in range(m if closed else m - 1):
        for i in range(n):
            k = (j + 1) % m
            l = (i + 1) % n
            quad = (j * n + i, j * n + l, k * n + l, k * n + i)
            dye = col(j, i) if callable(col) else col
            if isinstance(dye, tuple):
                # A folded corner has a diagonal ridge separating two planes.
                faces.extend((quad[:3], (quad[0], quad[2], quad[3])))
                paints.extend(dye)
            else:
                faces.append(quad)
                paints.append(dye)
    if not closed:
        bottom = base or [tuple(range(n))]
        faces.extend(bottom)
        faces.append(tuple(range(n * (m - 1), n * m)))
        paints.extend([paints[0]] * len(bottom) + [paints[-1]])
    return mesh(name, sum(rings, []), faces, paints, **kw)


def power(x, p):
    return 0 if abs(x) < 1e-8 else copysign(abs(x) ** p, x)


def form(name, col, rows, n=12, p=1, warp=None, **kw):
    rings = []
    for j, row in enumerate(rows):
        h, w, d, x, z, slant = (list(row) + [0, 0, 0])[:6]
        ring = []
        for i in range(n):
            a = i * TAU / n
            v = (x + w * power(sin(a), p), h + slant * sin(a), z + d * power(cos(a), p))
            ring.append(warp(v, a, j) if warp else v)
        rings.append(ring)
    return loft(name, rings, col, **kw)


def pipe(name, col, path, radii, n=8, axis=(0, 0, 1), p=1, **kw):
    path = list(map(Vector, path))
    rings = []
    for j, v in enumerate(path):
        tangent = (path[min(j + 1, len(path) - 1)] - path[max(j - 1, 0)]).normalized()
        u = tangent.cross(Vector(axis)).normalized()
        if not u.length:
            u = tangent.cross(Vector((1, 0, 0))).normalized()
        w = u.cross(tangent)
        r = radii[j] if isinstance(radii, list) else radii
        a, b = r if isinstance(r, tuple) else (r, r)
        rings.append(
            [
                tuple(v + u * a * power(sin(i * TAU / n), p) + w * b * power(cos(i * TAU / n), p))
                for i in range(n)
            ]
        )
    return loft(name, rings, col, **kw)


def patch(name, col, rows, thickness=0.018, bevel=0.004):
    # Skin a strip with its lining and four turned edges.
    rings = []
    for a, b in rows:
        x, y, z = a
        X, Y, Z = b
        rings.append([a, b, (X, Y, Z - thickness), (x, y, z - thickness)])
    return loft(name, rings, col, bevel=bevel)


def badge(name, c, x, h, z, w, d, b, ang=0, edge=0.009):
    def turn(v, a, j):
        u, y, q = v
        return x + u * cos(ang) + q * sin(ang), y, z + q * cos(ang) - u * sin(ang)

    return form(
        name,
        c,
        [(h - b / 2, w / 2, d / 2), (h + b / 2, w / 2, d / 2)],
        12,
        0.46,
        turn,
        bevel=min(edge, 0.087 * w, 0.083 * d, 0.139 * b),
    )


def vesper_head():
    form(
        "Face",
        title,
        [
            (pivot - 0.370, 0.016, 0.034, -0.017, 0.230),
            (pivot - 0.303, 0.154, 0.127, -0.014, 0.173),
            (pivot - 0.221, 0.300, 0.268, 0, 0.093),
            (pivot - 0.128, 0.369, 0.357, 0, 0.044),
            (pivot + 0.064, 0.408, 0.405),
            (pivot + 0.264, 0.401, 0.392),
            (pivot + 0.432, 0.296, 0.309),
            (pivot + 0.497, 0.134, 0.143),
        ],
        20,
        sub=1,
        uv=lambda x, h, z: (0.5 + x * 0.519, 0.498 + (h - pivot) * 1.03),
    )
    ivory = "#f5dcd9"
    inner = "#dec1c5"
    # Angle, hem height, optional flare and sweep along the cut.
    ends = [
        (-180, -0.395),
        (-157, -0.477),
        (-142, -0.350),
        (-128, -0.563, 0.134),
        (-124, -0.361),
        (-119, -0.457, 0.063),
        (-110, -0.318),
        (-101, -0.353, 0.108),
        (-95, -0.218),
        (-87, -0.392, 0.014),
        (-83, -0.251),
        (-76, -0.434, -0.012),
        (-71, -0.219),
        (-65, -0.389, 0.079),
        (-61, -0.195),
        (-56, -0.224, 0.016, 0.040),
        (-52, -0.103),
        (-42, -0.177, -0.013, 0.11),
        (-39, -0.008, 0.023),
        (-32, 0.241),
        (-29, 0.179, 0.009, 0.047),
        (-22, 0.101, 0.019, 0.152),
        (-18, 0.248),
        (-16, 0.153, 0.025),
        (-13, 0.072, 0.042, -0.051),
        (-10, 0.119, 0.035, 0.102),
        (-6, 0.045, 0.044, -0.031),
        (-4, 0.132),
        (1, 0.070, 0.024, 0.096),
        (5, 0.293),
        (9, 0.164, 0.016, 0.002),
        (12, 0.248),
        (18, 0.112, 0.026, 0.099),
        (25, 0.265),
        (29, 0.155),
        (33, 0.011, 0.018),
        (38, -0.116, 0.021),
        (40, -0.189, -0.139, -0.089),
        (44, -0.134),
        (47, -0.354, -0.079, -0.112),
        (54, -0.304),
        (62, -0.411, 0.026),
        (68, -0.247, -0.062),
        (74, -0.455, 0.049),
        (86, -0.174, -0.067),
        (97, -0.326, 0.032),
        (112, -0.168, -0.055),
        (126, -0.468, 0.103),
        (146, -0.346),
        (162, -0.425),
    ]
    rings = []
    for j in range(12):
        ring = []
        for row in ends:
            deg, end, delta, sweep = (list(row) + [0, 0])[:4]
            a = radians(deg)
            front = max(0, cos(a))
            t = min(1, max(0, (j - 3) / 5))
            y = [0.628, 0.595, 0.527, 0.435][j] if j < 4 else 0.435 + (end - 0.435) * t
            r = sqrt(max(0, 1 - (max(0, y) / 0.641) ** 2)) * 0.552
            if y < 0:
                r -= (-y) ** 2 * 0.23
            # The crown breaks to a shallow ridge just right of centre.
            y -= 0.035 * (1 - t)
            r *= 0.939 - 0.042 * sin(a) + 0.061 * (1 - front) * max(0, y - 0.21) * 4.0
            r += (0.032 * cos(9 * a + 0.43) + 0.021 * cos(17 * a)) * sin(t * pi)
            r += 0.032 * (1 - front) * t
            if y < -0.08:
                r -= (-y - 0.08) * 0.24 * (1.0 + sin(a))
            r += delta * t * t
            if j >= 9:
                r -= [0.017, 0.076, 0.147][j - 9]
                y += [0.001, 0.043, 0.139][j - 9]
            if j == 10:
                y += max(0, front - 0.45) * 0.016
                r += 0.005
            if j == 11:
                y = 0.37
                r = 0.218
            a += 0.31 * sweep * t * t - 0.115 * front * max(0, min(1, (y - 0.12) / 0.37))
            x = r * sin(a)
            x += max(0, y - 0.35) * 0.37
            x += 0.046 * sin(a) * max(0, 1 - abs(y - 0.396) * 5.1) * (1 - front)
            x += max(0, 1 - abs(y) * 2.7) * 0.055 * (1 - front) * max(0, -sin(a))
            y += max(0, y - 0.41) * 0.157 * cos(a + 0.77)
            y += 0.026 * max(0, 1 - abs(y - 0.429) * 8) * (1 - front)
            if j <= 2:
                # Break the flat top of the cap into a ridge beside the cowlick.
                y += (0.041, 0.020, 0.008)[j] * max(0, cos(a - 1.03)) ** 3
            ring.append((x, pivot + y, r * cos(a) * 0.977 - 0.042 + 0.038 * front))
        rings.append(ring)
    loft("Feathered crop", rings, lambda j, i: inner if j >= 8 else ivory)

    # Swept-back spikes are deliberately asymmetric.
    for path in [
        [(-0.361, 0.252, -0.119), (-0.551, 0.249, -0.067), (-0.604, 0.251, -0.035), (-0.687, 0.352, 0.012)],
        [(0.364, 0.071, 0.021), (0.452, 0.013, 0.033), (0.517, 0.002, 0.061), (0.602, 0.054, 0.033)],
    ]:
        pipe(
            "Temple flick", ivory, [(x, pivot + h, z) for x, h, z in path],
            [(0.148, 0.125), (0.073, 0.071), (0.047, 0.038), 0.003], 6,
        )
    for path in [
        [(-0.386, -0.054, 0.173), (-0.394, -0.220, 0.249), (-0.321, -0.334, 0.264), (-0.232, -0.424, 0.282)],
        [(0.353, -0.016, 0.195), (0.326, -0.178, 0.278), (0.237, -0.319, 0.284), (0.146, -0.430, 0.282)],
    ]:
        pipe(
            "Sideburn", ivory, [(x, pivot + h, z) for x, h, z in path],
            [(0.101, 0.063), (0.078, 0.047), (0.049, 0.034), 0.003], 6,
        )
    for path in [
        [(-0.384, -0.171, 0.090), (-0.552, -0.035, 0.112), (-0.586, 0.086, 0.102)],
        [(0.369, 0.016, 0.128), (0.476, -0.081, 0.130), (0.554, -0.167, 0.059)],
    ]:
        pipe(
            "Kicked ends", ivory, [(x, pivot + h, z) for x, h, z in path],
            [(0.079, 0.051), (0.032, 0.036), 0.002], 5,
        )
    pipe(
        "Cowlick", ivory,
        [
            (-0.047, pivot + 0.597, 0.033),
            (-0.166, pivot + 0.675, 0.037),
            (-0.295, pivot + 0.673, 0.062),
            (-0.408, pivot + 0.608, 0.139),
        ],
        [0.014, 0.022, 0.020, 0.001], 6,
    )


def headpiece(n):
    global parent
    parent = bpy.data.objects.new("Gaze", None)
    bpy.context.collection.objects.link(parent)
    parent.location.z = pivot
    if n:
        vesper_head()
        parent = None
        return

    # The chin projects just beyond the slender neck.
    parent.location.y = -0.059
    parent.location.z -= 0.014
    form(
        "Face",
        title,
        [
            (pivot - 0.375, 0.075, 0.121, 0, 0.241),
            (pivot - 0.362, 0.165, 0.193, 0, 0.185),
            (pivot - 0.295, 0.311, 0.265, 0, 0.128),
            (pivot - 0.170, 0.391, 0.352, 0, 0.063),
            (pivot + 0.022, 0.424, 0.423),
            (pivot + 0.233, 0.398, 0.397),
            (pivot + 0.425, 0.299, 0.301),
            (pivot + 0.504, 0.13, 0.148),
        ],
        20,
        sub=1,
        uv=lambda x, h, z: (0.5 + x * 0.558, 0.49 + (h - pivot) * 1.03),
    )
    ivory = "#efeeec"
    inner = "#d8d7d7"
    # The bob is one continuous crown. Each hem point specifies its azimuth,
    # length and optional curl, from the nape around to the centre fringe.
    ends = [
        (-180, -0.477, -0.013),
        (-170, -0.485, -0.008),
        (-152, -0.467, -0.005),
        (-139, -0.469),
        (-117, -0.460),
        (-101, -0.444),
        (-90, -0.419),
        (-76, -0.328),
        (-64, -0.204),
        (-58, -0.391, 0.051),
        (-55, -0.364, 0.041),
        (-52, -0.131, 0.018),
        (-50, -0.139, 0.026),
        (-49, 0.064, -0.011),
        (-39, 0.053, 0.023),
        (-35, 0.082, 0.052),
        (-17, 0.454, 0.023),
        (-4, 0.117, 0.002),
        (9, 0.113, 0.013),
        (20, 0.107, 0.015),
        (22, 0.120, 0.012),
        (28, 0.513, -0.007),
        (32, 0.109, 0.01),
        (41, 0.078, 0.003),
        (46, 0.084, -0.012),
        (51, 0.434, -0.014),
        (53, -0.127, 0.015),
        (54, -0.308, -0.076),
        (64, -0.203, 0.025),
        (75, -0.127, 0.020),
        (79, -0.314, -0.041),
        (84, -0.381, -0.078),
        (92, -0.470, -0.072),
        (98, -0.431, -0.041),
        (104, -0.439, -0.036),
        (115, -0.491, -0.052),
        (122, -0.467, -0.021),
        (130, -0.449, -0.018),
        (145, -0.469, -0.013),
        (161, -0.482),
        (170, -0.488),
    ]
    rings = []
    for j in range(12):
        ring = []
        t = min(1, max(0, (j - 3) / 5))
        for row in ends:
            deg, end, delta = (list(row) + [0])[:3]
            a = radians(deg)
            y = [0.659, 0.631, 0.581, 0.523][j] if j < 4 else 0.523 + (end - 0.523) * t
            r = 0.499 * sqrt(max(0.0, 1 - (max(0, y - 0.142) / 0.535) ** 2))
            r -= 0.442 * min(0, y) ** 2
            r -= 0.028 * max(0, -sin(a)) * max(0, min(1, (y - 0.19) * 3.2))
            r += delta * t * t
            # Return the hem inside the bob, following the slope of the
            # higher cuts so the lining never folds through the fringe.
            if j == 11:
                y, r = 0.052, 0.101
            elif j >= 9:
                r *= (0.955, 0.71)[j - 9]
                y *= (0.993, 0.71)[j - 9]
                if j == 9 and (deg <= -76 or deg >= 79):
                    r *= 0.81
                    y -= 0.001
            # In profile the bob extends behind the headset, then tucks
            # back in at the nape. Keep the fringe and temples in place.
            back = max(0, -cos(a))
            fullness = max(0, 1 - ((y - 0.035) / 0.627) ** 2)
            ring.append((r * sin(a) * (1 + 0.064 * back), pivot + y,
                         r * cos(a) * (1 + 0.358 * back * fullness)))
        rings.append(ring)

    def hair_tint(j, i):
        if j == 7 and ends[i][0] in (92, 115):
            return "#d7d6d8"
        if j < 8:
            return "#c8bdc0" if ends[i][0] in (46, 79) and j > 5 else ivory
        if ends[i][0] == -34 and j == 8:
            return "#d2c1c6"
        if ends[i][0] < -31 or ends[i][0] > 69:
            return "#fdfcf8" if j == 8 else "#eeeff3"
        return inner

    loft("Blunt bob", rings, hair_tint)

    track = [
        (-0.501, 0.126),
        (-0.499, 0.252),
        (-0.421, 0.463),
        (-0.251, 0.596),
        (-0.035, 0.685),
        (0.181, 0.644),
        (0.431, 0.511),
        (0.507, 0.32),
        (0.522, 0.133),
        (0.512, 0.053),
    ]
    pipe(
        "Padded headset bridge",
        "#333940",
        [(x, pivot + y, -0.018) for x, y in track],
        (0.020, 0.057),
        12,
        p=0.32,
        bevel=0.003,
    )
    for a, b in [((-0.448, 0.455), (-0.280, 0.629)), ((0.252, 0.643), (0.474, 0.495))]:
        pipe(
            "Headband slider", "#393e41",
            [(u, pivot + h, -0.019) for u, h in (a, b)],
            (0.051, 0.063), 12, p=0.32, bevel=0.006,
        )
    for s in [-1, 1]:
        angle = 0.125 if s > 0 else -0.084
        center = (s * 0.565, pivot - 0.111, -0.014)

        def speaker(t):
            return (
                center[0] + s * t * cos(angle),
                center[1] + t * 0.107,
                center[2] - t * sin(angle),
            )

        pipe(
            "Headphone",
            lambda j, i: ["#262430", "#34323a", "#22212b", "#a86840", "#b27a4a"][j],
            [speaker(t) for t in [-0.123, -0.061, -0.024, -0.017, -0.008, 0]],
            [0.158, 0.237, 0.231, 0.192, 0.172, 0.163],
            18,
            axis=(0, 1, 0),
            bevel=0.004,
        )
        badge("Receiver", "#19181e", *speaker(0.003), 0.164, 0.029, 0.065, s * (pi / 2 + angle))
    pipe(
        "Boom",
        "#938791",
        [
            (-0.528, pivot - 0.132, 0.171),
            (-0.462, pivot - 0.225, 0.267),
            (-0.418, pivot - 0.299, 0.293),
            (-0.251, pivot - 0.336, 0.376),
        ],
        [0.016, 0.012, 0.009, 0.008],
        sub=1,
    )
    pipe(
        "Microphone",
        lambda j, i: "#bfbac0" if j in (2, 5) else "#f6f6f4",
        [(-0.254 + 0.011 * j, pivot - 0.302 - 0.0155 * j, 0.351 + 0.009 * j) for j in range(9)],
        [0.021, 0.035, 0.034, 0.03, 0.036, 0.034, 0.03, 0.034, 0.023],
        12,
        sub=1,
    )
    parent = None


def arm_pose(s, n, x, y, z):
    if n:
        # The gauntlets flare below the narrow cuff. Carry the binding,
        # knuckle pad and finger loops together as the palm broadens.
        flare = min(1, max(0, (3.065 - y) / 0.18))
        x += 0.23 * flare * (x - s * 0.888)
        z += 0.21 * flare * (z - 0.094)
        y -= 0.21 * max(0, 2.972 - y)
        # One relaxed bend for both arms. The cuff, wrist and knuckles
        # continue along the forearm rather than reversing at the glove.
        upper = min(1, max(0, (y - 3.13) / 0.99))
        elbow = max(0, 1 - abs(y - 3.84) / 0.70)
        # Leave extra room for the holster at the left wrist.
        wrist = 0.006 if s > 0 else 0.024
        x -= s * (0.045 * upper + wrist * (1 - upper))
        y += 0.036 * upper - 0.118 * elbow
        z -= 0.028 * elbow
        return x, y, z
    # The turntable shows a narrow hang in front, with one wrist slightly
    # in front of the hip and the other just behind. Move the whole arm,
    # lining and armband on the same shoulder / elbow / wrist centreline.
    upper = min(1, max(0, (4.56 - y) / 0.65))
    lower = min(1, max(0, (3.91 - y) / 0.58))
    shoulder = 1 - upper
    wrist = min(1, max(0, (3.60 - y) / 0.22))
    reach = -0.037 if s > 0 else -0.258
    return (
        0.90 * x - s * (0.065 * upper + 0.033 * lower),
        y + s * (0.028 * shoulder - 0.006 * wrist) - 0.128 * upper + 0.088 * lower,
        z * (1 + 0.20 * (upper - wrist)) + reach * (0.40 * upper + 0.60 * lower),
    )


def arm_and_hand(s, n, x, h, z):
    """Mirror the finished control mesh. Local axes are outward, down from cuff, forward."""
    verts, faces, colors = [], [], []
    glove = slate if n else graphite if s > 0 else skin

    def put(u, down, v):
        verts.append((s * (x + u), h - down, z + v))
        return len(verts) - 1

    def face(f, color=glove):
        faces.append(f)
        colors.append(color)

    def join(a, b, color):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            face([a[i], a[j], b[j], b[i]], color)

    # In Lumi's 1074px sheet the cuff, thumb end, finger roots and
    # middle fingertip fall at rows 776, 794, 798 and 825 respectively.
    if n:
        sections = [
            (-0.08, 0.080, 0.080, -0.012, 0),
            (0.096, 0.076, 0.085, 0, 0),
            (0.124, 0.067, 0.074, 0.005, 0.008),
            (0.206, 0.086, 0.125, 0.003, 0.024),
            (0.264, 0.074, 0.129, -0.003, 0.030),
            (0.307, 0.059, 0.126, -0.005, 0.029),
        ]
    else:
        sections = [
            (-0.094, 0.087, 0.096, -0.015, 0),
            (0.005, 0.092, 0.124, 0.004, 0),
            (0.060, 0.097, 0.143, 0.007, 0.010),
            (0.161, 0.097, 0.164, 0.012, 0.020),
            (0.244, 0.080, 0.168, 0.012, 0.028),
            (0.291, 0.062, 0.166, 0.008, 0.033),
        ]
    bands = []
    for t, w, d, center, off in sections:
        bands.append(
            [
                [
                    put(
                        center + k * w * (1 - 0.19 * ((i - 2) / 2) ** 2),
                        t + (0.041 * k if n and t > 0.3 else 0) - (0.009 * abs(i - 1.4) if t > 0.2 else 0),
                        off + d * (1 - 0.5 * i),
                    )
                    for i in range(5)
                ]
                for k in (-1, 1)
            ]
        )

    if not n:
        # The silhouette runs directly from the cuff to the end of the thumb.
        # Carry both radial rails up the wrist so there is no separate knuckle spur.
        for b, ui, vi, uo, vo in [
            (0, -0.052, 0.136, 0.055, 0.119),
            (1, -0.078, 0.156, 0.045, 0.175),
            (2, -0.092, 0.169, 0.038, 0.195),
        ]:
            for idx, u, v in [(bands[b][0][0], ui, vi), (bands[b][1][0], uo, vo)]:
                verts[idx] = (s * (x + u), verts[idx][1], z + v)
        # Continue the palmar plane to the wrist without a projecting joint.
        for j, offset in [(1, -0.078), (2, -0.093)]:
            v = bands[j][0][1]
            verts[v] = (s * (x + offset), verts[v][1], verts[v][2])
    # Set the web in from the radial ridge. This leaves room for the
    # lower thumb plane to cross the hand without folding into the index.
    web = bands[3][0][0]
    if n:
        wx, wy, wz = verts[web]
        verts[web] = (wx + s * 0.023, wy - 0.006, wz - 0.024)
    else:
        # Recess the index side where the pad passes in front of the palm.
        for j, u, v in [(3, -0.018, 0.129), (4, -0.035, 0.155), (5, -0.034, 0.186)]:
            i = bands[j][0][0]
            verts[i] = (s * (x + u), verts[i][1], z + v)
        i = bands[3][0][1]
        verts[i] = (s * (x - 0.069), verts[i][1], z + 0.084)
    # Leave a six-edge opening around the index side of the palm. The thumb
    # shares the dorsal ridge and the web instead of branching from a flat face.
    for j, (a, b) in enumerate(zip(bands, bands[1:])):
        dye = skin if n and j < 2 else glove
        for side in (0, 1):
            for i in range(4):
                if j == 2 and side == 0 and i == 0:
                    continue
                if n and j >= 3 and side == 1:
                    continue
                face([a[side][i], a[side][i + 1], b[side][i + 1], b[side][i]], dye)
        for k in (0, 4):
            if j == 2 and k == 0:
                continue
            face([a[0][k], a[1][k], b[1][k], b[0][k]], dye)

    # Six vertices describe the two planes of the thenar pad and the web.
    # Each row is a cross-section from the thumb base through the IP joint to the tip.
    a, b = bands[2:4]
    last = [a[0][1], a[0][0], a[1][0], b[1][0], b[0][0], b[0][1]]
    if n:
        thumb = [
            [
                (-0.116, 0.167, 0.091),
                (-0.090, 0.161, 0.151),
                (-0.014, 0.170, 0.176),
                (0.016, 0.211, 0.167),
                (-0.091, 0.193, 0.136),
                (-0.111, 0.184, 0.097),
            ],
            [
                (-0.137, 0.235, 0.118),
                (-0.118, 0.244, 0.179),
                (-0.064, 0.256, 0.202),
                (-0.035, 0.246, 0.182),
                (-0.080, 0.245, 0.146),
                (-0.112, 0.242, 0.113),
            ],
            [
                (-0.135, 0.294, 0.169),
                (-0.134, 0.284, 0.210),
                (-0.081, 0.277, 0.220),
                (-0.046, 0.277, 0.192),
                (-0.073, 0.286, 0.167),
                (-0.112, 0.288, 0.163),
            ],
            [
                (-0.117, 0.312, 0.168),
                (-0.111, 0.316, 0.209),
                (-0.077, 0.315, 0.219),
                (-0.042, 0.305, 0.197),
                (-0.062, 0.308, 0.163),
                (-0.095, 0.317, 0.163),
            ],
            [
                (-0.088, 0.330, 0.169),
                (-0.084, 0.336, 0.196),
                (-0.057, 0.333, 0.202),
                (-0.035, 0.319, 0.188),
                (-0.047, 0.318, 0.163),
                (-0.069, 0.325, 0.163),
            ],
        ]
    else:
        # The saddle follows the palm, but the free thumb has its own convex
        # cross-section. Keep the axis straight and round only the fingertip.
        thumb = [
            [
                (-0.117, 0.122, 0.128),
                (-0.105, 0.115, 0.175),
                (-0.039, 0.119, 0.211),
                (0.011, 0.130, 0.185),
                (-0.044, 0.153, 0.134),
                (-0.091, 0.145, 0.099),
            ],
        ]
        pad = [
            (-0.054, -0.018), (-0.038, 0.033), (0.019, 0.057),
            (0.057, 0.020), (0.031, -0.024), (-0.023, -0.054),
        ]
        for t, scale in [(0.164, 1.04), (0.208, 1.00), (0.253, 0.97), (0.273, 0.67)]:
            u = -0.077 - 0.25 * (t - 0.164)
            v = 0.154 + 0.17 * (t - 0.164)
            thumb.append([
                (u + du * scale, t + (0.16 * du - 0.075 * dv) * scale, v + dv * scale)
                for du, dv in pad
            ])
    first_thumb = len(verts)
    for j, section in enumerate(thumb):
        ring = [put(*p) for p in section]
        join(last, ring, glove if j < (2 if n else 1) else skin)
        last = ring
    if not n:
        last = last[1:] + last[:1]
    face(last[:4], skin)
    face([last[3], last[4], last[5], last[0]], skin)

    after_thumb = len(verts)
    # Carry the wrist loops through the elbow and deltoid in the same skin mesh.
    # The shoulder seats inside the undersuit. Sleeve linings remain independent.
    previous = bands[0][0] + bands[0][1][::-1]
    for cx, height, cz, w, d, slant in [
        (x - 0.019, h + 0.139, z - 0.017, 0.092, 0.104, 0.015),
        (x - 0.044, h + 0.246, 0.040, 0.114, 0.120, 0.024),
        (0.798, 3.815, -0.038, 0.132, 0.131, 0.039),
        (0.772, 3.939, -0.056, 0.126, 0.119, 0.041),
        (0.681, 4.121, -0.046, 0.130, 0.125, 0.058),
        (0.576, 4.348, -0.014, 0.112, 0.119, 0.039),
        (0.490, 4.505, 0.001, 0.110, 0.130, 0.026),
        (0.414, 4.592, 0.003, 0.117, 0.126, 0.023),
        (0.361, 4.620, 0.001, 0.092, 0.105, 0.002),
        (0.310, 4.645, 0.001, 0.066, 0.083, 0.002),
    ]:
        if n and height > 4.3:
            w *= 0.78
            d *= 0.80
            height -= 0.076
        elif not n and height > 4.55:
            height += 0.037
        ring = []
        for k in range(10):
            a = (k + 0.5) * TAU / 10
            ring.append(put(cx - x - w * sin(a), h - height + slant * sin(a), cz - z + d * cos(a)))
        # Cool occlusion on the upper arm just inside the sleeve.
        shade = "#cdaebe" if not n and 4.34 < height < 4.51 else skin
        join(previous, ring, shade)
        previous = ring
    face(previous, skin)
    first_finger = len(verts)
    for i in range(4):

        def bay(b):
            return [b[0][i], b[1][i], b[1][i + 1], b[0][i + 1]]

        last = bay(bands[-1])
        # Roots, proximal and distal joints and the squared fingertip follow
        # the horizontal edge rows of the reference. Curl on the glove is tighter.
        if n:
            path = [
                (-0.018, 0.348, 0.043, 0.75),
                (-0.043, 0.382, 0.037, 1.24),
                (-0.091, 0.382, 0.031, 1.98),
                (-0.117, 0.334, 0.028, 2.80),
                (-0.095, 0.288, 0.020, 3.28),
            ]
        else:
            path = [
                (-0.011, 0.421, 0.055, 0.16),
                (-0.045, 0.538, 0.048, 0.38),
                (-0.084, 0.636, 0.041, 0.53),
                (-0.089, 0.662, 0.032, 0.56),
            ]
        scale = ([0.96, 1, 0.97, 0.87] if n else [0.92, 1, 0.98, 0.81])[i]
        for j, (u, t, thick, angle) in enumerate(path):
            taper = 0.83 if j == len(path) - 1 else 1
            center = (0.029 if n else 0.033) + (1.5 - i) * (0.063 if n else 0.083)
            half = (0.0308 if n else 0.0408) * taper
            depth = thick * (0.85 if i == 3 else 1)
            ring = [
                put(
                    u * scale + du * depth * cos(angle),
                    0.29 + (t - 0.29) * scale + du * depth * sin(angle),
                    center + dv * half,
                )
                for du, dv in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
            ]
            join(last, ring, glove if n and j < 2 else skin)
            last = ring
        face(last, skin)
    if n:
        # The padded back of the glove spans the knuckles in one piece.
        # Bridge a turned leather edge into the same mesh around all four digits.
        edge = bands[3][1] + [bands[4][1][4]] + bands[5][1][::-1] + [bands[4][1][0]]
        for scale, rise, trim in [(0.98, 0.004, "#314849"), (0.92, 0.010, "#698078")]:
            grid = []
            for band in bands[3:]:
                row = []
                for idx in band[1]:
                    px, py, pz = verts[idx]
                    t = h - py
                    row.append(
                        put(s * px - x + rise, (t - 0.26) * scale + 0.26, (pz - z - 0.03) * scale + 0.03)
                    )
                grid.append(row)
            rim = grid[0] + [grid[1][4]] + grid[2][::-1] + [grid[1][0]]
            join(edge, rim, trim)
            edge = rim
        for a, b in zip(grid, grid[1:]):
            for i in range(4):
                face([a[i], a[i + 1], b[i + 1], b[i]], "#435d5c")
        verts = [(s * (x + 0.82 * (s * px - x)), py, z + 0.89 * (pz - z)) for px, py, pz in verts]
    # Only the rim of the two lower bands survives the padded inset.
    used = sorted({v for f in faces for v in f})
    lookup = {v: i for i, v in enumerate(used)}
    verts = [arm_pose(s, n, *verts[v]) for v in used]
    faces = [[lookup[v] for v in f] for f in faces]
    obj = mesh("Fingerless glove" if n else "Hand", verts, faces, colors, sub=2)
    # Preserve the broad planes of the source mesh while softening its corners.
    crease = obj.data.attributes.new("crease_edge", "FLOAT", "EDGE")
    first, after = lookup[first_thumb], lookup[after_thumb]
    for edge in obj.data.edges:
        i, j = edge.vertices
        amount = 0.40 if min(i, j) >= lookup[first_finger] else 0.17
        if not n and first <= min(i, j) and max(i, j) < after:
            if abs(i - j) == 6 or min(i, j) >= after - 6:
                amount = 0.29
            elif max(i, j) < first + 6:
                amount = 0.33
        crease.data[edge.index].value = amount
    if n:
        form(
            "Glove binding",
            "#425e5e",
            [
                (h - 0.140, 0.083, 0.100, s * (x + 0.005), z + 0.008),
                (h - 0.115, 0.092, 0.106, s * x, z + 0.005),
                (h - 0.083, 0.088, 0.099, s * x, z),
                (h - 0.072, 0.079, 0.091, s * x, z),
            ],
            8,
            0.74,
            warp=lambda v, a, j: arm_pose(s, n, *v),
            bevel=0.006,
        )


def arms(s, n):
    x = 0.888 if n else 0.908
    h = 3.055 if n else 3.306
    z = 0.094

    # The outside and inside follow the same pattern. Both hems have
    # turned edges; looking into either opening reveals the arm inside.
    def sleeve(name, rows, dye, thickness, count=12, upper=False):
        pattern = rows + [rows[-1]] * 3 if upper else rows
        loops = []
        for inset in (0, thickness):
            part = []
            for j, (y, cx, cz, w, d, slant) in enumerate(pattern):
                ring = []
                for i in range(count):
                    angle = TAU * i / count
                    # Narrower contrast insets on the leading edge of the bands.
                    if name == "Signal band":
                        if s > 0 and i in (1, 3):
                            angle += 0.077 if i == 1 else -0.18
                        if s < 0 and i == 0:
                            angle += 0.232
                    if upper and s > 0 and i == 11:
                        angle += 0.116
                    side = power(sin(angle), 0.92)
                    front = power(cos(angle), 0.92)
                    yy = y + slant * side
                    xx = cx + (w - inset) * side
                    zz = cz + (d - inset) * front
                    if upper and 3 <= j <= 6:
                        # Ease the inner fold away from the hip; leave the
                        # broad outer panel hanging past the bent elbow.
                        weight = (0.35, 0.78, 1.0, 0.12)[j - 3]
                        xx += 0.028 * weight * max(0, -side)
                        yy -= 0.043 * weight * max(0, side)
                    if name == "Signal band" or (upper and 6 <= j <= 8):
                        yy -= 0.025 * front
                    if upper and j >= len(rows):
                        # Interpolate from the elbow into an oblique opening. The
                        # rolled shoulder edge sits in a plane across the upper arm.
                        t = (0.36, 0.72, 1)[j - len(rows)]
                        flare = 4 * t * (1 - t)
                        ex, ey, ez = xx, yy, zz
                        sx = (
                            0.469
                            + (0.103 - inset * 0.76) * side
                            + (0.091 - 0.057 * max(0, side)) * abs(front)
                            - 0.034 * max(0, side) ** 2
                        )
                        sy = 4.531 + (0.141 - inset * 0.61) * side - 0.038 * abs(front)
                        sy += 0.024 * max(0, side)
                        sz = 0.002 + (0.176 - inset + 0.018 * max(0, side) ** 2) * front
                        xx = (1 - t) * ex + t * sx + 0.016 * flare * side
                        yy = (1 - t) * ey + t * sy
                        zz = (1 - t) * ez + t * sz + 0.022 * flare * front
                    ring.append(arm_pose(s, n, s * xx, yy, zz))
                part.append(ring)
            loops.extend(part if not inset else reversed(part))

        def colour(j, i):
            if j == len(pattern) - 1:
                return olive if upper else ink
            if j >= len(pattern):
                return olive if upper and j < len(pattern) + 3 else "#161920" if not n else "#102125"
            return dye(j, i)

        loft(name, loops, colour, closed=True)

    if n:
        rows = [
            (h + 0.013, x, z, 0.124, 0.127, -0.026),
            (h + 0.124, x, z, 0.149, 0.156, -0.037),
            (h + 0.150, x, z, 0.161, 0.164, -0.040),
            (h + 0.279, 0.928, 0.031, 0.251, 0.244, 0.005),
            (3.642, 0.847, -0.017, 0.224, 0.207, 0.057),
            (3.853, 0.761, -0.061, 0.208, 0.201, 0.060),
            (3.878, 0.754, -0.058, 0.193, 0.184, 0.064),
            (4.148, 0.672, -0.046, 0.180, 0.188, 0.073),
            (4.508, 0.526, -0.026, 0.156, 0.162, 0.064),
            (4.641, 0.438, -0.009, 0.120, 0.147, 0.017),
            (4.704, 0.388, -0.006, 0.108, 0.110, 0.010),
        ]
        sleeve("Field sleeve", rows, lambda j, i: ink if j < 2 else "#15292a" if j == 5 else deep, 0.011, count=10)
    else:
        rows = [
            (h - 0.025, x, z + 0.021, 0.146, 0.188, -0.035),
            (h + 0.025, x, z + 0.012, 0.153, 0.187, -0.037),
            (h + 0.118, x, z, 0.166, 0.187, -0.046),
            (h + 0.166, 0.901, 0.070, 0.199, 0.221, -0.031),
            (h + 0.241, 0.886, 0.032, 0.235, 0.278, -0.013),
            (h + 0.348, 0.864, -0.003, 0.290, 0.297, 0.023),
            (3.889, 0.798, -0.050, 0.268, 0.247, 0.033),
            (3.928, 0.784, -0.054, 0.255, 0.244, 0.035),
            (4.056, 0.727, -0.050, 0.237, 0.226, 0.041),
        ]
        # Shoulder tab bridges the neckline and the high side of the open sleeve.
        # Its dark underside remains visible at the top of the armhole.
        flap = []
        for u, y, front, back in [
            (0.182, 4.707, 0.061, -0.213),
            (0.305, 4.722, 0.084, -0.208),
            (0.398, 4.727, 0.134, -0.151),
            (0.456, 4.726, 0.130, -0.116),
            (0.527, 4.698, 0.108, -0.055),
        ]:
            flap.append(
                [
                    arm_pose(s, n, s * u, y + off - abs(v) * 0.19, v)
                    for off, v in [(0, front), (0, back), (-0.026, back), (-0.026, front)]
                ]
            )
        loft("Shoulder tab", flap, lambda j, i: olive if i in (0, 1) else ink, bevel=0.003)

        def fabric(j, i):
            if j == 0:
                return graphite
            if j < 3 or (j < 8 and 5 <= i <= 10) or (j == 8 and 6 <= i <= 9) or (j == 10 and 4 <= i <= 7):
                return ink
            if j == 6:
                return olive
            return lime

        sleeve("Open flight sleeve", rows, fabric, 0.012, upper=True)
        sleeve(
            "Signal band",
            [
                (3.922, 0.785, -0.053, 0.277, 0.266, 0.034),
                (4.054, 0.731, -0.051, 0.259, 0.249, 0.041),
            ],
            lambda j, i: orange if i in ((1, 2) if s > 0 else (0, 1)) else "#181818",
            0.016,
            count=12,
        )
    arm_and_hand(s, n, x, h, z)


def lumi_ankle(s):
    # The support leg is almost straight from the front. Both shins
    # incline forward from a common heel line in profile.
    return 0.087 + 0.415 * s, -0.167 - 0.012 * s


def trainer(s):
    # One closed sole and upper with a shared footprint.
    turn = 0.109 * s
    x, z = lumi_ankle(s)

    def move(u, y, v):
        # The long platform extends fore and aft of the ankle. Keep its
        # sole level and carry the piping and laces with the upper.
        u *= 0.946
        v *= 1.45
        return x + u * cos(turn) + v * sin(turn), y * 1.075, z + v * cos(turn) - u * sin(turn)

    rings = []
    footprint = [
        (0, 1),
        (0.60, 1),
        (0.92, 0.916),
        (1, 0.756),
        (1, 0.595),
        (0.96, 0.448),
        (0.84, 0.305),
        (0.88, 0.183),
        (0.8, 0.098),
        (0.56, 0),
        (0, 0),
    ]
    footprint += [(-u, v) for u, v in footprint[-2:0:-1]]
    for y, w, f, b in [
        (0, 0.386, 0.794, -0.313),
        (0.038, 0.402, 0.812, -0.325),
        (0.181, 0.393, 0.803, -0.322),
        (0.202, 0.379, 0.78, -0.305),
        (0.348, 0.375, 0.773, -0.296),
        (0.402, 0.37, 0.761, -0.29),
        (0.425, 0.367, 0.754, -0.282),
        (0.534, 0.338, 0.65, -0.263),
        (0.62, 0.301, 0.416, -0.248),
        (0.71, 0.267, 0.258, -0.237),
        (0.877, 0.253, 0.237, -0.224),
        (0.899, 0.269, 0.251, -0.241),
        (0.95, 0.269, 0.251, -0.241),
        (0.961, 0.225, 0.221, -0.208),
    ]:
        ring = []
        for u, v in footprint:
            # Break up the long platform in profile. Only the instep
            # lifts off the floor, leaving full contact at heel and toe.
            arch = max(0, 1 - abs(v - 0.305) / 0.121)
            rise = arch * 0.165 * max(0, 1 - y / 0.45)
            rise += (1 - v) * 0.046 * (0.42 < y < 0.68)
            ring.append(move(u * w, y + rise, b + (f - b) * v))
        rings.append(ring)

    def dye(j, i):
        k = min(i, 19 - i)
        if j <= 1:
            return "#cbbfd9" if k >= 4 else white
        if k == 4 and j <= 6:
            return lime if j >= 4 else white
        if 5 <= k <= 7 and j < 5:
            return ink
        if j == 2 or j == 5:
            return ink
        if j == 3:
            return ink if k < 4 or k > 6 else "#978eaa" if k == 5 else lime
        if j == 4 and k == 5:
            return ink
        if j < 7:
            return white if k < 4 else lime
        if j == 7 and k >= 3:
            return graphite
        if j in (10, 12):
            return ink
        return "#fcffba" if k == 0 else lime

    # Bridge across the sole at each change of slope under the arch.
    base = [tuple(range(6)) + tuple(range(15, 20)), (5, 6, 14, 15), (6, 7, 13, 14), tuple(range(7, 14))]
    loft("Platform trainer", rings, dye, base=base, bevel=0.009)
    for side in (-1, 1):
        pipe(
            "Tongue piping",
            ink,
            [
                move(side * u, y, v)
                for u, y, v in [
                    (0.162, 0.887, 0.242),
                    (0.17, 0.715, 0.268),
                    (0.181, 0.628, 0.426),
                    (0.196, 0.539, 0.659),
                    (0.199, 0.476, 0.72),
                ]
            ],
            0.014,
            axis=(1, 0, 0),
        )
    for i in range(3):
        y = 0.563 + i * 0.043
        v = 0.612 - i * 0.101
        pipe(
            "Lacing",
            ink,
            [move(-0.205, y - 0.014, v), move(0, y + 0.009, v), move(0.205, y - 0.014, v)],
            0.013,
        )


def fit_field_leg(part, s):
    """Carry the boot, straps and plates along the same two leg segments."""
    hip, knee, ankle = 2.935, 1.805, 0.445
    for vertex in part.data.vertices:
        u, back, h = vertex.co
        thigh = min(1, max(0, (hip - h) / (hip - knee)))
        shin = min(1, max(0, (knee - h) / (knee - ankle)))
        center = s * (0.316 + 0.089 * thigh + 0.154 * shin)
        # Both knees sit just ahead of the hip-to-heel line. The toes
        # follow the slight outward turn of the knees on a level floor.
        forward = (0.092 + s * 0.095) * (thigh - shin) + s * 0.214 * shin
        angle = s * (0.086 * thigh + 0.048 * shin)
        lateral = u - s * 0.316
        vertex.co = (
            center + lateral * cos(angle) - back * sin(angle),
            -forward + lateral * sin(angle) + back * cos(angle),
            h,
        )
    part.data.update()


def legs(s, n):
    x = s * 0.316 if n else s * 0.301 + 0.010
    form(
        "Thigh",
        skin,
        [
            (2.095, 0.159, 0.156, x, 0) if n else (2.565, 0.152, 0.144, x, 0.024),
            (2.51 if n else 2.666, 0.201, 0.209, x, 0.024),
            (2.846, 0.242, 0.241, x, 0) if n else (2.846, 0.227, 0.232, x, 0),
            (3.207, 0.242, 0.256, x, 0) if n else (3.207, 0.209, 0.211, 0.81 * x, 0),
        ],
        16,
    )
    if not n:
        a, z = lumi_ankle(s)
        k = s * 0.345 + 0.040
        knee = 0.054 - 0.009 * s
        form(
            "Overknee",
            lambda j, i: ink if j == 4 else graphite,
            [
                (0.909, 0.207, 0.208, a, z),
                (1.037, 0.207, 0.209, a, z),
                (1.536, 0.217, 0.216, a * 0.55 + k * 0.45, z * 0.55 + knee * 0.45),
                (2.10, 0.202, 0.207, k, knee),
                (2.579, 0.215, 0.232, x, 0.024),
                (2.659, 0.216, 0.233, x, 0.024),
            ],
            12,
        )
        if s < 0:
            form(
                "Garter",
                ink,
                [(2.704, 0.238, 0.24, x, 0.018), (2.783, 0.241, 0.244, x, 0.018)],
                16,
                bevel=0.005,
            )
            for y in [2.619, 2.745]:
                badge("Buckle", steel, x - 0.027, y, 0.264, 0.139, 0.028, 0.078, -0.09)
                badge("Webbing", ink, x - 0.028, y, 0.281, 0.095, 0.014, 0.046, -0.09)
        trainer(s)
        return
    form(
        "Shorts",
        ink,
        [(2.761, 0.241, 0.253, x, 0, s * 0.079), (2.91, 0.282, 0.285, x * 0.9, 0), (3.26, 0.288, 0.292, x * 0.82, 0)],
        14,
        bevel=0.015,
    )
    for j in range(2):
        height = 2.454 + j * 0.160
        w = 0.211 + j * 0.019
        tilt = s * 0.061 * (-1) ** j
        form(
            "Holster strap",
            "#152829",
            [
                (height, w, w + 0.012, x, 0.025, tilt),
                (height + 0.072, w + 0.006, w + 0.018, x, 0.025, tilt),
            ],
            14, bevel=0.005,
        )
        badge("Leg clasp", "#293d3d", x + s * 0.112, height + 0.033, w + 0.021, 0.097, 0.030, 0.077, s * 0.45)
        badge("Clasp slot", ink, x + s * 0.117, height + 0.033, w + 0.033, 0.064, 0.016, 0.036, s * 0.45, 0.003)
    pipe(
        "Belt suspension",
        ink,
        [(x + s * 0.188, 2.454, 0.153), (x + s * 0.180, 2.542, 0.181),
         (x + s * 0.163, 2.792, 0.223), (x + s * 0.112, 3.075, 0.276)],
        (0.021, 0.029), 8, axis=(1, 0, 0), p=0.39,
    )
    if s > 0:
        form("Holster", ink, [
            (2.397, 0.085, 0.099, x + 0.223, 0.089),
            (2.454, 0.130, 0.148, x + 0.221, 0.092),
            (2.637, 0.136, 0.151, x + 0.223, 0.094),
            (2.781, 0.124, 0.123, x + 0.231, 0.086)
        ], 10, 0.54, bevel=0.008)
        badge("Turn lock", deep, x + 0.296, 2.604, 0.202, 0.166, 0.067, 0.208, 0.922, 0.016)
    # The tall leather boot narrows behind the knee and opens over a
    # pointed greave. Its heel and vamp share the ankle's pitch.
    form(
        "Greave",
        lambda j, i: "#1a3132" if j in (1, 4) else deep,
        [
            (0.383, 0.093, 0.113, x, 0),
            (0.463, 0.111, 0.119, x, 0),
            (0.553, 0.108, 0.121, x, 0),
            (0.649, 0.101, 0.110, x, -0.006),
            (1.262, 0.158, 0.174, x + s * 0.012, -0.033),
            (1.443, 0.166, 0.172, x + s * 0.013, -0.031),
            (1.656, 0.139, 0.138, x, -0.012),
            (1.819, 0.159, 0.158, x, 0),
            (2.043, 0.184, 0.177, x, 0),
            (2.166, 0.202, 0.196, x, 0),
            (2.298, 0.205, 0.192, x, 0),
        ],
        10, 0.86, bevel=0.005,
    )
    form(
        "Guard strap", ink,
        [(2.100, 0.226, 0.213, x, 0, 0.047 * s),
         (2.183, 0.230, 0.219, x, 0, 0.041 * s)],
        10, 0.71, bevel=0.007,
    )
    for side in [-1, 1]:
        patch(
            "Knee plate",
            "#1c3234" if side * s < 0 else "#142a2c",
            [
                ((x, h, d), (x + side * w, h + rise, e))
                for h, w, d, e, rise in [
                    (1.628, 0.127, 0.153, 0.061, 0.142),
                    (1.836, 0.177, 0.231, 0.103, 0.026),
                    (2.092, 0.194, 0.238, 0.114, -0.050),
                ]
            ],
            0.076, 0.004,
        )
    form(
        "Tapered heel",
        ink,
        [(0, 0.082, 0.079, x, -0.056), (0.206, 0.114, 0.128, x, -0.035)],
        10, 0.62, bevel=0.007,
    )

    def toe(v, angle, j):
        u, h, d = v
        return u, h + max(0, 0.171 - d) * max(0, 0.35 - h), d

    form(
        "Ankle boot",
        lambda j, i: ink if j == 0 else deep,
        [
            (0, 0.089, 0.209, x, 0.285),
            (0.061, 0.101, 0.303, x, 0.213),
            (0.153, 0.110, 0.309, x, 0.185),
            (0.262, 0.129, 0.207, x, 0.064),
            (0.353, 0.121, 0.134, x, 0),
            (0.449, 0.110, 0.117, x, 0),
        ],
        10, 0.66, toe, bevel=0.007,
    )
    form("Boot cuff", "#1e3638", [
        (0.334, 0.137, 0.156, x, 0.025),
        (0.388, 0.145, 0.166, x, 0.018),
        (0.482, 0.119, 0.146, x, 0.008)
    ], 8, 0.72, bevel=0.006)


def flight_vest():
    # Draft each half from the centre front around to the spine. Shared
    # centre vertices close the bib between the V neck and split lower hem.
    vertices, faces, colours = [], [], []
    index = {}
    boundary = {}
    levels = [
        (3.802, 0.425, 0.290, 0.502),
        (3.879, 0.423, 0.292, 0.446),
        (4.126, 0.447, 0.332, 0.291),
        (4.218, 0.462, 0.355, 0.213),
        (4.274, 0.484, 0.357, 0),
        (4.388, 0.476, 0.337, 0),
        (4.633, 0.447, 0.245, 0),
        (4.709, 0.429, 0.197, 0.177),
        (4.737, 0.208, 0.179, 0.561),
        (4.769, 0.177, 0.161, 0.733),
    ]

    def point(side, row, col):
        y, w, d, gap = levels[row]
        key = (0 if col == 24 or (col == 0 and not gap) else side, row, col)
        if key not in index:
            a = gap + (pi - gap) * col / 24
            if row >= 4 and row <= 7:
                # Curve round the front edge of the armhole.
                stop = (1.32, 1.228, 1.208, 1.201)[row - 4]
                if col <= 8:
                    a = gap + (stop - gap) * col / 8
                elif col <= 16:
                    a = stop + (pi - 2 * stop) * (col - 8) / 8
                else:
                    a = pi - stop * (24 - col) / 8
            if col == 24:
                a = pi
            lift = (0.082 * sin(a) ** 2 + (0.068 if side < 0 else 0) * max(0, cos(a))) * max(0, (4.13 - y) / 0.318)
            if row == 5:
                lift = 0.095 * sin(a) ** 4
            if row == 7:
                lift = (-0.037 + side * 0.044) * sin(a) ** 2 + 0.019 * max(0, 1 - col / 3)
            if row == 8:
                lift = 0.009 * max(0, 1 - col / 8)
            if row == 9:
                # Turn up the lip beside the clavicle, easing into the hood.
                lift = 0.010 * cos(a) - 0.015 * max(0, 1 - col / 2)
            index[key] = len(vertices)
            for inset in (0, 0.020):
                # The lining turns under the shoulder at the top of the vest.
                drop = inset * (0.55 if row == 9 else 1 if row == 8 else 0.67 if row == 7 else 0)
                vertices.append((side * (w - inset) * sin(a), y + lift - drop, (d - inset) * cos(a)))
        return index[key]

    for side in [-1, 1]:
        for row in range(len(levels) - 1):
            for col in range(24):
                if 4 <= row < 7 and 8 <= col < 16:
                    continue
                quad = [
                    point(side, row, col),
                    point(side, row, col + 1),
                    point(side, row + 1, col + 1),
                    point(side, row + 1, col),
                ]
                faces.extend([quad, [v + 1 for v in reversed(quad)]])
                colours.extend([lime if row == 8 else "Shell", olive if row == 8 else graphite])
                for i, j in zip(quad, quad[1:] + quad[:1]):
                    key = tuple(sorted((i, j)))
                    if key in boundary:
                        del boundary[key]
                    else:
                        boundary[key] = (i, j)
    for a, b in boundary.values():
        faces.append([a, b, b + 1, a + 1])
        colours.append(
            olive
            if min(vertices[a][1], vertices[b][1]) >= 4.55
            and max(abs(vertices[a][0]), abs(vertices[b][0])) < 0.218
            else ink
        )

    def uv(x, y, z):
        return 0.5 + atan2(x, z * 1.42) / TAU, min(0.999, 1 - (4.774 - y) / 0.989)

    vest = mesh("Flight jacket", vertices, faces, colours, uv=uv)
    # Show the exterior pattern lines without the diagonal triangulation
    # generated by the exporter or the closely spaced inner lining.
    cuts = {v: (row, col) for (_, row, col), v in index.items()}
    lines = []
    for edge in vest.data.edges:
        i, j = edge.vertices
        if i not in cuts or j not in cuts:
            continue
        (r, c), (q, _) = cuts[i], cuts[j]
        if r != q and c % 4 != 0:
            continue
        if r == q and r in (1, 3):
            continue
        for v in (i, j):
            lines.extend(round(t, 5) for t in vertices[v])
    vest["guides"] = lines


def torso(n):
    if n:
        form("Neck", deep, [(4.497, 0.226, 0.197), (4.764, 0.119, 0.122), (5.095, 0.135, 0.144)], 16)
        form(
            "Undersuit",
            deep,
            [
                (3.11, 0.514, 0.295),
                (3.417, 0.461, 0.288),
                (3.72, 0.34, 0.24),
                (4.14, 0.41, 0.289),
                (4.475, 0.446, 0.238),
                (4.591, 0.382, 0.18),
                (4.648, 0.165, 0.147),
            ],
            16,
            sub=1,
        )
        form(
            "Ribbed collar",
            lambda j, i: "#243d3d" if j == 4 else ink,
            [
                (4.55, 0.387, 0.244),
                (4.706, 0.242, 0.206),
                (4.735, 0.202, 0.188),
                (4.841, 0.192, 0.180),
                (4.868, 0.195, 0.186),
                (4.900, 0.169, 0.165),
            ],
            16,
            bevel=0.005,
        )

        # The carrier rises to a chevron under the chest plate. Roll the
        # dart out toward the side seam before reaching the armhole.
        def carrier(v, a, j):
            x, h, z = v
            if j == 3:
                h -= max(0, 1 - abs(x) / 0.282) * max(0, cos(a)) * 0.089
            if j == 4 and z > 0:
                z += 0.030 * max(0, 1 - abs(x) / 0.31)
            return x, h, z

        form(
            "Carrier",
            lambda j, i: "#233e40" if j == 2 else deep,
            [
                (3.846, 0.423, 0.338),
                (4.068, 0.465, 0.363),
                (4.163, 0.476, 0.364),
                (4.280, 0.488, 0.390),
                (4.379, 0.473, 0.379),
                (4.541, 0.425, 0.305),
                (4.669, 0.395, 0.226),
                (4.707, 0.349, 0.207),
                (4.728, 0.216, 0.193),
            ],
            16,
            0.89,
            carrier,
            bevel=0.007,
        )
        for s in [-1, 1]:
            path = [
                (s * 0.247, 4.267, 0.344),
                (s * 0.239, 4.392, 0.341),
                (s * 0.249, 4.496, 0.305),
                (s * 0.263, 4.548, 0.274),
                (s * 0.279, 4.677, 0.168),
                (s * 0.314, 4.704, 0.039),
                (s * 0.313, 4.682, -0.162),
                (s * 0.265, 4.526, -0.273),
                (s * 0.238, 4.239, -0.369),
            ]
            pipe(
                "Shoulder webbing",
                lambda j, i: "#294343" if j == 2 else "#192c2e",
                path, (0.018, 0.074), 8, axis=(1, 0, 0), p=0.25, bevel=0.004,
            )
        # One folded plate, with an inset centre ridge and tapered wings.
        for s in [-1, 1]:
            patch(
                "Breast plate",
                "#334d4e" if s > 0 else "#405e5f",
                [
                    ((0, 4.372, 0.424), (s * 0.213, 4.374, 0.363)),
                    ((0, 4.428, 0.409), (s * 0.203, 4.429, 0.355)),
                    ((0, 4.537, 0.344), (s * 0.162, 4.531, 0.304)),
                ],
                0.039, 0.002,
            )
        mesh(
            "Rank insignia",
            [(-0.056, 4.438, 0.413), (0, 4.406, 0.430), (0.056, 4.438, 0.413),
             (0, 4.531, 0.358), (0, 4.449, 0.452), (0, 4.438, 0.364)],
            [(i, (i + 1) % 4, k) for k in (4, 5) for i in range(4)],
            [ink, deep, "#233a3b", "#122c2d"] + [ink] * 4,
            smooth=False,
        )
        form("Vest band", ink, [(3.808, 0.458, 0.362), (4.174, 0.477, 0.377)], 24, 0.86, bevel=0.010)
        for j in range(2):
            for i in range(14):
                a = TAU * i / 14

                def wrap(v, t, l):
                    x, y, z = v
                    u = a + x
                    w = 0.463 + (y - 3.808) * 0.053
                    return (
                        (w + z) * power(sin(u), 0.87),
                        y + 0.023 * (1 - cos(u)),
                        (w - 0.099 + z) * power(cos(u), 0.87),
                    )

                y = 3.821 + 0.176 * j
                form(
                    "Webbing cell",
                    "#1d3234",
                    [(y, 0.193, 0.013), (y + 0.118, 0.193, 0.013)],
                    8, 0.29, wrap, bevel=0.005,
                )
        form("Waist cincher", deep, [(3.28, 0.527, 0.369), (3.52, 0.447, 0.331),
                                    (3.741, 0.397, 0.312), (3.87, 0.404, 0.308)], 20)
        # Two crossing ties sit beneath the low, draped waist wrap.
        for strand in (-1, 1, 0, 2):
            path = []
            for i in range(25):
                a = (i - 12) * 0.132
                if strand in (-1, 1):
                    y = 3.555 + 0.222 * sin(a) * strand
                else:
                    y = 3.659 - 0.047 * strand - 0.074 * cos(a * 2)
                w = 0.404 + 0.228 * max(0, 3.741 - y) + 0.101 * max(0, 3.52 - y)
                z = 0.318 + 0.086 * max(0, 3.741 - y) + 0.079 * max(0, 3.52 - y)
                if strand in (0, 2):
                    w += 0.009
                    z += 0.009
                path.append((w * sin(a), y, z * cos(a)))
            pipe("Cross lacing", "#2c4142", path, 0.0055, 6, axis=(0, 1, 0))
        form(
            "Utility belt",
            strap,
            [(3.251, 0.544, 0.373), (3.312, 0.546, 0.391), (3.445, 0.500, 0.360)],
            18, bevel=0.012,
        )
        for i in [-1, 0, 1]:
            a = i * 0.506
            x = 0.528 * sin(a)
            z = 0.384 * cos(a)
            form("Belt loop", "#1d3336", [
                (3.170, 0.035, 0.040, x, z), (3.397, 0.037, 0.041, x, z)
            ], 8, 0.4)
            def pouch(v, t, j):
                u, y, d = v
                return x + u * cos(a) + d * sin(a), y, z + d * cos(a) - u * sin(a)
            form("Cartridge pouch", deep, [
                (2.879, 0.082, 0.042), (2.934, 0.119, 0.071), (3.077, 0.126, 0.096),
                (3.201, 0.117, 0.063), (3.249, 0.095, 0.043)
            ], 8, 0.47, pouch, bevel=0.008)
            form("Pouch flap", "#273f41", [
                (3.001, 0.044, 0.011, 0, 0.094), (3.071, 0.123, 0.022, 0, 0.095),
                (3.185, 0.115, 0.030, 0, 0.068), (3.244, 0.095, 0.031, 0, 0.034)
            ], 8, 0.42, pouch, bevel=0.004)
            form("Snap", "#ccaeb7", [
                (3.034, 0.003, 0.011, 0, 0.111), (3.065, 0.027, 0.013, 0, 0.12),
                (3.096, 0.003, 0.011, 0, 0.117)
            ], 8, 0.44, pouch)
        for s in [-1, 1]:
            form(
                "Hip guard",
                deep,
                [
                    (2.731, 0.154, 0.278, s * 0.515, 0, s * 0.096),
                    (3.127, 0.155, 0.241, s * 0.438, -0.041),
                    (3.356, 0.112, 0.174, s * 0.409, -0.037),
                ],
                10, 0.57, bevel=0.009,
            )
            pipe("Kit ring", "#667472", [
                (s * 0.425, 3.127, 0.228), (s * 0.397, 3.085, 0.249),
                (s * 0.427, 3.052, 0.246), (s * 0.504, 3.052, 0.222),
                (s * 0.528, 3.083, 0.207), (s * 0.499, 3.120, 0.211)
            ], 0.012, 6)
        form(
            "Field pack",
            strap,
            [
                (3.792, 0.302, 0.13, 0, -0.399),
                (3.858, 0.368, 0.166, 0, -0.426),
                (4.398, 0.37, 0.172, 0, -0.407),
                (4.51, 0.304, 0.126, 0, -0.368),
            ],
            16,
            0.39,
            bevel=0.023,
        )
        badge("Outer pouch", deep, 0, 4.009, -0.602, 0.563, 0.109, 0.277, pi, 0.034)
        badge("Foldover flap", slate, 0, 4.309, -0.587, 0.642, 0.112, 0.218, pi, 0.028)
        for s in [-1, 1]:
            badge("Compression tape", ink, s * 0.195, 4.179, -0.649, 0.079, 0.025, 0.458, pi)
            badge("Release", steel, s * 0.195, 4.166, -0.669, 0.098, 0.033, 0.081, pi)
    else:
        form(
            "Neck", skin,
            [
                (4.623, 0.150, 0.131, 0, 0.028),
                (4.747, 0.094, 0.098, 0, 0.044),
                (4.887, 0.092, 0.094, 0, 0.057),
                (4.982, 0.106, 0.107, 0, 0.052),
                (5.099, 0.135, 0.130, 0, 0.044),
            ], 16,
        )

        def clavicle(v, a, j):
            x, y, z = v
            hollow = max(0, cos(a)) ** 8
            if j in (7, 8, 9):
                y -= 0.022 * hollow
                z -= 0.013 * hollow
            return x, y, z

        # One continuous white knit from the waist through the collarbones.
        # The jacket above it provides the shadow in the split below the bib.
        form(
            "Undersuit", white,
            [
                (3.11, 0.50, 0.293), (3.441, 0.371, 0.254),
                (3.665, 0.319, 0.203), (3.776, 0.305, 0.200),
                (3.935, 0.330, 0.217), (4.167, 0.388, 0.278),
                (4.411, 0.398, 0.272), (4.575, 0.372, 0.210),
                (4.663, 0.334, 0.161), (4.707, 0.196, 0.157, 0, 0.019),
                (4.732, 0.119, 0.111, 0, 0.044),
                (4.758, 0.111, 0.110, 0, 0.044),
                (4.751, 0.104, 0.105, 0, 0.044),
            ], 16, warp=clavicle, sub=1,
        )
        flight_vest()

        def zipuv(x, y, z):
            return 0.5 + x * 0.368, 1 - (4.744 - y) / 0.958

        form(
            "Placket",
            "Shell",
            [
                (3.975, 0.077, 0.022, 0, 0.323),
                (4.14, 0.080, 0.024, 0, 0.345),
                (4.287, 0.083, 0.021, 0, 0.352),
            ],
            12,
            0.3,
            uv=zipuv,
        )
        # The fold hangs down the centre of the upper back, leaving the
        # shoulder openings visible from behind.
        form(
            "Hood",
            lambda j, i: olive if j < 2 else lime,
            [
                (4.230, 0.014, 0.018, 0, -0.382),
                (4.329, 0.191, 0.105, 0, -0.390),
                (4.403, 0.276, 0.128, 0, -0.390),
                (4.615, 0.411, 0.188, 0, -0.312),
                (4.713, 0.315, 0.180, 0, -0.208),
                (4.755, 0.212, 0.138, 0, -0.137),
                (4.760, 0.155, 0.098, 0, -0.117),
            ],
            20,
            bevel=0.009,
        )
        def skirt_cut(v, a, j):
            x, y, z = v
            if j <= 2:
                y += (1 if j < 2 else 0.45) * (0.061 * abs(sin(a)) ** 5 - 0.008 * max(0, cos(a)))
            if j >= 3:
                y += 0.070 * sin(a) ** 2 - 0.038 * max(0, cos(a))
            return x, y, z

        form(
            "Skirt",
            lambda j, i: "#242425" if j == 0 else graphite,
            [
                (2.98, 0.585, 0.414),
                (3.024, 0.589, 0.416),
                (3.188, 0.566, 0.398),
                (3.567, 0.397, 0.286),
                (3.633, 0.354, 0.265),
            ],
            20,
            warp=skirt_cut,
            bevel=0.008,
        )
        for s in [-1, 1]:

            def pocket(v, a, j):
                x, y, z = v
                # Curve the pocket around the hip, following the skirt taper.
                return x + s * (0.428 + (3.547 - y) * 0.35 - 1.92 * z * z), y, z

            form(
                "Welt pocket",
                lambda j, i: ink if j == 2 else "#424145",
                [
                    (3.140, 0.032, 0.110, 0, -0.076),
                    (3.167, 0.043, 0.131, 0, -0.076),
                    (3.362, 0.043, 0.133, 0, -0.076),
                    (3.381, 0.044, 0.133, 0, -0.076),
                    (3.431, 0.046, 0.131, 0, -0.076),
                    (3.458, 0.032, 0.116, 0, -0.076),
                ],
                12,
                0.42,
                pocket,
                bevel=0.003,
            )
        rings = []
        for a, y in [
            (0.348, 3.62),
            (0.4, 3.559),
            (0.429, 3.532),
            (0.495, 3.47),
            (0.539, 3.444),
            (0.717, 3.389),
            (0.932, 3.326),
            (1.228, 3.248),
            (1.48, 3.191),
            (1.736, 3.135),
            (2.053, 3.107),
        ]:
            corner = []
            for r, t in [(0, -1), (0, 1), (0.023, 1), (0.023, -1)]:
                b = a + t * 0.111 * max(0, 1 - a)
                h = y + 0.020 + 0.059 * t * min(1, a)
                w = 0.404 + (3.643 - h) * 0.401 + r + 0.032 * max(0, sin(b)) ** 8
                corner.append((w * sin(b), h, (0.287 + (3.643 - h) * 0.268 + r) * cos(b)))
            rings.append(corner)
        loft(
            "Diagonal utility strap",
            rings,
            lambda j, i: white if j == 0 else orange if j in (2, 4, 7, 8) else ink,
            bevel=0.004,
        )
        # Leave space for the wrists outside the pockets and bring the
        # shoulder seams in with the narrower arm span.
        for part in bpy.context.scene.objects:
            if part.type == "MESH" and not part.parent and part.name != "Neck":
                part.scale.x = 0.90


def bake_ambient(scene):
    """Record local cloth contact on the cage, so it follows the posed limbs."""
    graph = bpy.context.evaluated_depsgraph_get()
    parts = [o for o in scene.objects if o.type == 'MESH']
    verts, faces = [], []
    for part in parts:
        evaluated = part.evaluated_get(graph)
        base = len(verts)
        verts.extend(evaluated.matrix_world @ v.co for v in evaluated.data.vertices)
        faces.extend(tuple(base + i for i in f.vertices) for f in evaluated.data.polygons)
    surface = BVHTree.FromPolygons(verts, faces)
    # Cosine-weighted, deterministic directions over the outward hemisphere.
    samples = []
    for i in range(32):
        r = sqrt((i + 0.5) / 32)
        a = i * 2.39996323
        samples.append(Vector((r * cos(a), r * sin(a), sqrt(1 - r*r))))
    for part in parts:
        if part.parent and part.parent.name == 'Gaze':
            continue
        data = part.data
        attr = data.attributes.new('_CLOTH_AO', 'FLOAT', 'POINT')
        normal_matrix = part.matrix_world.to_3x3().inverted().transposed()
        for vert in data.vertices:
            normal = (normal_matrix @ vert.normal).normalized()
            origin = part.matrix_world @ vert.co + normal * 0.006
            orient = normal.to_track_quat('Z', 'Y')
            hits = 0.
            for sample in samples:
                distance = surface.ray_cast(origin, orient @ sample, 0.20)[3]
                if distance is not None:
                    hits += 1 - distance / 0.20
            attr.data[vert.index].value = hits / len(samples)


white = "#fffef5"
lime = "#bedb5e"
olive = "#969f49"
orange = "#f1623e"
graphite = "#38383a"
slate = "#354e50"
steel = "#587275"
deep = "#182c2f"
strap = "#243e40"
for night, title in enumerate(["Lumi", "Vesper"]):
    if "--" in sys.argv and title not in sys.argv[sys.argv.index("--") + 1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    palette = {}
    parent = None
    ink = "#101e23" if night else "#1b1b23"
    skin = "#e8c6c6" if night else "#fffaf0"
    pivot = 5.239 if night else 5.306
    headpiece(night)
    torso(night)
    suit = None
    if night:
        suit = bpy.data.objects.new("Field suit", None)
        bpy.context.collection.objects.link(suit)

    # All layers from the shoulder to the fingers move about one joint.
    def attach(label, center, build, side):
        joint = bpy.data.objects.new(label, None)
        bpy.context.collection.objects.link(joint)
        joint.location = vec(center)
        joint.parent = suit
        before = set(bpy.context.scene.objects)
        build(side, night)
        for part in set(bpy.context.scene.objects) - before:
            if night and build is legs:
                fit_field_leg(part, side)
            part.parent = joint
            part.location -= joint.location

    if night:
        attach("Right shoulder", (-0.405, 4.54, 0), arms, -1)
        attach("Left shoulder", (0.405, 4.54, 0), arms, 1)
        attach("Right hip", (-0.316, 2.935, 0), legs, -1)
        attach("Left hip", (0.316, 2.935, 0), legs, 1)
        for part in bpy.context.scene.objects:
            if not part.parent and part.type == "MESH":
                part.parent = suit
    else:
        for s in (-1, 1):
            attach("Right shoulder" if s < 0 else "Left shoulder", (s * 0.365, 4.568, 0), arms, s)
            legs(s, night)
    scene = bpy.context.scene
    scene.view_settings.view_transform = "Standard"
    if night:
        bake_ambient(scene)
    add_idle(scene, night, suit)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_location = (0, 0, 3)
            space.region_3d.view_distance = 8.6
            space.region_3d.view_rotation = (0.683, 0.683, -0.183, -0.183)
            space.shading.color_type = "TEXTURE"
            space.overlay.show_overlays = False
    # Export the original face texture for glTF. Each renderer samples the
    # blink atlas using the same animated Eyelids controller.
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / (title + ".glb")), export_apply=True, export_extras=True,
        export_attributes=True, export_format="GLB", export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="Idle",
    )
    add_lid_material(palette[title], OUT / (title + ".blink.png"))
    scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / (title + ".blend")), compress=True)
