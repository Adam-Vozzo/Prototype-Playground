"""Zofia, in centimetres. Blender 4.3. Individual named surfaces are pose channels."""
from math import sin,cos,pi
from mathutils import Vector
import bpy
from pathlib import Path
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
cloth=bpy.data.materials.new('Midnight radio')
cloth.use_nodes=True
cloth.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
cloth.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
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
 (40,144,134,5,5),(41.8,143,135,4.4,4.5),(43,144,134.6,4.7,5),(45,143.3,135,4.3,4.2),(46.6,141.5,136.76,2.65,2.65)]
 rows=[]
 for x,top,low,front,back in spline([(-x,*p) for x,*p in P[:0:-1]]+P,3):
  ring=[]
  for i in range(33):
   a=2*pi*i/32
   fold=1+.037*sin(7*a+x*.4)
   y=(low+top+(top-low)*cos(a)*fold)/2
   z=(front if sin(a)<0 else back)*sin(a)*fold
   # Pinch the shoulder seam, taper the sleeve and shape the front darts.
   sleeve=min(1,max(0,(abs(x)-11)/9))
   lift=1.95*(1-sleeve)+sleeve*(1.2+.11*(y-139))
   if z<0:
    z*=.84+.19*max(0,1-abs(y-131)/8)*max(0,1-abs(abs(x)-6)/8)
   ring.append((x*.924,y-lift,z*(1-.15*sleeve)))
  rows.append(ring)
 grid('Yoke',2,rows)
shoulder()
form('Gown',3,[(90,17,10,1),(95,18,12,1),(100,15.9,10.6,1),(109,10.85,8.3),(115,11.64,8.8),(122,13.9,10.4),(129,15.4,12.7,-.74),(131,15,12.6,-.69),(136,11,9)])
form('Neck',7,[(140,5.5,5.4),(146,4.69,4.73),(150,4.38,4.4),(156,4.5,5.1)])
form('Neck',12,[(143.3,5.75,5.79),(146,5.21,5.12),(148,4.83,4.99)])
form('Neck',10,[(145,5.57,5.74),(145.53,5.56,5.72)])
form('Belt',12,[(104,13.57,10.4),(108,11.62,9.1),(111,11.46,9.28)])
for y,w,d in [(104,13.86,10.55),(110,11.69,9.44)]:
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
# Contrast bib, shaped velvet revers and long curved princess seams.
def inset(k,path,lift):
 rows=[]
 for y,x0,x1 in spline(path):
  row=[]
  for j in range(17):
   x=x0+(x1-x0)*j/16
   row.append((x,y,attached(x,y,lift)))
  rows.append(row)
 grid('Braid',k,rows)
inset(13,[(144,-6,6),(137,-5.6,5.6),(128,-4.32,4.32),(112,-2.55,2.55)],.68)
for side in [-1,1]:
 inset(12,[(143,side*6,side*9.5),(138,side*4.67,side*10.1),(136,side*4.23,side*8),(134,side*4.04,side*9.3),(126,side*3.5,side*6.8),(114,side*2.54,side*2.92)],.94)
 for pts in [[(5.8,143),(4.3,136),(3.46,126),(2.6,114)],[(9.9,131),(9.33,125),(7.8,120),(7,112)]]:
  stroke('Braid',10,[(x,y,attached(x,y,1.03),.18) for x,y in spline([(x*side,y) for x,y in pts])])
for y in [136,131,126,121,116]:drop('Braid',10,0,y,attached(0,y,1.07),.7)
for x,y,z,r in [(0,142,attached(0,142,1.2),2.01),(0,107,-9.3,2.06)]:
 n='Braid' if y>120 else 'Belt'
 drop(n,10,x,y,z,r)
 drop(n,11,x,y,z-r*.71,r*.71)
# Fine chain swags threaded through the lapel of the unbadged side.
for row in range(3):
 chain=[]
 for i in range(15):
  t=i/14
  x=1.2+8.26*t
  y=139+1.5*t-3.02*sin(t*pi)-row*1.33
  chain.append((x,y,attached(x,y,1.34),.155))
 stroke('Braid',10,chain,steps=1)
 drop('Braid',10,*chain[-1][:3],.44)
jacket('Braid',14,-7.2,135,-7.2,130,7,1.52)
# Double-faced cutaway velvet train. A single serpentine edge joins both sides.
rows=[]
P=[(106,12.1,9.08,.06),(96,20.1,14.9,.11),(85,23,17.5,.23),(70,25,19,.48),(53,26,22,.85),(43,27,22,.97),(30,29,26,1.11),(15,34,32,1.19)]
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
# Paired watch chains follow the pleats, with a suspended signal drop.
for side in [-1,1]:
 for j in range(2):
  pts=[]
  for i in range(21):
   t=i/20
   x=side*(2+12*t)
   y=106-2*t-(6+3*j)*sin(pi*t)
   pts.append((x,y,-11.03-3*sin(t*pi)+6*t**3,.21))
  stroke('Belt',10,pts,steps=1)
  if j:
   x,y,z,_=pts[10]
   drop('Belt',10,x,y-.61,z,.87)
   drop('Belt',11,x,y-.61,z-.43,.52)
for x in range(-6,9,2):
 drop('Belt',10,x,105.5,-11.0+x*x*.027,.52)
for s in [-1,1]:
 key='A' if s==1 else 'B'
 # Pattern measurements before fitting to the shorter arms. A belled cuff covers the glove root.
 def along(name,k,P,n=14):
  stroke(name+key,k,[(s*(41.58+(x-45)*.955),137.8+y,z,r*.836) for x,r,y,z in P],1,n)
 drop('Sleeve'+key,2,s*41.58,137.8,0,4.03)
 along('Sleeve',2,[(42.3,2.75,0,0),(43.36,4.22,0,0),(45,4.71,0,0),(46.51,4.42,0,0),(49,5.19,0,0),(57,4.28,0,0),(67,3.2,0,0),(71,3.5,0,0)])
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
 # Fit each glove to the new wrist.
 hv=parts[hand][0]
 for i,(vx,vy,vz) in enumerate(hv):
  hv[i]=(s*.6641+(vx-s*.71)*.918,vy*.92,1.378+(vz-1.39)*.92)
 x=s*9
 def limb(name,k,p):form(name+key,k,[(y,w,d,z,x) for y,w,d,z in p],20)
 limb('Leg',12,[(48,2,3,0),(52,5.1,5.61,-.4),(63,6.17,7.1,0),(78,8.6,9.91,1),(90,8.89,11.6,1.2),(95,7.47,9,1)])
 limb('Foot',12,[(0,0,0,-6),(0,4.9,11.3,-6),(2,5.1,11.8,-6),(5,4.93,11,-5.6),(10,4.27,6,-1.28),(12,4.14,4.91,0),(13,3.4,4,0)])
 limb('Boot',13,[(6,3.54,4.11,0),(11,3.79,4.38,0),(15,3.57,4,0),(24,4.3,4.8,1),(37,6.27,7.25,1),(46,5.1,5.64,.4),(53,4.7,5,0)])
 for i in (13,17):limb('Boot',10,[(i,4.12,4.88,0),(i+.6,4.2,4.91,0)])
 limb('Boot',10,[(41,6.09,7.27,1),(42.51,6.13,7.27,1)])
# Porcelain face.
form('Face',-1,[(150.7,.58,1.24,-7.32),(151.7,3.98,5.22,-5.3),(154.4,7.31,8.46,-3.4),(159,9.84,10.44,-1.92),(164,10.63,12.47),(169,11.31,12),(174,10.35,10.8),(178,6.8,7),(179.7,.3,.4)],56,lambda x,y,z,a:(x,y,z-1.61*max(0,1-abs(x)/1.88)*max(0,1-abs(y-159.8)/3)*max(0,cos(a))))
# A close, dark undercut. Each overlay lock has its own ridge, tapered tip
# and longitudinal UVs. The face framing pieces use a different parting.
form('Waves',13,[(157,8,4,8),(165,12.6,7.3,6),(171,12.8,10.2,2),(176,10,10),(179.9,4.2,4.7),(180.6,0,0)],36)
def blade(path,normal=(0,0,-1),shade=False):
 pts=spline(path,4); rows=[]
 for i,p in enumerate(pts):
  t=(Vector(pts[min(i+1,len(pts)-1)][:3])-Vector(pts[max(i-1,0)][:3])).normalized()
  side=t.cross(Vector(normal)).normalized()
  out=side.cross(t)
  w=max(.02,p[3])
  row=[]
  for a,h in [(-1,0),(-.68,.23),(-.24,.41),(.16,.45),(.72,.18),(1,0),(.4,-.28),(-.5,-.29),(-1,0)]:
   row.append(Vector(p[:3])+w*(a*side+h*out))
  rows.append(row)
 grid('Waves',6,rows,lambda j,i:((.5 if shade else 0)+.49*min(j/5,1),i/(len(rows)-1)))
# From the crown to the nape. Vary the angle, length and taper of each section.
for j in range(17):
 a=pi*(j-8)/16
 X=sin(a);Z=cos(a)
 def polar(r,y,w,drift=0):return (r*X+drift*Z,y,r*Z-drift*X,w)
 blade([(2,179.6,1,.4),polar(7,179.1,3),polar(12,174,3.65,-.8),
        polar(13.6,165,3.35,-.6),polar(13.1,157,2.7,1),
        polar(14.7+1.5*sin(j*5),149+3*sin(2*j),.05,2.5+2*cos(j))],(X,.38,Z),j%3==1)
for j in range(12):
 a=pi*(j-5.5)/11;X=sin(a);Z=cos(a)
 blade([(2,180,1,.18),polar(7,180,2.8),polar(12,176,3.4,1),polar(14.4,167,3.1,1.5),
        polar(14.3,160+sin(j),2.1,.4),polar(16.5+sin(j*4),154+4*sin(j*3.7),.04,-2)],(X,.41,Z))
# Side part over a dark root, split bangs on the receiver side.
form('Waves',13,[(175,9,9),(179.8,6,6),(180.94,3,3),(181.03,.03,.03)])
blade([(-4,180.4,3,1),(-2,180.8,-4,3.8),(3,177,-10,5),(8,172,-12,4),(11,164,-10,2.25),(9,159,-11,.03)])
blade([(-3,180.2,2,1),(-3,180,-6,3.6),(-1,176,-12,4.7),(2,171,-14.2,3.88),(6,167,-14,2.32),(9,166,-12,.03)])
blade([(-4,180.5,1,1),(-5,178,-7,2.78),(-4,174,-12.5,3.34),(-2,170,-14.4,2.46),(-.5,164,-14,.03)])
blade([(-4,180,2,.66),(-8,177,-6,3),(-10,173,-10.6,3.3),(-11,167,-11,2.7),(-10,162,-10,.02)])
blade([(-4,179,-5,.3),(-7,175,-11,1.33),(-9,171,-13,1.36),(-11,170,-12,.03)])
blade([(-4,179,-6,.4),(-3,175,-12,1.42),(1,171,-15.8,1.21),(4,165,-14,.04)])
blade([(-3,180,1,.34),(0,181,-4,1.83),(7,177,-10,2.7),(12,173,-10,1.8),(15,171,-9,.04)])
for s in [-1,1]:
 blade([(1,180,2,.31),(7*s,178,-6,3.8),(12*s,171,-7,3.3),(11.5*s,163,-8,2.22),(9.21*s,154+s,-9.1,.03)],(s*.53,.25,-1),True)
 blade([(1,180,.2,.32),(7*s,178.7,-6,2.9),(12.1*s,172,-8,2.77),
        (12.2*s,163,-8.6,1.8),(11.6*s,157,-8.3,1.53),(12.6*s,150+3*s,-9,.04)],(s*.64,.28,-1))
 blade([(3*s,179,-2,.32),(11*s,175,-5,2.66),(14*s,167,-4,2.72),(15.7*s,158,-4,1.64),(18.44*s,155+s,-6,.05)],(s*.62,.32,-1),s>0)
 blade([(4*s,179,1,.42),(10*s,176,1,3.58),(14*s,169,1,3.18),(15*s,162,2,1.55),(19*s,159+2*s,3,.04)],(s,.16,-.3))
# A few raised flyaways at the part and two brass slides at the temple.
for j in range(3):
 blade([(2,179,1,.5),(0,181.25+j*.36,-1,1.23),(-6-j,179+j*.5,-5,1.06),(-10-j*2,175+j,-5,.04)])
for j in (0,1):
 stroke('Waves',10,[(-9.74,172+j*1.4,-13.14,.23),(-12,170.5+j*1.4,-12.38,.28),(-14.7,169+j*1.4,-8.81,.17)])
blade([(-6,177,-6,.26),(-4,181,-2,1.66),(2,181.8,2,2.48),(7,178.72,7,1.73),(11,172,9,.04)],(0,1,0))
blade([(-6,178,-6,.41),(-2,181.5,-3,1.34),(4,181.5,-1,1.44),(9,178,4,.04)],(0,1,0))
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
