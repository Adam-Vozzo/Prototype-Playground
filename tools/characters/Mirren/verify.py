"""Open Mirren.blend and run in Blender to verify gait, grip and cloth clearance."""

import sys
from functools import lru_cache
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from motions import STRIDE, WALK_FRAMES

scene = bpy.context.scene
assert bpy.data.images["Mirren.png"].packed_file
assert scene["stride"] == STRIDE


@lru_cache(None)
def geometry(label):
    mesh = next(
        o for o in scene.objects if o.name.startswith(label) and o.type == "MESH"
    )
    obj = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    return points, BVHTree.FromPolygons(
        points, [p.vertices[:] for p in obj.data.polygons]
    )


def clear(name, other):
    assert not geometry(name)[1].overlap(geometry(other)[1]), (
        scene.frame_current,
        name,
        other,
    )


def activate(name):
    for obj in [*scene.objects, *bpy.data.shape_keys]:
        if not obj.animation_data:
            continue
        tracks = obj.animation_data.nla_tracks
        assert name in tracks, (name, obj.name)
        for tr in tracks:
            tr.mute = tr.name != name


def matrices():
    return [v for o in scene.objects for row in o.matrix_world for v in row]


def inspect(name, last):
    activate(name)
    for f in range(last + 1):
        scene.frame_set(f)
        geometry.cache_clear()
        if f == 0:
            initial = matrices()
        release = name == "TPose"
        assert (scene.objects["Bumbershoot"].scale.x < 0.5) == release
        assert (
            scene.objects["Kid glove 1"].data.shape_keys.key_blocks["Handle"].value
            < 0.5
        ) == release
        for surface in [
            "Bodice",
            "Foxfire",
            "Collecting dreams 1",
            "Collecting dreams -1",
            "Hat",
            "Milliner",
            "Wind chime 1",
            "Crinoline",
            "Piping 1",
        ]:
            clear("Sunshade", surface)
        lower = []
        for side in (-1, 1):
            for shell in ("Crinoline", "Brush"):
                for p in ("Piping", "Kid glove", "Candy stripe", "Button boot"):
                    clear(shell, f"{p} {side}")
            ankle = scene.objects[f"Point {side}"].matrix_world.translation
            lower.append(min(v.z for v in geometry(f"Button boot {side}")[0]))
            if name == "Walk":
                u = (f / last + (0.5 if side < 0 else 0)) % 1
                if 0.1 < u < 0.31:
                    assert abs(ankle.y - STRIDE * (u - 0.25)) < 0.0001, (f, side)
                    assert abs(ankle.z - 0.28) < 0.0001, (f, side)
        assert abs(min(lower)) < 0.002, (name, f, lower)
        if release:
            left = geometry("Kid glove -1")[0]
            right = geometry("Kid glove 1")[0]
            for a, b in zip(left, right, strict=True):
                assert abs(a.x + b.x) + abs(a.y - b.y) + abs(a.z - b.z) < 0.0001
    assert max(abs(a - b) for a, b in zip(initial, matrices(), strict=True)) < 0.0001, (
        name
    )
    print(name, "complete")


for clip, frames in [("TPose", 1), ("Walk", WALK_FRAMES), ("Idle", 144)]:
    inspect(clip, frames)
activate("Idle")
scene.frame_set(0)
