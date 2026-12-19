"""Rebuild Lyra.blend and the same two pose surfaces in the web GLB."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy, atelier as a, body, wings, head
from atelier import V,Matrix,HERE,OUT,world,BASIS,SCALE,BASE
from body import rot,D,Y,X
from math import sin,pi
a.reset()
scene=bpy.context.scene
targets=[]
def controller(name,parent=None):
    node=bpy.data.objects.new(name,None)
    node.empty_display_size=.05
    node.rotation_mode='QUATERNION'
    node.parent=parent
    scene.collection.objects.link(node)
    return node
def pose(at,to,r):
    q=BASIS @ r @ BASIS.transposed()
    return Matrix.LocRotScale(world(to)-q@world(at),q.to_quaternion(),None)
def assemble(name,parent,fn,rest=None):
    col=bpy.data.collections.new(name)
    scene.collection.children.link(col)
    node=controller(name,parent)
    if rest is not None:
        carrier=controller(name+' • rest',node)
        targets.append((carrier,rest))
    else:carrier=node
    before=set(scene.objects)
    fn()
    for o in set(scene.objects)-before:
        if o.type!='MESH':continue
        o.parent=carrier
        col.objects.link(o)
        scene.collection.objects.unlink(o)
    return node
def track(owner,name):
    anim=owner.animation_data
    act=anim.action
    act.name=name+' • '+owner.name
    slot=anim.action_slot
    anim.action=None
    channel=anim.nla_tracks.new()
    channel.name=name
    strip=channel.strips.new(name,1 if name=='TPose' else 0,act)
    strip.extrapolation='NOTHING'
    strip.action_slot=slot
    channel.mute=name=='TPose'
def animate(node,pivot,axis,angle,shift=V()):
    for i,k in enumerate((0,.42,1,.58,0)):
        node.matrix_basis=pose(pivot,V(pivot)+shift*k,rot(k*angle,axis))
        node.keyframe_insert('rotation_quaternion',frame=i*30)
        node.keyframe_insert('location',frame=i*30)
    track(node,'Idle')
def posekey(o):
    key=o.data.shape_keys.key_blocks[1]
    for f in (0,1):
        key.value=1
        key.keyframe_insert('value',frame=f)
    key.value=0
    track(o.data.shape_keys,'TPose')

def limbs(s):body.sleeve(s);body.hand(s)
root=controller('Lyra • atelier')
torso=assemble('Jacket',root,body.torso)
# The pelvis supports both legs and stays fixed as she breathes.
for m in list(bpy.data.collections['Jacket'].objects):
    if m.name.startswith(('Foundation','Trace','Girdle')):m.parent=root
portrait=assemble('Portrait',torso,head.build,pose((661,169,0),(739,147,0),rot(-33)))
rig=assemble('Flight',torso,wings.build,pose((619,301,0),(685,285,0),rot(12)))
# Optical axis in glTF profile coordinates and calibrated camera distances.
cx,cy,distance,plane=wings.LENS
rig['profileLens']=[(cx-BASE.x)/SCALE,(BASE.y-cy)/SCALE,distance/SCALE,plane/SCALE]
# Use the same lens in Blender's camera view and in the standalone viewer.
width,height=1080,1346
scene.render.resolution_x=width
scene.render.resolution_y=height
scene.render.resolution_percentage=100
cam=bpy.data.cameras.new('Profile lens')
cam.sensor_fit='VERTICAL'
cam.sensor_height=36
cam.lens=cam.sensor_height*(distance-plane)/height
cam.shift_x=(width/2-cx)/height
cam.shift_y=(cy-height/2)/height
scene.camera=bpy.data.objects.new('Reference profile',cam)
scene.collection.objects.link(scene.camera)
scene.camera.location=world((cx,cy,distance))
scene.camera.rotation_euler=V((-1,0,0)).to_track_quat('Z','Y').to_euler()
for s,label in [(1,'Left'),(-1,'Right')]:
    assemble(label+' • stirrup',root,lambda:body.boot(s))
    arm=assemble(label+' • hand and sleeve',torso,lambda:limbs(s))
    animate(arm,body.joints(s,0)[0],D,-.63 if s==1 else -.42)
animate(torso,(725,403,0),D,-.56,V((-.3,-1.7,0)))
animate(portrait,(661,169,0),D,-2.14)
animate(rig,(619,301,0),D,1.55)
for obj,target in targets:
    obj.matrix_basis=target
    for i in (0,1):
        obj.keyframe_insert('location',frame=i)
        obj.keyframe_insert('rotation_quaternion',frame=i)
    track(obj,'TPose')
    obj.matrix_basis=Matrix.Identity(4)
meshes=sorted([o for o in scene.objects if o.type=='MESH'],key=lambda o:o.name)
for o in meshes:
    if o.data.shape_keys:posekey(o)
scene.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_location=world((540,673,0))
        space.region_3d.view_distance=9.2
        space.region_3d.view_rotation=(.5,.5,-.5,-.5)
        space.region_3d.view_perspective='CAMERA'
        space.shading.color_type='MATERIAL'
        space.overlay.show_overlays=False
if (HERE/'set_pose.py').exists():bpy.data.texts.load(str(HERE/'set_pose.py'),internal=True)
if '--quick' not in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Lyra.blend'),compress=True)

# glTF stores evaluated surfaces. Evaluate both states in batches so no
# viewport-only modifier or separate neutral mannequin leaks into the file.
graph=bpy.context.evaluated_depsgraph_get()
def surface(o):
    return bpy.data.meshes.new_from_object(o.evaluated_get(graph),preserve_all_data_layers=True,depsgraph=graph)
from cages import guides
for o in meshes:guides(o)
# Wing twins share one evaluated mesh in the GLB as well as in the scene.
posed={}
linked={}
for o in meshes:
    if o.data not in linked:linked[o.data]=surface(o)
    posed[o]=linked[o.data]
morph=[o for o in meshes if o.data.shape_keys]
for o in morph:
    o.data.shape_keys.animation_data_clear()
    o.data.shape_keys.key_blocks[1].value=1
bpy.context.view_layer.update()
neutral={o:surface(o) for o in morph}
for o in meshes:
    o.modifiers.clear()
    o.data=posed[o]
    if o in neutral:
        o.shape_key_add(name='Profile')
        key=o.shape_key_add(name='T-pose')
        coords=[0.]*(len(key.data)*3)
        neutral[o].vertices.foreach_get('co',coords)
        key.data.foreach_set('co',coords)
        posekey(o)
        o.data.shape_keys.animation_data.nla_tracks[0].mute=False
for o,_ in targets:o.animation_data.nla_tracks[0].mute=False
scene.frame_set(0)
print('Lyra',len(meshes),'surfaces',len(morph),'shape keys')
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=True,export_extras=True,
    export_animation_mode='NLA_TRACKS',export_morph=True,export_morph_normal=True,
    export_force_sampling=True,export_optimize_animation_keep_anim_object=True,
    export_optimize_animation_size=False,export_frame_range=False,export_anim_slide_to_zero=True)
