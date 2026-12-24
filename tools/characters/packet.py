"""Shared Blender mesh, paint and rigid animation tools for the packet landing cast."""

import json
import math
import struct
from math import cos, radians, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix as M
from mathutils import Vector as V


def node(n, x, y):
    a = nodes.new("ShaderNode" + n)
    a.location = x, y
    return a


def link(a, b):
    mat.node_tree.links.new(a, b)


def setup(filename):
    """Initialize one character per Blender build using its folder name."""
    global sc, here, out, name, tiles, mat, nodes, tex, dest
    here = Path(filename).resolve().parent
    name = here.name
    out = here.parents[2] / f"src/prototypes/characters/{name}.glb"
    tiles = json.loads((here / "palette.json").read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 24
    sc.frame_start = 0
    sc.frame_end = 144
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Standard"
    sc.world = bpy.data.worlds.new("Overcast")
    sc.world.color = (0.022, 0.027, 0.027)
    pic = bpy.data.images.load(str(here / f"{name}.png"))
    pic.pack()
    pic.filepath = f"//{name}.png"
    mat = bpy.data.materials.new("Printer’s ink / cut paper")
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    mat.use_backface_culling = False
    mat.surface_render_method = "DITHERED"
    nodes = mat.node_tree.nodes
    nodes.clear()

    tex = node("TexImage", -750, 160)
    tex.image = pic
    tex.interpolation = "Closest"
    color = node("VertexColor", -720, -160)
    color.layer_name = "COLOR_0"
    ink = node("MixRGB", -350, 170)
    ink.blend_type = "MULTIPLY"
    ink.inputs[0].default_value = 1
    link(tex.outputs[0], ink.inputs[1])
    link(color.outputs[0], ink.inputs[2])
    emit = node("Emission", -120, 100)
    link(ink.outputs[0], emit.inputs[0])
    clear = node("BsdfTransparent", -120, 290)
    mix = node("MixShader", 180, 100)
    link(tex.outputs[1], mix.inputs[0])
    link(clear.outputs[0], mix.inputs[1])
    link(emit.outputs[0], mix.inputs[2])
    dest = node("OutputMaterial", 400, 100)
    link(mix.outputs[0], dest.inputs[0])

    return sc


# Design coordinates in centimetres. +X to screen right, +Y up, +Z forward.
identity = M.Identity(3)
basis = M(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def rx(t):
    return M.Rotation(radians(t), 3, "X")


def ry(t):
    return M.Rotation(radians(t), 3, "Y")


def rz(t):
    return M.Rotation(radians(t), 3, "Z")


def glob(p):
    return basis @ V(p) * 0.01


def rot(q):
    return (basis @ q @ basis.transposed()).to_quaternion()


def direction(d, normal=(0, 0, 1)):
    y = -V(d).normalized()
    x = y.cross(V(normal)).normalized()
    return M((x, y, x.cross(y))).transposed()


def clamp(v):
    return max(0, min(1, v))


def track(owner, label):
    a = owner.animation_data
    act = a.action
    slot = a.action_slot
    act.name = label + " · " + owner.name
    a.action = None
    tr = a.nla_tracks.new()
    tr.name = label
    strip = tr.strips.new(label, 0, act)
    strip.action_slot = slot
    strip.extrapolation = "NOTHING"
    tr.mute = label != "Idle"


# All idle movement is rigid at hand-placed pivots. No skin stretching.
def joint(
    name, parent=None, p=(0, 0, 0), r=identity, neutral=None, sway=None, rest=None
):
    ob = bpy.data.objects.new(name, None)
    sc.collection.objects.link(ob)
    ob.empty_display_size = 0.06
    ob.empty_display_type = "CIRCLE"
    ob.parent = parent
    ob.rotation_mode = "QUATERNION"

    def transform(r, p, f=None):
        ob.location = glob(p)
        ob.rotation_quaternion = rot(r)
        if f is not None:
            for a in ("location", "rotation_quaternion"):
                ob.keyframe_insert(a, frame=f)

    if sway or neutral is not None or rest is not None:
        for f in range(0, 145, 12):
            t = tau * f / 144
            transform(r @ (sway(t) if sway else identity), p, f)
        track(ob, "Idle")
        for f in (0, 1):
            transform(
                neutral if neutral is not None else r,
                rest if rest is not None else p,
                f,
            )
        track(ob, "TPose")
    transform(r, p)
    return ob


def put(name, parent, data):
    obj = bpy.data.objects.new(name, data)
    sc.collection.objects.link(obj)
    obj.parent = parent
    return obj


sq = [(0, 0), (0, 1), (1, 1), (1, 0)]


class Skin:
    def __init__(self, label, parent, offset=(0, 0, 0), rot=identity):
        self.label, self.parent, self.offset, self.rot = label, parent, V(offset), rot
        self.points = []
        self.index = {}
        self.faces = []
        self.uv = []
        self.col = []

    def f(self, verts, t, uv=None, light=1):
        if uv is None:
            uv = sq[: len(verts)] if len(verts) <= 4 else [(0.5, 0.5)] * len(verts)
        x, y, w, h = tiles[t]
        face = []
        for j, p in enumerate(verts):
            key = tuple(round(k, 5) for k in self.offset + self.rot @ V(p))
            if key not in self.index:
                self.index[key] = len(self.points)
                self.points.append(glob(key))
            face.append(self.index[key])
        if len(set(face)) != len(face):
            raise ValueError((self.label, face))
        self.faces.append(face)
        self.uv.extend(
            [
                (
                    (x + 0.20 + (w - 0.40) * clamp(u)) / 256,
                    1 - (y + 0.20 + (h - 0.40) * clamp(v)) / 256,
                )
                for u, v in uv
            ]
        )
        self.col.extend(
            [light] * len(verts) if isinstance(light, (int, float)) else light
        )

    def grid(self, rows, t, us=None, vs=None, light=None):
        w, h = len(rows[0]), len(rows)
        us = us or [j / (w - 1) for j in range(w)]
        vs = vs or [i / (h - 1) for i in range(h)]
        for i in range(h - 1):
            for j in range(w - 1):
                a = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                self.f(
                    [rows[u][v] for u, v in a],
                    t,
                    [(us[v], vs[u]) for u, v in a],
                    [light[u][v] for u, v in a] if light is not None else 1,
                )

    # section = height, x radius, depth, x and z shifts, value
    def cut(
        self,
        t,
        rows,
        n=10,
        vs=None,
        warp=None,
        caps=("ink", "ink"),
        flat=1,
        span=1,
        repeat=1,
    ):
        pts = []
        k = []
        for i, row in enumerate(rows):
            y, w, d, x, z, v = row
            pts.append([])
            k.append([])
            for j in range(n + 1):
                a = tau * (j / n - 0.5) * span

                def r(q):
                    return math.copysign(abs(q) ** flat, q)

                p = V((x + w * r(sin(a)), y, z + d * r(cos(a))))
                if warp:
                    p = V(warp(p, i, j, a))
                pts[-1].append(p)
                k[-1].append(v * (0.79 + 0.17 * cos(a) - 0.10 * sin(a)))
        for part in range(repeat):
            a = part * (n // repeat)
            b = a + n // repeat + 1
            self.grid([p[a:b] for p in pts], t, vs=vs, light=[p[a:b] for p in k])
        for i, tile in zip((0, -1), caps):
            if tile:
                row = pts[i][:-1]
                self.f(row if i == 0 else row[::-1], tile)
        return pts

    def finish(self, smooth=False, recalc=False):
        mesh = bpy.data.meshes.new(self.label)
        mesh.from_pydata(self.points, [], self.faces)
        assert not mesh.validate(), self.label
        mesh.update()
        if smooth:
            # Smooth the soft material in clay and relit views. Preserve
            # hard surfaces at folds, rims and openings.
            for poly in mesh.polygons:
                poly.use_smooth = True
            mesh.set_sharp_from_angle(angle=radians(53))
        uv = mesh.uv_layers.new(name="Folio")
        uv.data.foreach_set("uv", [c for p in self.uv for c in p])
        color = mesh.color_attributes.new(
            name="COLOR_0", domain="CORNER", type="FLOAT_COLOR"
        )
        color.data.foreach_set(
            "color", [c for k in self.col for c in (k**2.2, k**2.2, k**2.12, 1)]
        )
        # A reflection can reverse the winding of one side of a mirrored pair.
        # Keep the original per-corner paint and UVs when correcting normals.
        if recalc:
            edit = bmesh.new()
            edit.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(edit, faces=list(edit.faces))
            edit.to_mesh(mesh)
            edit.free()
        mesh.materials.append(mat)
        return put(self.label, self.parent, mesh)

    def box(self, t, p, d, r=identity, sides="leather"):
        v = [
            V(p) + r @ V((x * d[0] / 2, y * d[1] / 2, z * d[2] / 2))
            for z in (1, -1)
            for y in (1, -1)
            for x in (-1, 1)
        ]
        for i, ids in enumerate(
            (
                (0, 2, 3, 1),
                (5, 7, 6, 4),
                (4, 6, 2, 0),
                (1, 3, 7, 5),
                (4, 0, 1, 5),
                (2, 6, 7, 3),
            )
        ):
            self.f(
                [v[j] for j in ids],
                t if i == 0 else sides,
                light=[1, 0.7, 0.76, 0.62, 1, 0.55][i],
            )

    def medal(self, p, r, t="seal", angle=identity, n=10):
        v = [
            V(p) + angle @ V((r * sin(tau * i / n), r * cos(tau * i / n), 0))
            for i in range(n)
        ]
        self.f(
            v[::-1],
            t,
            [
                (0.5 + 0.49 * sin(tau * i / n), 0.5 - 0.49 * cos(tau * i / n))
                for i in reversed(range(n))
            ],
        )
        for i in range(n):
            self.f(
                (
                    v[i - 1],
                    v[i - 1] + angle @ V((0, 0, -3)),
                    v[i] + angle @ V((0, 0, -3)),
                    v[i],
                ),
                "brass",
                light=0.74,
            )


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def beat(t, start, peak, hold, end):
    """Normalized gesture with separate anticipation, hold and recovery times."""
    if t <= start or t >= end:
        return 0
    if t < peak:
        return ease((t - start) / (peak - start))
    if t > hold:
        return ease((end - t) / (end - hold))
    return 1


def performances():
    """Build independent, synchronized tracks in each object's local rest frame.

    pose() returns rotation offsets in design axes, optionally paired with a
    translation in parent space and absolute scale. Bake at 12 or 24 Hz.
    Prop visibility, joints and corrective shapes default to their Idle state.
    """
    import runpy

    script = here / "motions.py"
    if not script.exists():
        return (), 2, 0
    motions = runpy.run_path(str(script))
    clips = tuple(motions["CLIPS"])
    walk = motions.get("WALK_FRAMES")
    stride = motions.get("STRIDE", 0)
    if walk:
        assert walk > 1 and walk % 2 == 0 and stride > 0
        clips += ("Walk",)
        sc["stride"] = float(stride)
        sc["walk_frames"] = walk
    assert len(set(clips) | {"TPose", "Idle"}) == len(clips) + 2
    step = motions.get("SAMPLE_STEP", 2)
    assert step in (1, 2)
    sc.frame_set(0)
    samples = {}
    controls = {o.name for o in sc.objects if o.animation_data}
    shapes = motions.get("shapes", lambda clip, t: {})
    for clip in clips:
        poses = []
        end = walk if clip == "Walk" else 144
        for f in range(0, end + 1, 1 if clip == "Walk" else step):
            t = f / end
            pose = motions["pose"](clip, t)
            controls.update(pose)
            poses.append((f, pose, shapes(clip, t)))
        samples[clip] = poses
    base = {}
    for k in sorted(controls):
        obj = sc.objects[k]
        assert obj.rotation_mode == "QUATERNION" or obj.type == "MESH", k
        # A pivot that only has muted NLA tracks on file open can remain
        # frozen in Blender. Key its original transform on the default tracks.
        if not obj.animation_data:
            for label, end in (("Idle", 144), ("TPose", 1)):
                for f in (0, end):
                    for channel in ("location", "rotation_quaternion", "scale"):
                        obj.keyframe_insert(channel, frame=f)
                track(obj, label)
        base[k] = (
            obj,
            obj.rotation_quaternion.copy(),
            obj.location.copy(),
            obj.scale.copy(),
        )
    scaled = {
        k
        for poses in samples.values()
        for _, pose, _ in poses
        for k, delta in pose.items()
        if isinstance(delta, tuple) and len(delta) == 3
    }
    morphs = {
        o.name: o.data.shape_keys
        for o in sc.objects
        if o.type == "MESH" and o.data.shape_keys
    }
    defaults = {
        k: {b.name: b.value for b in blocks.key_blocks[1:]}
        for k, blocks in morphs.items()
    }
    for label, poses in samples.items():
        last = {}
        end = poses[-1][0]
        for frame, pose, weights in poses:
            for k, (obj, q, p, s) in base.items():
                delta = pose.get(k, identity)
                r, offset, *size = (
                    delta if isinstance(delta, tuple) else (delta, (0, 0, 0))
                )
                rotation = q @ rot(r)
                rotation.make_compatible(last.get(k, q))
                last[k] = rotation
                if label != "Walk" and frame in (0, end):
                    assert abs(q.dot(rotation)) > 0.99999 and V(offset).length < 0.01, (
                        label,
                        frame,
                        k,
                    )
                if obj.rotation_mode == "QUATERNION":
                    obj.rotation_quaternion = rotation
                    obj.location = p + glob(offset)
                    obj.keyframe_insert("location", frame=frame)
                    obj.keyframe_insert("rotation_quaternion", frame=frame)
                if k in scaled or frame in (0, end):
                    obj.scale = size[0] if size else s
                    obj.keyframe_insert("scale", frame=frame)
            assert weights.keys() <= morphs.keys(), weights.keys()
            for k, blocks in morphs.items():
                values = weights.get(k, {})
                assert values.keys() <= defaults[k].keys(), values.keys()
                for ch, val in defaults[k].items():
                    key = blocks.key_blocks[ch]
                    key.value = values.get(ch, val)
                    key.keyframe_insert("value", frame=frame)
        for ob, *_ in base.values():
            track(ob, label)
        for blocks in morphs.values():
            track(blocks, label)
    sc.frame_set(0)
    return clips, step, stride


def publish(center=3.2, span=7.04):
    """Save a packed editable scene, then emit an unlit GLB with exact palette sampling."""

    sc.frame_set(0)
    clips, step, stride = performances()
    sc.camera = put("Plate", None, bpy.data.cameras.new("Plate"))
    sc.camera.data.type = "ORTHO"
    sc.camera.data.ortho_scale = span
    sc.camera.location = (2.9, -11, center + 0.6)
    sc.camera.rotation_euler = (
        (V((0, 0, center)) - sc.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    sc.render.resolution_x = 900
    sc.render.resolution_y = 1200
    sc.render.resolution_percentage = 100
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            v = area.spaces.active
            v.region_3d.view_perspective = "CAMERA"
            v.region_3d.view_distance = 9
            v.region_3d.view_location = (0, 0, center)
            v.shading.type = "MATERIAL"
            v.overlay.show_overlays = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(here / f"{name}.blend"), compress=True)
    # Emit standard PBR texture links for Blender's exporter. Restore the
    # unlit shading model in the glTF metadata. Preserve the actual vertex paint.
    export_shader = node("BsdfPrincipled", 140, 580)
    link(tex.outputs[0], export_shader.inputs["Base Color"])
    link(tex.outputs[1], export_shader.inputs["Alpha"])
    link(export_shader.outputs[0], dest.inputs[0])
    rest = {}
    for o in sc.objects:
        if o.animation_data:
            x, y, z = o.location
            w, i, j, k = o.rotation_quaternion
            rest[o.name] = {
                "translation": [x, z, -y],
                "rotation": [i, k, -j, w],
                "scale": list(o.scale),
            }
    for o in sc.objects:
        if o.animation_data:
            for tr in o.animation_data.nla_tracks:
                tr.mute = False
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_vertex_color="ACTIVE",
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_keep_anim_object=True,
        export_optimize_animation_size=False,
        export_frame_range=False,
        export_anim_slide_to_zero=True,
        export_frame_step=1 if stride else step,
    )
    file = out.read_bytes()
    length = struct.unpack_from("<I", file, 12)[0]
    j = json.loads(file[20 : 20 + length])
    # Starting on an unmuted neutral track otherwise overwrites the rest transform.
    for n in j["nodes"]:
        if n["name"] in rest:
            n.update(rest[n["name"]])
    binpart = file[20 + length :]
    assert {a["name"] for a in j["animations"]} == {"Idle", "TPose", *clips}
    if stride:
        # Translation belongs to the town simulation. The real distance per
        # exported cycle sets animation speed on curves, approach and braking.
        j["scenes"][0].setdefault("extras", {})["stride"] = stride
        cycle = next(a for a in j["animations"] if a["name"] == "Walk")
        cycle["extras"] = {"stride": stride}
        duration = max(j["accessors"][s["input"]]["max"][0] for s in cycle["samplers"])
        assert abs(duration * sc.render.fps - sc["walk_frames"]) < 0.0001, duration
    assert len(j["images"]) == 1
    j.setdefault("extensionsUsed", []).append("KHR_materials_unlit")
    for m in j["materials"]:
        m.update(
            extensions={"KHR_materials_unlit": {}},
            doubleSided=True,
            alphaMode="MASK",
            alphaCutoff=0.5,
        )
        m["pbrMetallicRoughness"]["metallicFactor"] = 0
        assert "baseColorTexture" in m["pbrMetallicRoughness"]
    j["samplers"] = [{"magFilter": 9728, "minFilter": 9728}]
    for texdef in j["textures"]:
        texdef["sampler"] = 0
    prims = [p for m in j["meshes"] for p in m["primitives"]]
    assert all("COLOR_0" in p["attributes"] for p in prims)
    triangles = sum(j["accessors"][p["indices"]]["count"] // 3 for p in prims)
    print(
        "Export:",
        triangles,
        "triangles,",
        len(prims),
        "parts",
        [a["name"] for a in j["animations"]],
    )
    raw = json.dumps(j, separators=(",", ":")).encode("utf-8")
    raw += b" " * (-len(raw) % 4)
    out.write_bytes(
        struct.pack(
            "<4sIIII", b"glTF", 2, 20 + len(raw) + len(binpart), len(raw), 0x4E4F534A
        )
        + raw
        + binpart
    )
    bpy.ops.wm.open_mainfile(filepath=str(here / f"{name}.blend"), load_ui=False)
    assert bpy.data.images.get(f"{name}.png").packed_file
