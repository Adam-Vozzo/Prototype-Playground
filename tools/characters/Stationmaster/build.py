"""Run with blender -b -t 2 --python build.py after painting the atlas."""
from pathlib import Path
from math import sin,cos,pi,tau
from mathutils import Vector
import bpy,bmesh,os
here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
tpose='NEUTRAL' in os.environ
block='BLOCK' in os.environ
mat=bpy.data.materials.new('Railway enamel')
mat.use_nodes=True
if not block:
 tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
 tex.image=bpy.data.images.load(str(here/'ink.png'))
 tex.image.pack()
 mat.node_tree.links.new(tex.outputs[0],mat.node_tree.nodes['Principled BSDF'].inputs[0])
V=[];F=[];U=[]
def point(p):
 x,y,z=p
 V.append((x*.01,z*.01,y*.01))
 return len(V)-1
def face(k,indices,uv):
 F.append(indices)
 U.extend([((k%4+.018+u*.964)/4,1-(k//4+.018+v*.964)/4) for u,v in uv])
def shell(k,rows,gap=None,cap=True):
 n=len(rows[0])
 for i,(lo,hi) in enumerate(zip(rows,rows[1:])):
  a=1-i/(len(rows)-1); b=1-(i+1)/(len(rows)-1)
  for j in range(n):
   if gap and gap(i,j):continue
   u=j/n;v=(j+1)/n;l=(j+1)%n
   face(k,[lo[j],lo[l],hi[l],hi[j]],[(u,a),(v,a),(v,b),(u,b)])
 for idx in ([0,-1] if cap else [-1]):face(k,rows[idx],[(.5+.31*cos(tau*j/n),.5+.31*sin(tau*j/n)) for j in range(n)])
def loft(k,path,n=32,**kw):
 rows=[]
 for y,w,h,z,*ox in path:
  rows.append([point(((ox or [0])[0]+w*sin(tau*j/n-pi),y,z+h*cos(tau*j/n-pi))) for j in range(n)])
 shell(k,rows,**kw)
 return rows
def sweep(k,pts,n=10,start=None,ref=(0,1,0)):
 rows=[] if start is None else [start]
 normal=Vector(ref)
 for i,(*p,r,h) in enumerate(pts):
  axis=(Vector(pts[min(i+1,len(pts)-1)][:3])-Vector(pts[max(0,i-1)][:3])).normalized()
  normal=(normal-axis*axis.dot(normal)).normalized()
  side=axis.cross(normal)
  rows.append([point(Vector(p)+r*cos(tau*j/n)*normal+h*sin(tau*j/n)*side) for j in range(n)])
 shell(k,rows,cap=start is None)
def emit(name,pivot=(0,0,0)):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([Vector(v)-Vector(pivot) for v in V],[],F)
 uv=mesh.uv_layers.new(name='Wrap')
 for l,p in zip(uv.data,U):l.uv=p
 mesh.materials.append(mat)
 bm=bmesh.new();bm.from_mesh(mesh)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 print(name,'boundary edges',sum(e.is_boundary for e in bm.edges))
 bm.to_mesh(mesh);bm.free()
 for f in mesh.polygons:f.use_smooth=True
 o=bpy.data.objects.new(name,mesh);o.location=pivot
 bpy.context.collection.objects.link(o)
 if name=='Coat':
  bpy.context.view_layer.objects.active=o
  sub=o.modifiers.new('Tailoring','SUBSURF');sub.levels=1
  bpy.ops.object.modifier_apply(modifier=sub.name)
 V.clear();F.clear();U.clear()
def cord(k,path,w):
 axis=Vector(path[1])-Vector(path[0])
 sweep(k,[(*p,w,w) for p in path],8,ref=(0,1,0) if abs(axis.normalized().y)<.85 else (1,0,0))
def stud(k,x,y,z,w):
 loft(k,[(y-w,w*.15,w*.1,z,x),(y-w*.6,w*.85,w*.61,z,x),(y,w,w*.74,z,x),(y+w*.61,w*.79,w*.63,z,x),(y+w,w*.11,w*.1,z,x)],12)

# 32 longitudinal panels. Omit eight panels across each of four shoulder
# intervals, then re-use the 24 boundary vertices as the first sleeve loop.
rows=loft(0,[(68,29,22,2),(70,29.6,22.6,2),(84,27,22,4),(96,26,23,6),
 (108,27,24,7),(118,29,24,8),(126,31,24,8),(135,32,23,9),(141,31,22,10),
 (146,30,20,11),(150,24,17,12),(153,16,14,13),(154,10,10,14)],
 gap=lambda i,j:6<=i<10 and (4<=j<12 or 20<=j<28))
for s in (-1,1):
 mid=16+s*8
 # Start at the highest point on the shoulder. Positive X points to viewer left.
 border=[rows[10][mid+j] for j in range(4)]
 border+=[rows[i][mid+4] for i in range(10,6,-1)]
 border+=[rows[6][mid+j] for j in range(4,-4,-1)]
 border+=[rows[i][mid-4] for i in range(6,10)]
 border+=[rows[10][mid+j] for j in range(-4,0)]
 # In design coordinates +X cross up is forward. The border first moves back.
 border=[border[0]]+border[:0:-1]
 if tpose:
  arm=[(32,139,9,11,12),(43,139,9,10,10),(60,139,9,9,9),(67,139,9,8,8),(82,139,9,6,6),(90,139,9,5,5)]
 elif s>0:
  arm=[(32,137,10,11.9,12),(36,131,12,11,11),(39,121,18,9,10),(39,117,25,9,9),(38,118,32,9,9),(34,123,43,8,8),(29,129,54,6,6),(26,132,60,5,5)]
 else:
  arm=[(32,136,10,12,12),(36,129,10,11,11),(38,114,11,9,9),(38,105,13,9,9),(35,91,18,8,8),(32,81,23,6,6),(31,78,24,5,5)]
 sweep(1,[(s*x,y,z,r,h) for x,y,z,r,h in arm],24,border)
 x,y,z,_,_=arm[-1]
 base=Vector((s*x,y,z))
 reach=Vector((s,0,0) if tpose else (-.38,.25,.82) if s>0 else (.19,-.94,.26)).normalized()
 across=Vector((0,0,1) if tpose else (1,0,.45) if s>0 else (0,.27,1)).normalized()
 normal=reach.cross(across).normalized()
 def local(a,b=0,c=0):return tuple(base+a*reach+b*across+c*normal)
 sweep(3,[(*local(a),b,c) for a,b,c in [(-5,6.9,6.9),(-4,7,7),(2,6.2,6.2),(3,6,6)]],14,ref=across)
 sweep(7,[(*local(a),b,c) for a,b,c in [(1,4,3),(5,5.6,3),(9,5.4,2.3),(11,4,1.9)]],14,ref=across)
 for j,length in enumerate([6,8,8.7,7.5]):
  offset=(j-1.5)*2.42
  sweep(7,[(*local(9+length*f,offset*(1+.2*f),0 if tpose else -f*f*2),r,r) for f,r in [(0,1.3),(.55,1.12),(.91,.98),(1,.54)]],8,ref=across)
 sweep(7,[(*local(a,b,c),r,r) for a,b,c,r in [(3,3,.5,2),(6,5,.8,1.9),(8,7,1,1.55),(11,7.4,1,.75)]],9,ref=across)
 lead=0 if tpose else s*5
 loft(2,[(13,8.3,8.8,lead,s*13),(19,9,9,lead,s*13),(21,9.6,9.4,lead,s*13),(22,8,8,lead,s*13),(25,9,10,lead,s*13),(34,9,9,lead+2,s*12),(38,8.6,8.6,lead+2,s*12),(39,10,10,lead+3,s*12),(46,9.5,10,lead+5,s*12),(54,10,10,lead+4,s*12),(81,12,14,4,s*12)],20)
 loft(7,[(0,8,15,lead+6,s*14),(2,9,16,lead+6,s*14),(3,8,15,lead+6,s*14),(5,9,16,lead+6,s*14),(8,8.6,14,lead+5,s*14),(11,7.6,10,lead+1,s*13),(16,9,10,lead,s*13),(19,10,10,lead,s*13)],20)
 loft(3,[(14,9,10.4,lead,s*13),(17,9.8,10.9,lead,s*13)],20)
 stud(8,s*13,15,lead+10,2.25)
loft(3,[(140,17,16,15),(149,18,16,16),(154,16,15,16)])
if not block:
 loft(7,[(91,26.8,23.7,5.8),(93,27,24.3,6),(99,27.2,24.4,6),(100,26.5,23,6)])
 for s in [-1,1]:
  # Double-stitched yoke with a centre-back inverted pleat
  cord(1,[(s*1,100,-17.8),(s*1,116,-16.4),(s*1,127,-16.3),(s*1,133,-14.9)],1.12)
  for k,w,h in [(7,.92,0),(8,.33,1.2)]:
   cord(k,[(s*x,y+h,z+h*.21) for x,y,z in [(0,132,-14.9),(9,134,-13.6),(16,137,-10.7),(22,140,-6.8),(26,141,-3.3)]],w)
  cord(8,[(s*13,146,29),(s*17,139,29),(s*12,128,31),(s*7,118,32.1),(s*6,100,30.2)],.74)
  cord(3,[(s*13,147,28),(s*20,139,26),(s*14,129,29.8),(s*7,118,31)],2.21)
  for i in range(5):stud(8,s*5,106+6*i,31-abs(i-2)*.42,1.77)
  for i in range(3):
   cord(8,[(s*14,143-i*2,27),(s*20,140-i*2,26),(s*27,138-i*2,22),(s*31,136-i*2,20)],.41)
  cord(8,[(s*5,128,31.8),(s*12,122,31.7),(s*22,123,26),(s*26,130,23)],.41)
 stud(3,0,136,32.2,4.26)
 stud(8,0,135,35,3.1)
 stud(9,0,135,37.2,1.77)
 stud(8,0,95,30.2,4.4)
 stud(7,0,95,32.3,2.6)

emit('Coat')
loft(4,[(140,4,5,25),(142,7.5,8,25),(147,11.8,11.6,24),(152,13,12.7,23),(156,14.2,13.8,22),(160,14,13,22),(164,14.3,13.5,22),(169,14,13,21),(173,9,9,21),(174,3,3,21)],48)
loft(0,[(165,15,14,21),(168,16,15,21),(173,20,17,22),(176,20.6,18,23),(178,19,17,23),(179,13,12,23)])
loft(7,[(164.6,12,7,34),(165,15,8,34),(166,14,9,34),(166.4,10,7,34)])
loft(5,[(154,1,2,38),(155,2.5,3,38),(157,2.7,3,37),(161,2,2.7,34),(164,1,2,33)])
for s in [-1,1]:
 sweep(6,[(s*x,y,z,r,h) for x,y,z,r,h in [(0,153,37,1,1),(4,152.7,38,2.74,2),(9,151,36,2.43,2.5),(14,151,33,1.92,2.3),(17,153,31,1.18,1),(18.6,156,30,.18,.15)]])
if not block:
 for j in range(-6,7):
  a=j*.185
  sweep(10,[(15*sin(a),166,21-13*cos(a),2.2,2.7),(15.4*sin(a),159,21-14*cos(a),2.8,2.54),(16*sin(a),153,21-14*cos(a),1.9,2.5),(17*sin(a),146+3*sin(j*2),21-17*cos(a),.16,.11)],ref=(1,0,0))
  b=a+.09*sin(2*j+1)+.041
  sweep(6 if j%4 else 10,[(15*sin(a),166,21-14.7*cos(a),1.2,1.1),(16.1*sin(a),160+1.9*sin(2*j),21-16.7*cos(a),1.31,1.2),(17*sin(b),153,21-16.1*cos(b),1.43,1.12),(19*sin(b),147+3*cos(3*j),21-18*cos(b),.09,.09)],ref=(1,0,0))
 loft(3,[(165,15.3,14.2,21),(167,16.7,15.6,21.4),(170,18.21,16.44,21.64)])
 loft(8,[(169,18,16.34,21.5),(169.71,18.29,16.65,21.7)])
 loft(8,[(176,20.79,18.21,23),(176.51,20.48,18,23)])
 for s in [-1,1]:
  stud(5,s*14,157,20,3.7)
  sweep(6,[(s*2,162,35.1,1,.6),(s*6,163.3,34.7,1.47,.93),(s*10,163.7,32,1.11,.9),(s*14,164,31,.11,.11)])
  for j in range(3):
   m=j*1.16
   sweep(6,[(s*x,y-m,z-j*.7,r,h) for x,y,z,r,h in [(1+m,154,38,.33,1),(6+m,153,39.2,.93,.63),(11+m,151,36.4,.85,.53),(15+m,152,33,.61,.55),(17+m,154+j*.73,30,.092,.11)]])
   sweep(6,[(s*(10.1+j*1.9),166,28-j,1.22,1.4),(s*(12.8+1.45*j),162,29-2*j,1.61,1.08),(s*(12.5+1.9*j),157-j,29-j,.94,.94),(s*(11.5+3.35*j),155-j*2.1,29,.06,.13)],ref=(1,0,0))
   sweep(6,[(s*3,162+j*.5,35.8,.68,.49),(s*7,163+j*.58,34.9,.9,.55),(s*10.5,163+j*.47,32.94,.69,.45),(s*(12+j),162.8+j*.7,31,.07,.06)])
  for j in range(6):
   z=24-3*j
   sweep(6,[(s*12,166,z,1.7,2),(s*(14.7-j*.69),161,z,2.4,2.3),(s*(14-j*.7),154,z-2,2,2),(s*(16.4+1.75*sin(j*3.5)),145+j*.54+2*cos(j*2.4),z-4,.11,.16)])
  for i in range(3):cord(8,[(s*3,171-i*1.1,39),(s*(8-i),173-i*1.31,38),(s*(13-i),174-i*1.4,36)],.51)
 stud(8,0,172,39,3.6)
 stud(7,0,172,41.1,2.17)
 stud(9,0,172,42.2,1.37)
 for radius,z,k,w in [(4.9,36,7,1),(4.66,37,8,.78),(3.98,37,9,.22)]:
  cord(k,[(-6.6+radius*cos(j*pi/16),159.7+radius*sin(j*pi/16),z) for j in range(33)],w)
 cord(8,[(-11,160,36),(-15,160,30),(-16,158,25)],.49)
 cord(8,[(-11,157,36),(-15,152,36),(-15,144,33),(-12,136,30),(-6,127,32)],.24)

emit('Wiktor',(0,.185,1.487))
dest='/tmp/clerk.glb' if block or tpose else str(here.parents[2]/'src/prototypes/last-service/clerk.glb')
bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB')
bpy.context.preferences.filepaths.save_version=0
if not block and not tpose:bpy.ops.wm.save_as_mainfile(filepath=str(here/'Wiktor.blend'))
