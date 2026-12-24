"""Run in Blender with Brine.blend open to test contact and loop closure."""

from functools import lru_cache

import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
animated = [o for o in scene.objects if o.animation_data]
tracks = {t.name for t in scene.objects["Breath"].animation_data.nla_tracks}
assert tracks == {"Idle", "TPose", "Walk"}


@lru_cache(None)
def points(name):
    o = scene.objects[name]
    return [o.matrix_world @ v.co for v in o.data.vertices]


@lru_cache(None)
def hull(name):
    ob = scene.objects[name]
    return BVHTree.FromPolygons(points(name), [p.vertices[:] for p in ob.data.polygons])


def controls():
    return [v for o in animated for row in o.matrix_world for v in row]


def select(label):
    for o in animated:
        for tr in o.animation_data.nla_tracks:
            tr.mute = tr.name != label
    scene.frame_set(0)


# Sleeves, wrist, hat and stringer must stay joined. Both fish must
# hang from the same grip even at maximum sway and during toe-off.
hold = [
    ("Bullfrog", "Old yellow"),
    ("Tarred waders", "Wicker"),
    ("Moon eye", "Bottle green hood"),
    ("Moon eye.001", "Bottle green hood.001"),
    ("Basket handle", "Webbed hand.001"),
    ("Basket handle", "Silver bream.003"),
    ("Basket handle", "Silver bream.004"),
    ("Wicker", "Silver bream"),
    ("Wicker", "Silver bream.001"),
    ("Wicker", "Silver bream.002"),
]
clear = [
    ("Wicker", "Bullfrog"),
    ("Silver bream.003", "Silver bream.004"),
    ("Silver bream.003", "Deck boot.001"),
    ("Silver bream.004", "Deck boot.001"),
    ("Silver bream.003", "Trouser.001"),
    ("Silver bream.004", "Trouser.001"),
]
for suffix in ("", ".001"):
    hold.extend(
        [
            ("Webbed hand" + suffix, "Mottled arm" + suffix),
            ("Breton" + suffix, "Mottled arm" + suffix),
            ("Trouser" + suffix, "Deck boot" + suffix),
        ]
    )
    clear.extend(
        [
            ("Bottle green hood" + suffix, "Old yellow"),
            ("Webbed hand" + suffix, "Tarred waders"),
            ("Mottled arm" + suffix, "Tarred waders"),
        ]
    )

for clip, end in [("Idle", 144), ("TPose", 1), ("Walk", scene["walk_frames"])]:
    select(clip)
    start = controls()
    for frame in range(end + 1):
        scene.frame_set(frame)
        points.cache_clear()
        hull.cache_clear()
        for a, b in hold:
            assert hull(a).overlap(hull(b)), (clip, frame, a, b, "break")
        for a, b in clear:
            assert not hull(a).overlap(hull(b)), (clip, frame, a, b, "clip")
        for s in (-1, 1):
            boot = "Deck boot" + (".001" if s > 0 else "")
            sole = min(p.z for p in points(boot))
            assert sole > -0.0001, (clip, frame, boot, sole)
            if clip == "Walk":
                phase = (frame / end + (0.5 if s > 0 else 0)) % 1
                if phase <= 4 / 7 + 1e-6:
                    distance = (2 / 7 - phase) * scene["stride"]
                    position = scene.objects[f"Sole {s}"].matrix_world.translation
                    assert abs(sole) < 0.0001 and abs(distance + position.y) < 0.0001, (
                        clip,
                        frame,
                        s,
                        sole,
                    )
            else:
                assert abs(sole) < 0.0001
    assert max(abs(a - b) for a, b in zip(start, controls(), strict=True)) < 0.0001
    print(clip, "verified loop, boot contact, hat, creel, hands and catch.")
select("Idle")
