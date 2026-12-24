"""Sable's stage rig. Deform the existing painted surfaces at their joins."""

from math import cos, exp, pi, sin

from packet import Skin, V, clamp, ease, glob, joint, track


def animated(mesh, entries):
    """Register the rest values explicitly on the two original actions too."""
    for clip, f in [("Idle", 144), ("TPose", 1)]:
        for key, neutral in entries:
            key.value = neutral if clip == "TPose" else 0
            for frame in (0, f):
                key.keyframe_insert("value", frame=frame)
        track(mesh.data.shape_keys, clip)
    for key, _ in entries:
        key.value = 0


def key(mesh, name):
    data = mesh.shape_key_add(name=name, from_mix=False)
    data.slider_min = -2
    data.slider_max = 2
    return data


def vertex(skin, p):
    return skin.index[tuple(round(c, 5) for c in p)]


def face_grid(face, rings, rows, light):
    # Follow the original cylindrical paint. Give the upper and lower lips separate
    # edge loops. A tiny recessed strip between them opens to show teeth and tongue.
    heights = [r[0] for r in rings]

    def sample(j, y):
        i = next((i for i, h in enumerate(heights[1:]) if h <= y), len(heights) - 2)
        d = (heights[i] - y) / (heights[i] - heights[i + 1])
        return V(rows[i][j]).lerp(V(rows[i + 1][j]), d), (1 - d) * light[i][
            j
        ] + d * light[i + 1][j]

    def texel(y):
        return 0.2 + 67.6 * (111 - y) / 106

    def height(v):
        return 111 - (v - 0.2) * 106 / 67.6

    levels = [texel(y) for y in heights if y > 39]
    levels += [28, 30, 31.5, 32.5, 34, 36, 37.3, 39, 46.5, 48, 53.2, 55]
    levels += [texel(y) for y in heights if y < 23]
    levels.sort()
    rowspec = (
        [(v, None) for v in levels if v < 49]
        + [(None, k) for k in (0, 0.22, 0.47, 0.82, 1)]
        + [(v, None) for v in levels if v > 53]
    )
    prev = None
    for v, k in rowspec:
        row = []
        for j in range(33):
            x = (j - 16) * 4
            lip = max(0, 1 - (x / 7.99) ** 2)
            seam = 51.34 - 1.4 * (x / 8) ** 2 - 0.74 * (x / 8) if abs(x) <= 8 else 50
            px = v if v is not None else seam + (k - 0.5) * 0.09
            y = height(px)
            p, l = sample(j, y)
            uv = (j / 32, (111 - y) / 106)
            if k is not None:
                p.z -= lip * sin(pi * k) * 0.075
            row.append((p, l, uv))
        if prev is not None:
            for j in range(32):
                verts = [prev[j], row[j], row[j + 1], prev[j + 1]]
                tile = "face"
                if k is not None and k > 0 and 14 <= j < 18:
                    tile = {
                        0.22: "cream" if 15 <= j < 17 else "wine",
                        0.47: "ink",
                        0.82: "ink",
                        1: "rouge",
                    }[k]
                face.f(
                    [p for p, _, _ in verts],
                    tile,
                    [u for _, _, u in verts],
                    [l for _, l, _ in verts],
                )
        prev = row

    def animate(mesh):
        mesh.shape_key_add(name="Basis")
        mouth = key(mesh, "Aria")
        pucker = key(mesh, "Kiss")
        lids = [key(mesh, "Lid " + str(s)) for s in [-1, 1]]
        for v, k in rowspec:
            for j in range(9, 24):
                x = (j - 16) * 4
                lip = max(0, 1 - (x / 7.99) ** 2)
                seam = (
                    51.34 - 1.4 * (x / 8) ** 2 - 0.74 * (x / 8) if abs(x) <= 8 else 50
                )
                px = v if v is not None else seam + (k - 0.5) * 0.09
                y = height(px)
                p, _ = sample(j, y)
                if k is not None:
                    p.z -= lip * sin(pi * k) * 0.075
                idx = vertex(face, p)
                if 42 < px < 64:
                    d = clamp((px - 43) / 6) * clamp((64 - px) / 11)
                    rounded = exp(-((x / 7) ** 2)) * d
                    opening = lip * d
                    a = k if k is not None else float(px > 51)
                    mouth.data[idx].co = glob(
                        p
                        + V(
                            (
                                -0.28 * p.x * rounded,
                                opening * (2 - 10 * a) - 2 * rounded,
                                rounded * (0.7 - 1.8 * a) - 1.8 * opening * sin(pi * a),
                            )
                        )
                    )
                    pucker.data[idx].co = glob(
                        p
                        + V(
                            (
                                -0.46 * p.x * rounded,
                                0.22 * (50 - px) * rounded,
                                5.3 * rounded,
                            )
                        )
                    )
                if 26 <= px < 39 and 0 < abs(x) < 24:
                    # Lower the lash line and progressively close the lit strip beneath it.
                    weight = clamp(abs(x) / 4) * clamp((24 - abs(x)) / 8)
                    target = 36.1 - 0.009 * (abs(x) - 10) ** 2
                    stop = target + (px - 36) * 0.003
                    d = weight * clamp((px - 26) / 5.5) * clamp((39 - px) / 2.3)
                    p2, _ = sample(j, height((1 - d) * px + d * stop))
                    lids[int(x > 0)].data[idx].co = glob(p2)
        animated(mesh, [(a, 0) for a in [mouth, pucker, *lids]])

    return animate


def armature(top, bodice, rest, bridge, arms):
    """Drive skin up to the glove cuff with the same swing used by the elbow.

    The minimal rotation taking a horizontal arm to a unit vector has six
    distinct changing entries. Store those as corrective displacements so
    arbitrary poses remain continuous after export without a skinned rig.
    """
    top.shape_key_add(name="Basis")
    neutral = key(top, "Open shoulders")
    for p, b in rest:
        neutral.data[vertex(bodice, p)].co = glob(b)
    enabled = [(neutral, 1)]
    for s in (-1, 1):
        shoulder = V((s * 54, 105, 0))
        bind = arms[s] @ V((0, -1, 0))
        rest_rot = V((s, 0, 0)).rotation_difference(bind).to_matrix().transposed()
        keys = [key(top, f"Arm {s} / {k}") for k in range(6)]
        enabled += [(a, 0) for a in keys]
        for p, alpha in bridge[s]:
            x, y, z = rest_rot @ (p - shoulder)
            # Entries 1 and 2 change signs in the first row and column.
            vectors = [
                (x, 0, 0),
                (-y, x, 0),
                (-z, 0, x),
                (0, y, 0),
                (0, z, y),
                (0, 0, z),
            ]
            idx = vertex(bodice, p)
            for data, vec in zip(keys, vectors):
                data.data[idx].co = glob(p + V(vec) * alpha)
    # Keep the anchoring edge of the bodice under the same waist belt as the
    # torso bows. Blend into the moving bones toward the top of the corselet.
    for i in range(3):
        for j in range(3):
            data = key(top, f"Waist {i}{j}")
            enabled.append((data, 0))
            for coords, idx in bodice.index.items():
                if coords[1] > 52:
                    continue
                alpha = clamp((52 - coords[1]) / 46)
                delta = V((0, 0, 0))
                delta[i] = coords[j] * alpha * alpha * (3 - 2 * alpha)
                data.data[idx].co = glob(V(coords) + delta)
    animated(top, enabled)


def fan(wrist, bead, cord):
    hinge = joint("Fan stud", wrist, (-3, -15, 0))
    for clip, end in [("Idle", 144), ("TPose", 1)]:
        hinge.scale = (0.001,) * 3
        for f in (0, end):
            hinge.keyframe_insert("scale", frame=f)
        track(hinge, clip)
    hinge.scale = (0.001,) * 3
    stud = Skin("Pearl pivot", hinge)
    bead(stud, (0, 0, 0), 4.6, "gold")
    bead(stud, (0, 0, 3.7), 2.7, "teal")
    cord(stud, [(0, 0, 0), (0, -18, 0)], 1.7, "bronze")
    stud.finish()
    leaf = Skin("Pleated silk", hinge)

    def ray(i, d, x=0):
        a = (i - 12) * 0.098
        return V((d * sin(a), -d * cos(a), x + (i % 2) * 3.25 * d / 60))

    for i in range(24):
        levels = [15, 23, 46, 51, 55, 57]
        for j, tile in enumerate(("gold", "comb", "deep", "gold", "ink")):
            corners = [
                (i, levels[j]),
                (i, levels[j + 1]),
                (i + 1, levels[j + 1]),
                (i + 1, levels[j]),
            ]
            pts = [ray(n, d) for n, d in corners]
            uv = (
                [(n / 24, 1 - (d - 23) / 23) for n, d in corners]
                if tile == "comb"
                else None
            )
            leaf.f(pts, tile, uv, light=1 if i % 2 else 0.72)
    for i in range(0, 25, 2):
        for a, b, tile in [(14.7, 25, "bronze"), (25, 55, "gold")]:
            pts = [
                ray(i, d, 0.4) + V((w, 0, 0))
                for d, w in [(a, -0.58), (a, 0.58), (b, 0.58), (b, -0.58)]
            ]
            leaf.f(pts, tile)
    mesh = leaf.finish()
    mesh.shape_key_add(name="Basis")
    close = key(mesh, "Shut")
    for (x, y, z), idx in leaf.index.items():
        close.data[idx].co = glob((0.055 * x, -((x * x + y * y) ** 0.5), z))
    animated(mesh, [(close, 0)])


def ribbon(skin, mesh):
    mesh.shape_key_add(name="Basis")
    data = key(mesh, "Lift")
    for p, idx in skin.index.items():
        x, y, z = p
        # Lift the swept lock over her shoulder as the head turns into the bow.
        gain = ease((-x - 25) / 26) * ease((46 - y) / 53)
        data.data[idx].co = glob((x - 7 * gain, y + 19 * gain, z + 27 * gain))
    animated(mesh, [(data, 0)])


def billow(y, z):
    return (
        101 * ease((339 - y) / 160) * ease((z + 16) / 52) * (1 - ease((189 - y) / 132))
    )


def drape(skin, mesh):
    # The lower strand of the festoon lies directly on the moving fold.
    mesh.shape_key_add(name="Basis")
    knee = key(mesh, "Knee")
    for p, idx in skin.index.items():
        x, y, z = p
        knee.data[idx].co = glob((x, y, z + billow(y - 5, z)))
    animated(mesh, [(knee, 0)])


def skirt(skin, mesh):
    mesh.shape_key_add(name="Basis")
    hip = key(mesh, "Hips")
    hem = key(mesh, "Hem")
    for p, idx in skin.index.items():
        x, y, z = p
        hip.data[idx].co = glob((x + 9 * ease((y - 165) / 113), y, z))
        # Drag the tail on the floor. Preserve contact around both heels.
        hem.data[idx].co = glob(
            (x + 14 * ease((117 - y) / 104) * ease((9 - z) / 87), y, z)
        )
    gather, sweep, knee, step, trail = [
        key(mesh, k) for k in ("Gather", "Sweep", "Knee", "Step", "Trail")
    ]
    for p, idx in skin.index.items():
        x, y, z = p
        # Open out the bias below the festoon. A separate return fold
        # clears the trailing calf without lifting the pooled velvet.
        lower = ease((322 - y) / 140)
        toe = ease((189 - y) / 132)
        front = ease((z + 16) / 52)
        back = ease((-z + 4) / 54)
        gather.data[idx].co = glob((x, y - 20 * ease((y - 50) / 208), z))
        sweep.data[idx].co = glob(
            (
                x + lower * (0.25 * x + 5),
                y + toe * front * 14,
                z + lower * (10 * front - 6 * back),
            )
        )
        knee.data[idx].co = glob((x, y, z + billow(y, z)))
        step.data[idx].co = glob((x, y, z + 100 * toe * front))
        trail.data[idx].co = glob((x, y, z - 72 * back * ease((218 - y) / 167)))
    animated(mesh, [(k, 0) for k in (hip, hem, gather, sweep, knee, step, trail)])


def grip(obj, mesh):
    # The thumb folds around the back of the pivot. Fingers stay on the guard.
    mesh.shape_key_add(name="Basis")
    data = key(mesh, "Pinch")
    for coords, idx in obj.index.items():
        x, y, z = coords
        pad = ease((-x - 10) / 2) * ease((-z - 2) / 3) * ease((y + 34) / 7)
        thumb = pad * ease((-y - 15) / 11)
        data.data[idx].co = glob((x + 10.5 * thumb, y + 7.5 * thumb, z - 6.5 * pad))
    animated(mesh, [(data, 0)])


def step(skin, mesh, bend, pelvis):
    # Move the hidden upper thigh with the hips. Let the correction decay to
    # zero before the knee so the visible stocking and heel stay grounded.
    mesh.shape_key_add(name="Basis")
    shift = key(mesh, "Hips")
    delta = bend.transposed() @ V((9, 0, 0))
    for p, idx in skin.index.items():
        y = (pelvis + bend @ V(p)).y
        shift.data[idx].co = glob(V(p) + delta * ease((y - 169) / 109))
    animated(mesh, [(shift, 0)])
