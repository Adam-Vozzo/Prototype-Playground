"""Zofia, in centimetres. Blender 4.3. Individual named surfaces are pose channels."""
from math import sin,cos,pi
from mathutils import Vector
import bpy
from pathlib import Path
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
cloth=bpy.data.materials.new('Midnight radio')
cloth.use_nodes=True
if (base/'atlas.png').exists():
 ink=cloth.node_tree.nodes.new('ShaderNodeTexImage')
 ink.image=bpy.data.images.load(str(base/'atlas.png'));ink.image.pack()
 cloth.node_tree.links.new(ink.outputs[0],cloth.node_tree.nodes.get('Principled BSDF').inputs[0])
parts={}
def grid(name,k,rows,u=None):
 v,f,tex=parts.setdefault(name,([],[],[]))
 n=len(rows[0])
 start=len(v)
 for i,row in enumerate(rows):
  for j,(x,y,z) in enumerate(row):
   v.append((x*.01,-z*.01,y*.01))
   if i and j:
    h=len(v)-1
    f.append((h-n-1,h-n,h,h-1))
    for J,I in ((j-1,i-1),(j,i-1),(j,i),(j-1,i)):
     a,b=(J/(n-1),I/(len(rows)-1)) if not u else u(J,I)
     if k<0:tex.append((a*.494+.003,1-b*.494-.003))
     else:tex.append(((k%4+.024+.952*a)/4,1-(k//4+.024+.952*b)/4))
def spline(path,sub=3):
 out=[]
 for i in range(len(path)-1):
  for j in range(sub):
   t=j/sub
   out.append(tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))) for a,b,c,d in zip(*[path[max(0,min(i+o,len(path)-1))] for o in [-1,0,1,2]])))
 return out+[path[-1]]
def form(name,k,path,count=32,warp=None):
 rows=[]
 path=spline([(*p,*([0]*(5-len(p)))) for p in path],2)
 for y,w,d,z,x in path:
  ring=[]
  for j in range(count+1):
   a=pi*(j*2/count-1)
   xyz=(x+w*sin(a),y,z-d*cos(a))
   ring.append(xyz if not warp else warp(*xyz,a))
  rows.append(ring)
 grid(name,k,rows,(lambda j,i:(1-j/count,(180-path[i][0])/30)) if k==-1 else None)
def stroke(name,k,path,ratio=1,n=9,ref=(0,0,1),steps=3):
 pts=spline(path,steps);rows=[]
 for i,pt in enumerate(pts):
  v=Vector(pt[:3]);t=(Vector(pts[min(i+1,len(pts)-1)][:3])-Vector(pts[max(0,i-1)][:3])).normalized()
  normal=t.cross(Vector(ref)).normalized()
  if not normal.length:normal=t.cross(Vector((0,1,0))).normalized()
  b=t.cross(normal)
  rows.append([v+max(.01,pt[3])*(normal*cos(2*pi*j/n)+b*ratio*sin(2*pi*j/n)) for j in range(n+1)])
 grid(name,k,rows)
def drop(name,k,x,y,z,r):
 form(name,k,[(y+r*sin(a),r*cos(a),r*cos(a),z,x) for a in [-pi/2,-.72,0,.72,pi/2]],10)
# The sleeves and shoulder yoke are one continuous surface across the chest.
# Each cross-section stores lateral station, upper and lower lines and two depths.
def shoulder():
 P=[(0,148,119,14.4,10),(6,147,119,14.3,10),(10,146,120,13,10),
 (14,145,124,9,8),(17,144.7,130,7.7,8),(20,144.6,133,6.0,6.3),
 (26,144,133.8,5.8,6),(34,143.6,134.6,5,5.6),(38,143,135,4.47,5),
 (40,144,134,5,5),(41.8,143,135,4.4,4.5),(43,144,134.6,4.7,5),(45,143.3,135,4.3,4.2)]
 rows=[]
 for x,top,low,front,back in spline([(-x,*p) for x,*p in P[:0:-1]]+P,3):
  ring=[]
  for i in range(33):
   a=2*pi*i/32
   fold=1+.037*sin(7*a+x*.4)
   y=(low+top+(top-low)*cos(a)*fold)/2
   z=(front if sin(a)<0 else back)*sin(a)*fold
   ring.append((x,y,z))
  rows.append(ring)
 grid('Yoke',2,rows)
shoulder()
form('Gown',3,[(90,13,8,0),(94,16,10,1),(100,16,11,1),(110,11.6,8.8),(115,12.5,9.7),(124,15.4,12.1),(128,15,11.6),(134,12,9)])
form('Neck',7,[(139,8,7),(146,5.7,5.3),(150,4.91,5),(155,5,5.7)])
form('Neck',12,[(145,8,7),(148,6,6),(151,5.45,5.54)])
form('Neck',10,[(149,5.89,5.91),(150,5.86,5.89)])
form('Belt',12,[(104,14.51,10.55),(108,12.63,9.67),(111,12.22,9.76)])
for y,w,d in [(104,14.7,11.25),(110,12.6,9.98)]:
 form('Belt',10,[(y,w,d),(y+.89,w,d)])
from mathutils.bvhtree import BVHTree
shell=[BVHTree.FromPolygons(*parts[n][:2]) for n in ('Yoke','Gown')]
def attached(x,y,offset):
 hits=[b.ray_cast(Vector((x*.01,1,y*.01)),Vector((0,-1,0)))[0] for b in shell]
 return -100*max(hit.y for hit in hits if hit is not None)-offset
# Lapels, leather switchman's harness and the brass frequency plate.
def jacket(name,k,x1,y1,x2,y2,width,offset=.38):
 rows=[]
 for i in range(23):
  t=i/22;x=x1+(x2-x1)*t;y=y1+(y2-y1)*t
  rows.append([(x+w,y,attached(x+w,y,offset)) for w in [width*(j/8-.5) for j in range(9)]])
 grid(name,k,rows)
for side in [-1,1]:
 jacket('Braid',12,side*8.8,144,side*3.2,112,3.65)
 stroke('Braid',10,[(x,y,attached(x,y,.62),.29) for x,y in [(side*(10.3-i*.45),143-i*2.57) for i in range(13)]])
 for y in (131,134,137):drop('Braid',10,side*6.8,y,attached(side*6.8,y,.78),.83)
for y in [143,139,135,131,127,123,119,115]:drop('Braid',10,0,y,attached(0,y,.33),.76)
for x,y,z,r in [(0,146,-8,2.41),(3.1,107,-10.8,2.78)]:
 n='Braid' if y>120 else 'Belt'
 drop(n,10,x,y,z,r)
 drop(n,11,x,y,z-r*.71,r*.71)
jacket('Braid',14,-7.1,134,-7.1,127,9.4,.95)
jacket('Braid',15,11.14,143,-5,111,3.4,1.58)
# Double-faced cutaway velvet train. A single serpentine edge joins both sides.
rows=[]
P=[(107,12.1,9.08,.16),(96,19.6,16.4,.26),(85,22,19.8,.48),(70,24,21,.69),(53,26,22,.85),(43,27,22,.97),(30,29,26,1.11),(15,34,32,1.19)]
for i,(y,w,d,slit) in enumerate(spline(P,3)):
 t=i/21
 row=[]
 for j in range(65):
  a=slit+(2*pi-2*slit)*j/64
  wave=1+.063*sin(a*11+t*2.1)*t+.035*sin(a*5)
  row.append((w*wave*sin(a)-8*t**4,y+t**2*(12+14*cos(a)+8*sin(a)),14*t*t-d*wave*cos(a)))
 rows.append(row)
grid('Train',8,rows)
for j in [0,64]:stroke('Train',10,[(*row[j],.52) for row in rows],steps=1)
for x in range(-6,9,2):
 drop('Belt',10,x,105.5,-11.0+x*x*.027,.52)
for s in [-1,1]:
 key='A' if s==1 else 'B'
 # T-pose: elbow x45, wrist x71. A belled cuff covers the glove root.
 def along(name,k,P,n=14):
  stroke(name+key,k,[(s*x,139+y,z,r) for x,r,y,z in P],1,n)
 drop('Sleeve'+key,2,s*45,139,0,4.67)
 along('Sleeve',2,[(43,3.7,0,0),(45,4.6,0,0),(49,5.4,0,0),(59,4.6,0,0),(67,3.2,0,0),(71,3.5,0,0)])
 along('Sleeve',12,[(62,4.62,0,0),(64,4.9,0,0),(70,3.55,0,0),(72,3.25,0,0)])
 for x,r in [(63,5.12),(70,3.82)]:along('Sleeve',10,[(x,r,0,0),(x+.77,r,0,0)])
 # One continuous wrist, palm and thumb mound. The four digits fan from inside the knuckle line.
 hand='Hand'+key
 stroke(hand,12,[(s*x,139,z,r*.52) for x,z,r in [(69,0,2.46),(73,-.35,3.43),(76,-.52,4.42),(79,-.1,4.11),(80,.1,3.85),(81,.1,1)]],1.98,18)
 for j,length in enumerate([7.45,8.22,7.47,5.94]):
  z=(j-1.5)*1.91
  stroke(hand,12,[(s*78.24,139,z,1.27),(s*81,138.89,z,1.04),(s*(79+length*.62),138.47,z*1.07,.91),(s*(79+length),137.74-j*.25,z*1.18,.62),(s*(79.41+length),137.54-j*.25,z*1.18,.12)])
 stroke(hand,12,[(s*73,139,-2,1.55),(s*75,138.51,-3.6,1.71),(s*77,137.8,-4.88,1.37),(s*80.8,136.67,-5.5,.86),(s*81.31,136.6,-5.5,.11)])
 drop(hand,10,s*76,141.18,0,1.12)
 x=s*9
 def limb(name,k,p):form(name+key,k,[(y,w,d,z,x) for y,w,d,z in p],20)
 limb('Leg',12,[(48,2,3,0),(52,5.1,5.61,-.4),(63,6.17,7.1,0),(78,8.6,9.91,1),(90,8.89,11.6,1.2),(95,7.47,9,1)])
 limb('Foot',12,[(0,0,0,-6),(0,4.9,11.3,-6),(2,5.1,11.8,-6),(5,4.93,11,-5.6),(10,4.27,6,-1.28),(12,4.14,4.91,0),(13,3.4,4,0)])
 limb('Boot',13,[(6,3.54,4.11,0),(11,3.79,4.38,0),(15,3.57,4,0),(24,4.3,4.8,1),(37,6.27,7.25,1),(46,5.1,5.64,.4),(53,4.7,5,0)])
 for i in (13,17):limb('Boot',10,[(i,4.12,4.88,0),(i+.6,4.2,4.91,0)])
 limb('Boot',10,[(41,6.09,7.27,1),(42.51,6.13,7.27,1)])
# Porcelain face.
form('Face',-1,[(151,.1,.2,-8),(152,3.14,5.2,-5.2),(155,7.24,8.3,-3.3),(159,10.08,10.44,-1.87),(164,11.63,12.47),(169,12,12),(174,10.35,10.8),(178,6.8,7),(179.7,.3,.4)],56,lambda x,y,z,a:(x,y,z-1.61*max(0,1-abs(x)/1.88)*max(0,1-abs(y-159.8)/3)*max(0,cos(a))))
# Offset crest and a bank of waves breaking down the far shoulder.
form('Waves',6,[(153,9,5,8),(162,14,9,7),(171,15,12,4),(177,12,11,2),(181,6,7,1),(182,0,0,1)],36)
for j in range(11):
 t=j/10
 x=-15+27*t
 stroke('Waves',6,[(6,178,2,3),(x*.72,176+sin(j*.7),9,5.02),(x,166+sin(j*1.47)*2,13-abs(x)*.36,4.85),
 (x-3,151,14-abs(x)*.28,5.14),(x-1,138+5*sin(j),16,4),(x-8,128+10*cos(j*2),16,3.1),(x-5,119+10*cos(j*2),17,.16)],.8,11)
for j in range(5):
 z=-12.7+j*2.12
 stroke('Waves',6,[(7,175,-2,2.7),(3,179.4+j*.17,z*.73,4.23),(-6,175+j*1.39,z,4.91),(-14,166+j*1.46,z*.89,4.28),
 (-13-j*1.5,154+j*1.8,z*.81,3.86),(-15-j*.75,145+j*2+sin(2*j)*4,z*.7,2.86),(-14-j,138+j*1.57+sin(2*j)*5,z*.64,.12)],.71,14)
for j in range(4):
 stroke('Waves',6,[(3,178,-4,4),(10+j*.77,174,-7+j*3,3.62),(14+j*.81,167,-4+j*3,3.12),
 (13+j*.82,157,-2+j*3,2.67),(17+j*.72,152,3+j*2,.14)],.77,10)
stroke('Waves',6,[(6,178,-5,3),(5,174,-11,4.26),(-1,170,-12.84,3.2),(-7,166,-11,.12)],.68,14)
for j in range(3):
 stroke('Waves',6,[(-3,177,1,2),(-12-j,170,3,4),(-14-j,159,2,3.68),(-10-j,149,4,2.97),(-11-j,140+3*j,4,.19)],.91,10)
for i in range(4):
 stroke('Waves',6,[(8+i,174,-7,2.2),(3+i,171,-12,2.5),(1-i,167+i*.7,-13.7,1.7),(-3-i,164.6+i*1.65,-13.8,.06)],.54,10)
for i in range(3):
 stroke('Waves',6,[(-6,174,-11.5,2.83),(-10-i,169,-11.6,2.53),(-9-i,161,-10,1.5),(-6.5-i,155-i*1.5,-9.7,.08)],.47,12)
# Dielectric headset, projecting from the ear with visible concentric pads.
for k,x1,x2,r in [(12,9,15.12,5.29),(10,14.49,16.21,4.37),(12,15.94,16.53,3.3),(11,16,16.92,2.25)]:
 stroke('Radio',k,[(x,163,-5,rad) for x,rad in [(x1,r*.91),((x1+x2)/2,r),(x2,r*.94),(x2+.05,.03)]],1,24)
stroke('Radio',12,[(13,161,-5,.39),(15,157,-10,.4),(12.2,156,-14,.4),(6,156,-14,.42)])
drop('Radio',10,6.6,156,-14,1.24)

for i in range(3):
 stroke('Radio',10,[(12.77,165,-6,.59),(15+i*.65,172,-7,.44),(16+i*2.14,182-i*2,-5,.24)])
 drop('Radio',11,16+i*2.14,182-i*2,-5,.81)
for name,(verts,faces,tex) in parts.items():
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 uv=m.uv_layers.new(name='Silk')
 for loop,t in zip(uv.data,tex):loop.uv=t
 m.materials.append(cloth)
 for poly in m.polygons:poly.use_smooth=True
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Zofia.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parents[2]/'src/prototypes/last-service/zofia.glb'),export_format='GLB',export_animations=False)
