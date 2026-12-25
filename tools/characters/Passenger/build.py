"""Station crowd. Run inside Blender. -- --clay builds a material-free silhouette."""
import bpy,sys,math,os
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
clay='--clay' in sys.argv
mat=bpy.data.materials.new('Rain wax')
mat.use_nodes=True
if not clay:
 nodes=mat.node_tree.nodes
 tex=nodes.new('ShaderNodeTexImage')
 tex.image=bpy.data.images.load(str(here/'wax.png'));tex.interpolation='Linear';tex.image.pack()
 mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
def point(p):return Vector((p[0],-p[2],p[1]))*.01
def root(n,pos):
 o=bpy.data.objects.new(n,None);bpy.context.scene.collection.objects.link(o);o.location=point(pos);return o
def skin(parent,name,rs,tile,folds=0,s=0,shade=True):
 v=[];uv=[];quads=[];n=16 if name in ('Pass','Catch') else 56
 for k,r in enumerate(rs):
  y,w,d,z,*rest=r
  for j in range(n+1):
   u=j/n; a=2*pi*(u-.5); f=k/(len(rs)-1)
   wave=folds*(sin(12*a+f*.83)+.38*sin(23*a-.56*f))*(1-f)**1.3
   # Two reinforced pocket panels stay broad while free folds grow on
   # either side. Taper the gussets into the skirt above and below.
   if name=='Inverted pleats':
    side=max(0,min(1,(.58-abs(abs(a)-.54))/.28))
    height=max(0,min(1,(34-abs(y-74))/16))
    wave*=1-.965*side*height
   x=(w+wave)*sin(a)+(rest[0] if rest else 0)
   if name in ['Capelet','Inverted pleats']:
    x-=max(0,1-abs(y-102)/26)*max(0,sin(a))**3*5
   h=y+(.36*wave+(1-f)**5*(2*cos(a)+1.9*sin(3*a)) if folds else 0)
   if name in ('Gorget','Folds'):
    h+=2*sin(a+.41)-1.85*cos(2*a-.6)*f
    u*=.73
   v.append(point((x,h,z-(d+wave)*cos(a)))-parent.location)
   uv.append(((tile%2+.006+.988*u)*.5,1-(tile//2+.006+.988*(1-f))*.25))
   m=k*(n+1)+j
   if k and j:quads.append((m-n-2,m-1,m,m-n-1))
 q=(len(rs)-1)*(n+1)
 quads.extend([tuple(range(n)),tuple(range(q+n-1,q-1,-1))])
 # Profile the front rim and convex glass on the same UV contours as
 # the painting. The ray holes and contact circles move with the bonnet.
 optics={'Bonnet':[(111,157,14,33),(145,157,14,33)],'Monocular':[(128,123,34,52)]}
 for cx,cy,rx,ry in optics.get(name,[]):
  for k,(rad,rise) in enumerate([(1.03,-.23),(1,1.12),(.89,1.49),(.78,.9),(.61,1.48),(.38,1.93),(.001,2.15)]):
   for j in range(33):
    t=2*pi*j/32
    u=(cx+rx*rad*sin(t))/256
    f=1-(cy+ry*rad*cos(t))/256
    a=2*pi*(u-.5)
    index=f*(len(rs)-1)
    y,w,d,z=[p+(q-p)*(index%1) for p,q in zip(rs[int(index)],rs[int(index)+1])]
    v.append(point(((w+rise)*sin(a),y,z-(d+rise)*cos(a)))-parent.location)
    uv.append(((tile%2+.006+.988*u)*.5,1-(tile//2+.006+.988*(1-f))*.25))
    m=len(v)-1
    if k and j:quads.append((m-34,m-1,m,m-33))
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(v,[],quads);mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob);ob.parent=parent
 ob.data.materials.append(mat)
 u=mesh.uv_layers.new()
 for loop in mesh.loops:u.data[loop.index].uv=uv[loop.vertex_index]
 for poly in mesh.polygons:poly.use_smooth=shade
 return ob
cape=root('Oilskin',(0,0,0))
wax=skin(cape,'Inverted pleats',[(35,31,23,5),(36,32,24,5),(43,32,24,5),(64,30,22,3),(80,30,21,1),(93,29,20,0),(113,26,18,0),(124,24,16,0),(130,21,15,0),(136,15,13,-1),(144,9,9,-2)],0,3.6)
capelet=skin(cape,'Capelet',[(100,30,24,0),(101,32,25,0),(108,31,24,0),(116,29,22,0),(122,27,20,0),(129,25,18,0),(135,20,16,0),(138,16,14,-1),(141,12,12,-2)],1,1.84)
skin(cape,'Bonnet',[(130,10,10,-3),(136,15,14,-3),(142,17,17,-4),(150,18,19,-4),(159,17.8,18,-5),(165,16,16,-4),(170,13,12,-1),(174,8,8,1),(175,3,3,2),(175.2,.2,.2,2)],2)
skin(cape,'Gorget',[(125,14,14,-3),(128,19,17,-4),(131,20,17,-4),(135,19,17,-5),(139,17.6,17,-5),(141,16,16,-5)],3,.62)
for i in (-1,1):
 boot=root('StepL' if i<0 else 'StepR',(i*8,57,0))
 for name,rows,tile in [('Boot',[(5,6,10,-2),(8,6,9,-2),(13,4,6,-1),(24,5,6,1),(33,6,7,1),(38,7,7,1),(44,7,7,1),(57,6,7,1)],4),('Toe',[(0,5.7,11,-4),(2,6.4,12,-4),(4,6.2,12,-4),(7,6,11,-3),(9,5,8,-2),(12,4,5,0)],5)]:
  skin(boot,name,[(a,b,c,d,i*8) for a,b,c,d in rows],tile)
# Second passenger's deep cloche, short pleated mantle and inspector's filter.
# The two travellers share boot geometry. Only the chosen mantle is shown.
alt=root('Lodestar',(0,0,0))
rust=skin(alt,'Storm coat',[(47,31,25,4),(50,33,26,4),(61,32,25,4),(73,29,24,5),(98,22,18,1),(110,23,16,0),(122,24,16,0),(129,21,14,1),(136,14,11,0),(141,12,10,-1)],6,3.55)
mantle=skin(alt,'Mantle',[(91,31,26,2),(96,31.6,25,2),(108,30.6,21,0),(120,29,20,0),(128,28,19,0),(132,25,17,-1),(140,15,14,-1)],1,2.04)
skin(alt,'Folds',[(127,20,15,-3),(131,20,16,-5),(132,19,15,-4),(136,21,17,-4),(137,21,17,-4),(139,17,14,-4)],3,.79)
skin(alt,'Monocular',[(125,11,10,-4),(136,15,15,-5),(141,16,16,-5),(150,16,16,-4),(156,14,16,-5),(163,12,14,-5),(168,6,7,-3)],7)
skin(alt,'Rain brim',[(153,11,14,-4),(154,28,25,-4),(155,29,26,-4),(157,25,23,-4),(162,16,17,-4),(168,11,12,-4),(170,7,9,-4),(172,.8,2,-4)],6,1.15)
for j in (-1,1):
 for y in (135,138):
  skin(alt,'Filter ring',[(y,5.4,5.4,-18,9*j),(y+1.6,5.4,5.4,-18,9*j)],2)
 skin(alt,'Filter',[(132,2,1.9,-18,9*j),(135,5,5.2,-18,9*j),(138,5.2,5.1,-18,9*j),(140,4,4,-18,9*j),(142,2,2,-18,9*j)],5)
# Each hook sits on the real folded surface. Use the centre of a hemisphere
# on the closure line and curl the dark rim back into oilskin.
from mathutils.bvhtree import BVHTree
def studs(parent,body,levels):
 tree=BVHTree.FromPolygons([v.co for v in body.data.vertices],[p.vertices[:] for p in body.data.polygons])
 for y in levels:
  hit=tree.ray_cast(Vector((0,1,y*.01)),Vector((0,-1,0)))[0]
  z=-hit.y*100
  button=skin(parent,'Catch',[(y-1.6,.3,.3,z),(y-1.28,1.9,1.4,z),(y,2.38,1.77,z),(y+1.37,1.95,1.36,z),(y+1.69,.2,.2,z)],3)
  for v in button.data.uv_layers.active.data:
   u,a=v.uv
   v.uv=((1+(198+24*(u-.5)*2)/256)*.5,.5+.19*(a-.5)*4+.03)
 # Edge piping following the bottom of each panel.
 if body in (capelet,mantle):
  # A stamped brass railway service lozenge pressed onto the breast.
  x,y=13,116
  hit=tree.ray_cast(Vector((x*.01,1,y*.01)),Vector((0,-1,0)))[0]
  z=-hit.y*100
  for size,depth,tile in [(6,0,206),(4.6,-.66,236)]:
   piece=skin(parent,'Pass',[(y-size,.05,.1,z+depth,x),(y,5*size/6,2.2,z+depth,x),(y+size,.05,.1,z+depth,x)],3)
   for v in piece.data.uv_layers.active.data:
    u,a=v.uv
    v.uv=((1+(tile+12*(u-.5)*2)/256)*.5,.5+.22*(a-.5)*4+.01)
studs(cape,wax,[52,65,78,91])
studs(cape,capelet,[106,115,123])
studs(alt,rust,[59,72,85])
studs(alt,mantle,[100,111,121])
out=here.parents[2]/'src/prototypes/last-service/passenger.glb'
if not clay:bpy.ops.wm.save_as_mainfile(filepath=str(here/'Passenger.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False)
