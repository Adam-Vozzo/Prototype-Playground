"""Single-surface articulated garment. Blender 4.3+, no external character dependencies."""
import bpy,bmesh,sys,math
from math import pi,tau,sin,cos,exp,sqrt
from mathutils import Vector as V, Quaternion
from pathlib import Path
here=Path(__file__).resolve().parent
dest=here.parents[2]/'src/prototypes/last-service'
clay='--clay' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def rot(axis,a):return Quaternion(axis,a)
def point(c):return V(c)
def ik(o,t,a,b,pole):
 ray=t-o
 l=ray.length
 assert abs(a-b)<l<=a+b+.0001,(o,t,l)
 ray.normalize()
 side=(pole-ray*ray.dot(pole)).normalized()
 leg=(a*a-b*b+l*l)/(2*l)
 return o+ray*leg+side*sqrt(max(0,a*a-leg*leg))
def frame(d,up):
 axis=d.normalized()
 cross=axis.cross(up).normalized()
 return cross.cross(axis),cross
def world(p):return (p.x*.01,-p.z*.01,p.y*.01)
def mesh(mode):
 ride=mode=='Ride';rest=mode=='Basis'
 breath=mode=='Inhale'
 stride={'Left':-1,'Right':1}.get(mode,0)
 idle=not rest and not stride and not ride
 H=V((3 if idle else 0,102 if ride else 91 if stride else 93.2 if idle else 94,0))
 roll=.053 if idle else 0
 pelvis=rot(Z,roll)@rot(X,-.22 if ride else 0)
 lean=-.51 if ride else -.14 if stride else -.024 if breath else 0
 spine=rot(Z,-roll*.77)@rot(Y,.11*stride-.16*idle)@rot(X,lean)
 base=H+pelvis@(Y*9)
 def body(x,y,z):
  q=pelvis.slerp(spine,min(1,max(0,(y-95)/15)))
  return base+q@V((x,y-103,z))
 crown=rot(Z,.095*idle)@rot(Y,.24*idle+.29*ride)@rot(X,.08*ride-.077*idle+.033*breath)
 def face(x,y,z):return body(0,154,0)+crown@V((x,y-154,z))
 pts=[];faces=[];tex=[];relax=set()
 def add(p):
  pts.append(world(p))
  return len(pts)-1
 def patch(a,b,uv=(0,0,1,1)):
  # UV coordinates belong to loops. No duplicated vertices along the seams.
  u,v,r,t=uv
  n=len(a)
  assert n==len(b)
  for i in range(n):
   j=(i+1)%n
   faces.append((a[i],a[j],b[j],b[i]))
   l=u+(r-u)*i/n;h=u+(r-u)*(i+1)/n
   tex.extend([(l,v),(h,v),(h,t),(l,t)])
 def bridge(a,b,tile,j,n):
  x,y,w,h=tile
  patch(a,b,(x,y+h*j/n,x+w,y+h*(j+1)/n))
 def cap(a,tile):
  faces.append(tuple(a))
  tex.extend([(tile[0]+2,tile[1]+2)]*len(a))
 def sweep(rows,tile,start=True,end=True):
  loops=[[add(p) for p in ring] for ring in rows]
  if start:cap(loops[0],tile)
  for i in range(len(loops)-1):bridge(loops[i],loops[i+1],tile,i,len(loops)-1)
  if end:cap(loops[-1],tile)
  return loops
 def tube(path,tile,n=8):
  rows=[]
  for i,(p,w,d) in enumerate(path):
   tangent=path[min(i+1,len(path)-1)][0]-path[max(0,i-1)][0]
   if i==0:u=X if abs(tangent.normalized().x)<.9 else Z
   u,v=frame(tangent,u)
   rows.append([p+u*(w*cos(tau*j/n))+v*(d*sin(tau*j/n)) for j in range(n)])
  sweep(rows,tile)
 # Body rings, from the seated saddle to the neckline. Two face windows are
 # left in the chest. All their edge indices are consumed by the sleeve patches.
 shell=[(94,16.64,11.25,1.13),(97,16.78,11.63,1.2),(100,15.21,10.76,.89),(105,12.39,9.23,.61),
  (110,10.43,7.91,.27),(114,10.62,8.22,.02),(117,11.16,8.62,-.36),(122,12.53,9.48,-.53),
  (126,13.52,9.67,-.67),(130,13.88,10.5,-.75),(133,14.22,10.82,-.93),(137,14.39,10.32,-.71),
  (141,14.66,8.83,-.16),(144.45,14.03,7.46,.16),(145.86,11.2,6.74,.27),(147.4,7.36,5.8,.12),
  (149,4.98,4.71,.08),(152,4.13,4.02,.16),(157,4.58,4.3,.21)]
 chest=[]
 for row,(y,w,d,depth) in enumerate(shell):
  ring=[]
  for j in range(48):
   a=tau*j/48
   x=w*sin(a)
   z=depth-d*cos(a)-max(0,cos(a))*(1.84+2.77*exp(-((abs(x)-6.2)/4.2)**2))*exp(-((y-131.6)/5.47)**2)
   if row==9:x*=1-.136*abs(sin(a))**10
   ring.append(add(body(x,y,z)))
  chest.append(ring)
  if not row:continue
  for j in range(48):
   if 10<=row<=13 and (8<=j<16 or 32<=j<40):continue
   t=(j+1)%48
   faces.append((chest[row-1][j],ring[j],ring[t],chest[row-1][t]))
   u=2+j*504/48;v=2+(157-y)*502/63;top=2+(157-shell[row-1][0])*502/63
   tex.extend([(u,top),(u,v),(u+10.5,v),(u+10.5,top)])
 cap(chest[-1],(2,2))
 relax.update(range(48*15))
 # Shared saddle. Each leg ring includes one half of the outer pelvis
 # and the same eight crotch edges traversed in opposite directions.
 inseam=[add(H+pelvis@V((0,-8.43*sin(j*pi/8),1.13+11.25*cos(j*pi/8)))) for j in range(1,8)]
 def get(i):
  x,z,y=pts[i];return V((x,y,-z))*100
 for s in [-1,1]:
  hip=H+pelvis@(X*8.76*s)
  if ride:ankle=V((26*s,55.3,5))
  elif idle:ankle=V((10.4*s+(4 if s>0 else 0),9.3,-11 if s<0 else 0))
  elif stride:ankle=V((9*s,10,-19*s*stride))
  else:ankle=hip-Y*84.7
  knee=ik(hip,ankle,43,41.7,V((s*.25 if ride else s*.036,0,-1)))
  axis=(knee-hip).normalized()
  lower=(ankle-knee).normalized()
  old=[chest[0][(j*s)%48] for j in range(25)]+inseam
  # Leg surface sweeps, blending the transported frame through the kneecap.
  profile=[(.18,8.69,10.29,.23),(.28,8.74,10.03,0),(.405,8.34,9.82,-.37),
   (.55,7.3,8.61,-.82),(.7,6.05,7.05,-1),(.84,4.93,5.71,-.67),(.94,4.44,4.92,-.36),
   (.98,4.28,4.73,-.54),(1,4.42,4.72,-.57),(1.04,4.37,4.72,-.11),(1.11,4.66,4.94,.68),
   (1.22,5.31,6.31,1.61),(1.34,5.37,6.57,1.83),(1.49,4.76,5.93,1.73),
   (1.7,3.39,4.13,1.01),(1.87,2.82,3.44,.41),(1.97,2.89,3.32,0),(2,3.09,3.45,0)]
  tile=(3,517,244,501)
  for j,(f,w,d,offset) in enumerate(profile):
   center=hip.lerp(knee,f) if f<=1 else knee.lerp(ankle,f-1)
   a=axis.lerp(lower,min(1,max(0,(f-.87)/.27))).normalized()
   a=a.lerp(-Y,max(0,(f-1.8)*5)).normalized()
   u,v=frame(a,X)
   ring=[]
   for i in range(32):
    b=tau*(i-4)/32
    p=center+u*(s*(w*sin(b)+.6*sin(f*pi)**2))+v*(offset-d*cos(b))
    if f<.4:p.x=s*max(.13,p.x*s)
    ring.append(add(p))
   if j<=11:relax.update(ring)
   bridge(old,ring,tile,j,len(profile));old=ring
  # Continuous ankle and shoe, with the heel drawn up toward the instep.
  for j,(h,w,d,z) in enumerate([(8,3.39,5.13,-1.11),(6.1,3.85,8.61,-4.27),(4.7,4.22,10.81,-6.04),(3,4.56,11.78,-6.77),(1.63,4.77,11.94,-6.83),(0,4.64,11.78,-6.81)]):
   ring=[]
   for i in range(32):
    b=tau*(i-4)/32
    arch=max(0,1-abs(cos(b)+.39)*2.21)*max(0,3-h*.45)
    ring.append(add(ankle+V((s*w*sin(b),h-9.3+arch,z-d*cos(b)))))
   bridge(old,ring,(260,899,233,119),j,6);old=ring
  cap(old,tile)
  # A level arm in neutral, solved elbow pole for the handlebar grip.
  shoulder=body(s*16,140,0)
  pole=V((s*.25,-1,.33))
  if rest:
   elbow=shoulder+X*(30*s);wrist=elbow+X*(26.5*s)
  else:
   if ride:wrist=V((34*s,120,-51))
   elif idle and s<0:
    wrist=V((-8,128+breath*.52,-21.2));pole=V((-1,-1,.3))
   elif idle:wrist=V((24,87.5,5.21));pole=V((.75,.1,.94))
   else:wrist=V((23*s,89.22,14*stride*s))
   elbow=ik(shoulder,wrist,30,26.5,pole)
  a=(elbow-shoulder).normalized();b=(wrist-elbow).normalized()
  # Cross-section begins on the inside of each armpit.
  rim=[(9,j) for j in range(12,17)]+[(j,16) for j in range(10,14)]+[(13,j) for j in range(15,7,-1)]+[(j,8) for j in range(12,8,-1)]+[(9,j) for j in range(9,12)]
  old=[chest[row][(j*s)%48] for row,j in rim]
  axis=spine@(X*s)
  def sleeve(f,r,d):
   tangent=a.lerp(b,min(1,max(0,(f-.82)/.37))).normalized()
   hinge=axis.rotation_difference(tangent)
   u=hinge@(spine@(-Y));v=hinge@(spine@Z)
   c=shoulder.lerp(elbow,f) if f<=1 else elbow.lerp(wrist,f-1)
   return [c+u*(r*cos(i*tau/24))+v*(d*sin(i*tau/24)) for i in range(24)]
  edge=sleeve(.404,4.54,5.12)
  paths=[]
  for j,(i,end) in enumerate(zip(old,edge)):
   pt=get(i);top=max(0,-cos(j*tau/24));side=abs(sin(j*tau/24))
   extent=1.53+top*5.74+side*2.19
   c1=pt+axis*extent-(spine@Y)*(top*.78)
   c2=end-a*(5+8.14*top+4.33*side)+axis*(top*1.46)
   paths.append((pt,c1,c2,end))
  tile=(258,516,235,237)
  for j in range(1,8):
   t=j/7
   ring=[add(p*(1-t)**3+m*3*t*(1-t)**2+n*3*t*t*(1-t)+q*t**3) for p,m,n,q in paths]
   relax.update(ring)
   bridge(old,ring,tile,j-1,20);old=ring
  for j,(f,r,d) in enumerate([(.54,4.36,4.84),(.71,3.87,4.36),(.85,3.47,3.83),(.94,3.22,3.4),(1,3.21,3.33),(1.06,3.29,3.42),(1.14,3.56,3.82),(1.28,3.77,4.16),(1.46,3.49,3.92),(1.64,2.81,3.21),(1.82,2.27,2.83),(1.96,2.12,2.58),(2,2.08,2.64)]):
   ring=[add(p) for p in sleeve(f,r,d)]
   if j<8:relax.update(ring)
   bridge(old,ring,tile,7+j,20);old=ring
  cap(old,tile)
  tip=-Z if ride else b
  palm,span=frame(tip,Y if rest else X*s)
  if rest:span=Z
  palm*=(-1 if ride else 1)
  def g(x,y,z):return wrist+palm*x+tip*y+span*z
  hand=(260,766,232,120)
  tube([(g(0,0,0),2.07,2.61),(g(0,4,0),2.26,4.03),(g(0,7,0),1.62,3.76)],hand)
  for i in range(4):
   z=(i-1.5)*1.75
   length=[6.2,7.1,6.62,5.57][i]
   curl=3.7 if ride else 0 if rest else 1.67
   tube([(g(0,6.27,z),.96,.97),(g(.16,8.7,z),.9,.89),(g(curl*.46,10.64,z*1.04),.84,.81),(g(curl,7+length-curl,z*1.08),.51,.59)],hand)
  tube([(g(.41,2,-1.57),1.34,1.41),(g(1.33,4.33,-3.46),1.29,1.22),(g(2.62,6.9,-4.23),.98,1),(g(3.28,8,-4.16),.69,.71)],hand)
 # Relax the shared surface over the collar, shoulder patches and bent knees.
 # Each vertex samples its real edge neighbours, including across UV seams.
 neighbours={i:set() for i in relax}
 for poly in faces:
  for j,i in enumerate(poly):
   if i in neighbours:neighbours[i].update([poly[j-1],poly[(j+1)%len(poly)]])
 for iteration in range(3):
  oldpts=list(map(V,pts))
  for i,links in neighbours.items():
   if links:pts[i]=tuple(oldpts[i].lerp(sum((oldpts[j] for j in links),V())/len(links),.48))
 # Model the muzzle into the face and pull the cheek rim around the profile.
 def cheek(y,w,d,z,u):
  a=tau*(u-.5)
  x=w*sin(a)
  return face(x,y,z-d*cos(a)-max(0,cos(a))*1.89*exp(-((y-162)/2.3)**2-(x/1.59)**2))
 skull=[(181,2,3,0),(179,6,7,0),(175,10.13,10.84,.14),(171,11.35,11.62,.03),
 (168,11.25,11.63,-.15),(166,11.06,11.43,-.25),(164,10.62,11.01,-.49),(162,10.02,10.55,-.81),
 (160,8.83,9.66,-1.45),(158,6.7,7.82,-2.67),(156,4.23,5.08,-4.48),(155,1.46,2,-6.72)]
 old=[]
 for i,(y,w,d,z) in enumerate(skull):
  ring=[add(cheek(y,w,d,z,j/48)) for j in range(48)]
  if old:patch(old,ring,(516,2+(181-skull[i-1][0])*8.21,1018,2+(181-y)*8.21))
  else:cap(ring,(520,8))
  old=ring
 cap(old,(760,208))
 if not clay:
  hair=(519,264,496,242);gilt=(520,759,224,246);red=(520,524,496,218)
  def curl(rows,angle=0):
   result=[]
   for i in range(len(rows)-1):
    for step in range(3):
     f=step/3
     x,y,z,r=[b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*b-3*c+d-a))) for a,b,c,d in zip(rows[max(i-1,0)],rows[i],rows[i+1],rows[min(i+2,len(rows)-1)])]
     result.append([face(x+r*(l*cos(angle)-m*sin(angle)),y,z+r*(l*sin(angle)+m*cos(angle)))
      for l,m in [(-1,0),(-.64,-.29),(-.21,-.47),(.42,-.41),(.85,-.19),(1,0),(.61,.29),(-.57,.32)]])
   x,y,z,r=rows[-1]
   result.append([face(x+.07*cos(j*pi/4),y,z+.07*sin(j*pi/4)) for j in range(8)])
   sweep(result,hair)
  for rs in [[(183,.6,1,0),(182,5.53,6.27,0),(179,9.54,11,0),(174,12.55,13.17,0),(170.1,12.87,13.15,.92)],
    [(177,9,8,3),(172,12.18,11.38,3.36),(164,12.83,9.59,4.73),(155,10.93,7.39,6),(150,6.27,3,6.32)]]:
   sweep([[face(w*sin(a*pi/16),y,z-d*cos(a*pi/16)) for a in range(32)] for y,w,d,z in rs],hair)
  for i in range(19):
   a=.814+i*.256
   x,z=sin(a),-cos(a)
   b=sin(i*2.49)
   h=150+4*b-5*max(0,x)
   curl([(-2+x*3,182.41,z*3,3.27),(x*10.4-1.4,177+b,z*11.16,3.87),
    (x*13.23,169,z*13.5,3.06+.57*b),(x*13.13+1.42,158+b*1.67,z*12.53,3.44),
    (x*12.44+2.51,h,z*11.15,1.86),(x*16.4+4.31,h-2+b*3,z*12,0)],a)
  for i in range(7):
   x=-9.84+3.42*i
   curl([(-4.82+i*.86,181,-6,3.24),(.52*x-3.9,178.21,-11.8,3.78),
    (x-1.17,174.46,-13.46+.036*x*x,3.5),(x+1.32,171.23,-13.82+.04*x*x,2.5),
    (x+1.42,[160,167,169,162,166,170,159][i],-13.73+.04*x*x,0)])
  # Iris-shaped receiver and a fine wire tracing the jaw.
  for level,r in enumerate([4.08,3.33,2.72,1.91,1.14]):
   tube([(face(-12,166,-9-.46*level-k*.6),r,r) for k in (0,1)],gilt if level%2==0 else hair,18)
  for i in range(3):
   tube([(face(-12,166,-10),.45,.48),(face(-16-i*2,171-i,-8),.38,.4),(face(-18-i*2,177-i*1.68,-6),.26,.3)],gilt)
  tube([(face(-12,163,-10),.38,.38),(face(-14,159,-9),.37,.37),(face(-13,156,-8),.78,.79),(face(-12,153,-7),.12,.14)],gilt)
  # Cloth scarf wreathed around the collar and carried over one shoulder.
  sweep([[body(w*sin(j*pi/18),y+1.7*sin(j*pi/9),-d*cos(j*pi/18)) for j in range(36)] for y,w,d in
    [(154,6.23,6.93),(152,9.83,9.68),(151,10.88,10.04),(149,10.51,9.22),(147.37,12.38,10.88),(145,12.6,9.67)]],red)
  for i in range(2):
   path=[]
   for j in range(19):
    t=j/18
    y=150-t*(17+8*i if ride else 53-9*i)+6.14*sin(t*7+i)+breath*2*t
    anchor=body(5,148,5)
    location=anchor+V((t*(36-16*i),-12*t+i*4*t+3*sin(t*8+i)*t,78*t)) if ride else body(6+t*(48-i*14),y,6+t*22+6*sin(t*5))
    path.append((location,(5.3-i*.92)*(1-.89*t**7),.8))
   tube(path,red)
 return pts,faces,tex

modes=['Basis','Idle','Inhale','Ride','Left','Right']
points,quads,uv=mesh('Basis')
geo=bpy.data.meshes.new('FlightSkin')
geo.from_pydata(points,[],quads)
geo.update()
atlas=geo.uv_layers.new(name='Enamel')
for loop,p in zip(atlas.data,uv):loop.uv=(p[0]/1024,1-p[1]/1024)
bm=bmesh.new();bm.from_mesh(geo)
# Every vertex participating in the shoulder boundary must have two-sided edges.
assert all(len(e.link_faces)==2 for e in bm.edges), "Non-manifold surface"
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(geo);bm.free()
for f in geo.polygons:f.use_smooth=True
obj=bpy.data.objects.new('FlightSkin',geo)
bpy.context.collection.objects.link(obj)
for pose in modes:
 block=obj.shape_key_add(name=pose,from_mix=False)
 if pose!='Basis':
  vertices,faces,_=mesh(pose)
  assert faces==quads
  for v,p in zip(block.data,vertices):v.co=p
mat=bpy.data.materials.new('Enamel');mat.use_nodes=True
geo.materials.append(mat)
if not clay:
 tree=mat.node_tree
 node=tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(here/'enamel.png'))
 node.image.pack();node.interpolation='Closest'
 tree.links.new(node.outputs[0],tree.nodes.get('Principled BSDF').inputs[0])
 bpy.ops.wm.save_as_mainfile(filepath=str(here/'NightHunter.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'hunter.glb'),export_animations=False,export_morph=True,export_morph_normal=True)
