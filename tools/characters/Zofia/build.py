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
 (40,143.38,134.67,4.67,4.92),(41.8,143.32,134.73,4.52,4.6),(43,143.31,134.75,4.49,4.57),(45,143.06,135,4.21,4.2),(46.6,141.5,136.76,2.65,2.65)]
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
form('Gown',3,[(90,16.6,10,1),(95,17,11.3,1),(100,15.4,10.5,.48),(109,10.85,8.3),(115,11.64,8.8),(122,13.9,10.4),(129,15.4,12.7,-.74),(131,15,12.6,-.69),(136,11,9)])
form('Neck',7,[(141,6.51,6.17),(145,5.32,5.61),(150,4.21,4.35),(154,4.59,5.18,-.31),(157,5.25,5.4,-.9)])
form('Neck',12,[(142.7,7.85,7.42),(145,6.58,6.24),(149.5,5.38,5.56),(149.7,4.27,4.5)])
form('Neck',10,[(148.16,5.74,5.82),(148.83,5.66,5.77)])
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
 inset(12,[(143,side*6,side*9.28),(138,side*4.67,side*9.37),(136,side*4.23,side*9.1),(134,side*4.04,side*8.58),(126,side*3.5,side*6.8),(114,side*2.54,side*2.92)],.94)
 for pts in [[(5.8,143),(4.3,136),(3.46,126),(2.6,114)],[(9.29,142.8),(9.38,138),(8.59,134),(6.8,126),(2.92,114)]]:
  stroke('Braid',10,[(x,y,attached(x,y,1.03),.18) for x,y in spline([(x*side,y) for x,y in pts])])
# Two slim darts on the back follow the cloth, not the shoulder joints.
def back(x,y):
 hits=[b.ray_cast(Vector((x*.01,-1,y*.01)),Vector((0,1,0)))[0] for b in shell]
 return -100*min(hit.y for hit in hits if hit is not None)+.32
for s in [-1,1]:
 for row in range(3):
  line=[(s*x,y-row*1.14) for x,y in [(0,134),(4.8,138),(9.27,139)]]
  stroke('Braid',10,[(x,y,back(x,y),.21) for x,y in spline(line)])
 path=spline([(s*x,y) for x,y in [(8,134),(6,126),(5.4,117),(4.9,112)]])
 stroke('Braid',12,[(x,y,back(x,y),.24) for x,y in path])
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
# Single cut of double cloth, drawn down from the lower welt of the belt.
# Height, half width, depth, offset, opening on the two sides, fishtail lift.
# The slit bends toward her left leg. Keep the leading edge long for the
# radio-side counterweight and a clean view of the stepping knee.
cut=[
 (105.6,12.62,9.74,0,.004,.004,0),
 (103,14.36,11.33,.16,.004,.004,0),
 (99,17.48,13.35,.44,.005,.005,0),
 (94,19.51,16.42,1.59,.01,.02,0),
 (87,20.63,17.74,2.09,.025,.13,0),
 (78,20.94,17.63,2.13,.085,.43,0),
 (63,21.16,17.62,2.32,.24,.79,.65),
 (48,22.07,18.42,3.86,.49,1.15,2.75),
 (34,24.61,21.13,6.13,.71,1.34,7.2),
 (21,29.61,24.13,10.66,.95,1.48,13.72),
 (7.6,34.2,27.9,11.14,1.12,1.61,18.41)
]
def panel(p,t,u,offset=0):
 y,w,d,z,lo,hi,lift=p
 a=lo+(2*pi-lo-hi)*u
 # Broad curving folds grow down from the hip, and open further at the heel.
 fullness=max(0,t-.18)
 wave=fullness*(.032*sin(9*a+t)+.019*cos(13*a-1)+.057*sin(5*a+t*2))
 return ((w*(1+wave)+offset)*sin(a)-6*t**5,
         y+lift*(1+.87*cos(a)+.21*sin(a)+.055*sin(a*8)),
         z-(d*(1+wave)+offset)*cos(a))
stations=spline(cut)
def layer(depth):
 return [[panel(p,i/(len(stations)-1),j/80,depth) for j in range(81)] for i,p in enumerate(stations)]
outer=layer(0)
inner=layer(-.43)
grid('Train',8,outer)
grid('Train',13,inner[::-1],lambda j,i:(j/80,.13+.7*i/30))
for j in [0,80]:
 edge=[[a[j],b[j]] for a,b in zip(outer,inner)]
 grid('Train',10,edge if j==0 else edge[::-1])
 stroke('Train',10,[(*row[j],.255) for row in outer],steps=1)
for i in [0,-1]:grid('Train',10,[outer[i],inner[i]])
# A watch chain from the belt to a single stamped dial. Follow the actual
# convex surface, then attach the terminal back to the same train mesh.
def drape(t,x):
 i=t*(len(stations)-1)
 p=[a+(b-a)*(i%1) for a,b in zip(stations[int(i)],stations[int(i)+1])]
 a,b=0,.24
 for _ in range(15):
  u=(a+b)*.5
  if panel(p,t,u)[0]<x:a=u
  else:b=u
 x,y,z=panel(p,t,u,.41)
 return (x,y,z)
for j in [0,1]:
 pts=[(*drape(.052+(.187+.047*j)*sin(pi*i/32)+.025*i/32,1.9+11*i/32),.18) for i in range(33)]
 stroke('Train',10,pts,steps=1)
 if j:
  x,y,z,r=pts[16]
  drop('Train',10,x,y,z,.98)
  drop('Train',11,x,y,z-.65,.61)
for x in range(-6,9,2):drop('Belt',10,x,105.5,-10.05+x*x*.026,.43)
for s in [-1,1]:
 key='A' if s==1 else 'B'
 # Pattern measurements before fitting to the shorter arms. A belled cuff covers the glove root.
 def along(name,k,P,n=14):
  stroke(name+key,k,[(s*(41.58+(x-45)*.955),137.8+y,z,r*.836) for x,r,y,z in P],1,n)
 drop('Sleeve'+key,2,s*41.58,137.8,0,3.76)
 along('Sleeve',2,[(42.3,2.75,0,0),(43.36,4.22,0,0),(45,4.44,0,0),(46.51,4.63,0,0),(50.5,5.12,0,0),(57,4.28,0,0),(67,3.2,0,0),(71,3.5,0,0)])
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
 # The arch lifts off the welt between a stacked heel and the ball of the foot.
 def shoe(k,path):
  rings=[]
  for y,w,d,z,arch in path:
   ring=[]
   for i in range(33):
    a=2*pi*i/32
    r=z-d*cos(a)
    narrow=.91+.09*cos(a)-.09*max(0,1-abs(r+2)/4)
    ring.append((x+w*sin(a)*narrow, y+arch*max(0,min(1,(r+9)/8))+.55*max(0,(-r-14)/3),r))
   rings.append(ring)
  grid('Foot'+key,k,rings)
 welt=(1.41,5.91,11.93,-5.92,3.55)
 shoe(12,[(.08,.02,.02,-6,3.6),(0,5.48,11.37,-5.99,3.6),(.53,5.88,11.87,-5.94,3.58),welt])
 shoe(10,[welt,(1.79,*welt[1:])])
 shoe(12,[(1.79,*welt[1:]),(2.21,5.87,11.84,-5.87,3.51)])
 shoe(15,spline([(2.16,5.76,11.66,-5.85,3.51),(3.21,5.91,11.26,-5.66,3.5),(5.8,5.63,9.88,-4.82,2.5),(8.65,5.31,6.72,-1.86,1),(11.78,4.63,4.92,0,0),(14.46,4.29,4.75,0,0)]))
 limb('Foot',12,[(0,.01,.01,2.56),(0,2.68,2.88,2.56),(.8,2.8,3,2.6),(4.9,3.72,3.34,2.47)])
 limb('Foot',10,[(.84,2.91,3.16,2.54),(1.25,3.01,3.19,2.54)])
 boot=[(11,4.08,4.45,0),(14,4.2,4.76,0),(16,4.03,4.41,0),(21,4.33,4.65,.2),(28,5.29,5.92,.69),(36,6.22,7.26,1),(44,5.31,6.08,.2),(51,4.88,5.38,0),(53,4.64,5.01,0)]
 limb('Boot',15,boot)
 stroke('Boot'+key,10,[(x+s*(w+.045),y,z,.134) for y,w,d,z in boot[1:-2]])
 limb('Boot',12,[(13,4.48,4.99,0),(15.82,4.35,4.93,0)])
 limb('Boot',10,[(15.59,4.54,5.04,0),(16.03,4.47,5.04,0)])
 limb('Boot',12,[(39,6.49,7.55,.85),(43.7,5.93,6.63,.37)])
 limb('Boot',10,[(39,6.6,7.6,.85),(39.64,6.55,7.61,.85)])
 for j in [-1,1]:
  stroke('Boot'+key,10,[(x+j*5.84*sin(a),40.61+2*sin(a),.33-7.19*cos(a),.28) for a in [0,.38,.7,1,1.56]])
 drop('Boot'+key,10,x,40.75,-6.86,.9)
# A flatter front plane carries both eyes. Blend the orbital rim into the temple
# behind the outer corner, and give the lips and nose separate profile breaks.
from math import exp
def sculpt(x,y,z,a):
 c=cos(a)
 if c>0:
  u=sin(a)**2
  cheek=exp(-((y-163)/6.8)**2)
  z+=cheek*10.8*(c-1+.19*u+.3*u*u+.51*u**8)
  z+=.51*exp(-((abs(x)-4.17)/2.7)**2-((y-164)/1.82)**2)
  z-=.79*exp(-(x/1.35)**2-((y-162)/2.37)**2)+1.16*exp(-(x/1.05)**2-((y-160.3)/.84)**2)
  z-=.45*exp(-(x/2.19)**2-((y-157.36)/.74)**2)
 return x,y,z
form('Face',-1,[(151.52,.06,.2,-7.29),(151.98,2.89,2.71,-6.63),(152.9,5.64,6.27,-4.04),(155,7.94,9.34,-1.64),(158.5,9.84,11.44,-.44),(161.5,10.67,12.22,.09),(164,10.69,12.12,.36),(166,10.75,12.36,.09),(169,11.07,12.18,.25),(174,10.35,10.8),(178,6.8,7),(179.7,.1,.2)],80,sculpt)
# Visible ear in the cutout opposite the receiver. A drop of green glass
# ends the gold line coming down from the temple.
form('Radio',7,[(156.69,.39,.45,-2.71,-10.3),(158.52,1.2,1.37,-2.12,-10.19),(161.29,1.3,1.31,-1.67,-10.6),(162.12,.1,.2,-1.45,-10.83)])
stroke('Radio',10,[(-10.75,158.17,-2.84,.31),(-11.43,156.4,-3.62,.3),(-11.52,153.1,-3.42,.16)])
drop('Radio',11,-11,157.53,-3.41,.64)
form('Radio',10,[(149,.06,.06,-3.42,-11.52),(150.97,.93,.88,-3.42,-11.52),(153.62,.19,.2,-3.42,-11.52)],8)
drop('Radio',11,-11.48,151.07,-4,.58)
# Solid crown with the lower arc swept behind both ears. Broad bands share
# an ink value with the roots. In front the low side of the part is at +X.
def cap(x,y,z,a):
 # Scallop the exposed hairline up into the part above her left brow.
 return (x,y+max(0,173.2-y)*max(0,cos(a))**1.3,z)
form('Waves',13,[(153,.15,.19,8),(154.2,5,4,8),(157.54,10.01,7.05,5.29),(163,11.7,11.1,2.02),(170,12.93,13.25,.49),(176,10.47,11,0),(179.82,6.2,6.76),(181.55,.2,.2)],36,cap)
def lock(points,n,shade=False):
 pts=spline(points,3)
 rows=[]
 for i,p in enumerate(pts):
  tangent=(Vector(pts[min(len(pts)-1,i+1)][:3])-Vector(pts[max(i-1,0)][:3])).normalized()
  across=tangent.cross(Vector(n)).normalized()
  out=across.cross(tangent)
  ring=[]
  for lateral,depth in [(-1,0),(-.72,.3),(-.23,.49),(.24,.51),(.72,.34),(1,0),(.48,-.32),(-.48,-.31),(-1,0)]:
   v=Vector(p[:3])+p[3]*(lateral*across+depth*out)
   if v.x>9 and abs(v.y-163)<6:
    reach=max(0,6**2-(v.y-163)**2)**.5
    v.z=max(v.z,-5+reach) if v.z>-5 else min(v.z,-5-reach)
   ring.append(v)
  rows.append(ring)
 grid('Waves',6,rows,lambda j,i:((.5 if shade else 0)+.49*min(j/5,(8-j)/3),i/(len(rows)-1)))
# The nape is gathered into a flipped low half ponytail. Shorter pieces tuck
# into the band from opposite temples. Allow air at the collar.
for s in (-1,1):
 lock([(0,179,-1,2.8),(s*8,177,3,5.67),(s*11,169,5,5.43),(s*10,162,8,4.4),(s*5,158,12,3.27),(0,158,14,.35)],(s,.4,.52),True)
 lock([(-3,180,-2,2.1),(s*5,179,6,5.41),(s*8,172,10,5.83),(s*7,165,12,4.71),(0,156,13,1.6)],(.23*s,.65,1))
 lock([(0,177,0,.54),(s*12,170,2,2.16),(s*13,163,5,2.21),(s*14,159,7,1.64),(s*16.49,160.77,8.43,.08)],(s,0,.21),True)
lock([(-5,179,-6,.42),(0,181,2,3),(1,177,11,5),(0,167,13.5,4.81),(0,157,14,.34)],(-.1,.8,1))
for i in [-1,0,1]:
 lock([(0,159,13,1.8),(i*2,156,16,2.7),(i*3-1,150,18,2.92),(i*3-3,145,20,1.93),(i*4-6,143+i*2,23,.13)],(.12,.28,1),i!=0)
stroke('Radio',12,[(0,159,13,4.51),(0,156.88,14.52,4.78)],1,18,ref=(1,0,0))
stroke('Radio',10,[(0,157.7,14.02,4.79),(0,157.09,14.48,4.86)],1,18,ref=(1,0,0))
# Feathered fringe. Its inner edge frames the high brow rather than covering it.
lock([(-6,178,-5,1.41),(-3,177,-10,4.23),(1,174,-12,4.35),(6,171,-12,3.53),(9,166,-10,2.73),(8,160,-10.84,.07)],(0,.44,-1),True)
lock([(-6,174,-3,1.74),(-3,178.62,-7,4.13),(3,178,-10,5.22),(8,173,-11,4.2),(11,169,-9,2.73),(10,163,-10,.03)],(.37,.61,-1))
lock([(-6,177,-8,1.14),(-2,174,-12.3,2.58),(4,171,-13.52,2.23),(8,168,-12.33,1.5),(8.4,164,-11.64,.07)],(.12,.45,-1))
lock([(-6,177,-8,.41),(-3,173,-12,1.32),(-1,170,-13.06,1.2),(3,167,-13.17,.08)],(0,.23,-1))
lock([(-5,178,-5,1.2),(3,181,0,4.1),(10,177,-2,4.92),(13,172,-2,3.24),(14,166,1,1.26),(16,164,2,.08)],(.78,.72,-.38))
lock([(-4,173,-6,2.04),(-8,173,-10,3.75),(-11,169,-9,3.23),(-11.39,163,-8,1.76),(-9.24,157,-8.75,.08)],(-.55,.29,-1),True)
lock([(-5,177,-6,1.12),(-9,177,-8,3.67),(-12,172,-6,4.16),(-13.24,169,-1,3.66),(-13,164,4,2.2),(-10,161,9,.04)],(-1,.58,0))
lock([(-6,176,-8,.41),(-9,172,-11,1.46),(-10,165,-10,1.53),(-11,160,-8,1.16),(-13,157,-6.4,.07)],(-.43,.14,-1))
lock([(-5,175,-6,.88),(-4,180,-1,2.33),(2,181.17,0,2.77),(8,177,-2,.26)],(.13,.94,-.46))
# Sweep the temple into the tie and underlap the top part.
for s in [-1,1]:
 lock([(s*10,169,-3,.7),(s*12,165,1.54,2.6),(s*11,161,6.55,3.2),(s*7,157,10,2.16),(s*3,156,13,.14)],(s,-.22,.4),True)
 lock([(s*9,168,1,.53),(s*11.82,162.33,3.06,2.24),(s*10,158.45,6.28,2.55),(s*8,155.66,9.25,1.67),(s*9,153.6,11.48,.06)],(s,-.41,.47),True)
 lock([(s*7,162,4,.2),(s*8.87,157,5.6,1.1),(s*6.33,154.62,7.36,1.69),(s*4.76,152,9.7,.07)],(s,0,.48),True)
lock([(-6,172,-6,.41),(-5,178,-6,4.13),(0,180.53,-4,4.62),(7,179,-3,3.77),(12,174,-3,.05)],(.1,1,-.4))
lock([(-5,173,-4,1.27),(-1,176,-10,3.41),(5,172,-11.63,3.06),(9,166,-9,.11)],(.4,.3,-1),True)
lock([(-1,177,-5,1.52),(-4.5,180,-3,3.53),(-9,177.56,-2,4.21),(-11.4,173,3,3.24),(-12.43,167.4,5,2.47),(-10,162,7,.23)],(-.77,.7,.08))
lock([(-4,174,-4,1.27),(-6,173,-9,2.45),(-7.74,170,-10,2.44),(-8.25,165,-9.78,.16)],(-.5,.3,-1),True)
lock([(0,177,-1,2),(-3,179.02,3,3.7),(-7,175,7.14,4.32),(-9,168.55,9,2.54),(-8,165,10,.03)],(-.5,.82,.45))
lock([(-4,175,-8,.34),(-4.37,173,-11.7,1.36),(-3.6,170,-12.93,1.28),(-1.91,167.1,-13.03,.05)],(-.24,.27,-1),True)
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
