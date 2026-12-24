"""Reopen Rook.blend, then run this check in Blender to inspect each action."""

from functools import lru_cache

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
scene.frame_set(0)
animated = [o for o in scene.objects if o.animation_data]
tracks = {tr.name for tr in scene.objects["Breath"].animation_data.nla_tracks}
assert len(tracks) == 8 and {"Walk", "Idle", "TPose"} < tracks


def controls():
    return [v for o in animated for row in o.matrix_world for v in row]


@lru_cache(None)
def mesh(name):
    return next(
        o for o in scene.objects if o.type == "MESH" and o.name.startswith(name)
    )


@lru_cache(None)
def points(name):
    ob = mesh(name)
    if ob.data.shape_keys:
        ob = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [ob.matrix_world @ v.co for v in ob.data.vertices]


@lru_cache(None)
def tree(name):
    return BVHTree.FromPolygons(
        points(name), [p.vertices[:] for p in mesh(name).data.polygons]
    )


def contacts(name):
    # Stay clear of the belt while raising the free paw. The bracer can
    # meet its sleeve and the wrapped fingers must remain on the shaft.
    for part, others in [
        (
            "Relax",
            (
                "Coiled",
                "Chin",
                "Salt muzzle",
                "Marigold",
                "Split",
                "Bell",
                "Draw",
                "Storm mask",
            ),
        ),
        ("Striking arm -1", ("Coiled", "Marigold", "Salt and", "Pilot")),
        ("Bell", ("Storm mask", "Reef knot")),
        ("Marigold", ("Barrel sleeve 1",)),
        ("Caulk boots -1", ("Split", "Brush")),
        ("Caulk boots 1", ("Split",)),
        ("Sole -1", ("Split", "Brush")),
        ("Sole 1", ("Split",)),
        (
            "Ash",
            (
                "Striking arm 1",
                "Barrel sleeve 1",
                "Pilot",
                "Split",
                "Flare",
                "Marigold",
                "Brush",
            ),
        ),
        ("Grapnel", ("Storm mask", "Salt muzzle", "Marigold")),
        ("Lanyard", ("Clasp", "Striking arm 1", "Grapnel")),
    ]:
        for other in others:
            assert not tree(part).overlap(tree(other)), (
                name,
                scene.frame_current,
                part,
                other,
            )
    assert tree("Clasp").overlap(tree("Ash"))
    assert tree("Lanyard").overlap(tree("Ash"))


start = controls()
boots = {n: scene.objects[n].matrix_world.copy() for n in ("Sea leg -1", "Sea leg 1")}
for label in sorted(tracks - {"TPose"}):
    for ob in animated:
        for tr in ob.animation_data.nla_tracks:
            tr.mute = tr.name != label
    for ob in scene.objects:
        if ob.type == "MESH" and ob.data.shape_keys:
            for tr in ob.data.shape_keys.animation_data.nla_tracks:
                tr.mute = tr.name != label
    scene.frame_set(0)
    begin = controls() if label == "Walk" else start
    end = scene["walk_frames"] if label == "Walk" else 144
    for frame in range(end + 1):
        scene.frame_set(frame)
        points.cache_clear()
        tree.cache_clear()
        contacts(label)
        for n, rest in boots.items():
            if label == "Walk":
                s = int(n.split()[-1])
                sole = min(v.z for v in points(f"Sole {s}"))
                assert sole > -0.001, (label, frame, n, sole)
                phase = (frame / end + (0.5 if s > 0 else 0)) % 1
                if phase <= 0.55:
                    expected = (0.275 - phase) * scene["stride"]
                    assert (
                        abs(sole) < 0.001
                        and abs(scene.objects[n].matrix_world.translation.y + expected)
                        < 0.002
                    )
                continue
            diff = scene.objects[n].matrix_world - rest
            assert all(abs(v) < 1e-5 for row in diff for v in row), (n, label, frame)
        if frame in (0, end):
            assert (
                max(abs(a - b) for a, b in zip(controls(), begin, strict=True)) < 1e-4
            ), (label, frame)
        if label == "Walk":
            # The centre of the steel tip stays fixed in world space
            # while the character advances through the braced half-step.
            tip = scene.objects["Gaff"].matrix_world @ Vector((0, 0, -4.256))
            if frame == 0:
                plant = tip.copy()
            if frame / end <= 0.55:
                assert abs(tip.y - plant.y - scene["stride"] * frame / end) < 0.001
                assert abs(tip.x - plant.x) < 0.001
            for s in (-1, 1):
                boot = tree(f"Caulk boots {s}")
                assert boot.overlap(tree(f"Sole {s}"))
                assert boot.overlap(tree(f"Breeches {s}"))
        heel = min(v.z for v in points("Ash"))
        assert heel >= -0.001, (label, frame, heel)
        if (
            label not in {"Breakwater Thrust", "Storm Signal", "Walk"}
            or (label == "Walk" and frame / end <= 0.55)
            or (label == "Storm Signal" and frame in {50, 100})
        ):
            assert heel < 0.015, (label, frame, heel)
    print(
        label, "verified loop, planted soles, grip, ferrule, sleeve and hand clearance."
    )
for ob in [*animated, mesh("Split").data.shape_keys]:
    for tr in ob.animation_data.nla_tracks:
        tr.mute = tr.name != "Idle"
scene.frame_set(0)
