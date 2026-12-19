"""Author the idle as editable Blender controls, then export a single looping clip."""

from math import sin, tau

import bpy
from mathutils import Vector


def control(name, xyz, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.empty_display_size = 0.10
    obj.parent = parent
    obj.location = xyz
    return obj


def insert_pivot(name, obj, offset):
    """Wrap the resting joint so the viewer can still pose it independently."""
    joint = control(name, obj.location + Vector(offset), obj.parent)
    obj.parent = joint
    obj.location -= joint.location
    return joint


def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def gesture(t, start, arrive, leave, end):
    return ease((t - start) / (arrive - start)) * ease((end - t) / (end - leave))


def add_idle(scene, night, suit):
    # A low spine pivot transfers weight across the waist, leaving boots,
    # legs and the belt planted. Mesh coordinates stay in the original UV space.
    parts = scene.objects
    chest = control("Chest", (0, 0, 3.79 if night else 3.65), suit)
    clothing = {
        "Undersuit", "Neck", "Hood", "Placket", "Flight jacket", "Carrier",
        "Ribbed collar", "Shoulder webbing", "Breast plate", "Rank insignia",
        "Vest band", "Webbing cell", "Field pack", "Compression tape",
        "Foldover flap", "Outer pouch", "Release",
    }
    for obj in parts:
        if obj.name.partition(".")[0] in clothing or obj.name in ("Gaze", "Left shoulder", "Right shoulder"):
            obj.parent = chest
            obj.location -= chest.location
    nape = insert_pivot("Nape", parts["Gaze"], (0, 0.018, -0.30))
    shoulders = [insert_pivot(side + " swing", parts[side + " shoulder"], (0, 0, 0))
                 for side in ("Right", "Left")]
    hair = insert_pivot("Hair sway", parts["Feathered crop" if night else "Blunt bob"],
                        (0, 0, 5.58 if night else 5.62))
    if night:
        tuft = insert_pivot("Tuft", parts["Cowlick"], (-0.047, -0.033, 5.836))
        for obj in parts:
            if obj.name.startswith(("Sideburn", "Kicked ends", "Temple flick")):
                obj.parent = hair
                obj.location -= hair.location
    # One controller travels with the clip for the painted eyelids.
    lids = control("Eyelids", (0, 0, 0), parts["Gaze"])
    fps = scene.render.fps = 24
    duration = 18 if night else 16
    last = fps * duration
    scene.frame_start, scene.frame_end = 0, last - 1
    rests = {o: o.location.copy() for o in (chest, *shoulders)}

    def pose(obj, pitch, turn, roll, rise=0, forward=0):
        # Design axes are X right, Y up, Z forward. Blender is Z up.
        obj.rotation_euler = (pitch, -roll, turn)
        obj.keyframe_insert("rotation_euler", frame=frame)
        if obj in rests:
            obj.location = rests[obj] + Vector((0, -forward, rise))
            obj.keyframe_insert("location", frame=frame)

    def movement(t):
        p = tau * t / duration
        # Shorter inhalation, gentle pause and a longer settling exhale.
        cycle = 4 * p + 0.38 * sin(p) - 0.16 * sin(2 * p)
        breath = sin(cycle + 0.22 * sin(cycle)) * (0.89 + 0.11 * sin(3 * p))
        if night:
            # Vesper lowers her chin, then turns to look across her shoulder.
            glance = gesture(t, 2.19, 3.48, 5.04, 6.67)
            drop = gesture(t, 8.58, 9.87, 10.53, 12.04)
            look = gesture(t, 12.64, 13.75, 14.86, 16.32)
            pitch = 0.033 * glance + 0.107 * drop - 0.049 * look
            turn = -0.235 * glance + 0.065 * drop + 0.148 * look
            roll = -0.090 * glance - 0.046 * drop + 0.029 * look
        else:
            # Lumi perks up, cocks her head to listen, and nods on settling.
            glance = gesture(t, 1.42, 2.33, 3.45, 4.66)
            listen = gesture(t, 6.93, 7.97, 9.34, 10.88)
            nod = gesture(t, 9.58, 10.04, 10.10, 10.81)
            look = gesture(t, 12.21, 13.26, 13.66, 15.18)
            pitch = -0.065 * glance + 0.032 * listen + 0.076 * nod + 0.065 * look
            turn = 0.231 * glance - 0.116 * listen + 0.145 * look
            roll = -0.082 * glance + 0.085 * listen - 0.051 * look
        return breath, pitch, turn, roll

    # Align the delayed oscillation with the exact model-sheet pose at frame 0.
    rest_delay = movement(-0.29)[0]
    for frame in range(0, last + 1, 3):
        t = frame / fps
        p = tau * t / duration
        breath, pitch, turn, roll = movement(t)
        delayed, _, follow, _ = movement(t - 0.29)
        delayed -= rest_delay
        _, old_pitch, old_turn, old_roll = movement(t - 0.155)
        balance = (0.023 if night else -0.031) * sin(2 * p) + 0.017 * sin(3 * p)
        lift = 0.023 if night else 0.029
        # Lumi settles over her straighter leg, chin slightly tucked.
        # Keep these offsets at frame zero so the clip blends to the same pose.
        lean = 0 if night else 0.034
        tuck = 0 if night else 0.172
        pose(chest, -0.012 * breath, 0.245 * follow + 0.014 * sin(2 * p),
             lean + balance, lift * breath, 0.015 * breath)
        pose(nape, tuck + pitch - 0.024 * breath + 0.013 * sin(3 * p), turn + 0.019 * sin(3 * p),
             roll - lean - 0.46 * balance + 0.016 * sin(5 * p))
        for s, joint in zip((-1, 1), shoulders):
            # Hanging sleeves yield to the turn and come to rest after the ribs.
            swing = 0.018 * (sin(3 * p) - 0.45 * s * sin(5 * p))
            pose(joint, 0.014 * delayed + swing - s * 0.11 * (turn - follow),
                 s * 0.022 * sin(2 * p) - 0.06 * follow,
                 -0.46 * balance + s * (0.009 * breath + 0.109 * abs(follow)),
                 rise=0.010 * breath - s * 0.005 * sin(3 * p))
        pose(hair, 0.44 * (old_pitch - pitch), 0.28 * (old_turn - turn),
             0.48 * (old_roll - roll) + 0.004 * sin(4 * p))
        if night:
            pose(tuft, 0.04 * delayed, 1.4 * (old_turn - turn),
                 0.053 * sin(5 * p) + 0.96 * (pitch - old_pitch))

    # Lids close quickly and open more slowly. Offset them from the head turn.
    blinks = [(2.1, 1), (6.55, 1), (9.27, 1.65), (12.58, 1), (16.2, 1)] if night else [
        (1.36, 1), (4.51, 1), (6.82, 1), (7.17, 0.86), (9.83, 1.25), (13.85, 1),
    ]
    keys = [(0, 0)]
    for start, speed in blinks:
        for delay, weight in [(0, 0), (1, 0.44), (2, 1), (3, 1), (4, 0.68), (5, 0.26), (7, 0)]:
            keys.append((round(start * fps + speed * delay), weight))
    keys.append((last, 0))
    for frame, weight in keys:
        lids.scale.z = 1 + weight
        lids.keyframe_insert("scale", index=2, frame=frame)
    for obj in parts:
        if obj.animation_data:
            obj.animation_data.action.name = "Idle | " + obj.name
    scene.frame_set(0)


def add_lid_material(material, atlas_path):
    """Use the same packed eye poses in Blender material preview as in Three.js."""
    nodes, link = material.node_tree.nodes, material.node_tree.links.new
    original = next(n for n in nodes if n.type == "TEX_IMAGE")
    original.location = (-520, 200)

    def node(kind, x, y, op=None):
        n = nodes.new("ShaderNode" + kind)
        n.location = (x, y)
        if op:
            n.operation = op
        return n

    def drive(socket, index, expr):
        d = socket.driver_add("default_value", index).driver
        var = d.variables.new()
        var.name = "lid"
        var.targets[0].id = bpy.data.objects["Eyelids"]
        var.targets[0].data_path = "scale.z"
        d.expression = expr

    # Centered eye coordinates in [-0.5, 0.5]. Blender's UV origin is bottom left.
    uv = node("TexCoord", -1510, -150)
    crop = node("VectorMath", -1300, -150, "MULTIPLY_ADD")
    link(uv.outputs["UV"], crop.inputs[0])
    crop.inputs[1].default_value = (1024 / 432, 512 / 176, 0)
    crop.inputs[2].default_value = (-512 / 432, -256 / 176, 0)
    absolute = node("VectorMath", -1100, 100, "ABSOLUTE")
    link(crop.outputs[0], absolute.inputs[0])
    axes = node("SeparateXYZ", -900, 100)
    link(absolute.outputs[0], axes.inputs[0])
    radius = node("Math", -700, 100, "MAXIMUM")
    for i in (0, 1):
        link(axes.outputs[i], radius.inputs[i])
    mask = node("Math", -485, -80, "LESS_THAN")
    link(radius.outputs[0], mask.inputs[0])
    drive(mask.inputs[1], -1, "0.48 if lid >= 1 + 0.5/12 else 0")

    cell = node("VectorMath", -855, -310, "MULTIPLY_ADD")
    link(crop.outputs[0], cell.inputs[0])
    cell.inputs[1].default_value = (1 / 3, 1 / 4, 0)
    frame = "max(0, floor((lid-1)*12+0.5)-1)"
    drive(cell.inputs[2], 0, f"(({frame})%3+0.5)/3")
    drive(cell.inputs[2], 1, f"(3.5-floor({frame}/3))/4")
    atlas = node("TexImage", -590, -340)
    atlas.image = bpy.data.images.load(str(atlas_path))
    atlas.image.pack()
    link(cell.outputs[0], atlas.inputs[0])
    mix = node("MixRGB", -210, 180)
    link(mask.outputs[0], mix.inputs[0])
    link(original.outputs[0], mix.inputs[1])
    link(atlas.outputs[0], mix.inputs[2])
    link(mix.outputs[0], nodes["Principled BSDF"].inputs["Base Color"])
    nodes.active = original
