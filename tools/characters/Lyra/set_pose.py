"""Run in Blender's Text Editor to switch between the rest and gesture states."""
import bpy


def set_pose(neutral):
    scene=bpy.context.scene
    for ob in scene.objects:
        for owner in (ob, ob.data.shape_keys if ob.type=='MESH' else None):
            if owner and owner.animation_data:
                for channel in owner.animation_data.nla_tracks:
                    if channel.name in ('TPose','Idle'):
                        channel.mute=(channel.name=='TPose')!=neutral
                        if channel.mute:
                            if owner is ob:
                                ob.location=(0,0,0)
                                ob.rotation_quaternion=(1,0,0,0)
                            else:
                                owner.key_blocks['T-pose'].value=0
    scene.frame_set(1 if neutral else 0)
    for ob in scene.objects:ob.update_tag(refresh={'OBJECT'})
    bpy.context.view_layer.update()


if __name__=='__main__':
    set_pose(bpy.data.objects['Portrait • rest'].animation_data.nla_tracks['TPose'].mute)
