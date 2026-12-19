"""Run this file in Blender's Text Editor to toggle Rin's actual TPose tracks."""
import bpy


def set_pose(neutral):
    scene = bpy.context.scene
    for ob in scene.objects:
        for owner in (ob, ob.data.shape_keys if ob.type == 'MESH' else None):
            if owner and owner.animation_data:
                for track in owner.animation_data.nla_tracks:
                    if track.name in ('TPose', 'Idle'):
                        track.mute = (track.name == 'TPose') != neutral
                        # Muting a track does not always restore Blender's cached
                        # transform or key value. Restore the socket-local rest state.
                        if track.mute:
                            if owner is ob:
                                ob.location = (0, 0, 0)
                                ob.rotation_quaternion = (1, 0, 0, 0)
                            else:
                                owner.key_blocks['T-pose'].value = 0
    scene.frame_set(1 if neutral else 0)
    for ob in scene.objects:
        ob.update_tag(refresh={'OBJECT'})
    bpy.context.view_layer.update()


if __name__ == '__main__':
    track = bpy.data.objects['Atlas'].animation_data.nla_tracks['TPose']
    set_pose(track.mute)
