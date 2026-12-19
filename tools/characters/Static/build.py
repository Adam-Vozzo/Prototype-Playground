"""Static / cherry noise. Run with Blender --background --factory-startup -P build.py.
Paper coordinates x, y down, depth towards viewer. Local matrices stored for both poses.
"""
from math import sin,cos,tau,pi,sqrt,exp,acos
from mathutils import Vector as V, Matrix as M
from functools import lru_cache
from pathlib import Path
import bpy, bmesh, random
random.seed(514)
here=Path(__file__).resolve().parent
out=here.parents[2]/'src/prototypes/characters/Static.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.render.fps=30
sc.frame_start=0
sc.frame_end=120
sc.view_settings.view_transform='Standard'
def world(p):return V((p[0]-512,-p[2],1509-p[1]))/250
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
I=M.Identity(3)
def rx(a):return M.Rotation(a,3,'X')
def ry(a):return M.Rotation(a,3,'Y')
def rz(a):return M.Rotation(a,3,'Z')
def clamp(x):return max(0,min(1,x))
def unit(p):return V(p).normalized()
def basis(a,b,c):return M([a,b,c]).transposed()
def tangent(w,f=Z):
    w=unit(w)
    a=unit(w.cross(f if abs(w.dot(f))<.99 else X))
    return basis(a,w,a.cross(w))
@lru_cache(None)
def rgb(c):return V([((x/255+.055)/1.055)**2.4 if x>10 else x/3294.6 for x in bytes.fromhex(c)]) if isinstance(c,str) else V(c)
def color(c):return rgb(c) if isinstance(c,str) else c
def mix(a,b,t):return color(a).lerp(color(b),clamp(t))
def shade(c,t):return color(c)*t
def ctrl(n,p=None):
    ob=bpy.data.objects.new(n,None)
    ob.empty_display_size=.01;ob.parent=p
    sc.collection.objects.link(ob)
    return ob
root=ctrl('STATIC')
body=ctrl('Breath',root)
head=ctrl('Tempo',body)
pigment=bpy.data.materials.new('Gouache')
pigment.use_nodes=True
pigment.use_backface_culling=False
bs=pigment.node_tree.nodes.get('Principled BSDF')
node=pigment.node_tree.nodes.new('ShaderNodeVertexColor')
node.layer_name='COLOR_0';node.location=(-430,200)
pigment.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
# A packed, tileable fibre-and-abrasion map supplies the worn twill finish.
# Both the normal and unlit viewers use the mesh colour under this pigment.
import numpy as np
def weathered():
    n=384
    rng=np.random.default_rng(344)
    g=rng.normal(.88,.041,(n,n))
    y,x=np.mgrid[0:n,0:n]
    g+=.018*np.sin((x*97+y*128)/n*tau)+.014*np.sin((x*75-y*69)/n*tau)
    for _ in range(440):
        x0,y0=rng.integers(0,n,size=2)
        for i in range(rng.integers(2,15)):
            d=rng.normal(.8,2.5)
            x1=int(x0+d)%n;y1=int(y0-d+rng.normal(0,2))%n
            g[y1,x1]*=rng.uniform(.42,.98)
    for _ in range(29):
        x0,y0=rng.integers(0,n,size=2)
        for i in range(rng.integers(18,104)):
            if rng.random()<.54:g[int((y0+i*.42)%n),int((x0+i)%n)]*=rng.uniform(.61,.95)
    image=bpy.data.images.new('Twill • scuffed',n,n,alpha=False)
    image.colorspace_settings.name='sRGB'
    image.pixels.foreach_set(np.dstack([g,g,g,np.ones_like(g)]).clip(.05,1).astype(np.float32).ravel())
    image.pack()
    mat=pigment.copy();mat.name='Washed twill'
    nt=mat.node_tree
    c=next(x for x in nt.nodes if x.type=='VERTEX_COLOR')
    c.location=(-760,100)
    tex=nt.nodes.new('ShaderNodeTexImage');tex.image=image;tex.location=(-800,480)
    mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    mix.location=(-350,320)
    nt.links.new(tex.outputs[0],mix.inputs[1]);nt.links.new(c.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    return mat
fabric=weathered()
groups={}
def group(n,parent=body):
    global bag
    if n not in groups:groups[n]=[[],[],[],[],[],parent]
    bag=groups[n]
def frame(p=(0,0,0),a=I,t=None,b=None):
    global xf
    xf=lambda v:(V(p)+a@v,V(p if t is None else t)+(a if b is None else b)@v)
frame()
def geo(vs,fs,c,smooth=False):
    v,t,f,co,sm,_=bag
    offset=len(v)
    for i,pt in enumerate(vs):
        p,q=xf(V(pt))
        v.append(world(p));t.append(world(q))
        co.append((*color(c[i] if isinstance(c,list) else c),1))
    for face in fs:
        f.append(tuple(i+offset for i in face));sm.append(smooth)
def shell(rows,c,smooth=False,loop=False,caps=True):
    k=len(rows[0]);n=len(rows)
    faces=[]
    for i in range(n-1+int(loop)):
        a=i*k;b=(i+1)%n*k
        for j in range(k):
            m=(j+1)%k
            faces.append((a+j,a+m,b+m,b+j))
    if caps and not loop:faces+=[tuple(range(k)),tuple(range(k*(n-1),k*n))]
    geo([v for row in rows for v in row],faces,c,smooth)
def loft(rows,c,k=20,smooth=False):
    shell([[(x+a*cos(tau*i/k),y,d+b*sin(tau*i/k)) for i in range(k)] for x,y,d,a,b in rows],c,smooth)
def ell(p,r,c,k=12,Q=I):
    rings=[]
    for j in range(9):
        h=(j+.01)*pi/8.02
        rings.append([V(p)+Q@V((r[0]*sin(h)*cos(tau*i/k),r[1]*cos(h),r[2]*sin(h)*sin(tau*i/k))) for i in range(k)])
    shell(rings,c,True)
def tube(path,r,c,k=9,smooth=False,loop=False):
    path=list(map(V,path));n=len(path);rows=[];old=None
    for i,p in enumerate(path):
        d=unit(unit(path[(i+1)%n if loop else min(i+1,n-1)]-p)+unit(p-path[i-1 if loop else max(0,i-1)]))
        if not old:Q=tangent(d)
        else:Q=old.rotation_difference(d).to_matrix()@Q
        old=d
        a=r[i] if isinstance(r,list) else r
        b=a if isinstance(a,tuple) else (a,a)
        rows.append([p+Q@V((b[0]*sin(tau*j/k),0,b[1]*cos(tau*j/k))) for j in range(k)])
    shell(rows,c,smooth,loop)
def tile(p,r,c,Q=I):
    shell([[V(p)+Q@V((r[0]*x,r[1]*y,r[2]*z)) for x,y in [(-1,-1),(-1,1),(1,1),(1,-1)]] for z in [-1,1]],c)
def beam(a,b,w,h,c,f=Z):
    a,b=V(a),V(b);tile((a+b)/2,(w/2,(a-b).length/2,h/2),c,tangent(b-a,f))
def plate(points,base,h,c):
    shell([[(x,y,d) for x,y in points] for d in (base,base+h)],c)
def eyelet(p,a,b,r,c,Q=I,k=18):
    tube([V(p)+Q@V((a*sin(i*tau/k),b*cos(i*tau/k),0)) for i in range(k)],r,c,6,False,True)
skin='d4926d';warm='e7aa81';shadow='844d40'
metal='d7bcae';steel='88726b';spark='fff4e6'
ink='201920';tar='29242c';ash='46393f';leather='372d35';linen='d9bfb0';black='16131a';hot='e34277'
sides=(-1,1)

def interp(rows,y):
    if y<=rows[0][0]:return rows[0][1:]
    for a,b in zip(rows,rows[1:]):
        if y<=b[0]:
            t=(y-a[0])/(b[0]-a[0])
            return [i+(j-i)*t for i,j in zip(a[1:],b[1:])]
    return rows[-1][1:]
# Jaw, socket and inset lids. Surface detail follows a common cross section.
H=(417,114,49)
Qh=rz(-.222)@ry(-.342)@rx(-.26)
frame(H,Qh,(450,112,3),I)
group('Jaw and brow',head)
face=[(-70,18,26,-8),(-58,52,47,-6),(-32,68,66,-5),(-10,71,73,-4),(9,68,73,-4),(25,64,72,-4),(39,59,68,-1),(52,52,60,6),(67,41,49,12),(78,22,32,25),(89,5,12,41),(92,1,2,49)]
def sd(x,y):
    a,b,d=interp(face,y)
    return d+b*(max(.001,1-abs(x/a)**2.35))**(1/2.35)
rows=[];cs=[]
for y,a,b,d in face:
    row=[]
    for i in range(64):
        t=tau*i/64;x=a*sin(t)
        row.append((x,y,sd(x,y) if cos(t)>0 else d+b*cos(t)))
        cs.append(shade(mix(skin,shadow,(abs(x)-48)/45),.64 if y<0 else .82 if y>78 else 1))
    rows.append(row)
shell(rows,cs,True)
def mark(points,c,h=.7):
    # Small inset strips follow the temple curve.
    vv=[(x,y,sd(x,y)+h) for x,y in points]
    shell([[(x,y,z-1.8) for x,y,z in vv],vv],c)
def line(pts,r,c,h=.8):tube([(x,y,sd(x,y)+h) for x,y in pts],r,c,7,True)
for s in sides:
    # Interpolate narrow graphic crescents across cheek.
    group('Sour cherry • gaze',head)
    def lid(rows,c,h):
        pts=[]
        for x,u,v in rows:pts.append([(x*s,y,sd(x*s,y)+h+a) for a,y in [(0,u),(0,v),(-1.7,v),(-1.7,u)]])
        shell(pts,c)
    lid([(9,22,23),(17,15,21),(26,11,19),(38,8,19),(44,6,18),(52,1,15),(59,-5,9)],'9e5c4b',.7)
    lid([(11,25,25.2),(18,19,24),(26,16,24),(34,12,24),(41,10,23),(47,7,21),(52,5,17),(55,3,11)],ink,1.4)
    lid([(12,25,25.1),(20,20,23.5),(28,17,22.5),(36,13,22.5),(42,11,21),(48,8,18),(51,8,13)],'ffe9d6',1.9)
    for off,c,rr in [(2.3,'3b1521',8),(2.85,'e33861',6.4),(3.3,'421422',3.15)]:
        lid([(s0+37,15-sqrt(max(.04,rr*rr-s0*s0)),15+sqrt(max(.04,rr*rr-s0*s0))) for s0 in [rr*sin(pi*j/14) for j in range(-7,8)]],c,off)
    lid([(9,26,26.3),(16,17,21.5),(24,13,18.5),(34,10,15),(44,6,11.5),(50,3,12),(56,-.5,12),(63,-7,-6.8)],'1b121e',4.1)
    for pts in [[(48,14),(60,9),(51,17)],[(46,19),(55,19),(48,16)],[(40,21),(44,26),(44,20)]]:
        mark([(s*x,y) for x,y in pts],ink,3)
    ell((s*34,15.7,sd(34,15.7)+4.4),(1.,1.,.6),spark)
    lid([(5,15,19),(14,7,11),(24,1,5),(37,-5,-2),(50,-10,-9.7)],leather,1.9)
    group('Helix • hardware',head)
    ell((s*67,22,0),(11,25,13),skin,Q=rz(.27*s))
    ell((s*70,21,7),(8,15,5),shadow,Q=rz(.27*s))
    tube([(s*(x-2),y+4,d+2) for x,y,d in [(63,16,10),(70,9,10),(78,4,6),(77,17,10),(73,25,9),(69,31,8)]],[2,4,3,3,4,2],skin)
    tube([(s*71,19,12),(s*66,23,14),(s*68,32,9)],[3,3,1],warm)
    for x,y in [(66,43),(71.5,39)]:eyelet((s*x,y,4),3,6,1.42,metal,ry(s*.9))
group('Expression',head)
for x,y in [(37,-4)]:
    line([(x-1,y-5),(x+2,y),(x+4,y+4)],1.22,metal,3)
    ell((x,y-5,sd(x,y-5)+3),(1.65,1.7,1.7),spark)
geo([(-6,44,sd(-6,44)-2),(0,23,sd(0,23)),(6,45,sd(6,45)-2),(0,48,sd(0,48)),(-1,42,81)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,3,2,1)],[skin,skin,warm,shadow,warm])
line([(-16,57),(-7,59),(0,58.8),(9,59.7),(16,58.5)], [.44,.95,1,.76,.47],'523029')
for x in (-11,1):
    ell((x,65,sd(x,65)+.7),(2.5,2.6,2.5),steel)
    ell((x-.55,64,sd(x,65)+2.6),(1.2,1.2,1.1),spark)
# All short hair is authored in the same space as the skull. Both
# the performance and neutral pose transform the finished sculpture.
from sys import path as module_path
module_path.insert(0,str(here))
from hair import sculpt
module_path.pop(0)
group('Mint • crown',head)
hair_edges,hair_faces=sculpt(geo,face,interp,mix,shade)

C=V((445,302,0))
Qt=rz(.1)@ry(.35)
def torso():frame(C,Qt,(450,299,0),I)
torso()
group('Monitors')
# Neck and traps under the collar.
loft([(-29,-152,32,21,26),(-13,-107,17,27,33),(-4,-57,3,27,32),(0,-40,2,40,40),(0,-21,1,78,46),(0,3,0,84,40)], [shade(skin,b) for b in (.5,.72,.93,.8,.55,.33) for i in range(20)],smooth=True)
tube([(70*sin(j*pi/24),-74+4*sin(j*pi/24),-67*cos(j*pi/24)) for j in range(-14,15)],(11,8),ink,12,True)
for s in sides:
    p=V((s*45,-31,117))
    d=unit((s*.88,.25,.495))
    tube([(s*68,-72,9),(s*62,-73,42),(s*54,-68,81),p+d*4],8,tar,12,True)
    for u,v,w,z,c in [(-28,-9,28,35,ink),(-9,0,35,36,leather),(0,7,36,35,steel),(7,17,35,32,tar),(17,21,32,22,ash),(21,23,17,17,metal),(23,27,17,13,steel),(27,31,9,8,tar),(31,33,5,6,steel)]:
        tube([p+d*u,p+d*v],[w,z],c,32,True)
    ell(p+d*34,(2,2,2),spark)
# The two thin tails start behind the ears. Match the first rows to the
# skull in both poses, then drape the free ends over the monitor housings.
def drape(s,neutral):
    origin,turn=(V((450,112,3)),I) if neutral else (V(H),Qh)
    path=[origin+turn@V((s*x,y,z)) for x,y,z in [(76,-21,-20),(78,14,-21),(70,56,-10)]]
    if neutral:
        draped=[(82,222,41),(86,290,149),(88,396,170)] if s<0 else [(82,205,85),(88,283,177),(88,396,170)]
        path+=[V((450+s*x,y,z)) for x,y,z in draped]
    elif s<0:path+=[V(p) for p in [(371,216,79),(367,302,155),(358,395,155)]]
    else:path+=[V(p) for p in [(506,205,102),(520,284,155),(531,392,151)]]
    pts=[]
    for j in range(len(path)-1):
        a,b,c,d=path[max(0,j-1)],path[j],path[j+1],path[min(len(path)-1,j+2)]
        for k in range(5):
            t=k/5
            pts.append(b+(c-a)*(.5*t)+(2*a-5*b+4*c-d)*(.5*t*t)+(-a+3*b-3*c+d)*(.5*t*t*t))
    return pts+[path[-1]]
for s in sides:
    # Parallel frames for each path keep the thin cross section intact.
    for neutral in (False,True):
        path=drape(s,neutral)
        name='Mint tail '+str(s)
        bag=[[],[],[],[],[],body]
        frame()
        tube(path,[(5.9-1.4*j/30,4.7-1.4*j/30) for j in range(31)],'b6b79e',12,True)
        a=path[-1];d=unit(a-path[-2])
        tube([a-d*3,a,a+d*25,a+d*28],[4.3,5,5,4],metal,12,True)
        tube([a+d*28,a+d*30],4,ink,12)
        if neutral:groups[name][1]=bag[0]
        else:groups[name]=bag
torso()
group('Distressed tank')
shirt=[(-70,55,55),(-61,80,62),(-47,103,67),(-30,119,71),(10,125,83),(59,116,87),(96,106,82),(134,98,77),(161,102,77),(175,105,81),(185,98,78),(201,109,83),(216,104,80),(233,117,89),(252,112,86),(273,128,93),(286,125,90),(306,138,100),(321,136,97),(342,149,108),(358,150,107),(365,146,102)]
# Cut both openings out of the shirt. Front and back use the same side
# seams below the arms and the same shoulder seams above them. The facing
# is a turned extension of each edge, including the inside of the garment.
tank_sharp=set()
def tank():
    global xf
    v,t,f,co,sm,_=bag
    def add(p,c,shift=0):
        v.append(world(C+Qt@p));t.append(world(V((450,299,0))+p-Z*shift))
        co.append((*color(c),1.))
        return len(v)-1
    def face(*ids):
        f.append(ids);sm.append(True)
    def crease(i,j):tank_sharp.add(tuple(sorted((i,j))))
    n=40; center=n//2; left=center-6; right=center+6
    # y, half width, half depth, distance to cut edge, edge depth
    pattern=[(-54,139,56,139,0),(-50,136,65,136,23),(-38,131,70,129,40),
             (-18,125,76,117,52),(9,125,83,107,56),(30,122,85,99,55),
             (59,116,87,95,50),(82,110,84,92,41),(99,105,82,92,28),
             (109,103,80,94,15),(113,97,80,97,0)]
    last=len(pattern)-1
    pattern+=[(y,a,b,a,0) for y,a,b in shirt if y>=134]
    panels={}
    for side in (1,-1):
        panel=[]
        for i,(y,a,b,edge,opening) in enumerate(pattern):
            row=[]
            for j in range(n+1):
                # Stitch at the shoulder and down each flank. The central
                # elliptical neckline and the two armholes stay open.
                if side<0 and ((i==0 and not left<j<right) or (i>=last and j in (0,n))):
                    row.append(panels[1][i][j]);continue
                u=(j-center)/center
                theta=u*pi/2
                x=sin(theta);z=cos(theta)*side
                fade=clamp((y-113)/95)
                h=y+fade*(-7*2*x*z+4.3*cos(3*(theta if side>0 else pi-theta)+1.32*i))
                px=x*a+fade*17; pz=b*z
                shift=0
                if i<last:
                    # Keep the printed area on the same ellipse. Turn the
                    # outer part of the panel around the deltoid.
                    edge_u=clamp((abs(u)-.42)/.58)
                    ease=clamp((30-y)/80)
                    cut=acos(opening/b)
                    px=edge*((1-ease)*sin(u*cut)/sin(cut)+ease*u)
                    pz=side*b*cos(u*cut)
                    h+=edge_u**2*clamp((30-y)/65)*(6 if u<0 else 12)
                    if i<=2:
                        blend=(1,.56,.16)[i]
                        along=clamp((abs(u)-.3)/.7)
                        neck=sqrt(max(0,1-(u/.3)**2))
                        pz=pz*(1-blend)+side*blend*(opening+neck*(50-.78*opening))
                        h+=blend*(4*along-5+neck*(10 if side>0 else 0))
                    shift=(13 if u<0 else -19)*edge_u*clamp((113-y)/65)
                    pz+=shift
                light=1-.13*abs(x)+.04*sin(2*theta+i)-.22*clamp((5-y)/52)
                if y>161:light*=1.12 if i%2 else .64
                row.append(add(V((px,h,pz)),shade('372c34',light),shift))
            if i:
                for j in range(n):
                    face(panel[-1][j],row[j],row[j+1],panel[-1][j+1])
                    if y in (175,201,233,273,306,358):crease(row[j],row[j+1])
            panel.append(row)
        panels[side]=panel
    front,back=panels[1],panels[-1]
    def roll(bound,profile,offset):
        prev=bound
        for a,b,c,hard in profile:
            row=[]
            for idx in bound:
                delta=offset(idx,a,b)
                k=len(v)
                v.append(v[idx]+world(C+Qt@delta)-world(C))
                t.append(t[idx]+world(delta)-world(V()))
                co.append((*color(c),1.))
                row.append(k)
            for j in range(len(row)):
                face(prev[j-1],prev[j],row[j],row[j-1])
                if hard:crease(row[j-1],row[j])
            prev=row
    for s in sides:
        bound=[row[0 if s<0 else n] for row in front[:last+1]]+[row[0 if s<0 else n] for row in back[last-1:0:-1]]
        # Tangent in the local y-z plane gives the inward direction on
        # both long edges and through the tight curve below the arm.
        inward={}
        for j,k in enumerate(bound):
            d=t[bound[(j+1)%len(bound)]]-t[bound[j-1]]
            inward[k]=unit(V((0,-d.y,d.z)))
        roll(bound,[(3.5,-.6,ash,False),(6,0,'51434a',True),(7,2,'463a43',False),
                    (7,5,tar,True),(5,7,ink,False),(-1,6,'1e1920',True)],
             lambda k,x,r:s*x*X+r*inward[k])
    neck=front[0][left:right+1]+back[0][right-1:left:-1]
    def collar(k,h,r):
        dr=t[k]-world(V((450,299,0)))
        return unit(V((dr.x,0,-dr.y)))*r-Y*h
    roll(neck,[(3,1,tar,True),(10,1,'41353d',False),(13,.3,ash,True),
               (13,-3,ink,True),(3,-4,ink,False),(-5,-4,tar,False)],collar)
    edge=front[-1]+back[-1][-2:0:-1]
    roll(edge,[(2,0,tar,True),(3,-3,ink,True),(-2,-3,ink,True)],
         lambda k,h,r:collar(k,-h,r))
tank()
def depth(x,y):
    a,b=interp(shirt,y);x-=17*clamp((y-108)/98)
    return b*sqrt(max(.03,1-(x/a)**2))
group('Screenprint • blood orange')
# Cut stencils sit on both faces of the fabric.
for side in (1,-1):
    def paint(points,c,h=1):
        def lift(x,y):return (x,y+103,side*(depth(x,y+103)+h))
        n=len(points)
        x0=sum(p[0] for p in points)/n
        y0=sum(p[1] for p in points)/n
        v=[lift(x0,y0)]
        f=[]
        for x,y in points:v.append(lift(x,y))
        for j in range(n):f.append((0,1+j,1+(j+1)%n))
        geo(v,f,c)
    def inkdisc(x,y,w,r,c,h):
        paint([(x+w*sin(tau*i/14),y+r*cos(tau*i/14)) for i in range(14)],c,h)
    for i in range(5):
        a=tau*i/5+.05
        def petal(x,y):return (cos(a)*x-sin(a)*y+4,sin(a)*x+cos(a)*y+1)
        paint([petal(x,y) for x,y in [(0,-8),(-16,-17),(-24,-29),(-26,-48),(-24,-57),(-22,-50),(-18,-66),(-12,-63),(-8,-77),(-1,-69),(6,-79),(12,-67),(18,-71),(24,-57),(21,-52),(25,-55),(26,-37),(21,-25),(12,-15)]],hot,2.5)
        for j in range(31):
            x,y=petal(random.uniform(-22,22),random.uniform(-68,-8))
            r=random.uniform(.16,2.2)
            inkdisc(x,y,r,r*1.3,tar,3)
    inkdisc(12,12,31,29,tar,3.7)
    inkdisc(12,31,19,12,tar,4.1)
    inkdisc(15,12,25,24,hot,4.4)
    for x in (-4,28):
        inkdisc(x,5,11,14,tar,5.2)
    for x in (1,8,15,22):
        paint([(x-3,26),(x+3,26),(x+2,39),(x-2,38)],hot,5.3)
    for x in (-4,-1,2):
        inkdisc(13+x,20+abs(x),2.5,4,ink,5.5)
# Leather shoulder sling, strap hardware and headphone jack.
group('Suspension • strap')
frame()
def buckle(p,w,h,axis=Y,n=Z):
    Q=tangent(axis,n)
    for s in sides:
        beam(V(p)+Q@V((w*s,h+1,0)),V(p)+Q@V((s*w,-h-1,0)),4.6,4.5,metal,n)
        beam(V(p)+Q@V((w+1,h*s,0)),V(p)+Q@V((-w-1,h*s,0)),4.4,4.5,metal,n)
def ribbon(path,w,h,c):
    rows=[]
    for i,p in enumerate(path):
        d=unit(V(path[min(len(path)-1,i+1)])-V(path[max(0,i-1)]))
        a=unit(X-d*d.x);b=a.cross(d)
        rows.append([V(p)+a*w*x*.5+b*h*y*.5 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    shell(rows,c)
def shoulder_sling():
    # A channel round the flank of the trousers. Transport the leather
    # width along the torso, keeping the flat side against the cloth.
    global xf
    anchor=[(459,583,180),(497,573,132),(527,471,105)]
    flank=[(370,582,-99),(336,630,-113),(302,650,-110),(278,661,-84),(258,668,-51),(249,676,-15),(245,690,28),(245,704,68),(249,721,105),(254,733,139),(253,740,160),(245,743,173),(231,745,179),(216,746,182)]
    # The upper strap is patterned in garment space so it stays over
    # the shoulder seam in both poses. The pin stays on the instrument.
    arch=[(78,64,81),(85,17,76),(91,-16,71),(93,-36,62),(94,-49,48),
          (95,-59,25),(95,-61,2),(94,-61,-24),(94,-55,-46),
          (93,-46,-62),(89,-27,-77),(80,6,-88),(68,64,-91),
          (48,124,-91),(25,211,-99)]
    straight=[(x+12*clamp((10-j)/3),y+(10 if j<5 else 0),z+min(0,z*.13)) for j,(x,y,z) in enumerate(flank)]
    route=anchor+[C+Qt@V(p) for p in arch]+flank
    rest=anchor+[V((450,299,0))+V((x,y,z+3*clamp((105-y)/90))) for x,y,z in arch]+straight
    extra=len(arch)-7
    def make(path,lateral):
        rows=[]
        last=None
        for i,p in enumerate(path):
            d=unit(V(path[min(i+1,len(path)-1)])-V(path[max(i-1,0)]))
            if i<10+extra:
                width_axis=lateral if 3<=i<=extra+8 else X
                a=unit(width_axis-d*d.dot(width_axis))
            elif i>=16+extra:
                a=unit(Y-d*d.y)
                if last.dot(a)<0:a=-a
            else:
                normal=V(((p[0]-431)*.5,0,p[2]))
                a=unit(d.cross(normal))
                if last.dot(a)<0:a=-a
            b=unit(a.cross(d))
            rows.append([V(p)+a*(18.5 if i<19+extra else (17,15,14,14,10)[i-19-extra])*x+b*3*y for x,y in ((-1,-1),(-1,1),(1,1),(1,-1))])
            last=a
        return rows
    p,n=make(route,Qt@X),make(rest,X)
    # Fit both long edges against the actual shoulder, allowing the
    # leather to twist across the slope instead of bridging above it.
    from mathutils.bvhtree import BVHTree
    cloth=groups['Distressed tank']
    for neutral,rows in enumerate((p,n)):
        surface=BVHTree.FromPolygons(cloth[neutral],cloth[2])
        for i in range(3,17):
            for inside,outside in ((1,0),(2,3)):
                a=world(rows[i][inside])
                point,_,_,dist=surface.find_nearest(a)
                limit=(4.2,3.6,3.3,3.6,3.9,3.7,3.8,4.1,3.3,3,3.1,4.1,5.4,9.6)[i-3]
                offset=(point-a)*clamp(1-limit/max(1e-6,dist*250))
                delta=V((offset.x,-offset.z,-offset.y))*250
                rows[i][inside]+=delta
                rows[i][outside]+=delta
    rest=iter(v for row in n for v in row)
    xf=lambda v:(v,next(rest))
    shell(p,tar,True)
    # The adjuster follows the local strap plane where it rounds the waist.
    def setting(rows):
        r=rows[extra:]
        P=lambda j:sum(r[j],V())/4
        y=unit(P(12)-P(10));x=unit(r[11][1]-r[11][2]);z=unit(x.cross(y))
        return P(11),basis(unit(y.cross(z)),y,z)
    a,Q=setting(p);b,N=setting(n)
    frame(a,Q,b,N)
    buckle((0,0,0),21,10,Y,Z)
    beam(-X*20-Z*3,X*20-Z*3,3,3,steel)
    for idx in (2,9+extra):
        def buckle_axes(rows):
            P=lambda j:sum(rows[j],V())/4
            axis=unit(P(idx+1)-P(idx-1))
            x=unit(rows[idx][2]-rows[idx][1])
            return P(idx),basis(x,axis,unit(x.cross(axis)))
        a,Q=buckle_axes(p);b,N=buckle_axes(n)
        frame(a,Q,b,N)
        buckle((0,0,-4),20,11,Y,Z)
        beam(-X*19-Z*4,X*19-Z*4,3,3,steel)
    frame()
    # Pin the tab to the back face of the bass instead of terminating it
    # on the top edge of the instrument.
    tube([(230,745,z) for z in (191,178,176,173,172)],[5,5,9,9,6],metal,14)
    ell((230,745,172),(3,3,1.5),steel)
shoulder_sling()
# Centre the plug on the lower edge of the near headphone.
jack=V((-45,-31,117))+unit((-.88,.25,.495))*10+Y*27
cable=[(C+Qt@jack,V((450,299,0))+jack),((431,343,143),(395,334,137)),
       ((402,402,123),(399,395,116)),((389,460,115),(385,465,112)),
       ((369,523,129),(360,528,119)),((319,708,210),(319,708,210))]
def monitor_cord():
    global xf
    # Make one sweep per pose with identical cross sections.
    def positions(n):return [V(pair[n]) for pair in cable]
    def sections(n):
        path=positions(n)
        return [[p+tangent(path[min(i+1,len(path)-1)]-path[max(i-1,0)])@V((3.35*sin(j*tau/10),0,3.35*cos(j*tau/10))) for j in range(10)] for i,p in enumerate(path)]
    it=iter(q for row in sections(1) for q in row)
    xf=lambda p:(p,next(it))
    shell(sections(0),black,True)
    frame()
monitor_cord()
# Fixed-length arm segments solved from the hand-to-string depth.
A=[((324,286,58),(258,483,128),(244,643,248)),((554,319,-65),(565,534,-28),(726,555,94))]
def arm(s):
    global xf
    sh,el,wr=[V(p) for p in A[int(s>0)]]
    h=V((450+129*s,299,0))
    axis=tangent(X*s)
    a,b=(el-sh).length,(wr-el).length
    u=unit(el-sh);w=unit(wr-el)
    print('Shoulder to elbow, elbow to wrist',s,a,b)
    rows=[];cols=[];rest=[]
    # One continuous skin from the upper chest out across the shoulder,
    # then down the arm. Ease the inside of the armpit on a shorter arc.
    count=arm_count
    shoulder=Qt.transposed()@(sh-C)
    outward=Qt.transposed()@u
    # Top and underside of each cross-section, then section depth and
    # neutral distance along the outstretched arm from the shoulder.
    profile=[(65,-29,64,153,43,-64),(93,-35,85,65,39,-40),
             (119,-36,94,39,40,-21),(139,-33,98,32,38,-8),
             (151,-24,100,30,37,3),(159,-10,103,32,37,15),
             (164,7,106,38,36,30)]
    for j,(ox,oy,ix,iy,depth,l) in enumerate(profile):
        row=[]
        for i in range(count):
            angle=tau*i/count
            c=s*cos(angle)
            x=.5*((1+c)*ox+(1-c)*ix)
            y=.5*((1+c)*oy+(1-c)*iy)
            travel=max(0,y)*clamp((x-86)/13)
            x+=(abs(shoulder.x)-129)*clamp((x-70)/53)+abs(outward.x)*travel
            y+=shoulder.y*clamp((x-70)/53)
            z=depth*sin(angle)+shoulder.z*clamp((x-68)/52)+outward.z*travel
            row.append(C+Qt@V((s*x,y,z)))
            if j<2:
                rest.append(V((450+s*(129+l),299+.5*((1+c)*oy+(1-c)*iy),depth*sin(angle))))
            else:
                rest.append(h+X*s*l+axis@V(((40-1.2*j)*cos(angle),0,depth*sin(angle))))
            cols.append(shade(skin,(.86+.11*sin(angle))*(.59+.4*clamp((x-91)/45))))
        rows.append(row)
    # Use a parallel-transport frame around a rounded elbow. A fresh
    # cross-product at each ring twists the skin on the fretting arm.
    sections=[]
    for l,r,d in [(51,32,35),(65,30,33),(81,27,30),(101,28,31),
                  (121,28,30),(141,26,27),(159,23,24)]:
        sections.append((sh+u*l+Qt@X*s*(5*exp(-((l-100)/45)**2)),u,l,r,d))
    radius=52
    for j in range(11):
        q=j/10
        p=el-u*radius*(1-q)**2+w*radius*q*q
        r=20+2.5*(1-q)**2+6.5*q*q+2.2*exp(-((q-.46)/.26)**2)
        p+=(u-w)*(3.2*exp(-((q-.5)/.27)**2))
        p+=Qt@X*(4.8*s*sin(pi*q)**2)
        sections.append((p,unit(u.lerp(w,q)),a+radius*(2*q-1),r,r*.96))
    for l,r,d in [(67,28,26.5),(81,28,26),(109,25,23),(134,22,20),
                  (166,19,18),(b,19,16),(b+14,18,16)]:
        sections.append((el+w*l,w,a+l,r,d))
    old=u
    Q=tangent(u,Qt@Z)
    for p,axis_dir,l,r,d in sections:
        Q=old.rotation_difference(axis_dir).to_matrix()@Q
        old=axis_dir
        row=[]
        for i in range(count):
            angle=tau*i/count
            off=V((r*cos(angle),0,d*sin(angle)))
            row.append(p+Q@off)
            rest.append(h+X*(s*l)+axis@off)
            cols.append(shade(skin,(.88+.12*sin(angle))*(1-.08*exp(-((l-a)/25)**2))))
        rows.append(row)
    skin_rows[s]=(rows,rest,cols)
    # Band and two courses of silver pyramid studs.
    frame(wr,tangent(wr-el),h+X*s*(a+b),axis)
    group('Spikes • '+str(s))
    loft([(0,y,0,r,r*.97) for y,r in [(-77,30),(-74,34),(-69,35),(-17,34),(-13,32),(-12,29)]],ink,24,True)
    for u in [-58,-32]:
        for j in range(9):
            Q=ry(tau*j/9)
            shell([[Q@V((x*w,u+y*w,d)) for x,y in [(-1,-1),(-1,1),(1,1),(1,-1)]] for w,d in [(7.4,31),(6.5,35),(.3,41)]],metal)
    frame()
arm_count=24
skin_rows={}
for s in sides:arm(s)
def upper_body():
    global xf
    # Bridge through the chest to the mirrored arm with matched winding.
    left,lt,lc=skin_rows[-1]
    right,rt,rc=skin_rows[1]
    order=[i*arm_count+(arm_count//2-j)%arm_count for i in reversed(range(len(left))) for j in range(arm_count)]
    def flatten(rows):return [p for row in rows for p in row]
    vs=flatten(left)
    chain=[vs[i] for i in order]+flatten(right)
    rest=iter([lt[i] for i in order]+rt)
    xf=lambda v:(v,next(rest))
    group('Shoulders and arms')
    shell([chain[i:i+arm_count] for i in range(0,len(chain),arm_count)],
          [lc[i] for i in order]+rc,True)
    frame()
upper_body()



group('04 • sugar bass')
# Local +X follows the strings, guitar faces turned slightly towards the bridge.
G=V((239,824,231));Qg=rz(-.63)@ry(.121)
frame(G,Qg)
def pick(points,off,h,c):
    plate([(x*1.0075,y) for x,y,d in [rz(.63)@V((x-239,y-824,0)) for x,y in points]],off,h,c)
bodyshape=[(123,825),(166,706),(360,650),(432,565),(518,564),(459,602),(443,636),(481,676),(446,722),(423,779),(479,818),(367,860),(258,1000),(232,992),(219,867),(175,806)]
def bodyrow(u):
    return [rz(.63)@V((x-239+9*u,y-824+10*u,0))-39*u*Z for x,y in bodyshape]
shell([bodyrow(1),bodyrow(.055)],'942249')
shell([bodyrow(.055),bodyrow(0)],hot)
pick([(123,825),(166,706),(360,650),(166,712)],0,.8,'ff96ac')
pick([(123,825),(166,706),(169,708)],0,.9,'ffc4bf')
pick([(286,924),(305,841),(287,754),(383,662),(429,677),(443,686),(406,779),(447,808),(378,818)],0,3,tar)
for px,py in [(301,896),(426,806),(384,670),(420,739),(297,758),(332,845)]:
    x,y,_=rz(.63)@V((px-239,py-824,0));r=8 if px==332 else 3.6
    tube([(x,y,3),(x,y,4+r)],r,steel)
    ell((x,y,4+r),(r,r,r*.6),metal)
    ell((x-1,y-1,4+r*1.5),(r*.5,r*.5,r*.19),spark)
# Heel and frets, tapered neck width decreases toward nut.
for start,end,r,q,z,h,c in [(112,752,31,20,-28,38,leather),(102,750,30,19,8,6,ink)]:
    shell([[(x,b*y,z+a*h) for a,b in [(0,-1),(0,1),(1,1),(1,-1)]] for x,y in [(start,r),(end,q)]],c)
for j in range(22):
    x=747-(1-2**(-j/12))*882
    tile((x,0,15),(1.1 if j else 3.6,19+(747-x)*.018,1.2),metal)
    if j in [3,5,7,9,12,15,17,19]:
        for y in ((-10,10) if j==12 else (0,)):ell((x+21*2**(-j/12),y,15),(3.3,3.3,1.4),linen)
pick([(825,377),(838,351),(973,301),(1004,308),(978,348),(937,353),(890,402),(867,396),(850,405)],-25,26,'972848')
pick([(825,377),(838,351),(973,301),(1004,308),(978,348),(937,353),(890,402),(867,396),(850,405)],1,6,hot)
tile((0,0,6),(26,42,6),steel)
tile((0,0,12),(23,38,2),metal)
for x in [57,93]:
    tile((x,0,6),(8,35,6),ink)
    for j in range(4):tile((x,16*(j-1.5),12),(6,6,.7),tar)
for j in range(4):
    y=(j-1.5)*17
    u=(j-1.5)*9
    tile((0,y,16),(14,6.5,3.5),steel)
    tile((6,y,19),(4,6,4),metal)
    ell((-17,y,16),(2.8,2.8,2.8),tar)
    px,py,d=rz(.63)@V((856+34*j-239,358-12*j-824,0))
    tube([(px,py,-32),(px,py,13)],8,steel,16)
    tube([(px,py,12),(px,py,14)],7.6,metal,16)
    tube([(px,py,14),(px,py,20)],5,steel,14)
    ell((px,py,20),(4,4,2),metal)
    ell((px-1,py-1,21),(1.65,1.65,1),spark)
    tube([(6,y,23),(743,u,21),(px-3,py+3,18),(px,py,18)],1.15-j*.15,spark,6)
    tube([(px,py,-19),(px+9,py-39,-19)],3.8,steel)
    for dx,dy in [(-6,4),(6,5),(0,0)]:
        ell((px+10+dx,py-43+dy,-19),(7,8,4),metal)
# Broad fingerless palm, with one swept thumb web. Grip fingers turn at the proximal joints.
def hands(s,neutral=False):
    sh,el,w=[V(p) for p in A[int(s>0)]]
    rest=V((450+s*(129+(el-sh).length+(w-el).length),299,0))
    if s<0:Q=rz(-.316)@rx(.183)
    else:
        d=unit((.44,-.218,.877))
        b=unit(X-d*d.x)
        Q=Qg@basis(b,d,b.cross(d))
    # right-hand frame: long axis up-right, fingertips turn toward strings
    # Extend the finger rings from a common web for the two rest hands.
    frame(w,Q,rest,basis(Y,X*s,Z))
    group(('Rest' if neutral else 'Half gloves • ')+str(s))
    loft([(x,y,d,a,b) for x,y,d,a,b in [(0,-6,0,19,17),(0,-1,0,24,20),(1,9,1,24,21),(3,27,1,32,23),(2,49,1,36,21),(1,69,0,37,19),(0,78,0,34,15)]],leather,20,True)
    loft([(0,-8,0,25,21),(0,-5,0,27,23),(0,6,0,26,22),(0,8,0,24,20)],tar,20,True)
    # Thumb flares in a straight, padded line. In the bass hand it remains behind the neck.
    base=[(15,24,-1),(27,37,-3),(40,52,-6),(44,62,-9)]
    if s>0 and not neutral:base=[(13,16,1),(16,22,17),(20,29,28),(21,34,39)]
    tube(base,[15,16,13,11],leather,16,True)
    tail=[(55,84,-10),(57,105,-13),(58,109,-15)] if s<0 or neutral else [(22,44,51),(23,54,56),(24,56,58)]
    tube([base[-2],base[-1],*tail],[10,10,8.8,7.2,4],skin,14,True)
    for j in range(4):
        x=(j-1.5)*18
        if s<0:
            start=(x,65,0)
            L=[44,57,68,68][j]
            knots=[start,(x,86,0),(x-.04*x,103,0),(x-1,82+.75*L,-3-j),(x-2,84+L,-17-2*j)]
        else:
            # Fretting hand, from little to index side; strike strings with fingertips.
            # Locate each contact in instrument coordinates.
            def finger(dx,y,z):
                return Q.transposed()@(G+Qg@V((606+1.17*x+dx,y,z))-w)
            knots=[(x,65,0),(x,78,0),finger(7,33,24),finger(12,13,36),finger(8,-6,32),finger(2,-12-(j%3)*6,29)]
        if neutral:
            L=[47,57,68,68][j]
            knots=[(x,65,0)]+[(x+(x/13)*u,85+u*L,-1-u*5) for u in [i/(len(knots)-2) for i in range(len(knots)-1)]]
        tube([(x*.9,54,0),knots[0],knots[1]],[11,11,10.4],tar,14,True)
        tube([*knots, V(knots[-1])+unit(V(knots[-1])-V(knots[-2]))*3],[8.9,9.25]+[8.5-i*.47 for i in range(len(knots)-2)]+[4.2],skin,14,True)
        tip=V(knots[-1]);tip_axis=unit(tip-V(knots[-2]))
        shellQ=tangent(tip_axis,Z if s<0 or neutral else Q.transposed()@Z)
        ell(tip-3.8*tip_axis+shellQ@Z*6.2,(4.45,5.5,.94),'e6ac87',10,shellQ)
        if j==(3 if s<0 else 2):
            start=1 if s<0 else 2
            a,b=V(knots[start]),V(knots[start+1]);v=unit(b-a)
            tube([a+v*4,a+v*6,a+v*15,a+v*17],[10,11,11,10],metal,18,True)
            for offset in (4,17):tube([a+v*offset,a+v*(offset+.85)],[10.5,10.5],steel,18,True)
frame()
for s in sides:
    hands(s);hands(s,True)
    dest=groups['Half gloves • '+str(s)]
    alt=groups.pop('Rest'+str(s))
    assert len(alt[1])==len(dest[1])
    dest[1]=alt[1]


# The back and rise are cut from the same cloth as the legs. Endpoints of
# both panels share the front/back seam, then one saddle under the crotch.
def hip_plane(p,neutral):
    return V((450,0,0))+p if neutral else V((438,0,0))+ry(.26)@p
def belt_y(a,neutral):
    return (687 if neutral else 698)+sin(a)*(34 if neutral else 47)+8*cos(a)+3*cos(2*a)
def orbit_pair(a,offset,extra=0):
    return tuple(hip_plane(V(((170+extra)*sin(a),belt_y(a,n)+offset,(123+extra)*cos(a))),n) for n in (False,True))
def paired_surface(rows,c,loop=False):
    global xf
    posed=[p for row in rows for p,n in row]
    rest=iter([n for row in rows for p,n in row])
    xf=lambda v:(v,next(rest))
    m=len(rows[0])
    shell([posed[k:k+m] for k in range(0,len(posed),m)],c,False,loop,not loop)
    frame()
def detail(path,w,c):
    global xf
    # Sweep each pose at its own tangent; share corresponding ring indices.
    sections=[]
    for k,pt in enumerate(path):
        basis=[]
        for j in (0,1):
            d=unit(path[min(k+1,len(path)-1)][j]-path[max(0,k-1)][j])
            u=unit(d.cross(Z if abs(d.z)<.92 else Y))
            basis.append((u,d.cross(u)))
        sections.append([tuple(p+w*(x*cos(tau*i/6)+y*sin(tau*i/6)) for p,(x,y) in zip(pt,basis)) for i in range(6)])
    paired_surface(sections,c)
denim='Parachute • continuous trousers'
stripe_faces=set()
center_seam={}

# The angle at the inside leg is the point where the flat front and back
# panels stop sharing an edge and begin to wrap each thigh separately.
cut=2*pi/9
outer=[-cut,-.642,-.48,-pi/9,0,pi/9,.56,.67,.71,.76,.82,.99,1.06,pi/3+.21,
       4*pi/9,5*pi/9,6*pi/9,7*pi/9,8*pi/9,pi,pi+pi/9,pi+.48,pi+.642,pi+cut]
inside=[pi+j*pi/9 for j in range(3,7)]
angles=outer+inside
def panel_angle(a):
    # A side stripe comes forward below the hip to meet the pocket.
    keys=[(-cut,0),(-.642,.044),(-.48,.15),(0,.47),(.56,1.01),(.99,1.40),(1.39,1.78),
          (pi,2.64),(pi+.48,pi-.15),(pi+.642,pi-.044),(pi+cut,pi)]
    return interp(keys,a)[0]
def cargo(s):
    global xf
    hip=V((376,708,23) if s<0 else (513,714,-26))
    ank=V((226,1398,22) if s<0 else (618,1398,-26))
    axis=tangent(ank-hip)
    nhip=V((450+s*106,701,0))
    def pose_jeans(p):
        h=hip+axis@p
        q=nhip+p
        # Allow for each leg's position in depth when easing the inside seam.
        for v,neutral in ((h,False),(q,True)):
            mid=450 if neutral else 438+(.255*v.z+2)*clamp((1180-v.y)/250)
            x=s*(v.x-mid)
            if x<44:
                v.x=mid+s*(3+41*exp((x-44)/41))
        return h,q
    group(denim,root)
    v,rest,f,co,flags,parent=bag
    pts=[]; coords=[]
    def emit(pair,key,br):
        if key is not None and key in center_seam:
            idx=center_seam[key]
            assert (v[idx]-world(pair[0])).length<.00002
            assert (rest[idx]-world(pair[1])).length<.00002
            return idx
        idx=len(v)
        if key is not None:center_seam[key]=idx
        v.append(world(pair[0]));rest.append(world(pair[1]))
        co.append((*shade('433740',br),1))
        return idx
    def stitch(row,keys,tones):
        idx=[emit(p,k,b) for p,k,b in zip(row,keys,tones)]
        if pts:
            last=pts[-1]
            for j,t in enumerate(angles[:len(idx)]):
                k=j+1 if j+1<len(idx) else 0
                if j>=len(last) or k>=len(last) or (len(last)<len(angles) and k==0):continue
                a,b,c,d=last[j],last[k],idx[k],idx[j]
                for face in ((a,b,c),(a,c,d)):
                    if len(pts)>=4 and (.56<=t<.71 or .76<=t<.99):
                        stripe_faces.add(tuple(sorted(face)))
                    f.append(face);flags.append(True)
        pts.append(idx);coords.append(row)
    def rise(level,a,neutral):
        yb=belt_y(a,neutral)
        u=abs(sin(a))
        c=cos(a)
        offsets=[(606+12*sin(a),118,84),(yb-46,143,103),(yb-32,158,114),(yb-12,166,119),
                 (yb+17,169,122),(yb+40,177,126),(yb*.5+432,184,131),(824,199,132)]
        y,w,d=offsets[level]
        fold=(sin(9*a+.4)+.47*sin(16*a))*min(1,max(0,(level-4)*.5))
        gain=1-.07*exp(-(u/.089)**2)*max(0,level-4)/3
        return hip_plane(V((sin(a)*(w+fold*4),y+2*fold*abs(sin(a)),c*(d+fold*4)*gain)),neutral)
    for k in range(8):
        row=[];keys=[];tones=[]
        for j,t in enumerate(outer):
            a=panel_angle(t)*s
            pair=tuple(rise(k,a,n) for n in (False,True))
            if k>=5:
                phase=t+.16*exp(-((t-.94)/.85)**2)
                leg=pose_jeans(V((s*(111*sin(phase)+3),125,131*cos(phase))))
                b=(.24,.52,.8)[k-5]*min(1,abs(sin(a))*3)
                pair=tuple(p.lerp(V((q.x,q.y if k==7 else p.y,q.z)),b) for p,q in zip(pair,leg))
            row.append(pair)
            keys.append(('front',k) if j==0 else ('back',k) if j==len(outer)-1 else None)
            tones.append((.95+.095*sin(a*7)+.1*cos(a*14))*(.7 if k<=3 else 1)*(.74 if j in (0,len(outer)-1) else 1))
        if k==7:
            # One row under the seat, traversed by both legs.
            for j,t in enumerate(inside):
                theta=pi*(j+1)/(len(inside)+1)
                row.append(tuple(hip_plane(V((0,824+65*sin(theta),-119*cos(theta))),n) for n in (False,True)))
                keys.append(('bridge',j));tones.append(.58)
        stitch(row,keys,tones)
    # Continue the canvas into the original knee darts and ankle gathers.
    dims=[(196,122,141,1,9),(263,124,145,3,9),(328,125,145,3,11),(383,129,140,5,11),(432,141,144,15,19),(486,139,137,-4,22),(520,122,127,-6,22),(567,163,144,-2,27),(604,146,146,2,27),(628,109,122,10,22),(650,136,119,10,17),(683,113,93,4,16),(709,98,69,3,12),(730,75,61,4,8)]
    rows=[]
    for i,(y,a,b,u,amp) in enumerate(dims,5):
        row=[];tones=[]
        for j,t in enumerate(angles):
            h=sin(t*2.0+(i%2)*pi+.45*s)*amp*.85
            if y>=515:h+=10*cos(t+3*i+s)
            if y>610:h-=14*max(cos(t),0)
            q=1+.033*cos(6*t+i*.47)+.025*sin(t*5+i)+.043*cos(t*3+i*1.7)
            row.append(V((s*(a*sin(t)*q+u),max(y+h,rows[-1][j].y+8) if rows else y+h,b*cos(t)*q)))
            tones.append((1.10+.31*sin(6*t+i*.66)+.20*cos(4*t+i))*(.81 if y>=620 and i%2==0 else 1))
        rows.append(row)
        stitch([pose_jeans(p) for p in row],[None]*len(row),tones)
    group('Parachute • tailoring '+str(s),root)
    for j in (5,6,11):
        path=[]
        for row in coords[4:]:
            path.append(tuple(p+unit(V((p.x-441,0,p.z)))*1.15 for p in row[j]))
        detail(path,.89,'705c58')
    # Flat-felled seam along the fly and seat. Keep topstitching close to
    # the shared edge and taper the contrast as the seat turns under.
    for j in (0,len(outer)-1):
        z=1 if j==0 else -1
        path=[tuple(p.lerp(q,.55)+Z*(1.15*z) for p,q in zip(row[j],row[j+z])) for row in coords[3:8]]
        detail(path,1.20,'29232c')
        for u,vv in zip(path[1:],path[2:]):
            for k in range(5):
                detail([tuple(p.lerp(q,(k+t)/5)+Z*(1.05*z) for p,q in zip(u,vv)) for t in (.1,.67)],.53,'786056')
    # Reinforced slanted pocket mouth behind the belt, on each side.
    path=[]
    for k,j,u in [(4,3,.21),(5,3,.72),(6,4,.35),(7,5,.08)]:
        center=tuple(p.lerp(q,u) for p,q in zip(coords[k][j],coords[k][j+1]))
        path.append(tuple(p+unit(V((p.x-440,0,p.z)))*2.5 for p in center))
    detail(path,1.8,'2f2830')
    for u,vv in zip(path,path[1:]):
        for k in range(6):
            detail([tuple(p.lerp(q,(k+t)/6)+V((-3*s,0,2.75)) for p,q in zip(u,vv)) for t in (.05,.72)],.68,'876e62')
    xf=pose_jeans
    # Contoured knee darts and accent stitches
    for i in [2,6,8]:
        path=[V((p.x*1.01,p.y,p.z*1.01)) for p in rows[i][4:16]]
        tube(path,1.2,leather,5)
        for a,b in zip(path,path[1:]):
            n=max(1,round((a-b).length/9))
            for j in range(n):tube([a.lerp(b,j/n),a.lerp(b,(j+.64)/n)],.56,steel,4)
    old=xf
    Q=ry((.91 if s>0 else .23)*s)@rz(-.065 if s>0 else .045);center=V((s*(84 if s>0 else 1),218 if s>0 else 271,98 if s>0 else 139))
    xf=lambda p:old(center+Q@p)
    group('Cargo • '+str(s),root)
    loft([(0,-64,-3,57,15),(0,-51,-1,72,24),(0,88,4,74,25),(0,99,4,64,19),(0,102,0,54,12)],leather,16)
    for x in [-6,8]:tile((x,59,29),(5 if x<0 else 7,39,1.6),linen)
    rows=[]
    for h,d in [(-57,3),(-47,20),(-33,30),(13,38),(20,36)]:
        rows.append([(x,h-6*(abs(x)/69),d+z-.0024*x*x) for z,xs in [(0,[-77,-48,0,48,77]),(-11,[77,48,0,-48,-77])] for x in xs])
    shell(rows,ash)
    for y,d in [(-42,24),(13,39)]:
        tube([(x,y-6*abs(x/69),d-.0024*x*x) for x in range(-75,76,10)],.87,'8f7568',5)
    for x in (-49,49):
        eyelet((x,0,31),9,9,2.9,metal)
        ell((x,0,31),(8,8,2),ink)
        buckle((x,38,33),16,18)
    loop=[(-49,52,31),(-55,95,31),(-51,125,32),(-30,146,34),(-9,156,37),(19,154,37),(42,138,35),(54,118,34),(56,89,31),(49,52,31)]
    shell([[V(p)+tangent(V(loop[min(i+1,len(loop)-1)])-V(loop[max(0,i-1)]))@V((x,0,z)) for x,z in [(-12,3),(12,3),(12,-3),(-12,-3)]] for i,p in enumerate(loop)],leather)
    x=-s*53
    ribbon([(x,52,24),(x*1.05,119,21),(x*1.08,194,26)],24,4,leather)
    tile((x*1.08,200,27),(14,21,4),hot)
    xf=old
for s in sides:cargo(s)
# Hand-fitted leather belt on the same tilted contour as the canvas.
group('Eyelet belt',root)
def belt(a,y,r):
    return orbit_pair(a,y,r)
paired_surface([[belt(tau*i/96,h,r) for h,r in [(-18,-.6),(-18,5),(18,5),(18,-.6)]] for i in range(96)],tar,loop=True)
for y in (-16,16):
    detail([belt(tau*i/96,y,5.2) for i in range(97)],.71,'50414a')
def belt_frame(t,r):
    def hw(neutral):
        d=unit(belt(t+.008,0,6)[neutral]-belt(t-.008,0,6)[neutral])
        front=unit(d.cross(Y))
        return basis(d,unit(front.cross(d)),front)
    p,n=belt(t,0,r)
    frame(p,hw(False),n,hw(True))
for j in range(32):
    if j in (1,2,6,14,15,16,17,18,26):continue
    belt_frame(tau*j/32,7)
    eyelet((0,0,0),7,7,2.2,metal)
    ell((0,0,0),(6.7,7,1.2),ink)
belt_frame(.299,10)
buckle((0,0,0),19,19,Y,Z)
beam(-X*18,X*4,3,3,steel)
frame()
# Turned keeper and rear seam. Hardware is deliberately clear of the center.
group('Parachute • back tab',root)
for t in (pi,-1.17,1.17):
    paired_surface([[belt(t+a,y,r) for a,r in [(-.065,h-4),(-.065,h),(.065,h),(.065,h-4)]] for y,h in
        [(-29,-.5),(-24,3),(-16,9),(16,9),(23,8),(32,7)]],leather)
    for y in (-17,21):
        detail([belt(t+a,y,9.4) for a in [-.051,.051]],.8,'81706a')
frame()
def shoe(s):
    p=(226,1398,22) if s<0 else (618,1398,-26)
    frame(p,ry(-.065 if s<0 else .96),(450+106*s,1398,0),I)
    group('Creep sole • '+str(s),root)
    outline=[(-66,-64),(-49,-80),(41,-80),(67,-61),(72,-27),(68,44),(76,107),(78,155),(68,182),(46,196),(-46,196),(-69,183),(-77,163),(-74,96),(-66,48)]
    def platform(rows,c):
        shell([[(x*a,h,(z-52)*a+52) for x,z in outline] for h,a in rows],c)
    platform([(50,.943),(55,.98),(87,1),(93,.968)],linen)
    platform([(48,.92),(50,.975),(53,.982)],steel)
    platform([(90,.961),(95,.947),(107,.783)],tar)
    # Separate ground lugs with instep gap.
    for z,w in [(-61,61),(-20,68),(63,70),(108,74),(151,75),(181,66)]:
        for j in [-1,0,1]:
            x=j*w*.732
            shell([[(x+t*r,h,z+v*b) for t,v in ((-1,-1),(-1,1),(1,1),(1,-1))] for h,r,b in [(85,w*.30,16 if z!=181 else 11),(111,w*.24,12 if z!=181 else 9)]],linen)
    group('High tops • '+str(s),root)
    # Shaped instep and padded collar flowing to a broad round toe.
    shoe=[]
    for z,h,w in [(-70,-58,51),(-51,-66,65),(0,-72,65),(34,-60,60),(68,-34,62),(108,-4,68),(146,11,71),(176,16,64),(190,30,47)]:
        shoe.append([(w*x,50+(h-50)*v,z) for x,v in [(-1,0),(-.95,.55),(-.79,.79),(-.5,.97),(0,1),(.5,.97),(.79,.79),(.95,.55),(1,0)]])
    shell(shoe,tar)
    shell([[(x*1.02,y-1,z+2) for x,y,z in row] for row in shoe[-3:]],linen)
    for j in sides:
        for z in [22,73]:
            beam((j*66,51,z),(j*58,-26,z+30),19,4,steel if z==22 else linen,X)
    for j in range(4):
        h=-35+j*13;z=64+j*19
        for v in sides:
            eyelet((v*43,h+6,z),6,6,2,steel,rx(.8))
            tube([(v*43,h+5,z),(v*21,h-6,z+4),(-v*17,h+1,z+15),(-v*42,h+18,z+18)],3.3,linen,8)
for s in sides:shoe(s)


def track(owner,name):
    anim=owner.animation_data
    act=anim.action;act.name=name+' / '+owner.name
    slot=anim.action_slot;anim.action=None
    channel=anim.nla_tracks.new();channel.name=name
    strip=channel.strips.new(name,1 if name=='TPose' else 0,act)
    strip.extrapolation='NOTHING';strip.action_slot=slot
    channel.mute=name=='TPose'
def animate(node,pivot,axis,angle,shift):
    p=world(pivot)
    node.rotation_mode='QUATERNION'
    for i,f in enumerate((0,.43,1,.54,0)):
        r=M.Rotation(f*angle,3,axis)
        node.matrix_basis=M.LocRotScale(world(V(pivot)+V(shift)*f)-r@p,r.to_quaternion(),None)
        node.keyframe_insert('location',frame=i*30)
        node.keyframe_insert('rotation_quaternion',frame=i*30)
    track(node,'Idle')
animate(body,(430,676,0),'Y',.012,(1,-4,0))
animate(head,(439,197,13),'X',.054,(0,0,1))
# Bake contact tones into the material. The ray radius is local to clothing
# and details so shadows follow the posed surface through the idle.
from mathutils.bvhtree import BVHTree
sv=[];sf=[]
for name,(v,t,f,co,sm,parent) in groups.items():
    if name.startswith(('Screenprint','Sour cherry','Expression')):continue
    k=len(sv)
    sf.extend([tuple(i+k for i in face) for face in f])
    sv.extend(v)
def verify_upper_body():
    # Check the actual cut edges. A closed tube with extra bands can look
    # correct head-on, but cannot have these four openings on one surface.
    for name,openings in [('Distressed tank',4),('Shoulders and arms',0)]:
        verts,_,faces,*_=groups[name]
        neighbors=[set() for p in verts]
        uses={}
        for face in faces:
            for j,b in enumerate(face):
                a=face[j-1]
                neighbors[a].add(b)
                neighbors[b].add(a)
                key=tuple(sorted((a,b)))
                uses[key]=uses.get(key,0)+1
        reached=set()
        stack=[0]
        while stack:
            k=stack.pop()
            if k not in reached:
                reached.add(k)
                stack.extend(neighbors[k]-reached)
        assert len(reached)==len(verts),name
        assert max(uses.values())==2,name
        boundary={k for edge,count in uses.items() if count==1 for k in edge}
        assert all(sum(uses[tuple(sorted((k,j)))]==1 for j in neighbors[k])==2 for k in boundary)
        assert len(verts)-len(uses)+len(faces)==2-openings,name
        print(name,'one surface, openings',openings)
    def surface(name,weight):
        v,t,f,*_=groups[name]
        return BVHTree.FromPolygons([p.lerp(q,weight) for p,q in zip(v,t)],f)
    for weight in (0,.25,.5,.75,1):
        cloth=None
        for name in ('Distressed tank','Shoulders and arms','Monitors',next(k for k in groups if k.startswith('Suspension'))):
            tree=surface(name,weight)
            if name=='Monitors':monitors=tree
            if name in ('Distressed tank','Shoulders and arms'):
                f=groups[name][2]
                collisions=[(i,j) for i,j in tree.overlap(tree) if i<j and set(f[i]).isdisjoint(f[j])]
                assert not collisions,(weight,name,'self intersection',collisions[:4])
            if cloth is None:cloth=tree
            else:
                crosses=cloth.overlap(tree)
                assert not crosses,(weight,name,'shirt crossing',crosses[:4])
        crown=surface('Mint • crown',weight)
        jaw=surface('Jaw and brow',weight)
        for s in sides:
            tail=surface('Mint tail '+str(s),weight)
            assert crown.overlap(tail),(s,weight,'detached strand')
            assert not monitors.overlap(tail),(s,weight,'headphone crossing')
            assert not jaw.overlap(tail),(s,weight,'strand through cheek')
        print('Tank and hair clearance OK at',weight)
verify_upper_body()
tree=BVHTree.FromPolygons(sv,sf)
light=unit((-.64,-.65,.76))
rays=[unit((sin(i*2.4)*sqrt(1-j*j),cos(i*2.4)*sqrt(1-j*j),j)) for i in range(26) for j in [2*(i+.5)/26-1]]
def bake(m,co,name):
    if name.startswith(('Sour cherry','Screenprint','Expression')):return
    for i,v in enumerate(m.vertices):
        n=v.normal;p=v.co+n*.004
        cover=0
        for d in rays:
            k=n.dot(d)
            if k<.06:continue
            hit=tree.ray_cast(p,d,.24)[3]
            if hit:cover+=k*(1-hit/.24)
        a=1-.61*clamp(cover/6.5)
        k=light.dot(n)
        a*=.91+.26*clamp(k*2+.4)
        if k>.2 and tree.ray_cast(p,light,.42)[0]:a*=.84
        if name=='Mint • crown':
            # Let the broad painted planes carry the colour. Preserve
            # occlusion where the lower layer disappears under the crest.
            a=.96-.48*clamp(cover/7)
        c=V(co[i][:3])*a
        rim=clamp((-n.x+.34*n.y+.25*n.z-.84)*4)
        if rim and cover<1.5:c=c.lerp(rgb('abd1ac'),rim*.037)
        co[i]=(*c,1.)
    m.color_attributes['COLOR_0'].data.foreach_set('color',[x for c in co for x in c])
poseobjects=[]
for name,(v,t,f,co,sm,parent) in groups.items():
    print(name,len(v),len(f))
    m=bpy.data.meshes.new(name)
    m.from_pydata(v,[],f)
    m.polygons.foreach_set('use_smooth',sm)
    attr=m.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[x for c in co for x in c])
    bm=bmesh.new()
    bm.from_mesh(m)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.normal_update()
    if name=='Mint • crown':
        for e in bm.edges:
            key=tuple(sorted(p.index for p in e.verts))
            if key in hair_edges:e.smooth=False
    if name in ('Distressed tank',denim,'Monitors','Shoulders and arms') or name.startswith(('Spikes','Suspension','Half gloves')):
        for edge in bm.edges:
            key=tuple(sorted(p.index for p in edge.verts))
            if (name=='Distressed tank' and key in tank_sharp) or edge.calc_face_angle(0)>.96:
                edge.smooth=False
    bm.to_mesh(m);bm.free()
    m.update()
    bake(m,co,name)
    if name=='Mint • crown':
        colors=[c.color[:] for c in m.color_attributes['COLOR_0'].data]
        m.color_attributes.remove(m.color_attributes['COLOR_0'])
        layer=m.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='CORNER')
        for poly in m.polygons:
            tone=hair_faces.get(tuple(sorted(poly.vertices)),1)
            for index in poly.loop_indices:
                r,g,b,a=colors[m.loops[index].vertex_index]
                layer.data[index].color=(r*tone,g*tone,b*tone,a)
    if name==denim:
        # A single waist and two cuffs are the only open boundaries.
        test=bmesh.new()
        test.from_mesh(m)
        assert all(e.is_manifold or e.is_boundary for e in test.edges)
        assert sum(e.is_boundary for e in test.edges)==2*(len(outer)-1)+2*len(angles)
        assert len(test.verts)-len(test.edges)+len(test.faces)==-1
        test.free()
        for state in (0,.5,1):
            points=[p.lerp(q,state) for p,q in zip(v,t)]
            cloth_tree=BVHTree.FromPolygons(points,f,all_triangles=True)
            crossings=[(a,b) for a,b in cloth_tree.overlap(cloth_tree) if a<b and set(f[a]).isdisjoint(f[b])]
            assert not crossings, (state,crossings)
        # Preserve one welded surface. Corner colours keep the inlaid piping
        # crisp without opening geometric cracks along the stripes.
        point_ink=[a.color[:] for a in m.color_attributes['COLOR_0'].data]
        m.color_attributes.remove(m.color_attributes['COLOR_0'])
        col=m.color_attributes.new(name='COLOR_0',domain='CORNER',type='FLOAT_COLOR')
        boost=V([a/b for a,b in zip(rgb(linen),rgb('433740'))])
        for face in m.polygons:
            stripe=tuple(sorted(face.vertices)) in stripe_faces
            for lid in face.loop_indices:
                c=point_ink[m.loops[lid].vertex_index]
                col.data[lid].color=(*[c[i]*boost[i] for i in range(3)],1) if stripe else c
        print('Trouser surface',len(m.vertices),len(m.polygons),'stripes',len(stripe_faces))
    if name.startswith(('Distressed','Parachute','Eyelet','Cargo','High tops','04','Screenprint','Suspension')):
        attr=m.uv_layers.new(name='Twill')
        uv=[]
        for p in m.polygons:
            n=p.normal
            x,y=(1,2) if abs(n.x)>.72 else (0,1) if abs(n.z)>.72 else (0,2)
            for i in p.vertices:uv.extend([v[i][x]*.95,v[i][y]*.95])
        attr.data.foreach_set('uv',uv)
        m.materials.append(fabric)
    else:m.materials.append(pigment)
    obj=bpy.data.objects.new(name,m)
    sc.collection.objects.link(obj)
    obj.parent=parent
    if v!=t:
        obj.shape_key_add(name='Stance')
        key=obj.shape_key_add(name='TPose')
        key.data.foreach_set('co',[x for p in t for x in p])
        for j in (0,1):
            key.value=1;key.keyframe_insert('value',frame=j)
        key.value=0
        track(obj.data.shape_keys,'TPose')
        poseobjects.append(obj)
sc.frame_set(0)
cam=bpy.data.cameras.new('Cover')
cam.type='ORTHO';cam.ortho_scale=6.144
sc.camera=bpy.data.objects.new('Reference',cam)
sc.collection.objects.link(sc.camera)
sc.camera.location=(0,-10,2.964)
sc.camera.rotation_euler=(pi/2,0,0)
sc.render.resolution_x=1024;sc.render.resolution_y=1536;sc.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_location=V((0,0,3))
        space.region_3d.view_distance=9
        space.region_3d.view_rotation=(.70710678,.70710678,0,0)
        space.region_3d.view_perspective='CAMERA'
        space.shading.color_type='VERTEX'
        space.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Static.blend'),compress=True)
for m in poseobjects:m.data.shape_keys.animation_data.nla_tracks[0].mute=False
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=True,
    export_animation_mode='NLA_TRACKS',export_morph=True,export_morph_normal=True,
    export_force_sampling=True,export_optimize_animation_keep_anim_object=True,
    export_optimize_animation_size=False,export_frame_range=False,export_anim_slide_to_zero=True)
