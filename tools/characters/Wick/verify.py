"""Open Wick.blend and run with Blender to validate loops, weight, fittings and clearances."""

from functools import lru_cache

import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
assert (
    tuple(bpy.data.images["Wick.png"].size) == (256, 256)
    and bpy.data.images["Wick.png"].packed_file
)


def select(name):
    for ob in scene.objects:
        if ob.animation_data:
            assert name in ob.animation_data.nla_tracks
            for tr in ob.animation_data.nla_tracks:
                tr.mute = tr.name != name
            ob.update_tag()


@lru_cache(None)
def tree(name):
    ob = scene.objects[name]
    return BVHTree.FromPolygons(
        [ob.matrix_world @ v.co for v in ob.data.vertices],
        [p.vertices[:] for p in ob.data.polygons],
    )


def touches(a, b):
    return bool(tree(a).overlap(tree(b)))


def matrices():
    return [c for obj in scene.objects for row in obj.matrix_world for c in row]


def check(a, b, connected=True):
    if touches(a, b) != connected:
        issues.setdefault((a, b, connected), []).append(frame)


for clip, frames in (("Idle", 144), ("TPose", 1), ("Walk", scene["walk_frames"])):
    select(clip)
    last = {}
    issues = {}
    for frame in range(frames + 1):
        scene.frame_set(frame)
        tree.cache_clear()
        if frame == 0:
            start = matrices()
        support = {}
        for s in (-1, 1):
            foot = scene.objects[f"Tread {s}"]
            floor = min((foot.matrix_world @ v.co).z for v in foot.data.vertices)
            assert floor >= -0.0001, (clip, frame, s, floor)
            if floor < 0.0001:
                point = foot.matrix_world.translation.copy()
                if clip == "Walk":
                    point.y -= frame * scene["stride"] / frames
                support[s] = point
                if s in last:
                    assert (point - last[s]).length < 0.0001, (clip, frame, s)
            check(f"Breeches {s}", "Midnight / double breasted")
            check(f"Breeches {s}", f"Greave {s}")
            check(f"Greave {s}", f"Reed {s}")
            check(f"Reed {s}", f"Tread {s}")
            check(f"Mantle {s}", "Midnight / double breasted")
            check(f"Mantle {s}", "Blood orange / folded stock", False)
            check(f"Mantle {s}", f"Turnback {s}")
            check(f"Turnback {s}", f"Gauntlet {s}")
            for j in (-1, 0, 1, 2):
                check(f"Gauntlet {s}", f"Knuckle {s} {j}")
                check(f"Knuckle {s} {j}", f"Claw {s} {j}")
            for part in ("Greave", "Reed", "Turnback", "Gauntlet"):
                check(f"{part} {s}", "Midnight / forked train", False)
        assert support, (clip, frame)
        last = support
        check("Midnight / forked train", "Midnight / double breasted")
        check("Blood orange / folded stock", "Midnight / double breasted")
        check("Blood orange / folded stock", "Crook / hackles")
        check("Watchglass / winter plumage", "Crook / hackles")
        check("Watchglass / winter plumage", "Penknife / long bill")
        check("Watchglass / winter plumage", "Trailing plumes")
        check("Watchglass / winter plumage", "Chimney / lampwright's cap")
        check("Trailing plumes", "Chimney / lampwright's cap", False)
        check("Lantern / bail", "Lantern / crown and foot")
        check("Lantern / crown and foot", "Lantern / six lights")
        for name in (
            "Breeches 1",
            "Midnight / double breasted",
            "Greave 1",
            "Reed 1",
            "Midnight / forked train",
            "Tread 1",
            "Turnback 1",
        ):
            for piece in (
                "Lantern / bail",
                "Lantern / crown and foot",
                "Lantern / six lights",
            ):
                check(name, piece, False)
        for j in (-1, 0, 1, 2):
            check("Lantern / bail", f"Knuckle 1 {j}", clip != "TPose")
            if j != 2:
                check(f"Claw 1 {j}", "Claw 1 2", False)
        check("Lantern / bail", "Gauntlet 1", False)
    assert max(abs(a - b) for a, b in zip(start, matrices(), strict=True)) < 1e-5
    print("Foot and loop verification", clip)
    assert not issues, (clip, issues)
    print("Clearance, grip, and articulated joint checks passed", clip)
select("Idle")
scene.frame_set(0)
