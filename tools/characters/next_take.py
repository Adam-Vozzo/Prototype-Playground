"""In a Packet Landing scene, run this text to advance all NLA tracks together.

In background mode pass a name after -- to choose a specific animation.
This only changes the current scene in memory.
"""

import sys

import bpy

scene = bpy.context.scene
owners = list(scene.objects) + list(
    {o.data.shape_keys for o in scene.objects if o.type == "MESH" and o.data.shape_keys}
)
groups = [
    o.animation_data.nla_tracks
    for o in owners
    if o.animation_data and o.animation_data.nla_tracks
]
names = list(dict.fromkeys(track.name for tracks in groups for track in tracks))
choices = [n for n in names if n not in ("Idle", "TPose")]
if not choices or "Idle" not in names or "TPose" not in names:
    raise ValueError("Open a Packet Landing character before running this script.")
choices += ["TPose", "Idle"]
current = next((tr.name for group in groups for tr in group if not tr.mute), "Idle")
take = choices[(choices.index(current) + 1) % len(choices)]
if bpy.app.background and "--" in sys.argv:
    take = sys.argv[sys.argv.index("--") + 1]
    if take not in choices:
        raise ValueError(f"Choose one of {choices}")

for tracks in groups:
    for track in tracks:
        track.mute = track.name != take
scene.frame_end = int(scene["walk_frames"]) - 1 if take == "Walk" else 144
scene.frame_set(0)
print("Showing", take)
if not bpy.app.background:

    def caption(self, _context):
        self.layout.label(text=take)

    bpy.context.window_manager.popup_menu(
        caption, title="The Packet Landing", icon="ACTION"
    )
