"""Kagari | dimensions in 1/250 m, X right, Y down, Z near."""
import bpy,bmesh,math
from math import pi,tau,sin,cos,sqrt,radians
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
out=here.parents[2]/'src/prototypes/characters/Kagari.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.view_settings.view_transform='Standard'
sc.frame_start=0;sc.frame_end=144;sc.render.fps=30
X,Y,Z=[V(t) for t in ((1,0,0),(0,1,0),(0,0,1))]
def v(x,y,z=0):return V((x,y,z))
O=v(512,1494)
A=M((X,-Z,-Y))
def world(p):return A@(V(p)-O)/250
def rot(d,axis=Y):return M.Rotation(radians(d),3,axis)
def lerp(a,b,t):return a*(1-t)+b*t
def samples(n):return [i/n for i in range(n+1)]
def angles(n):return [i*tau/n for i in range(n)]
def rgb(h):
    return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in bytes.fromhex(h))+(1.,)
# Packed washi, on a small tiled scale so grain follows every animated piece.
rng=np.random.default_rng(170)
size=512
g=rng.normal(0,.052,(size,size))
for k in (2,4,8,16):
    g+=rng.normal(0,.016,(size//k,size//k)).repeat(k,axis=0).repeat(k,axis=1)
g[::4,:]*=1.26
img=bpy.data.images.new('Kozo paper',size,size,alpha=False)
a=np.ones((size,size,4),np.float32);a[:,:,:3]=np.clip(.973+g*.19,0,1)[:,:,None]
img.pixels.foreach_set(a.ravel());img.pack()
mat=bpy.data.materials.new('Washi and pigment');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img;tex.location=(-700,300)
attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment';attr.location=(-700,-50)
mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
mul.location=(-300,150)
nt.links.new(tex.outputs[0],mul.inputs[1]);nt.links.new(attr.outputs[0],mul.inputs[2])
nt.links.new(mul.outputs[0],bs.inputs['Base Color'])
INK='21191b';HAIR='312b2e';DARK='241f22';SHINE='64555f'
RED='c8321c';RUBY='de4624';WINE='8c1c0e';IVORY='ffe3c3';SHADE='c7a587'
SKIN='ffceb0';GOLD='dbaf83';PEARL='fff4db';STEEL='b29986'
neutral=[];deform=[];objects=[]
def control(name,parent=None):
    ob=bpy.data.objects.new(name,None);ob.empty_display_size=.06;ob.rotation_mode='QUATERNION'
    ob.parent=parent;sc.collection.objects.link(ob)
    return ob
def track(o,name):
    ad=o.animation_data;act=ad.action;act.name=name+' | '+o.name
    slot=ad.action_slot;ad.action=None
    tr=ad.nla_tracks.new();tr.name=name
    strip=tr.strips.new(name,1 if name=='TPose' else 0,act)
    strip.extrapolation='NOTHING';strip.action_slot=slot
    tr.mute=name=='TPose'
    if tr.mute:neutral.append(tr)
def key(o,target,frame):
    o.matrix_basis=target
    o.keyframe_insert('location',frame=frame)
    o.keyframe_insert('rotation_quaternion',frame=frame)
def pivot(p,to,R):
    r=A@R@A.transposed()
    return M.LocRotScale(world(to)-r@world(p),r.to_quaternion(),None)
def move(name,parent,p,to,R):
    node=control(name,parent)
    for f in (0,1):key(node,pivot(p,to,R),f)
    track(node,'TPose');node.matrix_basis=M.Identity(4)
    return node
def sway(name,parent,p,axis,amount,shift=V(),phase=False):
    node=control(name,parent)
    for i,w in enumerate((0,.29,1,.67,0) if phase else (0,.64,1,.40,0)):
        key(node,pivot(p,p+shift*w,rot(w*amount,axis)),i*36)
    track(node,'Idle')
    return node
root=control('Kagari')
def space(owner,origin=V(),R=M.Identity(3)):
    global node,C,B
    node=owner;C=origin;B=R
def mesh(name,pts,faces,c,smooth=False,rest=None,sealed=True):
    if node.name.startswith('Geta') and C.x>600 and name=='Tabi upper':
        rest=[C+B@V(p) for p in pts]
        pts=[world(q+v(-68,22,34)*max(0,1-(p.y+p.z*.3)/110)) for q,p in zip(rest,pts)]
    elif node==body:
        rest=[C+B@V(p) for p in pts]
        pts=[world(q+v((q.y-W.y)*.332,0,(q.y-W.y)*.08)) for q in rest]
    else:pts=[world(C+B@V(p)) for p in pts]
    data=bpy.data.meshes.new(name);data.from_pydata(pts,[],list(faces))
    if sealed:
        bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free()
    if smooth:data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    data.materials.append(mat)
    uv=data.uv_layers.new()
    color=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='CORNER')
    for i,f in enumerate(data.polygons):
        n=f.normal
        u,t=max(((0,1),(2,0),(1,2)),key=lambda ab:abs(n[3-sum(ab)]))
        shade=rgb(c[i] if isinstance(c,list) else c)
        for j in f.loop_indices:
            p=pts[data.loops[j].vertex_index]
            uv.data[j].uv=(p[u]*.72,p[t]*.72)
            color.data[j].color=shade
    ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob);ob.parent=node
    objects.append(ob)
    if rest is not None:
        ob.shape_key_add(name='Dance')
        k=ob.shape_key_add(name='Level')
        k.data.foreach_set('co',[x for p in rest for x in world(V(p))])
        for f in (0,1):
            k.value=1;k.keyframe_insert('value',frame=f)
        k.value=0;track(data.shape_keys,'TPose');deform.append(ob)
    return ob
def grid(name,rows,c,wrap=True,caps=True,smooth=False,rest=None,cycle=False,
         sharp_rows=(),sharp_cols=()):
    n=len(rows);m=len(rows[0]);faces=[];colors=[]
    for i in range(n if cycle else n-1):
        for j in range(m if wrap else m-1):
            a=i*m;b=(i+1)%n*m;k=(j+1)%m
            faces.append((a+j,a+k,b+k,b+j))
            if callable(c):colors.append(c(i,j))
    if caps:
        faces+=[tuple(range(m)),tuple(range(m*(n-1),m*n))]
        if callable(c):colors.extend([c(0,0),c(n-2,0)])
    ob=mesh(name,sum(rows,[]),faces,colors or c,smooth,sum(rest,[]) if rest else None,caps or cycle)
    if smooth:
        # Keep tailored folds at the same stations in Dance and Level.
        # Angle tests on the bent arm alone would leave scars in the T-pose.
        if caps and not cycle:
            sharp_rows=(*sharp_rows,0,n-1)
            for f in ob.data.polygons[-2:]:
                f.use_smooth=False
        if sharp_rows or sharp_cols:
            for edge in ob.data.edges:
                a,b=edge.vertices
                i,j=divmod(a,m)
                k,l=divmod(b,m)
                if (i==k and i in sharp_rows) or (j==l and j in sharp_cols):
                    edge.use_edge_sharp=True
    return ob
def ring(p,a,b,n=16):return [p+a*sin(t)+b*cos(t) for t in angles(n)]
def loft(name,rows,c,n=16,smooth=False):
    return grid(name,[ring(v(x,y,z),X*a,Z*b,n) for y,x,z,a,b in rows],c,smooth=smooth)
def ball(name,p,a,b,d,c,n=12,smooth=False):
    if type(a) in (int,float):a,b,d=X*a,Y*b,Z*d
    return grid(name,[ring(p-b*cos(t*pi),a*sin(t*pi),d*sin(t*pi),n) for t in [.015,.15,.32,.5,.68,.85,.985]],c,smooth=smooth)
def sweep(path,r,n,up=Z):
    path=list(map(V,path));rows=[];old=None
    for i,p in enumerate(path):
        d=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        if old is None:
            u=d.cross(up if abs(d.dot(up))<.998 else X).normalized()
        else:u=old.rotation_difference(d)@u
        old=d;w=u.cross(d)
        width=r[i] if isinstance(r,list) else r
        a,b=width if type(width)==tuple else (width,width)
        rows.append(ring(p,u*a,w*b,n))
    return rows
def tube(name,path,r,c,n=8,smooth=False,up=Z,rest=None):
    return grid(name,sweep(path,r,n,up),c,smooth=smooth,rest=sweep(rest,r,n,up) if rest else None)
def braid(path,r,name='Kumihimo'):
    # Four raised strands rotate together around a continuous woven cord.
    path=list(map(V,path));p=[path[0]]
    for a,b in zip(path,path[1:]):
        p.extend(a.lerp(b,t) for t in samples(max(1,round((a-b).length/(r*.52))))[1:])
    frame=sweep(p,r,4)
    rows=[]
    for i,q in enumerate(p):
        u=frame[i][0]-q;w=frame[i][1]-q
        rows.append([q+(u*cos(t+i*.39)+w*sin(t+i*.39))*(.94+.08*cos(t*3)) for t in angles(9)])
    grid(name,rows,lambda i,j:[RED,'b02c16','d53f23'][j%3])
def tassel(p,r,h):
    ball('Knotted silk',p,r*.63,r*.61,r*.63,RED)
    rows=[]
    for y,w in ((.07,.42),(.27,.7),(.63,.88),(1,1)):
        rows.append([p+Y*h*y+(X*cos(t)+Z*sin(t))*r*w*(1 if i%2 else .78) for i,t in enumerate(angles(20))])
    grid('Tassel',rows,lambda i,j:[RED,'ac2515',RUBY,'bb3019'][j%4])


# The waist carries all upper-body motion. Easing out the back arch levels
# the collar and frees both shoulders for the inspection pose.
W=v(540,504,16);N=v(512,504)
hipR=rot(35);T=rot(35)
chest=sway('Inhale',root,W,Z,-.79,v(-.6,-2))
body=move('Under-kimono',chest,W,N,T.transposed())
space(body,W,T)
def kimono():
    # Level in the rest frame. Puffed darts converge into a low fitted waist.
    bodyrows=[(-219,31,31,1),(-189,39,39,1),(-174,82,51,1),(-152,113,62,4),
              (-128,111,75,12),(-102,95,83,22),(-82,91,80,17),(-59,72,60,3),(-33,57,50,1),(0,54,48,0)]
    rings=[]
    for i,(y,w,d,z) in enumerate(bodyrows):
        rings.append([v(w*sin(t),y+((3 if i%2 else -3)*sin(5*t) if 4<=i<=7 else 0),z+d*cos(t)+(6*cos(8*t) if 4<=i<=7 else 0)) for t in angles(24)])
    grid('Silk bodice',rings,lambda i,j: DARK if i<1 or i in (1,2,3) and (j<=3-i or j>=20+i) else IVORY,smooth=True)
    loft('Standing collar',[(-227,0,0,42,42),(-204,0,0,40,40),(-179,0,0,46,43),(-131,0,0,57,56)],'2d2526',24,True)
    # Gather and lapels, cut along individual elliptical rows of the body.
    def sample(i,t):
        u=t*24/tau;j=math.floor(u)
        return rings[i][j%24].lerp(rings[i][(j+1)%24],u-j)
    for s in (1,-1):
        rows=[]
        for i,t in enumerate((1.62,.64,.28,-.115,-.064,.14,.32,.38),start=1):
            if s==1 and i>4:break
            ts=[t-.037,t+.037,t+.32,t+.34,t+.61,t+.635]
            rows.append([sample(i,s*a)+v(s*sin(a),0,cos(a))*((10-s*3)*(.11 if i==8 else .64 if i==7 else 1)+[0,1,2,2,1,0][j]) for j,a in enumerate(ts)])
        grid('Crossed silk lapel',rows,lambda i,j:[RED,'ffe8ce','b99377',IVORY,SHADE][j],False,False,smooth=True,sharp_cols=(1,4))
    tube('Nape piping',[v(41*sin(t),-189,41*cos(t)) for t in [pi/2+i*pi/18 for i in range(19)]],2.7,RED)
    loft('Neck',[(-288,4,2,28,29),(-265,4,2,29,31),(-238,2,3,31,32),(-200,0,0,32,31)],SKIN,20,True)
kimono()
obi=move('Obi and pleats',root,W,N,hipR.transposed())
space(obi,W,hipR)
def skirt():
    rows=[]
    for i,(y,w,d,f) in enumerate(((32,51,37,.05),(80,85,71,.28),(147,131,118,.63),(238,161,154,1),(239,157,150,1),(220,139,135,1))):
        ringrow=[]
        for j in range(16):
            for l,ex in ((-.48,-14),(-.44,1),(.34,3),(.45,2),(.32,-12)):
                t=(j+l)*tau/16
                ringrow.append(v(-40*f+(w+ex*f)*sin(t),y+f*(19*sin(t-.2)+8*cos(2*t)+ex*.62),(d+ex*f)*cos(t)+10*f))
        rows.append(ringrow)
    flat=[]
    for i,(r,f) in enumerate(zip(rows,(.05,.28,.63,1,1,1))):
        flat.append([W+hipR@v(p.x+40*f,p.y-19*f*sin((j//5)*tau/16-.2),p.z-10*f) for j,p in enumerate(r)])
        for p in r:
            p.z-=(0,3,64,40,39,34)[i]*max(0,-p.z/118)**1.7
    grid('Pressed pleats',rows,lambda i,j:('211b1e' if i>=3 else ['241e21','3a3033','342c30','171315','221b1f'][j%5]),caps=False,rest=flat)
    loft('Underskirt',[(61,-5,-3,76,64),(128,-4,-5,101,96),(210,-12,8,123,110),(218,-12,9,124,110)],'211b1e',24,True)
    for s in (-1,1):
        rows=[]
        for y,w,d,k in ((25,65,57,.005),(48,74,67,.011),(83,116,102,.195),(101,121,108,.266),(104,120,106,.266)):
            ts=[k,k+11/w]+[k+11/w+t*(pi-k-11/w) for t in samples(12)[1:]]
            rows.append([v(s*w*sin(t)-(y-25)*.096,y+cos(t)*6+s*sin(t)*13,d*cos(t)) for t in ts])
        grid('Split hem',rows,lambda i,j:RED if j==0 else SHADE if i==3 else IVORY,False,False,smooth=True,sharp_rows=(3,))
        for j in (3,6,9):
            tube('Dart',[r[j] for r in rows],.52,'ac886a',5)
    rows=[]
    for y,w,d in ((-49,80,64),(-46,83,67),(-8,70,61),(14,68,62),(48,82,71),(51,81,69)):
        rows.append([v(w*sin(t),y+4*sin(t)-3*cos(t)+6*cos(2*t),d*cos(t)) for t in angles(24)])
    grid('Black leather obi',rows,lambda i,j: '241f20' if i in (0,4) else '332a2a',smooth=True,sharp_rows=(1,4))
    loft('Buckle strap',[(-10,0,0,74,65),(-8,0,0,76,67),(8,0,0,75,67),(10,0,0,74,65)],'2d2422',24,True)
    for t in (.71,-.71,2.5,-2.5):
        p=v(76*sin(t),0,67*cos(t))
        ball('Silver stud',p,5.6,5.6,5.6,'e4caba',10)
    rows=[ring(Z*z,X*r,Y*r,24) for r,z in ((29,59),(33,62),(33,69),(32,72),(29,72),(28,78),(23,87),(20,88))]
    grid('Vermilion cabochon',rows,lambda i,j: [STEEL,'987f6c',PEARL,'c8ac91',RED,RUBY,'d63b1b'][i] if i<6 or j>0 else RED,smooth=True,sharp_rows=(1,2,3,4))
    for t in (.61,2.53,3.75,5.66):
        tube('Claw',[v(35*sin(t),35*cos(t),64),v(34*sin(t),34*cos(t),70),v(29*sin(t),29*cos(t),74)],2.2,'e2ccb5')
skirt()

# Rigid footwear. The forefoot and heel are split blocks under one tabi upper.
def boot(s):
    # cross section through the last, from the counter to the divided toe
    rows=[]
    for z,w,y,h in [(-41,18,46,80),(-32,29,13,106),(-15,33,7,113),(10,34,4,122),(36,35,40,138),(57,38,79,153),(79,41,105,163),(103,41,112,164),(119,35,124,164),(125,22,137,163)]:
        rows.append([v(w*a,lerp(y,h,b),z-abs(a-.08)*1.5) for a,b in
            ((-1,.94),(-1,.57),(-.80,.24),(-.46,.07),(-.15,.01),(0,.0),(.15,.01),(.46,.07),(.8,.24),(1,.57),(1,.94),(.85,1),(-.85,1))])
    grid('Tabi upper',rows,lambda i,j:RED if j in (4,5) else SHADE if j in (10,11,12) else IVORY,smooth=True,sharp_cols=(0,10,11,12))
    for k,w in ((-1,24),(1,16)):
        off=k*s*w*.90
        rows=[]
        for z,rx,y in ((90,.80,116),(112,.92,114),(125,.80,123),(131,.49,137)):
            rows.append([v(off+rx*w*a,lerp(y,163,b),z) for a,b in ((-1,1),(-1,.46),(-.82,.21),(-.5,.05),(0,0),(.5,.05),(.82,.21),(1,.46),(1,1))])
        grid('Divided toe',rows,IVORY,smooth=True,sharp_cols=(0,8))
    tube('Toe piping',[v(0,89,61),v(0,104,84),v(0,114,114),v(0,123,126),v(0,137,132),v(0,165,132)],[(8,2.5),(9,2.5),(7,2.5),(4,2.4),(3.5,2.4),(3.5,2.4)],RED,8,False,Y)
    def sole(name,profile,lower,color):
        rows=[]
        for z,w,y in profile:
            bottom=lower if lower else y+39
            rows.append([v(a*w,lerp(y,bottom,b),z) for a,b in ((-1,.07),(-.94,0),(.94,0),(1,.07),(1,.97),(.96,1),(-.96,1),(-1,.97))])
        grid(name,rows,color)
    base=[(-44,21,105),(-36,31,106),(-23,34,109),(6,34,117),(34,36,127),(57,39,145),(78,43,158),(113,43,159),(129,35,160),(134,20,161)]
    sole('Sandal arch',base,None,lambda i,j:'2b2325')
    sole('Heel',[(z,w,y+20) for z,w,y in base[:4]],222,'2a2224')
    sole('Front platform',[(z,w,y+19) for z,w,y in base[5:]],222,'30272a')
def spats(s):
    rows=[]
    for y,w,d,f in ((-58,30,29,0),(-69,32,31,0),(-67,36,35,0),(-20,30,29,0),(4,29,29,0),(54,37,40,8),(78,40,44,17),(81,38,42,17)):
        rows.append([v(w*sin(t),y-16*abs(cos(t))*(1 if y>50 else 0),d*cos(t)+f) for t in [-.14,.14]+[t for t in angles(20) if t>0]])
    grid('Top boots',rows,lambda i,j:RED if j==0 or i==0 else SHADE if i==6 else IVORY,caps=False,smooth=True,sharp_rows=(1,2,6))
    for a,y,w in ((.63,-48,34),(.65,-18,31),(.63,15,32),(.74,55,41)):
        for sign in (s,-s):
            p=v(sign*sin(a)*w,y,cos(a)*w+max(y,0)*.16)
            ball('Rivet',p,6,7,6,lambda i,j:'f2e1c9' if i<2 else 'b59477' if i>2 else 'd3b497',9)
    for j in (-9,3):
        braid([v(32*sin(t),j+4*cos(t+.53),31*cos(t)) for t in angles(22)+[tau]],5)
    braid([v(s*x,y,z) for x,y,z in ((30,-7,6),(43,-12,5),(55,-8,2),(61,1,2),(59,11,3),(52,16,5),(45,15,6),(31,-1,9))],5)
    ball('Binding',v(s*30,-5,13),9,10,9,RED)
    global B,C
    p=C+B@v(s*31,-7,14)
    R=rot(18)
    rest=V((512+64*(1 if C.x>600 else -1),1355,0))+v(s*31,-7,14)
    space(move('Ankle pendants',root,p,rest,R.transposed()),p-R@v(s*31,-7,14),R)
    for x,y in ((56,42),(34,35)):
        braid([v(s*a,b,c) for a,b,c in ((31,-7,14),((x+31)/2+1,12,21),(x,y,23))],4)
        tassel(v(s*x,y,23),11,43)
def lower(s):
    hip=v(472,640,0)+rot(94)@v(64*s,s*11,0)
    # Segment length is fixed, solve for depth at both ends.
    x,y,u,w=((481,942,422,1272) if s<0 else (626,987,760,1273))
    knee=v(x,y,hip.z+sqrt(378**2-(x-hip.x)**2-(y-hip.y)**2))
    ankle=v(u,w,knee.z-sqrt(342**2-(u-x)**2-(w-y)**2))
    neutralHip=v(512+s*64,635);neutralKnee=neutralHip+Y*378;neutralFoot=neutralKnee+Y*342
    def leg(a,b,c):
        d=(b-a).normalized();e=(c-b).normalized()
        rows=[]
        for f,r,l,z in ((.02,28,37,0),(.09,41,49,0),(.28,55,58,0),(.53,51,56,0),(.74,41,45,-1),(.9,33,34,0),(.965,32,34,2),(1,32,34,3),(1.045,34,34,0),(1.17,37,39,-4),(1.34,37,42,-7),(1.48,34,39,-6),(1.76,24,26,-4),(1.94,21,23,-1),(2.06,22,22,0)):
            mid=a.lerp(b,f) if f<=1 else b.lerp(c,f-1)
            if s<0 and a==hip and f>=1:mid.x-=13*max(0,1-abs(f-1.36)/.42)
            axis=d.lerp(e,min(1,max(0,(f-.91)/.18))).normalized()
            q=Y.rotation_difference(axis)
            rows.append(ring(mid+q@Z*z,q@X*r,q@Z*l,16))
        return rows

    R=rot(0 if s<0 else 10,Z)@rot(21 if s<0 else 42)@rot(0 if s<0 else -1,X)
    # Contact at heel and toe for the planted foot and at the front block on the other.
    depth=max((R@v(x*.96,222,z)).y for x,z in ((-35,129),(35,129),(-20,134),(20,134),(-43,78),(43,78)))
    ankle.y=1272 if s<0 else 1277
    ankle.z=knee.z-sqrt(342**2-(u-x)**2-(ankle.y-y)**2)
    space(root)
    grid('Hosiery',leg(hip,knee,ankle),lambda i,j:'241e21' if i<2 else '352c30' if i<=9 else '30292d',smooth=True,rest=leg(neutralHip,neutralKnee,neutralFoot))
    print('Ankle',s,hip,knee,ankle)
    last=v(ankle.x+(0 if s<0 else 68),1494-depth,ankle.z-(0 if s<0 else 34))
    carrier=move('Geta',root,last,neutralFoot,R.transposed())
    space(carrier,last,R)
    boot(s)
    shaft=Y.rotation_difference(Y.lerp((ankle-knee).normalized(),.53 if s<0 else .86).normalized()).to_matrix()@rot(20 if s<0 else 31)

    space(move('Tall cuff',root,ankle,neutralFoot,shaft.transposed()),ankle,shaft)
    spats(-1)
for side in (-1,1):lower(side)


def fan(p,side):
    axis=(99 if side<0 else -70)
    u=rot(axis,Z)@X
    w=rot(axis,Z)@Y
    w=rot(-27 if side<0 else -28,u)@w
    n=u.cross(w)
    spread=65 if side<0 else 76
    def spoke(j,r,z=0):
        t=radians((j/12-1)*spread)
        return p+(u*cos(t)+w*sin(t))*r+n*(z+((j%2)-.5)*13*r/200)
    rows=[[spoke(j,r) for j in range(25)] for r in (46,58,79,82,184,185,198,201)]
    palette=['ffe6c3','d2ad87','ffeac7','ffe6ce','bf2d19','e44021','352725','251d1b']
    grid('Pleated washi',rows,lambda i,j:palette[(0 if i<=2 else 4 if i==3 else 6)+j%2],False,False)
    for j in range(0,25,2):
        r=201 if j in (0,24) else 46
        tube('Ebon rib',[p,spoke(j,19),spoke(j,r)],[3,1.75,3.6 if r>100 else 2.2],DARK,6)
    for j in range(1,24,2):
        tube('Ebon rib',[p,spoke(j,46)],[.78,1.18],'49352b',5)
    ball('Fan rivet',p,11,11,10,HAIR)
    for sign in (-1,1):
        ball('Rivet cap',p+n*(9.72 if side<0 and sign>0 else 9)*sign,u*5,w*5,n*2,'dab897')
# The printed sun shares the cloth's UVs through all poses.
sunmat=mat.copy();sunmat.name='Hinomaru'
ink=np.ones((1024,512,4),np.float32)
y,x=np.mgrid[0:1024,0:512]
u=x/511;w=y/1023
angle=np.arctan2(w*2.23,u-.245)
mask=(u-.245)**2+(w*2.23)**2<.14**2
mask|=(angle<.195)|((angle>.40)&(angle<.57))|((angle>.80)&(angle<.965))|((angle>1.14)&(angle<1.31))|((angle>1.5)&(angle<1.69))|(angle>2.23)
mask&=(w<.49)
mask|=(u<.031)
ink[:,:,:3]=np.where(mask[:,:,None],np.array([.8,.19,.095]),np.array([1,.89,.76]))*(.984+.16*np.tile(g,(2,1)))[:,:,None]
sunimg=bpy.data.images.new('Rising sun print',512,1024,alpha=False)
sunimg.pixels.foreach_set(ink.ravel());sunimg.pack()
tx=next(x for x in sunmat.node_tree.nodes if x.type=='TEX_IMAGE')
tx.image=sunimg;tx.extension='EXTEND'
def sleeve(s,S,E,P,S0,E0,P0):
    # One continuous arch runs from front hem over the forearm to back hem.
    left=s<0
    us=[0,.026,.061,.155,.29,.45,.57,.66,.73,.81,.90,1]
    vs=[0,.017,.035,.054,.073,.092,.11,.153,.21,.30,.43,.56,.7,.85,1]
    def shape(S,E,P,rest):
        D=(P-E).normalized()
        upper=(E-S).normalized()
        A=Y.cross(D).normalized()*(-s)
        U=(D*D.y-Y).normalized()
        def cross(u):
            b=.738
            if u<=b:
                f=.615*(1-u/b)
                c=E.lerp(P,f)
                t=max(0,(u-b+.125)/.25)
            else:
                f=(u-b)/(1-b)
                c=E.lerp(S,f*.35)
                t=.5+.5*f
            blend=t*t*(3-2*t)
            q=D.rotation_difference(D.lerp(upper,blend).normalized())
            return c,q@A,q@U
        if rest:
            tip=E.lerp(P,.63)+Y*382;inner=E.lerp(S,.3)+Y*336
        elif left:
            tip=v(230,1026,207);inner=v(408,948,156)
        else:
            tip=v(872,782,244);inner=v(708,839,143)
        def patch(u,w,sign,inset):
            c,a,up=cross(u)
            r=36+4*sin(u*pi)-3*u-4*max(0,(u-.78)/.22)-inset
            if w<=.11:
                t=w/.11*pi*.5
                return c+(up*cos(t)+sign*a*sin(t))*r
            f=(w-.11)/.89
            edge=c+sign*a*r
            if not rest and left:
                delta=v(27,-5,6)
                lift=v(0,0,57*u)
            elif not rest:
                delta=v(-29,2,24)
                lift=v(0,0,10)
            else:
                delta=v(0,0,29);lift=V()
            hem=tip.lerp(inner,u)+sign*Z*(6-inset)
            pleat=3*sin(3*pi*u)*sin(f*pi)
            if not rest and left:
                lift.z-=128*max(0,(u-.69)/.31)**2*(1-f)**2
                edge-=up*max(0,(u-.7)/.30)*39*min(1,f/.093)
            return edge.lerp(hem,f)+sign*delta*sin(f*pi)*(.72-.38*u)+lift*sin(f*pi)+Z*pleat
        def panel(k):
            return [[patch(u,w,sign,k) for u in us] for w,sign in ww]
        return panel
    ww=[(w,-1) for w in reversed(vs)]+[(w,1) for w in vs[1:]]
    pose=shape(S,E,P,False);rest=shape(S0,E0,P0,True)
    outer=pose(0);inside=pose(2.3);flat=rest(0);lining=rest(2.3)
    shell=grid('Kimono sleeve',outer,'ffffff',False,False,smooth=True,rest=flat)
    shell.data.materials[0]=sunmat
    for k,loop in enumerate(shell.data.loops):
        i,j=divmod(loop.vertex_index,len(us))
        shell.data.uv_layers[0].data[k].uv=(us[j],1-ww[i][0])
    grid('Silk lining',inside,lambda i,j:RED if j==0 else '741b12',False,False,smooth=True,rest=lining)
    def rim(rows,z):
        return [r[z] for r in rows]
    grid('Red turnback',[rim(outer,0),rim(inside,0)],RED,False,False,rest=[rim(flat,0),rim(lining,0)])
    def return_seam(rows):
        return [rows[0],rows[-1]]
    grid('Hem fold',return_seam(outer),WINE,False,False,rest=return_seam(flat))
    def rear(rows):
        path=rim(rows,-1)
        return [path[:9],list(reversed(path[-9:]))]
    grid('Underarm fold',rear(outer),IVORY,False,False,rest=rear(flat))

def refine(pts, faces):
    # Catmull-Clark on the identical control topology in both states.
    mid=[sum((pts[i] for i in f),V())/len(f) for f in faces]
    edges={};vfaces=[[] for p in pts];neighbors=[set() for p in pts]
    for k,f in enumerate(faces):
        for i,a in enumerate(f):
            b=f[i-1];key=(min(a,b),max(a,b))
            edges.setdefault(key,[]).append(k)
            neighbors[a].add(b);neighbors[b].add(a)
            vfaces[a].append(k)
    points=[]
    for j,p in enumerate(pts):
        n=len(neighbors[j])
        F=sum((mid[f] for f in vfaces[j]),V())/n
        Q=sum((pts[u] for u in neighbors[j]),V())/n
        points.append((p*(n-2)+F+Q)/n)
    edge_ids={}
    for (a,b),ff in edges.items():
        assert len(ff)==2
        edge_ids[a,b]=edge_ids[b,a]=len(points)
        points.append((pts[a]+pts[b]+mid[ff[0]]+mid[ff[1]])*.25)
    offset=len(points)
    points.extend(mid)
    return points,[(v,edge_ids[v,f[(j+1)%len(f)]],offset+i,edge_ids[v,f[j-1]]) for i,f in enumerate(faces) for j,v in enumerate(f)]

# Finger order runs from the little finger to the thumb. Both sides share
# every ring, joint spacing and nail bed. Only articulation changes.
DIGITS=(
    (42, (.15,.38,.61,.76,.87,.95,1), (6.15,5.7,5.3,4.8,4.3,3.15,1.24)),
    (49, (.14,.37,.57,.72,.85,.945,1), (7.0,6.3,5.8,5.25,4.82,3.55,1.3)),
    (53, (.14,.37,.57,.72,.85,.945,1), (7.05,6.4,5.95,5.45,5,3.7,1.34)),
    (49, (.14,.37,.57,.72,.85,.945,1), (7.05,6.4,5.9,5.4,5,3.7,1.34)),
    (46, (.17,.35,.50,.64,.77,.88,.955,1), (10.3,9,7.7,6.95,6.05,5.3,4.0,1.95)),
)

def finger_path(base,guide,j):
    # Transport the same phalanges onto each pose. Guides describe
    # directions only. Foreshortening cannot change the segment lengths.
    length,stations,_=DIGITS[j]
    line=[base]+guide
    dist=[0.]
    for a,b in zip(line,line[1:]):dist.append(dist[-1]+(b-a).length)
    def sample(f):
        d=f*dist[-1]
        k=next(i for i in range(len(guide)) if d<=dist[i+1])
        return line[k].lerp(line[k+1],(d-dist[k])/(dist[k+1]-dist[k]))
    path=[base]
    for a,b in zip((0.,)+stations,stations):
        path.append(path[-1]+(sample(b)-sample(a)).normalized()*(b-a)*length)
    return path

def grip_arm(driver,S,E,P,S0,E0,P0,side):
    low=side<0
    def point(x,y,z):return v(x,y,z+P.z)
    grip=point(187,735,23) if low else point(746,274,0)
    def make(rest):
        pts=[];faces=[];beds=[]
        def section(points):
            idx=list(range(len(pts),len(pts)+len(points)))
            pts.extend(points)
            return idx
        def connect(a,b,web=False):
            for i in range(len(a)):
                if web and i in (2,3):continue
                j=(i+1)%len(a)
                faces.append((a[i],a[j],b[j],b[i]))
        def contour(p,w,h,x,n):
            return section([p+x*w*t+n*h*sqrt(1-t*t)*sign for sign in (1,-1)
                for t in ((-.95,-.61,0,.61,.95) if sign==1 else (.95,.61,0,-.61,-.95))])
        a,b,c=(S0,E0,P0) if rest else (S,E,P)
        d=(c-b).normalized()
        radial=Z if rest else v(.82,.57,-.12) if low else v(.06,.09,-1)
        n=radial.cross(d).normalized()*(-side)
        x=d.cross(n).normalized()*(-side)
        for j,(u,r) in enumerate(((-1,25),(-.48,26),(0,24),(.23,26),(.44,25),(.58,22),(.74,18.5),(.89,14.6),(.98,13.4))):
            p=b.lerp(a,-u) if u<0 else b.lerp(c,u)
            if not rest and not low and u>.84:
                t=.23 if u<.95 else .65
                Q=d.rotation_difference(d.lerp(-Y,t).normalized())
                q=contour(p-X*t*1.7+Y*t*4,r*1.13,r*1.04,Q@x,Q@n)
            else:q=contour(p,r*1.13,r*1.04,x,n)
            if j:connect(prev,q)
            else:faces.append(q)
            prev=q
        if rest:
            # Open palm down, thumb forward. Model once in a local frame
            # measured along the arm, across the hand and toward its back.
            def palm(t,r,h):return c+d*t+x*r+n*h
            rows=[(palm(t,0,z),w,h) for t,w,h,z in
                  ((0,15,11.8,0),(12,19,12,0),(23,22,12,0),(35,24,10.5,0))]
            web=[[palm(16,14,8),palm(16,20,1),palm(16,18,-7)],
                 [palm(34,15,8),palm(34,21,1),palm(34,20,-7)]]
            rim=[palm(*k) for k in ((39,-24,-2),(44,-13,0),(47,0,1),(47,13,.5),(44,25,-1))]
            guides=[[palm(96,r,-3)] for r in (-26,-9,7,23)]
            guides.append([palm(32,27,-2),palm(45,34,-4),palm(67,44,-7)])
        elif low:
            direction=v(-.57,.73,.37).normalized()
            n=radial.cross(direction).normalized()
            x=direction.cross(n)
            rows=[(point(a,b,z),w,h) for a,b,z,w,h in
                  ((215,683,1,15,12),(209,692,5,19,14),(201,700,9,23,15),(192,706,10,24,13))]
            web=[[point(202,697,25),point(215,705,24),point(218,713,15)],
                 [point(192,710,23),point(202,715,21),point(211,715,12)]]
            rim=[point(*k) for k in ((165,707,22),(176,712,13),(189,716,8),(201,718,3),(211,721,2))]
            guides=[
                [(166,714,18),(160,723,14),(157,731,8),(156,736,5),(157,740,3),(162,742,2)],
                [(179,720,9),(173,728,3),(169,737,1),(169,742,2),(171,748,6),(174,752,10)],
                [(194,722,5),(190,731,2),(186,741,3),(185,746,5),(186,751,10),(188,752,16),(189,751,19)],
                [(208,726,-3),(209,735,-4),(206,741,1),(203,744,5),(198,743,9),(195,739,12),(191,738,12.3)],
                [(203,711,27),(198,717,32),(192,724,37),(186,731,38.3),(182,736,38.35)]]
        else:
            # Edge-on palm behind the upper fan. The fingers splay across
            # its front while the thumb opposes them behind the rivet.
            x=-Z;n=X
            rows=[(point(a,b,z),w,h) for a,b,z,w,h in
                  ((775,342,0,15,12),(777,332,1,19,13),(779,321,2,22,13),(781,311,3,24,11))]
            web=[[point(784,318,-15),point(774,320,-18),point(766,320,-10)],
                 [point(786,302,-11),point(776,304,-19),point(768,304,-9)]]
            rim=[point(*k) for k in ((778,303,33),(781,298,19),(782,294,6),(786,289,-8),(786,283,-22))]
            guides=[
                [(778,294,27),(763,290,28),(751,305,23),(744,314,19)],
                [(778,287,13),(759,279,17),(745,292,16),(733,303,14)],
                [(778,284,0),(768,268,6.5),(751,264,12.35),(738,260,14)],
                [(791,277,-12),(786,264,-4),(775,255,1),(760,237,8)],
                [(768,305,-15),(757,294,-12),(743,283,-10.9),(735,272,-7.8)]]
        for j,(p,w,h) in enumerate(rows):
            q=contour(p,w,h,x,n)
            if j>=2:pts[q[2]:q[4]+1]=web[j-2]
            if j>=2 and rest:
                pts[q[5]]=p+v(0,10.5,12)
                pts[q[6]]=p+v(0,11,6)
            if j>=2 and not low and not rest:
                pts[q[1]]=p+v(11,0,2)
                pts[q[5]]=p+v(-10,0,-2)
                pts[q[6]]=p+v(-11,0,5)
            if j==3:thumb=[prev[2],prev[3],prev[4],q[4],q[3],q[2]]
            connect(prev,q,j==3)
            prev=q
        lift=n*7 if rest or not low else v(.9,-1.5,7)
        q=section([t+lift for t in rim]+[t-lift for t in reversed(rim)])
        connect(prev,q)
        for j,(_,_,widths) in enumerate(DIGITS):
            old=thumb if j==4 else [q[j],q[j+1],q[8-j],q[9-j]]
            guide=guides[j] if rest else [point(*k) for k in guides[j]]
            base=sum((pts[k] for k in old),V())/len(old)
            path=finger_path(base,guide,j)
            axis=pts[old[2 if j==4 else 1]]-pts[old[0]]
            start=len(faces)
            for k,r in enumerate(widths,1):
                p=path[k]
                tangent=(path[min(k+1,len(path)-1)]-path[k-1]).normalized()
                if k==1 and j==4 and (rest or not low):
                    axis=tangent.cross(pts[old[1]]-pts[old[4]]).normalized()*(-side)
                elif k==1:axis=(axis-tangent*axis.dot(tangent)).normalized()
                else:axis=last.rotation_difference(tangent)@axis
                last=tangent
                normal=axis.cross(tangent)*(-side)
                xy=((-1,.62),(0,1.18),(1,.62),(1,-.62),(0,-1.18),(-1,-.62)) if j==4 else ((-1,1),(1,1),(1,-1),(-1,-1))
                new=section([p+(axis*a+normal*b)*r for a,b in xy])
                if j==4 and k==1 and (rest or not low):
                    for i,u in enumerate(new):
                        pts[u]=pts[u].lerp(pts[old[i]]+tangent*6,.60)
                connect(old,new)
                old=new
            faces.append(old)
            up=n if rest else (Z if (low==(j==4)) else -Z)
            if rest and j==4:up=(n+x).normalized()
            if not rest and low and j<4:up=(Y-Z*.7 if j<3 else Y+Z)
            beds.append((path,up,start,len(faces)))
        for _ in range(2):pts,faces=refine(pts,faces)
        # Soften the transition into the skin without rounding the nails
        # or the contact pads. The cage keeps each digit's length fixed.
        root=beds[4][0][0]
        links={}
        for face in faces:
            for i,u in enumerate(face):
                links.setdefault(u,set()).update((face[i-1],face[(i+1)%len(face)]))
        weights={j:min(.72,(26-(p-root).length)/12) for j,p in enumerate(pts) if (p-root).length<26}
        for _ in range(12):
            smooth={j:pts[j].lerp(sum((pts[i] for i in links[j]),V())/len(links[j]),w) for j,w in weights.items()}
            for j,p in smooth.items():pts[j]=p
        return pts,faces,beds
    space(driver)
    pts,faces,beds=make(False)
    flat,topology,open_beds=make(True)
    assert faces==topology
    mesh('Forearm and palm',pts,faces,SKIN,True,flat)
    def nail(j,points,info):
        path,up,first,end=info[j]
        axis=(path[-1]-path[-4]).normalized()
        width=axis.cross(up).normalized()
        outward=width.cross(axis)
        length=(3.65,4.0,4.15,4.05,4.7)[j]
        skin=BVHTree.FromPolygons(points,faces[16*first:16*end])
        def section(t,s,rise):
            p=path[-1]+axis*(length*(s*cos(t)-1.32))+width*(length*.62*s*sin(t))
            hit,normal,_,_=skin.ray_cast(p+outward*16,-outward,28)
            if hit is None:raise ValueError(('Nail',j,low,points is flat))
            return hit+normal*math.copysign(abs(rise),rise*normal.dot(outward))
        return [[section(t,s,h) for t in angles(16)] for h,s in ((-.44,.96),(.12,1),(.29,.92),(.41,.65),(.45,.32))]
    for j in (4,0,1,2,3):
        grid('Nail',nail(j,pts,beds),'ffe8c6',smooth=True,rest=nail(j,flat,open_beds))
    # The performer releases both props in the inspection pose.
    prop=control('Fan grip',driver)
    for f in (0,1):
        prop.scale=(0.,)*3
        prop.keyframe_insert('scale',frame=f)
    track(prop,'TPose')
    prop.scale=(1.,)*3
    space(prop)
    fan(grip,side)

def arm(s):
    L=s<0
    shoulder=v(411 if L else 575,378,56 if L else -49)
    x,y=(349,534) if L else (650,462)
    E=v(x,y,shoulder.z+sqrt(169**2-(x-shoulder.x)**2-(y-shoulder.y)**2))
    x,y=(216,681) if L else (775,347)
    P=v(x,y,E.z+sqrt(268**2-(x-E.x)**2-(y-E.y)**2))
    sh0=v(512+s*104,365);E0=sh0+X*s*169;P0=E0+X*s*268
    print('Arm',s,shoulder,E,P)
    driver=sway('Sleeve',chest,shoulder,Z,-.72 if L else .53,phase=True)
    space(driver)
    def upper(a,b):
        q=Y.rotation_difference((b-a).normalized())
        return [ring(a.lerp(b,t if L or a==sh0 else t*1.23),q@X*w,q@Z*d,24) for t,w,d in ((-.21,23,31),(-.14,39,47),(0,50,57),(.32,45,52),(.51,46,48),(.64,50,53),(.706,46,48),(.76,42,44),(.735,39,41))]
    gathered=grid('Gathered sleeve',upper(shoulder,E),lambda i,j:SHADE if i==7 else IVORY,smooth=True,rest=upper(sh0,E0),sharp_rows=(5,7))
    def cap(a,b,flat):
        rows=[]
        n=rot(28 if not flat else 0)
        for j,k in enumerate((0,.36,.68,.95,1,.99,.9)):
            row=[]
            for z in (-1,-.95,-.86,-.66,-.4,0,.4,.66,.86,.95,1):
                f=abs(z)
                d=59+42*k-(4 if j>4 else 0)
                y=-56+k*3+f**2.4*(111-32*k)+(3 if j>4 else 0)
                x=-64+134*k-k*f**1.65*85
                # Raise only the front fold where the dancing arm sweeps
                # forward. In the T-pose both shoulders open identically.
                if flat:y-=16*f
                elif not L:y-=38*max(0,z)**2
                row.append(a+n@v(s*x,y,z*d))
            rows.append(row)
        return rows
    fold=grid('Folded shoulder',cap(shoulder,E,False),lambda i,j:SHADE if i>=5 else 'ffe8cf',False,False,smooth=True,rest=cap(sh0,E0,True),sharp_rows=(4,5))
    # Both pieces share the sleeve's rigid idle driver. Test their local
    # triangles in both authored states, including the folded return.
    def surface(part,pose):
        data=part.data
        verts=data.shape_keys.key_blocks[pose].data
        return BVHTree.FromPolygons([p.co for p in verts],[list(f.vertices) for f in data.polygons])
    for pose in ('Dance','Level'):
        if surface(fold,pose).overlap(surface(gathered,pose)):
            raise ValueError(f'Upper sleeve pierces {fold.name} in {pose}')
    sleeve(s,shoulder,E,P,sh0,E0,P0)
    grip_arm(driver,shoulder,E,P,sh0,E0,P0,s)
for s in (-1,1):arm(s)


H=v(475,182,39)
HR=rot(14,Z)@rot(41)@rot(-10,X)
gaze=sway('Head turn',chest,H,Y,-2.1,phase=True)
head=move('Chignon',gaze,H,v(512,179,12),HR.transposed())
space(head,H,HR)
def portrait():
    # Measured stations in profile, scalp to chin. A separate bridge, alar
    # folds and lips sit over the continuous cheek and forehead surface.
    skull=[(-81,6,0,6),(-64,51,0,54),(-40,65,0,72),(-12,73,0,80),(4,75,2,80),
        (12,74,4,77),(24,72,10,73),(35,67,17,68),(47,59,27,57),(57,48,36,46),
        (69,33,46,32),(78,18,51,22),(84,7,58,10),(86,2,62,3)]
    def level(y):
        for (a,*r),(b,*q) in zip(skull,skull[1:]):
            if a<=y<=b:return [lerp(i,j,(y-a)/(b-a)) for i,j in zip(r,q)]
    def face(x,y,d=0):
        w,c,r=level(y)
        return v(x,y,c+r*sqrt(max(.001,1-(x/w)**2))+d)
    loft('Porcelain',[(y,0,z,w,d) for y,w,z,d in skull],SKIN,48,True)
    for s in (-1,1):
        def eye(x,y,d):return face(s*x,y,d)
        def stroke(name,pts,c,k=1):
            rows=[]
            for x,y,t in pts:
                rows.append([eye(x,y-t*.5,k),eye(x,y+t*.5,k)])
            grid(name,rows,c,False,False,True)
        stroke('Eyelid shadow',[(8,17,.05),(15,11,9),(21,10,15),(29,8,18),(38,6,19),(51,1,13),(58,-6,.08)],'c38466',.6)
        stroke('Sclera',[(11,18,.2),(17,15,6),(24,13,10),(30,12,12),(37,11,12),(43,9,11),(49,6,8),(54,2,.3)],'fff1d9',1.5)
        # Iris clipped to the lower eyelid and shaded with a metallic rim.
        for i,(r,col) in enumerate(((10.8,'251712'),(9.7,'6a4833'),(8.5,'49352d'),(5.6,'1b1415'))):
            rows=[]
            for j in range(15):
                u=cos(pi*(j+.07)/14.14);h=sin(pi*(j+.07)/14.14)
                x=32+r*u;y=9
                rows.append([eye(x,t,2+.40*i) for t in (max(y-h*r,7-.2*(x-32)),min(y+(r-1)*h,17.8-.24*(x-32)))])
            grid('Amber iris',rows,col,False,False,True)
        for x,y,r in ((27,10,1.42),(29,13,.74),(38,14,.9)):
            p=eye(x,y,3.8)
            ball('Catch light',p,r,r,r,'fff7df',8,True)
        stroke('Beni',[(10,18,.3),(17,10,5),(24,7,7),(32,5,9),(42,1,9),(53,-4,9),(65,-12,.1)],RED,4.2)
        stroke('Rouge',[(20,19,.1),(31,18.8,.9),(40,16.5,2.2),(48,13,4.5),(53,7,8),(57,0,.3)],RED,2.3)
        stroke('Sumi',[(10,19,.2),(16,13,4),(22,9,6),(30,7,8),(41,4,10),(50,.2,10),(57,-4,8),(67,-15,.01)],'160e12',5)
        stroke('Lower lash',[(24,18.7,.1),(35,17.8,.87),(43,15,1.8),(49,10,3),(54,4,4)],INK,4.1)
        stroke('Brow',[(16,1,.1),(24,-5,4),(38,-12,6),(49,-17,3),(55,-20,.1)],'291914',1.5)
        ball('Ear',v(s*73,25,16),X*12,v(-s*6,23,0),Z*16,SKIN,smooth=True)
        ball('Concha',v(s*81,26,19),X*3,Y*12,Z*8,'c38667',10,True)
        tube('Helix',[v(s*x,y+7,z+15) for x,y,z in ((77,26,12),(79,12,13),(81,2,6),(82,-2,-8),(84,12,-13),(79,30,-8),(70,38,5))],[2,4,4,3,3,4,4],SKIN,8,True)
    rows=[]
    for y,w,h in ((15,5,.05),(25,6,2.5),(38,7,6),(42,8,10),(43,8,11),(45,7,5),(48,3,.2)):
        rows.append([face(w*t,y,h*(1-abs(t))+.12) for t in (-1,-.38,0,.38,1)])
    grid('Bridge',rows,lambda i,j: 'c98464' if i>=4 and j==1 else 'ffe2ca' if j==1 else 'e6ad8c' if j==2 else SKIN,False,False,True)
    def lips(name,points,c,d):
        grid(name,[[face(x,y,d) for y in (a,b)] for x,a,b in points],c,False,False,True)
    lips('Upper lip',[(-11,57,57.2),(-6,55.5,58),(-3,54.5,58),(0,55,58),(3,54.5,58),(6,55.5,58),(11,57,57.2)],'a72a21',2)
    lips('Lower lip',[(-10,57,57.2),(-5,58,61),(0,58,62),(5,58,61),(10,57,57.2)],'ea492e',2)
    lips('Mouth',[(-11,56.7,57.1),(-4,57,58),(0,57,58.8),(4,57,58),(11,56.7,57.1)],'5f1b18',2.6)
portrait()
def hair():
    def cap(t,u,b=0):
        # Top at the crown, deep nape in back, high cut at both ears.
        h=1.24+.72*(1-cos(t))
        return v((88+b)*sin(h*u)*sin(t),-94*cos(h*u),(90+b)*sin(h*u)*cos(t)-6)
    grid('Crown',[[cap(t,u) for t in angles(32)] for u in (.01,.18,.34,.51,.69,.82,1)],HAIR,smooth=True)
    for j in range(18):
        t=(j+.5)*tau/18
        rows=[]
        for i,u in enumerate((.02,.23,.42,.53,.57,.66,.68,.84,.997,1)):
            rows.append([cap(t+(f-.5)*tau/18+.06*(1-u),u,(0 if i==9 else 3.5*sin(f*pi)+1)) for f in samples(5)])
        grid('Combed hair',rows,lambda i,k:'564950' if i in (4,5) and k!=4 else DARK if k==4 else HAIR,False,False,smooth=True,sharp_rows=(8,))
    for s in (-1,1):
        for j,(t1,t2,y,h) in enumerate(((.069,.335,-6,-10),(.33,.61,-11,-14),(.66,.85,-14,-17),(.75,1.04,75,59),(1.04,1.25,59,48))):
            rows=[]
            for i,(w,z) in enumerate(((-92,14),(-82,45),(-65,71),(-57,79),(-55,80),(-43,86),(-41,87),(-26,92),(0,94),(1,92))):
                row=[]
                for k,f in enumerate(samples(6)):
                    t=s*lerp(t1,t2,f)
                    rad=z+sin(f*pi)*2.1
                    height=w if i<8 else lerp(y,h,f)
                    if i==7 and j>=3:height=-13
                    if i==8 and j>=3:rad=91+f*5
                    if i==8 and j>=3 and s>0:height+=19
                    if s>0 and j>=3 and i==8:t+=.09
                    row.append(v(rad*sin(t)+((15 if s<0 else 22) if i==8 and j>=3 else 0),height,rad*cos(t)+10+((15 if s<0 else 35*(1-f)) if i==8 and j>=3 else 0)))
                rows.append(row)
            if j>=3:
                rows[9]=[p-Z*5-X*4*s for p in rows[8]]
            # Turn under the lower edge, return behind the lock to the root.
            rows.extend([[p-v(6*sin(s*(t1+t2)*.5),0,6*cos((t1+t2)*.5)) for p in row] for row in reversed(rows[:8])])
            grid('Temple lock' if j>=3 else 'Fringe',rows,lambda i,k:INK if k==5 and j!=0 or i>=8 else SHINE if i==4 or i in (3,5) and k%3==1 else HAIR,False,False,smooth=True,sharp_rows=(8,9))
            for k in (0,6):
                grid('Cut edge',[[rows[i][k],rows[-1-i][k]] for i in range(9)],DARK,False,False)
hair()
# Hair and ornament are attached to the back of the head. The fall takes
# its own delayed motion about the knot while retaining the same length.
knot=v(408,99,-27)
newKnot=v(512,179,12)+HR.transposed()@(knot-H)
fall=sway('Silk fall',gaze,knot,Z,-.58,phase=True)
train=move('Ponytail',fall,knot,newKnot,rot(-20))
space(train)
rows=[(101,413,-33,36,32),(81,381,-74,38,45),(105,328,-130,55,61),(139,293,-179,76,67),
    (195,248,-216,73,77),(210,238,-222,73,79),(226,228,-226,74,80),(246,213,-234,70,78),
    (310,176,-254,73,76),(401,130,-278,69,72),(493,98,-284,67,67),(520,88,-288,63,65),
    (613,72,-293,58,61),(765,68,-308,47,55),(941,80,-321,34,43),(1033,94,-324,24,29),
    (1126,120,-329,17,22),(1203,158,-327,10,15),(1285,208,-314,.45,.5)]
def tail():
    rings=[]
    for i,(y,x,z,w,h) in enumerate(rows):
        n=V((1,0,0))
        if i<4:n=v(.63,.78,0)
        elif i<13:n=v(.89,.46,0)
        r=[v(x,y,z)+(n*sin(t)*w+Z*cos(t)*h)*(1.018 if j%4 else .98) for j,t in enumerate(angles(24))]
        rings.append(r)
    grid('Lacquered tail',rings,lambda i,j:('584951' if i in (4,5,6) else '463a40') if (i in (4,5,6,10) and j in (19,20,21,22,23,0,1,2,9,10,11,12)) else ('2d2529','30292d','2b2528','262024')[j%4],smooth=True)
tail()
orn=move('Crane and cords',gaze,knot,newKnot,rot(-38))
space(orn)
def ornaments():
    for j in (0,12):
        braid([v(409+j+37*cos(t),102+j*.16+21*sin(t),-46+38*sin(t)) for t in angles(22)+[0]],8)
    braid([v(x,y,z+73) for x,y,z in [(411,99,-60),(380,104,-47),(353,113,-37),(338,129,-31),(340,147,-31),(353,157,-32),(366,154,-30),(386,122,-42),(412,98,-59)]],7)
    for f in (0,1):
        braid([v(x+f*22,y-9*f,z-12*f+74) for x,y,z in ((410,98,-57),(388,116,-40),(363,162,-27),(353,196,-18),(348,236,-13))],7)
        tassel(v(348+f*26,236-10*f,61-f*12),18-f*2,68-f*10)
    # Folded paper crane. Wing tips, beak and keel have distinct near and far facets.
    p=[(413,91,0),(373,95,0),(374,73,10),(392,88,20),(388,47,0),(401,64,9),
       (340,42,4),(310,18,2),(354,41,8),(361,86,2),(417,13,6),(424,14,1),(445,35,3),
       (426,11,0),(421,21,6),(403,49,3),(380,53,5),(374,73,-15),(401,64,-13),(394,90,-19)]
    faces=[(0,3,5),(3,2,5),(1,2,3),(1,9,2),(9,6,2),(8,2,6),(7,8,6),(2,16,8),(2,4,5),(5,4,15),(5,15,10),(0,5,10),(10,14,0),(10,13,11),(11,13,12),(11,12,14),(1,3,0),(17,18,4),(17,19,18),(19,0,18),(19,1,0),(0,10,18),(4,2,17),(17,2,1),(18,10,15),(18,15,4)]
    mesh('Orizuru',[v(x,y,z+13) for x,y,z in p],faces,[IVORY,PEARL,IVORY,PEARL,SHADE,IVORY,PEARL,'f9dfbe',IVORY,'d8af8c',PEARL,IVORY,SHADE,'e2c3aa',PEARL,'c89b79',SHADE,IVORY,PEARL,SHADE,IVORY,PEARL,IVORY,SHADE,IVORY,PEARL],sealed=False)
ornaments()


# Bake a warm, short-reach occlusion wash into the same named colour
# channel as the cloth tint. Fine line art keeps its original value.
def shade():
    verts=[];faces=[]
    artwork=('Sumi','Lash','Mouth','Beni','Rouge','Amber iris','Nail','Catch light','Lower lash','Brow','Bridge','Sclera','Eyelid shadow','Upper lip','Lower lip')
    ignore=('Dart','Silk lining','Turned seam')
    for ob in objects:
        if ob.name.startswith(artwork+ignore):continue
        off=len(verts)
        verts.extend(v.co.copy() for v in ob.data.vertices)
        faces.extend([k+off for k in p.vertices] for p in ob.data.polygons)
    scene=BVHTree.FromPolygons(verts,faces)
    rays=[V((sin(i*2.4)*sqrt(1-t*t),cos(i*2.4)*sqrt(1-t*t),t)) for i,t in enumerate([2*(j+.5)/34-1 for j in range(34)])]
    for ob in objects:
        if ob.name.startswith(artwork+ignore):continue
        data=ob.data
        skin=ob.name.startswith(('Porcelain','Palm','Finger','Forearm','Middle','Index','Ring','Thumb','Small'))
        fabric=ob.name.startswith(('Furisode','Folded shoulder','Crossed','Split hem','Pleated washi','Pressed pleats','Top boots','Gathered','Kimono'))
        cols=data.color_attributes['Pigment']
        distances=[]
        for vertex in data.vertices:
            p=vertex.co;n=vertex.normal
            hits=[0.,0.];weights=[.01,.01]
            for ray in rays:
                f=ray.dot(n)
                if f<0 and not fabric:continue
                length=.075 if skin else .20
                w=abs(f)
                weights[f<0]+=w
                result=scene.ray_cast(p+ray*.009,ray,length)[3]
                if result:hits[f<0]+=w*(1-result/length)
            distances.append(min(hits[0]/weights[0],hits[1]/weights[1] if fabric else 1))
        for face in data.polygons:
            mean=sum(distances[j] for j in face.vertices)/len(face.vertices)
            for j in face.loop_indices:
                # A face average baked into adjacent corners would paint a
                # faint polygon grid back over the continuous cloth normals.
                cover=lerp(distances[data.loops[j].vertex_index],mean,0 if face.use_smooth else .24)
                shadow=max(.23,1-cover*(.77 if skin else 1.03))
                r,g,b,a=cols.data[j].color
                cols.data[j].color=r*shadow**.88,g*shadow**1.09,b*shadow**1.19,a
shade()
# Keep all rest tracks muted in the source. Export samples both NLA groups.
camdata=bpy.data.cameras.new('Orthographic');camdata.type='ORTHO';camdata.ortho_scale=1536/250
sc.camera=bpy.data.objects.new('Matched',camdata);sc.collection.objects.link(sc.camera)
sc.camera.location=world(v(512,768,3700));sc.camera.rotation_euler=(pi/2,0,0)
sc.render.resolution_x=1024;sc.render.resolution_y=1536;sc.render.resolution_percentage=100
sc.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.overlay.show_overlays=False
bpy.data.texts.load(str(here/'set_pose.py'),internal=True)
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Kagari.blend'),compress=True)
for tr in neutral:tr.mute=False
sc.frame_set(0)
print('Surfaces',len(objects),'cloth keys',len(deform))
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=True,
    export_animation_mode='NLA_TRACKS',export_morph=True,export_morph_normal=True,export_vertex_color='ACTIVE',
    export_force_sampling=True,export_optimize_animation_keep_anim_object=True,export_optimize_animation_size=False,
    export_frame_range=False,export_anim_slide_to_zero=True)
