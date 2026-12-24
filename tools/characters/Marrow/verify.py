"""Open Marrow.blend as the active file in Blender, then run this check."""

from functools import lru_cache

import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
atlas = bpy.data.images["Marrow.png"]
assert atlas.packed_file and tuple(atlas.size) == (256, 256)
rigging = scene.objects["Davit / winding sheave"].data.shape_keys
actions = (
    "Idle",
    "Sound the Bell",
    "Shell Snap",
    "Tripod Scuttle",
    "Court Bow",
    "Hail the Ferry",
)
feet = [o for o in scene.objects if o.name.endswith("/ split hoof")]
assert len(feet) == 6


def select(label):
    for obj in [*scene.objects, rigging]:
        if obj.animation_data:
            tracks = obj.animation_data.nla_tracks
            assert label in tracks, (obj.name, label)
            for tr in tracks:
                tr.mute = tr.name != label
            obj.update_tag()


@lru_cache(None)
def tree(name):
    obj = scene.objects[name]
    if obj.data.shape_keys:
        obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return BVHTree.FromPolygons(
        [obj.matrix_world @ v.co for v in obj.data.vertices],
        [p.vertices[:] for p in obj.data.polygons],
    )


def validate(frame, label, planted):
    neutral = label == "TPose"
    scene.frame_set(frame)
    tree.cache_clear()

    def touches(a, b):
        return bool(tree(a).overlap(tree(b)))

    support = {}
    for foot in feet:
        ground = min((foot.matrix_world @ v.co).z for v in foot.data.vertices)
        assert ground > -0.00001, (frame, foot.name, ground)
        if ground < 0.00001:
            position = foot.matrix_world.translation.copy()
            if label == "Walk":
                position.y -= frame * scene["stride"] / scene["walk_frames"]
            support[foot.name] = position
            if foot.name in planted:
                assert (position - planted[foot.name]).length < 0.0001, (
                    frame,
                    foot.name,
                    "slip",
                )
    assert len(support) >= (3 if label in ("Tripod Scuttle", "Walk") else 6), (
        frame,
        label,
    )
    planted.clear()
    planted.update(support)
    assert not touches("Sounding bell / lip and throat", "Belfry / ribs"), frame
    assert not touches("Bell pull / red horsehair", "Fore left / lance"), frame
    assert touches("Fiddler / fixed hammer", "Fiddler / moving jaw"), frame
    assert not touches("Fiddler / moving jaw", "Lionfish vanes"), frame
    for plate in ("Fore right / rocker", "Fore right / lance"):
        assert not touches("Striker / boom", plate), frame
        assert not touches("Striker / piston", plate), frame
    assert not touches("Fiddler / fixed hammer", "Votive / torn hem"), frame
    assert touches("Davit / sheave wheel", "Davit / winding sheave"), frame
    assert touches("Lead and counterweight", "Windlass / nave"), frame
    for suffix in ("", ".001"):
        weight = "Offering / drop" + suffix
        assert touches(weight, "Lionfish vanes" + suffix), frame
        for obstacle in ("Windlass / nave", "Belfry / ribs", "Davit / winding sheave"):
            assert not touches(weight, obstacle), (weight, obstacle, frame)
        jaw = "Tender / half round jaw" + suffix
        assert touches(jaw, "Tender / throat"), frame
        assert not touches(jaw, "Rope tender / piston"), frame
        # The soft red wrap is slightly compressed when held.
        assert touches(jaw, "Davit / winding sheave") != neutral, frame


def matrices():
    return [c for obj in scene.objects for row in obj.matrix_world for c in row] + [
        rigging.key_blocks["Haul"].value
    ]


select("Idle")
scene.frame_set(0)
start = matrices()
for action in actions:
    select(action)
    contacts = {}
    for f in range(145):
        validate(f, action, contacts)
        if f in (0, 144):
            assert (
                max(abs(a - b) for a, b in zip(start, matrices(), strict=True)) < 1e-5
            ), (action, f)
    print("Loop and contact pass", action)
select("Walk")
contacts = {}
for frame in range(scene["walk_frames"] + 1):
    validate(frame, "Walk", contacts)
    if frame == 0:
        start = matrices()
assert max(abs(a - b) for a, b in zip(start, matrices(), strict=True)) < 1e-5
print("March loops with at least three planted feet")
select("TPose")
validate(0, "TPose", {})
select("Idle")
scene.frame_set(0)
print(
    "Verified the packed atlas, six feet, rim clearance, claw hinges, rope grip and release, earrings, gauge and idle loop."
)
