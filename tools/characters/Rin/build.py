"""Run in Blender 5.3 from any directory with --background --factory-startup."""
from pathlib import Path
from math import sin, cos, pi, exp, copysign, radians
import bpy, bmesh
from mathutils import Vector as V

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / 'src/prototypes/characters/Rin.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
palette = {}
skin, shade, white, pearl = 'fff1ec','eabfba','f9fbff','b5c5e1'
hair, sheen, gold = '100f10','29261f','56452a'
ink, dark, black, gray, steel, red = '0b0b12','181820','23232b','393946','8796b2','cf392e'
from mathutils import Matrix
from math import sqrt
# Local tailoring coordinates use x across the body, y down, z forward.
# The pelvis is the origin. Camera pitch and yaw are exclusively viewer choices.
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
space=Matrix((X,-Z,-Y))
def xyz(p): return space@V(p)*.005
def basis(x,y,z): return Matrix((x,y,z)).transposed()
def rot(a,v): return Matrix.Rotation(radians(a),3,v)
identity=Matrix.Identity(3)
def frame(down,front):
    axis=down.normalized()
    right=axis.cross(front).normalized()
    return basis(right,axis,right.cross(axis))

def to_track(ob,name,mute=False):
    data=ob.animation_data
    act=data.action
    act.name=name+' | '+ob.name
    slot=data.action_slot
    data.action=None
    track=data.nla_tracks.new()
    track.name=name
    strip=track.strips.new(name,1 if mute else 0,act)
    strip.extrapolation='NOTHING'
    strip.action_slot=slot
    track.mute=mute
    if mute: neutral_tracks.append(track)
    return track

neutral_tracks=[]
poses={}
def controller(n,at=V(),rotation=identity,neutral=None,parent=None):
    obj=bpy.data.objects.new(n,None)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent
    obj.empty_display_size=.06
    obj.rotation_mode='QUATERNION'
    def trs(p,r):return Matrix.LocRotScale(xyz(p),(space@r@space).to_quaternion(),None)
    ref=trs(at,rotation)
    obj.matrix_basis=ref
    if neutral:
        holder=controller(n+' socket',at,rotation,parent=parent)
        obj.parent=holder
        obj.matrix_basis=identity.to_4x4()
        poses[obj]=(identity.to_4x4(),ref.inverted()@trs(*neutral))
    return obj

pelvis=controller('Rin • pelvis')
torso=controller('Ribcage',parent=pelvis)
head=controller('Atlas',V((-20,-438,215)),rot(18,Y)@rot(9,X),
                (V((0,-472,3)),identity),torso)
group=head
def head_point(p):
    x,y,z=p
    return V((x-296,y-179-.187*(z-200),z-200))
local=head_point

def mat(c):
    if c in palette: return palette[c]
    m=bpy.data.materials.new(c)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    if c in ('Ire','Jersey','Fringe'):
        tex=m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.location=(-440,220)
        tex.image=bpy.data.images.load(str(HERE/(c+'.png')))
        tex.image.pack()
        m.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    else:
        color=[((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
        shader.inputs['Base Color'].default_value=color
        m.diffuse_color=color
    shader.inputs['Roughness'].default_value=(.36 if c in [steel,black,gray,pearl] else .48 if c in [hair,sheen,gold] else .78)
    shader.inputs['Metallic'].default_value=.48 if c==steel else 0
    palette[c]=m
    return m

def mesh(name,pts,faces,c,sub=0,uv=None,bevel=0,cloth=0):
    if collecting:
        neutral_points.append((name,[xyz(local(p)) for p in pts]))
        return None
    m=bpy.data.meshes.new(name)
    m.from_pydata([xyz(local(p)) for p in pts],[],faces)
    o=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(o)
    o.parent=group
    colors=c if type(c)==list else [c]*len(faces)
    keys=list(dict.fromkeys(colors))
    for k in keys: m.materials.append(mat(k))
    for f,j in zip(m.polygons,colors):
        f.use_smooth=True
        f.material_index=keys.index(j)
    b=bmesh.new()
    b.from_mesh(m)
    bmesh.ops.recalc_face_normals(b,faces=list(b.faces))
    assert all(e.is_manifold or (cloth and e.is_boundary) for e in b.edges),name
    if cloth:
        b.normal_update()
        probe=max(b.faces,key=lambda f:-f.calc_center_median().y if f.material_index==0 else -99)
        if probe.normal.y>0: bmesh.ops.reverse_faces(b,faces=list(b.faces))
    if not sub:
        for e in b.edges:
            if e.calc_face_angle(0)>radians(45): e.smooth=False
    b.to_mesh(m)
    b.free()
    if uv:
        layer=m.uv_layers.new()
        for f in m.polygons:
            for i,j in zip(f.loop_indices,f.vertices):
                layer.data[i].uv=uv(j,pts[j])
    if sub:
        mod=o.modifiers.new('Polish','SUBSURF')
        mod.levels=mod.render_levels=sub
    if cloth:
        mod=o.modifiers.new('Jersey lining','SOLIDIFY')
        mod.thickness=cloth*.005
        mod.material_offset=10
        mod.material_offset_rim=10
    if bevel:
        mod=o.modifiers.new('Rolled perimeter','BEVEL')
        mod.width=.005*bevel
        mod.segments=2
        mod.angle_limit=.65
        mod.harden_normals=True
        o.modifiers.new('Machined normals','WEIGHTED_NORMAL')
    o['guides']=[round(v,5) for e in m.edges for i in e.vertices for v in (m.vertices[i].co.x,m.vertices[i].co.z,-m.vertices[i].co.y)]
    if neutral_points: morph(o)
    return o

def loft(n,c,r,closed=False,**kw):
    N=len(r[0]); K=len(r)
    assert all(len(q)==N for q in r),n
    faces=[]; colors=[]
    for j in range(K if closed else K-1):
        a,b=j*N,(j+1)%K*N
        for i in range(N):
            h=(i+1)%N
            faces.append((a+i,a+h,b+h,b+i))
            colors.append(c(j,i) if callable(c) else c)
    if not closed:
        faces.extend([tuple(range(N)),tuple(range(N*(K-1),K*N))])
        colors.extend([colors[0],colors[-1]])
    return mesh(n,sum(r,[]),faces,colors,**kw)
def pw(v,p): return copysign(abs(v)**p,v)
def ring(center,u,v,N=16,p=1):
    return [V(center)+u*pw(sin(2*pi*i/N),p)+v*pw(cos(2*pi*i/N),p) for i in range(N)]
def form(n,c,rows,N=20,p=1,sub=1,ax=(1,0,0),az=(0,0,1),**kw):
    return loft(n,c,[ring((x,y,w),V(ax)*a,V(az)*b,N,p) for x,y,w,a,b in rows],sub=sub,**kw)
def pipe(n,c,path,r,N=12,p=1,sub=1,front=(0,0,1),**kw):
    path=list(map(V,path))
    r=r if type(r)==list else [r]*len(path)
    rings=[]
    for i,q in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        u=t.cross(V(front)).normalized()
        v=u.cross(t)
        a,b=r[i] if type(r[i])==tuple else (r[i],r[i])
        rings.append(ring(q,u*a,v*b,N,p))
    return loft(n,c,rings,sub=sub,**kw)
def lens(n,c,center,r,N=16,axes=((1,0,0),(0,1,0),(0,0,1))):
    u,t,v=[V(axis)*a for axis,a in zip(axes,r)]
    return loft(n,c,[ring(V(center)+t*sin(j*.31),u*cos(j*.31),v*cos(j*.31),N) for j in range(-5,6)])
def panel(n,c,outline,F,thick=2,bevel=.6):
    return loft(n,c,[[F(x,y,z) for x,y in outline] for z in (-thick,0)],bevel=bevel)
def bolt(F,d):
    return panel('Lightning',red,[(x*d,y*d) for x,y in [(-8,-11),(10,-10),(-3,-5),(-5,-2),(12,-1),(8,6),(-11,10),(3,4),(4,2),(-12,3)]],F,1.5,.25)
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))

# Build both states with the same garment patterns and vertex connectivity.
# Bake the evaluated geometry for each key so the GLB retains Catmull-Clark
# limit surfaces and the lining while exposing the same editable control cage.
neutral_points=[]
collecting=False
def morph(o):
    name,coords=neutral_points.pop(0)
    m=o.data
    assert o.name.startswith(name) and len(coords)==len(m.vertices)
    if all((v.co-p).length<1e-6 for v,p in zip(m.vertices,coords)): return
    o['guidesTPose']=[round(v,5) for e in m.edges for i in e.vertices for v in (coords[i].x,coords[i].z,-coords[i].y)]
    o.shape_key_add(name='Seated')
    k=o.shape_key_add(name='T-pose')
    for v,p in zip(k.data,coords):v.co=p
    for i in (0,1):
        k.value=1
        k.keyframe_insert('value',frame=i)
    k.value=0
    to_track(m.shape_keys,'TPose',True)

# The painted UV island covers the cheeks, lips, lids and brows.
def face_uv(i,p):
    x,y,w=p
    u=(x-296)/128
    xscale=max(0,min(1,(249-w)/36))
    return (.5+.5*u*(1+.36*xscale) if w>=203 else (.065 if x<296 else .935),1-(y-32)/256)
# Jaw rises toward the ears. More loops around the nose create a continuous profile.
face=[]
for y,z,r,d,jaw,nose in [(77,199,37,31,0,0),(107,199,74,76,0,0),
    (152,201,86,90,0,0),(185,205,82,87,2,0),(213,207,73,83,7,0),
    (230,208,66,77,11,3),(242,211,59,71,14,8),(249,213,54,67,15,0),
    (258,215,47,61,16,1),(270,220,35,53,15,0),(279,228,22,42,11,0),
    (283,238,10,23,6,0)]:
    row=[]
    for i in range(48):
        a=i*pi/24; x=r*sin(a)
        row.append((296+x,y-jaw*(1-cos(a))*.72,z+d*cos(a)+nose*max(0,cos(a))**190))
    face.append(row)
loft('Face','Ire',face,sub=1,uv=face_uv)
for s in (-1,1):
    lens('Ear',skin,(296+s*80,179,204),(14,27,18))
    lens('Concha','db9681',(296+s*82,180,214),(10,19,10))
    pipe('Helix',skin,[(296+s*x,y,222) for x,y in [(74,171),(93,149),(94,166),(87,190),(76,203)]],[3,4,3,3,4])
# Tailored cap dips below the nape and rises at the temples.
def cap_point(a,j):
    cut=1.88-.62*cos(a)
    t=.035+(cut-.035)*j
    return V((296+94*sin(t)*sin(a),143-100*cos(t),196+105*sin(t)*cos(a)))
loft('Crown',hair,[[cap_point(i*pi/20,j) for i in range(40)] for j in (.0,.17,.33,.51,.67,.85,.98,1)],sub=1)
for i in range(17):
    a=.93+i*(2*pi-1.86)/16
    path=[cap_point(a+.13*(1-j),j) for j in (.13,.36,.71,.91,1)]
    path.append(path[-1]+V((-10*sin(a),24+10*cos(i*2),-11*cos(a))))
    pipe('Nape layers',hair if i%3 else '171619',path,[7,18,21,15,11,1],10,front=(sin(a),0,cos(a)))
# Swept overlapping fringe. Flat ridged warm highlights follow the strands.
locks=[(242,74,230,207,158,243,222,202,243,17),(254,65,245,221,122,279,216,179,262,20),
 (270,62,246,239,134,306,224,189,268,22),(285,62,250,267,137,311,236,190,273,24),
 (303,65,244,277,145,312,247,196,283,22),(307,73,256,300,131,318,261,195,289,21),
 (309,86,275,302,140,314,278,201,295,19),(311,77,246,321,134,316,293,203,297,17),
 (309,62,245,335,124,308,311,193,292,15),(323,73,255,336,129,306,328,183,287,9),
 (324,66,243,357,121,296,354,181,275,19),(333,69,230,379,115,266,365,191,254,20),
 (349,77,217,389,125,224,371,197,234,14)]
for i,(*vals,r) in enumerate(locks):
    A,B,C=map(V,[vals[:3],vals[3:6],vals[6:]])
    # A broad dark plane with tapered layered ends and painted glints.
    A=A.lerp(V((295,30,207)),.23)
    B=B-Z*2
    D=B.lerp(C,.54)+Z*4
    centers=[A,A.lerp(B,.45)+Z*13,B,D,D.lerp(C,.62)+Z,C]
    widths=[(.42,10),(1.13,13),(1.17,10),(.93,7),(.60,4),(.04,.9)]
    if i in (2,3,4,5,6,7,10):
        centers[-1]=C+V((-5 if i<9 else 6,1,1))
    rows=[]
    for j,(center,(w,d)) in enumerate(zip(centers,widths)):
        tangent=(centers[min(5,j+1)]-centers[max(0,j-1)]).normalized()
        u=tangent.cross(Z).normalized()
        v=u.cross(tangent)
        rows.append(ring(center,u*r*w,v*d,14,.84))
    def strand_uv(k,p):
        t=k%14
        return (.5+(t if t<7 else t-14)/14, min(.99,max(.01,1-((p[1]-50)/148 + .055*sin(i*1.6)))))
    loft('Side swept bangs','Fringe',rows,sub=1,uv=strand_uv)
for s in (-1,1):
    def h(x,y,w): return V((296+s*x,y,w))
    A=h(85,103,181)
    lens('Bound tail',hair,A,(38,44,44))
    for i,(x,y,w,r) in enumerate([(54,19,172,9),(127,31,152,14),(147,68,108,17),(167,112,153,20),(146,149,147,19),(137,181,158,28),(105,168,133,18),(98,127,67,27)]):
        C=h(x,y+(4 if s<0 else 0),w)
        B=A.lerp(C,.39)+V((6*s,-7,0))
        pipe('Twin tail',lambda j,k: gold if k==1 and i%2 else sheen if k==6 else hair,[A,B,B.lerp(C,.45),C],[r*.85,r,r*.5,.35],8)
    P=h(77,72,263)
    U=V((s*.77,.64,0));T=V((-s*.64,.77,0))
    def skull(x,y,w):return P+U*x+T*y+Z*w
    lens('Bone charm',pearl,P,(21,22,19),20,(U,T,Z))
    for k in (-1,1):
        lens('Socket',ink,skull(k*10,-2,15),(8,9,4),14,(U,T,Z))
        lens('Socket rim',gray,skull(k*10,-4,18),(5,3,1.5),12,(U,T,Z))
    lens('Nasal opening',dark,skull(0,10,16),(3,4,2.4),10,(U,T,Z))
    for k in (-1,0,1):
        pipe('Charm teeth',pearl,[skull(k*7,13,6),skull(k*7,25,8)],(4,6),p=.55)
# Piercing
loft('Ring',steel,[ring((217+6*cos(a),208+9*sin(a),226),V((cos(a),sin(a),0))*2,Z*2,8) for a in (i*pi/10 for i in range(20))],True)



local=V
# Joint measurements are constants shared by both sides and both states.
UPPER,LOWER=180,167
THIGH,SHIN=404,360
HEEL=98
def body_frame(neutral):
    return identity if neutral else (rot(-9,Y)@rot(0,Z)@rot(-26,X))
def shoulder(s,neutral):
    return body_frame(neutral)@V((s*106,-310,0))
def armature(s,neutral):
    S=shoulder(s,neutral)
    if neutral:return S,S+X*s*UPPER,S+X*s*(UPPER+LOWER)
    W=V((-216,4,-32) if s<0 else (171,8,-21))
    limb=W-S
    d=limb.length
    axis=limb.normalized()
    t=(UPPER**2-LOWER**2+d*d)/(2*d)
    outward=V((-.38,.96,.2) if s<0 else (.58,.65,.26))
    outward=(outward-axis*axis.dot(outward)).normalized()
    E=S+t*axis+outward*sqrt(UPPER**2-t*t)
    return S,E,W

def leg_chain(s,neutral):
    H=V((s*56,0,0))
    if neutral:
        K=H+V((s*3,sqrt(THIGH**2-3**2),0))
        return H,K,K+V((s*6,sqrt(SHIN**2-6**2),0))
    lateral=54+12*s
    K=H+V((lateral,147,sqrt(THIGH**2-147**2-lateral**2)))
    dx,dz=(-60,-20) if s<0 else (-20,60)
    A=K+V((dx,sqrt(SHIN**2-dx**2-dz**2),dz))
    return H,K,A
for neutral in (True,False):
    for s in (-1,1):
        print('T' if neutral else 'Seated',s,*[(round(q.x),round(q.y),round(q.z)) for q in [*armature(s,neutral),*leg_chain(s,neutral)]])

def shirt(neutral):
    R=body_frame(neutral)
    pts=[]; uv=[]; faces=[]; dyes=[]; torso_idx={}
    def add(p,t=pi,v=0):
        uv.append((.50+.203*sin(t) if cos(t)>0 else .05,v))
        pts.append(p)
        return len(pts)-1
    def quad(a,b,c,d,dye):
        faces.append((a,b,c,d)); dyes.append(dye)
    rows=[(-351,31,31,0),(-341,79,54,0),(-323,90,64,1),
          (-291,90,69,3),(-271,87,74,6),(-254,86,78,9),
          (-222,83,81,10),(-199,88,77,12),(-189,86,72,8),
          (-186,86,68,6),(-184,88,70,6),(-178,88,70,6)]
    for j,(y,a,b,z) in enumerate(rows):
        for i in range(32):
            if 1<j<5 and (5<i<11 or 21<i<27):continue
            t=i*pi/16
            pt=R@V((a*sin(t),y,z+b*cos(t)))
            torso_idx[j,i]=add(pt,t,1-(y+348)/140)
    for j in range(len(rows)-1):
        for i in range(32):
            if 1<=j<5 and (5<=i<11 or 21<=i<27):continue
            h=(i+1)%32
            quad(torso_idx[j,i],torso_idx[j,h],torso_idx[j+1,h],torso_idx[j+1,i],
                 'Jersey' if j<9 else 'd4dced' if j==9 else 'eaedfa')
    for s in (-1,1):
        k=8 if s==1 else 24
        boundary=[(1,k+i*s) for i in range(-3,3)]+[(j,k+3*s) for j in range(1,5)]
        boundary+=[(5,k+i*s) for i in range(3,-3,-1)]+[(j,k-3*s) for j in range(5,1,-1)]
        seam=[torso_idx[idx] for idx in boundary]
        S,E,_=armature(s,neutral)
        T=(E-S).normalized()
        U=s*T.cross(R@Z).normalized()
        F=U.cross(T)*s
        cuff=S+T*63
        for i,key in enumerate(seam):
            a=(i-3)*pi/10
            pts[key]=S+R@V((s*(-26-8*cos(a)),5-44*cos(a),-44*sin(a)))
        prev=seam
        for alpha,extra,color in [(.11,2,'f6fbff'),(.46,3,'f4f8ff'),
                    (.78,2,'f6faff'),(.82,2,'eceff9'),(.85,4,'edeffa'),(1,6,white)]:
            row=[]
            for i,key in enumerate(seam):
                a=(i-3)*pi/10
                normal=U*cos(a)-F*sin(a)
                p=pts[key].lerp(cuff+normal*33,alpha)+extra*normal
                p+=sin(pi*alpha)*max(cos(a),0)*(U*22-T*19)
                if not neutral:
                    p+=T*(alpha**1.4)*sin(a)*12
                    p+=R@X*max(0,-cos(a))**2*4*s*alpha
                row.append(add(p))
            for i in range(20):
                h=(i+1)%20
                quad(prev[i],prev[h],row[h],row[i],color)
            prev=row
    adjacency=[set() for p in pts]
    for f in faces:
        for i,j in zip(f,f[1:]+f[:1]):
            adjacency[i].add(j);adjacency[j].add(i)
    loose=set(torso_idx.values())-set(i for (j,k),i in torso_idx.items() if j>=7 or j==0)
    extent=max(torso_idx.values())+1
    for offset in [extent,extent+120]:loose.update(range(offset,offset+60))
    for step in range(6):
        new=pts.copy()
        for i in loose:
            adj=adjacency[i]
            new[i]=pts[i].lerp(sum((pts[k] for k in adj),V())/len(adj),.31)
        pts=new
    # Add a narrow line of stitching at the start of the sleeve panels.
    for start in (len(faces)-240,len(faces)-120):
        intermediate=[]
        for k in range(20):
            a,b,c,d=faces[start+k]
            intermediate.append(add(pts[a].lerp(pts[d],.035)))
        for k in range(20):
            a,b,c,d=faces[start+k]
            g,h=intermediate[k],intermediate[(k+1)%20]
            faces[start+k]=(g,h,c,d)
            quad(a,b,h,g,'e1e7f0')
    o=mesh('Cutoff tee',pts,faces,dyes,sub=2,uv=lambda k,p:uv[k],cloth=.95)
    if o: o.data.materials.append(mat('afbcd9'))

# Every moving control surface is authored once with two sets of local joint frames.
def surfaces(neutral):
    global group
    group=torso
    R=body_frame(neutral)
    def rib(y,a,b,z=0):
        return ring(R@V((0,y,z)),R@X*a,R@Z*b,28)
    neck=V((0,-472,3)) if neutral else V((-20,-438,215))
    loft('Neck',skin,[ring(neck+V((0,dy,-15)),X*w,Z*w,28) for dy,w in [(18,27),(34,32),(60,34)]]+
         [rib(-374,32,33),rib(-334,35,37),rib(-311,48,46)],sub=1)
    loft('Torso',skin,[rib(*row) for row in [(-331,30,29),(-320,65,44),(-301,71,49),
          (-264,70,55),(-230,73,59),(-204,74,61),(-173,74,60),(-155,77,61),(-121,75,59)]]+
          [ring((0,y,0 if neutral else z),X*a,Z*b,28) for y,z,a,b in [(-94,28,78,56),(-60,15,83,65),(-13,0,87,62)]],sub=1)
    shirt(neutral)
    group=pelvis
    for s in (-1,1):
        S,E,W=armature(s,neutral)
        # Keep the deltoid in the sleeve and a subtle crook at the actual elbow.
        cross=[(-.235,12),(-.09,15),(.035,19),(.17,24),(.39,27),(.68,26),(.87,23),
               (.97,22),(1.04,22),(1.19,25),(1.32,26),(1.56,23),(1.82,19),(2,18)]
        path=[S.lerp(E,t) if t<1 else E.lerp(W,t-1) for t,r in cross]
        path[0]=S-R@X*(50*s)+R@Y*8
        path[1]=S-R@X*(25*s)
        path[2]=S-R@X*(6*s)+R@Y*3
        pipe('Bracing arm',skin,path,[r for t,r in cross],16)
        H,K,A=leg_chain(s,neutral)
        radii=[(-.05,31,34),(.01,44,44),(.10,50,52),(.26,51,54),(.48,46,48),(.7,39,43),
            (.88,34,38),(.925,33,35),(.99,32,34),(1.068,31,33),(1.105,28,32),
            (1.24,31,35),(1.36,32,36),(1.49,31,34),(1.62,27,30),(1.78,24,27),(1.89,22,25)]
        path=[H.lerp(K,t) if t<1 else K.lerp(A,t-1) for t,w,d in radii]
        pipe('Leg',skin,path,[(w,d) for t,w,d in radii],20,front=X)
    across=X
    forward=Z if neutral else V((0,.18,.984))
    def hip(h):return V((0,-91+h,0 if neutral else 30-h*.18))
    def skirt(t,h,w,d):
        return hip(h)+across*(w*sin(t))+forward*(d*cos(t))
    loft('Riding shorts',dark,[ring(hip(h),across*w,forward*d,32) for h,w,d in [
      (-9,86,66),(12,91,72),(49,99,73),(93,106,79),(111,102,68),(125,81,49),(130,47,35)]],sub=1)
    def pleat(j,i):
        return ['21222b','363643',dark,ink][i%4] if j<4 else ink
    skirts=[]
    for h,a,b,k,inside in [(0,95,83,1,0),(23,105,91,3,0),(63,125,111,7,0),
           (101,138,125,10,0),(108,141,129,10,0),(108,141,129,10,3),
           (101,138,125,10,3),(63,125,111,7,3),(23,105,91,3,3),(0,95,83,1,3)]:
        row=[]
        for i in range(64):
            t=(i//4+[0,.71,.82,.91][i%4])*pi/8
            d=([0,.35,-.62,-.86][i%4])*k-inside
            h2=h*1.24 if neutral else h
            pt=skirt(t,h2,a+d,b+d)+Y*(sin(t*3.0)*k*.37)
            if not neutral:
                lift=min(1,max(0,(cos(t)+.38)*1.35))*(h/108)**1.5
                pt+=V((0,-45,23))*lift
            row.append(pt)
        skirts.append(row)
    loft('Knife pleats',pleat,skirts,True)
    def belt(t,h,w=0):
        return skirt(t,h,101+h*.50+w,90+h*.47+w)
    loft('Belt',lambda j,i: gray if j in (0,3) else dark,
        [[belt(i*pi/20,h,w) for i in range(40)] for h,w in [
            (-14,-1),(-12,1),(0,2),(17,1),(19,-1),(18,-10),(-14,-23)]],True)
    def buckle(x,y,z):return belt(-.285+x/102,y+3,z)
    for j in [-1,1]:
        pipe('Buckle',steel,[buckle(x,j*14,5) for x in [-22,0,22]],2.5,8)
        pipe('Buckle',steel,[buckle(j*20,y,5) for y in [-16,16]],2.5,8)
    lens('Clasp',steel,buckle(7,2,8),(7,7,5))
    for t in [-2.1,-.69,.08,.52,1.32,2.22]:
        loft('Keeper',gray,[ring(belt(t,y,z),across*cos(t)*5-forward*sin(t)*5,across*sin(t)*4+forward*cos(t)*4,8,.68)
           for y,z in [(-17,-1),(-13,5),(0,5),(16,5),(22,-3)]],sub=1)
    def tongue(t,w):return belt(t,6+max(0,t+.17)**1.6*46,w)
    pipe('Belt tongue',black,[tongue(t,6) for t in [-.25,-.12,0,.14,.28,.39,.43]],[(12,5)]*6+[(9,5)],p=.52)
    for t in (-.03,.15,.30):
        C=tongue(t,10)
        lens('Eyelet',steel,C,(6,5,2.8))
        lens('Hole',ink,C+Z,(4,3,2.5))
for collecting in (True,False): surfaces(collecting)
assert not neutral_points

# Accessories stay rigid in their own local space in both configurations.
group=controller('Neck band',V(),body_frame(False),(V(),identity),torso)
form('Choker',ink,[(0,-381,0,35,39),(0,-377,0,37,41),(0,-356,0,39,43),
    (0,-352,0,40,43)])
for s in (-1,0,1):
    x=s*30
    z=40-13*abs(s)
    pipe('Collar rivet',steel,[(x,-367,z-7),(x,-361,z),(x*1.10,-358,z+9),(x*1.30,-337,z+22)],[8,10,9,1],8,sub=0)

for s in (-1,1):
    S,E,W=armature(s,False)
    W0=armature(s,True)[2]
    T=V((.49,.82,.04) if s>0 else (-.16,.95,.14)).normalized()
    orientation=frame(T,V((.75,0,1) if s>0 else (-.74,0,1)))
    cuff_frame=frame((W-E).normalized(),V((.55 if s>0 else .25,0,1)))
    group=controller('Wrist',W,cuff_frame,(W0,frame(X*s,-Y)),pelvis)
    A=V();U=X;T=Y;F=Z
    def G(x,y,z):return V((x,y,z))
    def cuff(n,c,rows,p=.73):
        loft(n,c,[ring(G(0,t,0),U*a,F*b,16,p) for t,a,b in rows],sub=1)
    cuff('Gauntlet base',black,[(-34,33,31),(-30,37,34),(-10,36,34),(15,32,32),(38,24,26)])
    loft('Cuff lip',gray,[ring(G(0,t,0),U*a,F*b,16,.74) for t,a,b in [
        (-44,31,29),(-43,39,36),(-38,39,36),(-28,36,34),(-28,28,29)]],True,sub=1)
    def shield(x,y,z):return A+U*x+T*(y-10)+F*(39+z+.05*y)
    panel('Vambrace rim',ink,[(-28,-35),(28,-35),(30,3),(14,26),(-13,26),(-29,9)],shield,8,3)
    panel('Vambrace',pearl,[(-23,-31),(23,-31),(23,3),(12,21),(-10,21),(-24,3)],lambda x,y,z:shield(x,y,z+3),6,2)
    if s<0:
        bolt(lambda x,y,z:shield(x,y-4,z+4.3),1.2)
    else:
        panel('Arrow',red,[(-6,-23),(2,3),(14,-11),(10,4),(0,14),(-11,-10)],lambda x,y,z:shield(x,y,z+4.3),2,.4)
    group=controller('Glove',W,orientation,(W0,frame(X*s,-Y)),pelvis)
    cuff('Palm',dark,[(5,22,22),(22,23,22),(37,28,26),(60,40,27),(81,43,24),(94,37,18)])
    for i in range(3):
        y=38+i*16
        w=28+i*5
        pipe('Articulated plate','454145' if i==2 else gray,[G(-w,y,12),G(-w*.75,y,28),G(0,y,30),G(w*.76,y,27),G(w,y,12)],(9,6),10,p=.6,front=F)
    for i in range(4):
        x=s*(i-1.5)*19
        # Match paired fingers in neutral. Change curl while retaining segment lengths.
        scale=[.87,1,.96,.8][i]
        for collecting in (True,False):
            bends=(9,18,25) if collecting else (11,29,57) if s<0 else (18,49,101)
            pts=[G(x,68,3),G(x,80,6),G(x,94,5)]
            for length,angle in zip((23,21,12),bends):
                pts.append(pts[-1]+(rot(-angle,X)@T)*length*scale)
            pipe('Gloved finger',black,pts,[10,10,10,9.8,9,7],10,p=.83,front=U)
        lens('Knuckle shell',ink,G(x,89,15),(11,17,13),12,(U,T,F))
        lens('Knuckle tab','a3b4d5',G(x,95,25),(6,9,5),10,(U,T,F))
    pipe('Thumb',black,[G(-s*x,y,z) for x,y,z in [(17,43,-4),(34,56,-3),(42,74,-8),(43,91,-15),(38,104,-18)]],[16,15,14,12,9])
    lens('Thumb pad',gray,G(-s*45,83,-11),(11,12,9),12,(U,T,F))



UP=-Y
FR=Z
for s in (-1,1):
    ankle=leg_chain(s,False)[2]+Y*HEEL
    at_rest=leg_chain(s,True)[2]+Y*HEEL
    group=controller('Boot',ankle,rot(10 if s<0 else -8,Y),(at_rest,identity),pelvis)
    ankle=V();yaw=0
    U=X
    F=sin(yaw)*X+cos(yaw)*FR
    def B(x,d,h):return ankle+x*U*.965+d*F*.945+h*UP
    outline=[(-42,-59),(-25,-70),(25,-70),(44,-60),(52,-33),(49,44),(57,86),
        (57,147),(46,188),(29,205),(-25,205),(-47,185),(-55,153),(-56,96),(-48,37),(-50,-34)]
    def sole(n,c,rows):
        loft(n,c,[[B(x*k,70+(y-70)*k,h) for x,y in outline] for k,h in rows],sub=1)
    sole('Rubber outsole',ink,[(.91,0),(.99,1),(1.01,9),(1.01,26),(1,28),(.96,30)])
    sole('Welt',black,[(.99,25),(1.03,28),(1.03,32),(.94,38)])
    for i in range(9):
        d=-52+29*i
        w=43 if i not in (0,8) else 31
        panel('Tread',dark,[(-w,-10),(0,-4),(w,-10),(w,5),(0,12),(-w,5)],lambda x,y,z:B(x,d+y,-1-z),5,1.2)
    def upper(n,c,rows,p=.75):
        loft(n,c,[ring(B(x,d,h),U*a,F*b,20,p) for x,d,h,a,b in rows],sub=1)
    upper('Racing boot',dark,[(0,67,27,49,129),(0,69,36,55,134),(0,68,54,53,133),
      (0,53,71,49,116),(0,12,92,47,77),(0,0,127,47,60),(0,2,160,52,57),(4,1,210,50,54),
      (5,0,223,44,49),(5,0,222,38,42),(4,1,202,37,44),(3,0,178,36,40)])
    loft('Padded opening',black,[ring(B(x,d,h),U*a,F*b,20,.77) for x,d,h,a,b in [
       (4,1,205,54,59),(4,1,222,57,61),(5,0,230,56,60),(5,0,230,48,49),(5,0,218,42,44),(5,0,205,41,44)]],True,sub=1)
    upper('Toe cap',black,[(0,163,32,49,40),(0,163,47,51,44),(0,152,66,47,38),(0,141,70,41,28)])
    panel('Toe slider','566077',[(-31,37),(-24,61),(24,61),(32,37)],lambda x,y,z:B(x,219+z-(y-35)*.46,y),14,3)
    for d,h,w in [(127,71,50),(83,87,49),(33,121,49),(32,152,50)]:
        p=[B(-w,d-7,h-31),B(-w,d,h-11),B(-w*.73,d,h+5),B(0,d+10,h+7),B(w*.76,d+9,h+3),B(w,d,h-10),B(w,d-5,h-27)]
        pipe('Instep strap',ink,p,(16,8),10,p=.54,front=UP)
        pipe('Edge piping',gray,[pt+UP*6 for pt in p[1:-1]],(9,3),10,p=.54,front=UP)
        if h==87 or h==152:
            if h==87:
                panel('Buckle plate',steel,[(-22,-11),(11,-11),(19,10),(-25,10)],lambda x,y,z:B(x+20,y+d+10,h+18+z-.2*y-.2*x),9,2)
                lens('Release',black,B(44,88,96),(9,13,14),12,(U,F,UP))
            else:
                panel('Buckle plate',black,[(-30,-14),(21,-14),(24,19),(-29,17)],lambda x,y,z:B(x+4,73+z,y+130),16,3)
                lens('Release',steel,B(10,72,134),(7,5,7),14,(U,F,UP))
    upper('Ankle brace',ink,[(0,1,93,51,63),(0,2,110,57,69),(0,2,137,56,65),(0,2,142,51,62)])
    for k in (-1,1):
        lens('Ankle hinge',black,B(k*48,6,123),(8,34,36),16,(U,F,UP))
        lens('Pin',steel,B(k*55,6,123),(5,11,11),16,(U,F,UP))
    loft('Shin guard',black,[ring(B(x,d,h),U*a,F*b,20,.87) for x,d,h,a,b in [
        (2,18,140,35,49),(3,13,157,51,59),(5,4,215,54,64),(5,5,224,51,60),
        (5,5,224,46,50),(4,5,199,45,49),(3,12,166,44,51)]],True,sub=1)
    def shin(x,h,z): return B(x,74+z-h*.09,h+190)
    panel('Shin armor',pearl,[(-40,33),(-27,49),(12,48),(38,34),(32,-18),(9,-32),(-19,-29),(-34,-15)],shin,16,5)
    panel('Shin ridge','d5e1fc',[(-40,33),(-26,56),(10,56),(38,34),(23,22),(-23,22)],lambda x,y,z:shin(x,y,z+3),9,3)
    bolt(lambda x,y,z:shin(x,-y,z+1.4),1.25)

# Rigid parenting keeps the grip, seat and soles fixed during the idle.
scene.frame_start=0
scene.frame_end=120
scene.render.fps=30
for obj,(ref,target) in poses.items():
    obj.matrix_basis=target
    for i in (0,1):
        obj.keyframe_insert('location',frame=i)
        obj.keyframe_insert('rotation_quaternion',frame=i)
    to_track(obj,'TPose',True)
    obj.matrix_basis=ref
for obj,axis,ang in [(torso,(1,0,-.8),.40),(head,(-1.7,1.15,2.2),3)]:
    ref=obj.rotation_quaternion.copy()
    for frame,a in [(0,0),(30,.68),(60,1),(90,.41),(120,0)]:
        obj.location=V()
        obj.keyframe_insert('location',frame=frame)
        obj.rotation_quaternion=ref@rot(ang*a,V(axis)).to_quaternion()
        obj.keyframe_insert('rotation_quaternion',frame=frame)
    to_track(obj,'Idle')

scene.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_location=(0,0,0)
        space.region_3d.view_distance=8.4
        space.region_3d.view_rotation=(.707107,.707107,0,0)
        space.region_3d.view_perspective='ORTHO'
        space.shading.color_type='TEXTURE'
        space.overlay.show_overlays=False
import sys

if '--check' in sys.argv:
    exec((HERE/'shirt_check.py').read_text(encoding='utf-8-sig'))
    sys.exit()

# Keep the editable cage and modifiers in the blend. The export gets the two
# evaluated shape surfaces because glTF has no subdivision or solidify stack.
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Rin.blend'),compress=True)
graph=bpy.context.evaluated_depsgraph_get()
def evaluated(o):
    obj=o.evaluated_get(graph)
    return bpy.data.meshes.new_from_object(obj,preserve_all_data_layers=True,depsgraph=graph)
for o in list(scene.objects):
    if o.type!='MESH':continue
    keys=o.data.shape_keys
    ref=evaluated(o)
    if keys:
        keys.key_blocks[1].value=1
        bpy.context.view_layer.update()
        dest=evaluated(o)
        keys.key_blocks[1].value=0
        assert len(ref.vertices)==len(dest.vertices),o.name
    o.modifiers.clear()
    o.data=ref
    if keys:
        o.shape_key_add(name='Seated')
        k=o.shape_key_add(name='T-pose')
        for v,p in zip(k.data,dest.vertices):v.co=p.co
        for i in (0,1):
            k.value=1
            k.keyframe_insert('value',frame=i)
        k.value=0
        to_track(o.data.shape_keys,'TPose',True)
for track in neutral_tracks:track.mute=False
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_extras=True,export_format='GLB',
    export_animations=True,export_animation_mode='NLA_TRACKS',
    export_force_sampling=True,export_optimize_animation_keep_anim_object=True,export_optimize_animation_size=False,export_morph=True,export_frame_range=False,export_anim_slide_to_zero=True)
