"""Run in Blender with Sable.blend open. Check the stage performances and walk."""

import sys
from functools import lru_cache
from math import degrees
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from motions import CLIPS, STRIDE, WALK_FRAMES

scene = bpy.context.scene
assert bpy.data.images["Sable.png"].packed_file
sources = [obj for obj in [*scene.objects, *bpy.data.shape_keys] if obj.animation_data]


def activate(name):
    for obj in sources:
        tracks = obj.animation_data.nla_tracks
        assert name in tracks, (name, obj.name)
        for tr in tracks:
            tr.mute = tr.name != name


@lru_cache(None)
def tree(prefix):
    obj = next(o for o in scene.objects if o.name.startswith(prefix))
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return BVHTree.FromPolygons(
        [mesh.matrix_world @ v.co for v in mesh.data.vertices],
        [p.vertices[:] for p in mesh.data.polygons],
    )


def matrix(name):
    return scene.objects[name].matrix_world


def state():
    transforms = [x for o in scene.objects for row in o.matrix_world for x in row]
    return transforms + [
        key.value for shape in bpy.data.shape_keys for key in shape.key_blocks
    ]


def verify(clip):
    activate(clip)
    shoes = []
    walking = clip == "Walk"
    for f in range((WALK_FRAMES if walking else scene.frame_end) + 1):
        scene.frame_set(f)
        tree.cache_clear()
        if f == 0:
            start = state()
            shoes = [matrix("Dancing shoe " + s).copy() for s in ["-1", "1"]]
        for side, shoe in zip(["-1", "1"], shoes):
            if walking:
                # The support foot travels backward at the exact scene speed.
                u = (f / WALK_FRAMES + (0.5 if side == "-1" else 0)) % 1
                foot = matrix("Dancing shoe " + side)
                if 0.1 < u < 0.41:
                    tolerance = 0.012 if f % 2 else 0.00001
                    assert abs(foot.translation.y - STRIDE * (u - 0.25)) < tolerance
                    assert abs(foot.translation.z - 0.39) < tolerance
                for part in ("Seamed stocking ", "Dancing shoe "):
                    assert not tree("Wine velvet").overlap(tree(part + side)), (
                        f,
                        side,
                        part,
                    )
            delta = matrix("Dancing shoe " + side) - shoe
            assert walking or max(abs(x) for row in delta for x in row) < 0.00001, (
                clip,
                f,
                side,
                "heel",
            )
            down = Vector((0, 0, -1))
            fore = matrix("Elbow " + side).to_3x3() @ down
            hand = matrix("Wrist " + side).to_3x3() @ down
            assert degrees(fore.angle(hand)) < 44, (clip, f, side, "wrist")
            # Preserve the original cuff overlap and the hidden top of each
            # thigh. Extra contacts here indicate torn cloth or exposed skin.
            assert (
                len(tree("Sweetheart").overlap(tree("Black velvet " + side))) == 22
            ), (clip, f, side, "cuff")
            contacts = tree("Wine velvet").overlap(tree("Thigh " + side))
            lining = (
                len(
                    next(
                        o for o in scene.objects if o.name.startswith("Wine velvet")
                    ).data.polygons
                )
                - 1
            )
            assert contacts and all(face == lining for face, _ in contacts), (
                clip,
                f,
                side,
                "lining",
            )
            for part in ["Opera glove ", "Silk sleeves "]:
                for obstacle in [
                    "Sweetheart",
                    "Powder",
                    "Marcel",
                    "Pearl drop",
                    "Black velvet · throat",
                    "Wine velvet",
                    "Pleated silk",
                ]:
                    assert not tree(part + side).overlap(tree(obstacle)), (
                        clip,
                        f,
                        side,
                        part,
                        obstacle,
                    )
        for a, b in [
            ("Sweetheart", "Marcel"),
            ("Sweetheart", "Pearl drop"),
            ("Black velvet · throat", "Powder"),
            ("Pleated silk", "Powder"),
        ]:
            assert not tree(a).overlap(tree(b)), (clip, f, a, b)
    assert max(abs(x - y) for x, y in zip(start, state(), strict=True)) < 0.0001, clip
    print(clip, "complete")


for clip in (*CLIPS, "Walk"):
    verify(clip)
activate("Idle")
scene.frame_set(0)
print(
    "Checked six complete loops, foot contact, wrist flexion, cuffs, train, hands, fan and neckline."
)
