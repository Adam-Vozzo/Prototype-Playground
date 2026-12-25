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
 tex.image=bpy.data.images.load(str(here/'wax.png'));tex.interpolation='Closest';tex.image.pack()
 mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
def point(p):return Vector((p[0],-p[2],p[1]))*.01
def root(n,pos):
 o=bpy.data.objects.new(n,None);bpy.context.scene.collection.objects.link(o);o.location=point(pos);return o
def skin(parent,name,rs,tile,folds=0,s=0,shade=True):
 v=[];uv=[];quads=[];n=56
 for k,r in enumerate(rs):
  y,w,d,z,*rest=r
  for j in range(n+1):
   u=j/n; a=2*pi*(u-.5); f=k/(len(rs)-1)
   wave=folds*(sin(12*a+f*.83)+.38*sin(23*a-.56*f))*(1-f)**1.3
   x=(w+wave)*sin(a)+(rest[0] if rest else 0)
   h=y+(.36*wave+(1-f)**5*(2*cos(a)+1.9*sin(3*a)) if folds else 0)
   v.append(point((x,h,z-(d+wave)*cos(a)))-parent.location)
   uv.append(((tile%2+.006+.988*u)*.5,1-(tile//2+.006+.988*(1-f))*.25))
   m=k*(n+1)+j
   if k and j:quads.append((m-n-2,m-1,m,m-n-1))
 q=(len(rs)-1)*(n+1)
 quads.extend([tuple(range(n)),tuple(range(q+n-1,q-1,-1))])
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(v,[],quads);mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob);ob.parent=parent
 ob.data.materials.append(mat)
 u=mesh.uv_layers.new()
 for loop in mesh.loops:u.data[loop.index].uv=uv[loop.vertex_index]
 for poly in mesh.polygons:poly.use_smooth=shade
 return ob
cape=root('Oilskin',(0,0,0))
skin(cape,'Inverted pleats',[(35,31,23,5),(36,32,24,5),(43,32,24,5),(64,30,22,3),(80,30,21,1),(93,29,20,0),(113,26,18,0),(124,24,16,0),(130,21,15,0),(136,15,13,-1),(144,9,9,-2)],0,2.2)
skin(cape,'Capelet',[(106,28,20,0),(107,28.5,20.5,0),(113,27.6,19,0),(120,26,17,0),(126,24,16,0),(131,21.4,14.9,0),(135,18,14,0),(138,14,13,-1),(141,12,12,-2)],1,1.1)
skin(cape,'Bonnet',[(130,10,10,-3),(136,15,14,-3),(142,17,17,-4),(150,18,19,-4),(159,17.8,18,-5),(165,16,16,-4),(170,13,12,-1),(174,8,8,1),(175,3,3,2),(175.2,.2,.2,2)],2)
skin(cape,'Gorget',[(127,14,13,-3),(129,17,16,-4),(133,17.5,16,-5),(136,17,16,-5),(139,16.8,15.8,-5)],3,.36)
for i in (-1,1):
 boot=root('StepL' if i<0 else 'StepR',(i*8,57,0))
 for name,rows,tile in [('Boot',[(5,6,10,-2),(8,6,9,-2),(13,4,6,-1),(24,5,6,1),(33,6,7,1),(38,7,7,1),(44,7,7,1),(57,6,7,1)],4),('Toe',[(0,5.7,11,-4),(2,6.4,12,-4),(4,6.2,12,-4),(7,6,11,-3),(9,5,8,-2),(12,4,5,0)],5)]:
  skin(boot,name,[(a,b,c,d,i*8) for a,b,c,d in rows],tile)
out=here.parents[2]/'src/prototypes/last-service/passenger.glb'
if not clay:bpy.ops.wm.save_as_mainfile(filepath=str(here/'Passenger.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False)
