"""In the packed Blender file, run in the Text Editor to switch poses."""
import bpy

def set_pose(rest):
    scene = bpy.context.scene
    for obj in scene.objects:
        for owner in (obj, getattr(obj.data, 'shape_keys', None)):
            if not owner or not owner.animation_data:
                continue
            for track in owner.animation_data.nla_tracks:
                track.mute = (track.name == 'TPose') != rest
                if track.mute:
                    if owner is obj:
                        obj.location = (0,0,0)
                        obj.scale = (1,1,1)
                        obj.rotation_quaternion = (1,0,0,0)
                    else:
                        owner.key_blocks['Level'].value = 0
        obj.update_tag(refresh={'OBJECT'})
    scene.frame_set(1 if rest else 0)
    bpy.context.view_layer.update()
    # Blender evaluates the newly unmuted rigid tracks after the shape keys.
    # Refresh the same frame so the fan and thumbnail follow the hand immediately.
    if rest:
        scene.frame_set(1)

if __name__ == '__main__':
    set_pose(bpy.data.objects['Geta'].animation_data.nla_tracks['TPose'].mute)
