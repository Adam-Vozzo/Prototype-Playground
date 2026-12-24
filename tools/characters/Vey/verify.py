"""Run on the packed Blender scene. Test contact on both sides of the pose."""

from itertools import pairwise

import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
atlas = bpy.data.images["Vey.png"]
assert atlas.packed_file and tuple(atlas.size) == (256, 256)


def mesh(label):
    return next(
        o for o in scene.objects if o.type == "MESH" and o.name.startswith(label)
    )


depsgraph = bpy.context.evaluated_depsgraph_get()


def bounds(o):
    o = o.evaluated_get(depsgraph)
    return BVHTree.FromPolygons(
        [o.matrix_world @ v.co for v in o.data.vertices],
        [list(p.vertices) for p in o.data.polygons],
    )


def distance(hand, prop):
    return min(
        prop.find_nearest(hand.matrix_world @ v.co)[3] for v in hand.data.vertices
    )


# Opposite hands share the same pattern, reflected across local X.
holding = mesh("Letter gloves -1")
free = mesh("Letter gloves 1")
for a, b in zip(holding.data.vertices, free.data.vertices, strict=True):
    x, y, z = a.co
    assert (b.co - type(a.co)((-x, y, z))).length < 1e-6

head, cape, cap = mesh("Chalk"), mesh("Red dispatch"), mesh("District")
plumes = (mesh("Comb -1"), mesh("Comb 1"))


def texels(o, poly):
    uv = o.data.uv_layers.active.data
    for i in poly.loop_indices:
        u, v = uv[i].uv
        yield int(256 * u), int(256 * (1 - v))


def skin(x, y):
    return (x < 64 and y < 56) or (128 <= x < 184 and 160 <= y < 186)


# Include the two closing faces of the skull in the UV check.
assert all(skin(*uv) for p in head.data.polygons for uv in texels(head, p))
cloth = {
    p.index for p in cape.data.polygons if not all(skin(*uv) for uv in texels(cape, p))
}
for plume in plumes:
    assert all(
        x >= 224 and y < 56 for p in plume.data.polygons for x, y in texels(plume, p)
    )


def check_collar_and_feathers(frame):
    # The rigid neck seats inside the skull. None of the fabric may cross the jaw.
    assert not any(i in cloth for i, _ in bounds(cape).overlap(bounds(head))), (
        f"Fabric in jaw at {frame}"
    )
    crown = bounds(cap)
    for plume in plumes:
        # Test the opaque centre of the quill rather than the transparent card margins.
        spine = sorted(
            (v.co for v in plume.data.vertices if abs(v.co.x) < 1e-6), key=lambda p: p.z
        )

        def seats(a, b, plume=plume):
            start = plume.matrix_world @ a
            stem = plume.matrix_world @ b - start
            return crown.ray_cast(start, stem.normalized(), stem.length)[0] is not None

        assert any(seats(a, b) for a, b in pairwise(spine[:3])), (
            f"Loose quill at {frame}"
        )


def select(clip):
    for obj in [*scene.objects, *bpy.data.shape_keys]:
        if obj.animation_data:
            for tr in obj.animation_data.nla_tracks:
                tr.mute = tr.name != clip
    scene.frame_set(0)


def state():
    return [v for obj in scene.objects for row in obj.matrix_world for v in row] + [
        k.value for k in cape.data.shape_keys.key_blocks
    ]


select("Idle")
home = state()
clips = [
    track.name
    for track in scene.objects["Breath"].animation_data.nla_tracks
    if track.name != "TPose"
]
assert len(clips) == 7 and "Walk" in clips
for clip in clips:
    select(clip)
    end = scene["walk_frames"] if clip == "Walk" else 144
    origin = state() if clip == "Walk" else home
    for f in range(end + 1):
        scene.frame_set(f)
        check_collar_and_feathers(f)
        letters = bounds(mesh("Unopened"))
        bag = bounds(mesh("Returned"))
        coat = bounds(cape)
        assert not letters.overlap(bounds(holding)), f"Finger through paper at {f}"
        assert not letters.overlap(coat), f"Paper through coat at {f}"
        assert distance(holding, letters) < 0.002, f"Lost grip at {f}"
        assert not bag.overlap(bounds(free)), f"Hand through bag at {f}"
        assert not bag.overlap(bounds(mesh("Gauntlet 1"))), f"Wrist through bag at {f}"
        for side in ("-1", "1"):
            assert not coat.overlap(bounds(mesh("Gauntlet " + side))), (clip, f, side)
            # The hem's inner facing can touch the sleeve. The five
            # visible rows of sixteen faces must stay above it.
            sleeve = bounds(mesh("Oilcloth · sleeve " + side))
            assert not any(i < 80 for i, _ in coat.overlap(sleeve)), (clip, f, side)
        if clip == "Walk":
            skirt = bounds(mesh("Rain-stained"))
            for side in (-1, 1):
                boot = mesh("Gaiter " + str(side)).evaluated_get(depsgraph)
                hits = [
                    i
                    for i, j in skirt.overlap(bounds(mesh("Gaiter " + str(side))))
                    if i < 145
                ]
                # The black interior cap hides the legs. Test the exterior pleats.
                assert not hits, (side, f, hits)
                foot = min((boot.matrix_world @ v.co).z for v in boot.data.vertices)
                phase = (f / end + (0.5 if side > 0 else 0)) % 1
                assert foot >= -1e-4 and (phase > 0.54 or foot < 1e-4), (foot, side, f)
        if f in (0, end):
            assert (
                max(abs(a - b) for a, b in zip(origin, state(), strict=True)) < 1e-5
            ), (
                clip,
                f,
            )
    print("Verified", clip)
select("TPose")
check_collar_and_feathers("neutral")
select("Idle")
print(
    "Verified the atlas, skull UVs, collar, feather roots, mirrored gloves, grip, sleeves and loops."
)
