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
 ride=mode in ('Ride','Rush','BankR','BankL');rest=mode=='Basis'
 breath=mode=='Inhale'
 stride={'Left':-1,'Right':1}.get(mode,0)
 swing={'PassingL':-1,'PassingR':1}.get(mode,0)
 walk=stride or swing
 idle=not rest and not walk and not ride
 bank={'BankR':1,'BankL':-1}.get(mode,0)
 fast=mode=='Rush'
 # A loaded right heel and a loose left knee. Cross the rail slightly on each step.
 H=V((6.3+.32*breath if idle else 2.1*swing,102 if ride else 86.14 if stride else 91.2 if swing else 90.57 if idle else 92.5,2*idle))
 roll=.112*idle+.044*swing
 pelvis=rot(Z,roll)@rot(Y,.084*stride-.084*idle)@rot(X,-.22 if ride else 0)
 lean=-.52-.22*fast-.11*abs(bank) if ride else -.18 if walk else -.09+.017*breath if idle else 0
 spine=rot(Z,-roll*1.18+.18*bank-.043*stride)@rot(Y,.155*stride-.245*idle+.029*breath+.10*bank)@rot(X,lean)
 base=H+pelvis@(Y*9)
 def body(x,y,z):
  f=min(1,max(0,(y-100)/54))
  q=pelvis.slerp(spine,min(1,max(0,(y-95)/24)))
  curve=V((2*idle,-(3+2*fast)*ride,5.8*ride+3.65*idle+3.2*bool(walk)))*sin(pi*f)
  return base+q@V((x,y-103,z))+curve
 crown=rot(Z,.094*idle-.033*breath-.088*bank+.026*swing)@rot(Y,.34*idle-.079*breath+.18*ride-.29*bank-.13*fast)@rot(X,.016*ride-.123*idle+.026*breath-.043*bool(walk))
 def face(x,y,z):return body(0,154,0)+crown@V((x,y-154,z))
 pts=[];gloves=[];faces=[];tex=[];relax=set()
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
 shell=[(94,17.86,11.25,1.13),(97,17.72,11.63,1.2),(100,15.88,10.76,.89),(105,12.39,9.23,.61),
  (110,10.43,7.91,.27),(114,10.62,8.22,.02),(117,11.16,8.62,-.36),(122,12.53,9.48,-.53),
  (126,13.52,9.67,-.67),(130,13.88,10.5,-.75),(133,14.22,10.82,-.93),(137,14.39,10.32,-.71),
  (140,13.96,8.83,-.16),(143.55,13.41,7.46,.16),(145.3,10.86,6.74,.27),(147.4,7.36,5.8,.12),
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
  if ride:ankle=V((26*s,53.55,5))
  elif idle:ankle=V((10.5 if s>0 else -12.44,9.3,5.6 if s>0 else -16))
  elif stride:ankle=V((7.3*s,9.3,-31*s*stride))
  elif swing:ankle=V((6.5*s,9.3 if s==swing else 28,0 if s==swing else 16))
  else:ankle=hip-Y*83.2
  knee=ik(hip,ankle,42.2,41,V((s*.25 if ride else s*.214 if idle else s*.052,0,-1)))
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
   w*=1.085 if f<.8 else 1.075 if f<=1.14 else 1.18
   d*=1.052 if f<1.14 else 1.106
   ring=[]
   for i in range(32):
    b=tau*(i-4)/32
    p=center+u*(s*(w*sin(b)+.6*sin(f*pi)**2))+v*(offset-d*cos(b))
    if f<.5:p.x=H.x+s*max(.13,(p.x-H.x)*s)
    ring.append(add(p))
   if not clay and j==10:
    # Raised collar of the engineer's boots. Pitch toward the kneecap.
    rows=[]
    for t,rr in [(0,.96),(.06,1.18),(.18,1.16),(.27,1.18),(.31,.97)]:
     c=center+lower*t*11.3
     rows.append([c+u*(6.4*rr*sin(b*pi/16))+v*(.37+t*3-6.73*rr*cos(b*pi/16)) for b in range(32)])
    sweep(rows,(762,752,257,66))
   if j<=11:relax.update(ring)
   bridge(old,ring,tile,j,len(profile));old=ring
  # Continuous ankle and shoe, with the heel drawn up toward the instep.
  for j,(h,w,d,z) in enumerate([(8.6,4.25,6.41,-1.9),(7.6,4.85,9.38,-4.26),(5.6,5.27,12.28,-6.64),(3.5,5.65,12.74,-6.75),(3.23,5.97,13.18,-6.88),(0,5.88,13.11,-6.81)]):
   ring=[]
   for i in range(32):
    b=tau*(i-4)/32
    arch=max(0,1-abs(cos(b)+.39)*2.21)*max(0,3-h*.45)
    shoe=rot(Y,s*(-.092 if s==1 else -.28) if idle else 0)@rot(X,-.84 if swing and s!=swing else 0)
    ring.append(add(ankle+shoe@V((s*w*sin(b),h-9.3+arch,z-d*cos(b)))))
   bridge(old,ring,(260,899,233,119),j,6);old=ring
  cap(old,tile)
  # A level arm in neutral, solved elbow pole for the handlebar grip.
  shoulder=body(s*15.23,139.2,0)
  pole=V((s*.25,-1,.33))
  if rest:
   elbow=shoulder+X*(30*s);wrist=elbow+X*(26.5*s)
  else:
   if ride:
    wrist=V((34*s,124.13,-51.7));pole=V((s*.35,-1,.03))
   elif idle and s<0:
    wrist=body(-14.7,98.6,-12.31);pole=V((-.42,-.20,.61))
   elif idle:
    wrist=V((27.38+breath*.38,84.3,-4.82));pole=V((.08,.1,1))
   else:
    wrist=V((17.94*s,94.2-2*stride*s,24*stride*s-7));pole=V((s*.1,-.13,1))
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
   if .79<f<1.21:
    t=(f-.79)/.42
    c=shoulder.lerp(elbow,.79)*(1-t)**2+elbow*2*t*(1-t)+elbow.lerp(wrist,.21)*t*t
   r*=1.046;d*=1.047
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
  # The rolled cuff turns back over the inner glove lip.
  for f,r,d in [(2.006,2.72,3.13),(2.034,2.75,3.28),(2.05,2.71,3.14),(2.05,1.78,1.96)]:
   ring=[add(p) for p in sleeve(f,r,d)]
   patch(old,ring,(262,841,495,856) if f==2.034 else (261,775,499,799))
   old=ring
  cap(old,tile)
  gloveStart=len(pts)
  tip=-Z if ride else b.lerp(-Y,.13 if idle and s<0 else .67 if idle else .31 if walk else 0).normalized()
  if idle and s<0:tip=V((.62,-.77,-.15)).normalized()
  # Shared garment topology through the hollow of the thumb and all three
  # webs. Palm-local x points to the pads, y to the fingertips and z to
  # the small finger. Preserve orientation in the turn onto both grips.
  palm,span=frame(tip,-Y if rest or ride else Z if idle and s<0 else -X*s)
  span*=-s
  def g(x,y,z):return wrist+palm*x+tip*y+span*z
  hand=(262,770,232,111)
  suede=(262,770,232,51)
  palmloops=[]
  for j,(y,r,w) in enumerate([(-.8,2.04,2.36),(.65,2.02,2.63),(2.35,1.99,3.14),
                             (3.74,1.94,3.57),(5.21,1.71,3.83),(6.45,1.59,3.86),(7.64,1.27,3.8)]):
   def back(i,k):
    f=(i-4)/4
    t=max(0,(j-3)/3)
    cup=f*f*t*(.13 if ride else .53)
    return add(g(r*k*(1-.38*abs(f)**3)+cup,y-(f*f*.58+.22*f)*t,w*f))
   ring=[back(i,-1) for i in range(9)]+[back(8,0)]+[back(i,1) for i in reversed(range(9))]+[back(0,0)]
   if j:
    start=len(faces)
    bridge(palmloops[-1],ring,hand,j-1,6)
    if j in (3,4):
     # Open the radial edge for a continuous eight-edge thumb socket.
     del faces[start+18:];del tex[-8:]
    if j<6:relax.update(ring)
   else:cap(ring,suede)
   palmloops.append(ring)
  def digit(boundary,stations,thumb=False):
   last=boundary
   for j,(x,y,z,r) in enumerate(stations):
    u,v,w,_=stations[max(0,j-1)]
    a,b,c,_=stations[min(len(stations)-1,j+1)]
    axis=(g(a,b,c)-g(u,v,w)).normalized()
    # Transport the cross-section through the bend, including the last pad.
    if thumb:
     if not j:up=palm
     up,wide=frame(axis,up)
     wide*=-s
    else:
     wide,up=frame(axis,span)
     up*=s
    ring=[]
    for i in range(8):
     angle=-pi*.75-pi*i/4
     ring.append(add(g(x,y,z)+r*(up*cos(angle)+wide*sin(angle))))
    if j==0:relax.update(ring+boundary)
    bridge(last,ring,suede,j,len(stations))
    last=ring
   cap(last,suede)
  web=[ring[19]]+[add(g(.05,7.04,1.84*i)) for i in [-1,0,1]]+[ring[9]]
  for i in range(4):
   k=i*2
   boundary=ring[k:k+3]+[web[i+1],ring[16-k],ring[17-k],ring[18-k],web[i]]
   z=(i-1.5)*1.91
   radius=[.932,.959,.884,.785][i]
   length=[6.52,7.04,6.71,5.46][i]
   stations=[]
   x,y=(.19 if ride else .25*(z/3)**2),7.54-.51*(z/3)**2-.17*z/3
   for j,(fraction,scale) in enumerate([(.13,1),(.36,.92),(.12,.95),(.22,.837),(.11,.78),(.06,.64),(.06,.16)]):
    if ride:
     angle=[
      [.18,.23,.76,1.55,1.77,1.94,2.16],
      [.18,.31,1.08,1.63,1.84,2.03,2.12],
      [.18,.29,1.01,1.49,1.76,1.91,2.14],
      [.14,.15,.52,.99,1.4,1.67,1.87]
     ][i][j]
    else:angle=([.05,.13,.32,.54,.70,.8,.88][j]+.114*i)*(0 if rest else .76 if idle else 1.15)
    x+=fraction*length*sin(angle);y+=fraction*length*cos(angle)
    stations.append((x,y,z*(1+(.18 if rest else .017)*j/6),scale*radius))
   digit(boundary,stations)
  thumb=[palmloops[j][i] for j,i in [(2,0),(3,0),(4,0),(4,19),(4,18),(3,18),(2,18),(2,19)]]
  if ride:
   stations=[(.91,3.53,-4.45,1.23),(2.28,3.19,-4.89,1.13),(4.39,3.56,-4.91,1.02),(6.12,3.64,-4.64,.91),(7.08,4.17,-4.48,.79),(7.33,4.62,-4.36,.24)]
  else:
   stations=[(.74,4.11,-4.47,1.22),(1.46,5.13,-5.19,1.11),(2.03,6.82,-5.53,.98),(2.42,8.33,-5.47,.89),(2.56,9.15,-5.34,.71),(2.59,9.46,-5.25,.22)]
  digit(thumb,stations,True)
  gloves.append((gloveStart,len(pts)))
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
 if rest:
  A,B=[pts[l:r] for l,r in gloves]
  error=max((V((-a[0],a[1],a[2]))-V(b)).length for a,b in zip(A,B))
  assert len(A)==len(B) and error<.000001
 if mode=='Ride':
  for l,r in gloves:
   def local(p):
    delta=V((p[0],p[2],-p[1]))*100
    return (124.13-delta.y,-51.7-delta.z,abs(delta.x)-34)
   for j in range(6):
    lo,hi=[(0,143),(143,199),(199,255),(255,311),(311,367),(367,415)][j]
    pts2=[local(p) for p in pts[l+lo:l+hi]]
    # Signed Chebyshev clearance from the rubber grip in bike.ts,
    # measured on each glove patch in centimetres, not soft-body pressure.
    gap=min(max(abs(x-4.13)-2.35,abs(y-7.3)-2.6,abs(z)-9) for x,y,z in pts2)
    print("Grip clearance",l,j,round(gap,3))
    assert -.06<gap<.6, (l,j,gap)
 # Model the muzzle into the face and pull the cheek rim around the profile.
 def cheek(y,w,d,z,u):
  a=tau*(u-.5)
  x=w*sin(a)*(.943 if y<162 else .97)
  return face(x,y,z-d*cos(a)-max(0,cos(a))*1.53*exp(-((y-162)/2.3)**2-(x/1.59)**2))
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
  # Lineman's waist cinch, inset clasp and leather fuse wallet.
  saddle=(761,752,258,66);leather=(764,830,249,182)
  sweep([[body(w*sin(a*pi/24),y+sin(a*pi/24)*1.42,-d*cos(a*pi/24)+.48) for a in range(48)]
    for y,w,d in [(107,10.4,7.28),(106.2,13.67,10.12),(102,15.13,11.06),(101.73,12.42,8.88)]],saddle)
  # An indigo fabric waist facing behind the brass belt.
  sweep([[body(w*sin(a*pi/24),y+sin(a*pi/24)*1.42,-d*cos(a*pi/24)+.43) for a in range(48)]
    for y,w,d in [(111.8,10.75,8.45),(110.73,11.76,9.21),(108.64,11.66,9.15),(107,12.52,9.71),(105.5,13.27,9.87)]],(257,764,240,52))
  def wallet(x,y,z,width,deep,height,tilt):
   rows=[]
   for f,k in [(0,.74),(.07,.94),(.18,1),(.6,1),(.73,1.08),(.96,1), (1,.82)]:
    row=[]
    for i in range(24):
     a=i*tau/24
     def corner(c):return math.copysign(abs(c)**.43,c)
     dx=corner(sin(a))*k*width
     dz=corner(cos(a))*k*deep
     row.append(body(x+dx*cos(tilt)+dz*sin(tilt),y+height*f-dx*.13,z+dz*cos(tilt)-dx*sin(tilt)))
    rows.append(row)
   sweep(rows,leather)
  wallet(10,92,10.37,6.83,3.57,13.83,.59)
  wallet(3.6,101.53,-10.2,3.54,1.4,5.42,-.24)
  hair=(519,264,496,242);gilt=(520,759,224,246);red=(520,524,496,218)
  def breeze(x,y,z):
   wind=max(0,(167-y)/24)**2
   depth=wind*(12*fast+8*abs(bank)+5*bool(walk))
   return face(x+wind*(5*bank+1.3*breath+2.8*walk),y+.38*depth,z+depth)
  def curl(rows,angle=0,tone=hair):
   result=[]
   for i in range(len(rows)-1):
    for step in range(3):
     f=step/3
     x,y,z,r=[b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*b-3*c+d-a))) for a,b,c,d in zip(rows[max(i-1,0)],rows[i],rows[i+1],rows[min(i+2,len(rows)-1)])]
     result.append([breeze(x+r*(l*cos(angle)-m*sin(angle)),y,z+r*(l*sin(angle)+m*cos(angle)))
      for l,m in [(-1,0),(-.64,-.29),(-.21,-.47),(.42,-.41),(.85,-.19),(1,0),(.61,.29),(-.57,.32)]])
   x,y,z,r=rows[-1]
   result.append([breeze(x+.07*cos(j*pi/4),y,z+.07*sin(j*pi/4)) for j in range(8)])
   sweep(result,tone)
  # Deep violet undercut. Keep behind eye line and cheeks.
  under=(520,411,488,89)
  for rs in [[(182.3,.6,1,0),(181,5.53,6.27,0),(178,9.2,10.67,0),(174,11.78,12.5,0),(171.21,11.98,12.29,.58)],
    [(178,7,7,3),(171,11.56,10.23,3.36),(164,11.45,8.59,4.73),(157,9.43,6.39,6),(154,5.27,3,6.32)]]:
   sweep([[face(w*sin(a*pi/16),y,z-d*cos(a*pi/16)) for a in range(32)] for y,w,d,z in rs],under)
  # Short feathered nape. Separate swept tips with asymmetric gaps.
  for i in range(17):
   a=.924+i*.277
   x,z=sin(a),-cos(a)
   b=sin(i*2.49)
   h=153.6+4.6*b+2.3*max(0,-x)-3.5*max(0,x)
   curl([(-3+x*2.5,181.9,z*3,2.7),(x*10.33-1.1,177+b,z*11.08,3.71),
    (x*12.42,169,z*13.24,3.73+.37*b),(x*12.74+1.62,162+b*1.18,z*12.85,2.98),
    (x*(11.74+b)+2.33,h+2.53,z*12.2,1.72),(x*(14.6+1.8*b)+3.31,h-1.3+b*.86,z*14.3,0)],a,(520,282+int(13*b),486,211))
  # Shorter outer tier with a swept part. A dozen locks cross the nape layer.
  for i in range(12):
   a=1.05+i*.362
   x,z=sin(a),-cos(a)
   b=sin(4.16*i+.9)
   curl([(-3,182.1,0,1.7),(x*9-1.7,179.2+b,z*9.3,3.7),
    (x*12.87,173.37,z*13.9,3.2),(x*13.67+1.4,166.1+b*2,z*14.22,2.47),
    (x*(16.5+b*1.26)+3.5,163+4.1*b,z*16.28,0)],a,(521,289+int(b*20),487,190))
  # Uneven fringe. The shortest strand opens above the amber eye.
  for i in range(8):
   if i==0:
    curl([(-4.82,181.62,-5,1.8),(-8.54,178.26,-7.63,2.54),(-10.53,175.13,-9.39,2.67),
     (-11.56,172.9,-8.39,1.51),(-15.36,171.8,-7.43,0)])
    continue
   x=-10.47+3*i
   tip=[167.18,170.23,166.86,165.13,168.82,169.21,160.4][i-1]
   curl([(-4.82+i*.68,181.62,-5,1.8),(.58*x-3.4,178.26,-10.29+.026*x*x,3.07),
    (x-1.29,174.46,-12.95+.034*x*x,2.87),(x+.51,171.8,-13.09+.038*x*x,2.16),
    (x+1.21,tip+1.53,-13.3+.036*x*x,.78),(x+.93+.6*sin(i),tip,-13.5+.037*x*x,0)],0,(520,281+int(13*cos(i)),490,212))
  # Side wisps, loose forelock and a stray arc breaking the crown.
  curl([(3,179,-5,1),(9,173,-9,2.9),(10.6,166,-8.9,2.13),(10,159,-8.47,1.29),(7.2,154,-9.94,0)])
  curl([(5,178,-4,.91),(11.6,169,-7,1.51),(12,159,-5.9,1.24),(14.8,153,-5.8,.75),(16.6,150.8,-7.8,0)])
  curl([(-5,178,-4,1),(-9,171,-9,1.7),(-9.6,164,-8.9,1.13),(-8,158,-9.1,.64),(-6.3,156.8,-10,0)])
  curl([(-3,179,-2,1),(-3.7,183,-2,.53),(-1.1,184.3,-3,.54),(6.3,183.2,-4.5,.26),(9.3,180.8,-6.5,0)])
  for i in range(2):
   tube([(face(8.81+i*.47,173-i*2,-10.64),.41,.34),(face(12,172.4-i*1.8,-8.82),.47,.39),(face(14.07,171.4-i*1.8,-6.12),.44,.35)],gilt)
  # One worn brass return cable on the rear belt.
  tube([(body(7+j*.84,102-sin(j*pi/10)*9,12.4-.6*j+sin(j*pi/10)*5),.33,.32) for j in range(11)],gilt)
  # Iris-shaped receiver and a fine wire tracing the jaw.
  for level,r in enumerate([4.08,3.33,2.72,1.91,1.14]):
   tube([(face(-12,166,-9-.46*level-k*.6),r,r) for k in (0,1)],gilt if level%2==0 else hair,18)
  for i in range(3):
   tube([(face(-12,166,-10),.45,.48),(face(-16-i*2,171-i,-8),.38,.4),(face(-18-i*2,177-i*1.68,-6),.26,.3)],gilt)
  tube([(face(-12,163,-10),.38,.38),(face(-14,159,-9),.37,.37),(face(-13,156,-8),.78,.79),(face(-12,153,-7),.12,.14)],gilt)
  # Cloth scarf wreathed around the collar and carried over one shoulder.
  sweep([[body(-w*sin(j*pi/18),y+1.7*sin(j*pi/9),d*cos(j*pi/18)) for j in range(36)] for y,w,d in
    [(152.5,5.76,5.43),(151,8.48,7.39),(149,9.94,9.21),(147.5,9.36,8.78),(146.37,11.72,10.53),(145,12.6,9.67)]],red)
  knot=body(5.83,146.6,7)
  lining=(546,579,391,108)
  tube([(knot+X*(k*2.39),3.52-1.42*abs(k),3.26-1.15*abs(k)) for k in (-1,0,1)],lining,12)
  for i in range(2):
   path=[]
   for j in range(19):
    t=j/18
    y=150-t*(53-9*i)+6.14*sin(t*7+i)+breath*2*t
    anchor=knot
    tail=sin(t*8+i)
    wind=fast+abs(bank)
    location=anchor+V((t*(38-19*i+bank*48+tail*6),(-28+24*wind+i*8)*t+(6*tail+7*bank)*t,(49+36*wind)*t)) if ride else body(6+t*(47-i*13+8*walk+6*breath),y+6*walk*t,6+t*(22+25*bool(walk))+6*sin(t*5))
    # Tail roots remain seated below the nape in every pose.
    location=location.lerp(knot,max(0,1-4*t)**2)
    path.append((location,min(2+26*t,(6.4-i*1.27)*(1-.88*t**7)),.73))
   tube(path,lining)
 return pts,faces,tex

modes=['Basis','Idle','Inhale','Ride','Rush','BankR','BankL','Left','Right','PassingR','PassingL']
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
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Specular IOR Level'].default_value=0
shader.inputs['Roughness'].default_value=1
if not clay:
 tree=mat.node_tree
 node=tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(here/'enamel.png'))
 node.image.pack();node.interpolation='Closest'
 tree.links.new(node.outputs[0],tree.nodes.get('Principled BSDF').inputs[0])
 bpy.ops.wm.save_as_mainfile(filepath=str(here/'NightHunter.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'hunter.glb'),export_animations=False,export_morph=True,export_morph_normal=True)
