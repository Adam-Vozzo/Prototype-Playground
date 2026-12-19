"""Nacre. Build in Blender 5.3 using --background --factory-startup --python build.py.
Units here are design points. X goes right, Y down, D towards the viewer.
The two evaluations of each pattern are the hero pose and the inspection pose.
"""
from pathlib import Path
import bpy, bmesh
from math import sin, cos, exp, sqrt, atan2, radians, pi, tau
from mathutils import Vector as V, Matrix
from functools import cache

root=Path(__file__).resolve().parent
glb=root.parents[2]/'src/prototypes/characters/Nacre.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_start=0
scene.frame_end=216
scene.render.fps=30
def world(p):
    x,y,d=p
    return V(((x-512)/240,-d/240,(1492-y)/240))
def sat(x):return min(1,max(0,x))
def mix(a,b,t):return a+(b-a)*t
def blend(a,b,t):return mix(V(a),V(b),t)
def bell(x,k=1):return exp(-(x/k)**2)
@cache
def color(h):
    return V(tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)))
def rgb(c):return color(c) if isinstance(c,str) else V(c)
def grad(t,*colors):
    t=sat(t)*(len(colors)-1)
    i=min(len(colors)-2,int(t))
    return mix(rgb(colors[i]),rgb(colors[i+1]),t-i)
def ramp(t,pairs):
    for (a,u),(b,v) in zip(pairs,pairs[1:]):
        if t<=b:return mix(rgb(u),rgb(v),sat((t-a)/(b-a)))
    return rgb(pairs[-1][1])
def sample(rows,x):
    for a,b in zip(rows,rows[1:]):
        if x<=b[0]:
            t=sat((x-a[0])/(b[0]-a[0]))
            return [mix(i,j,t) for i,j in zip(a[1:],b[1:])]
    return rows[-1][1:]
def curve(points,n):
    v=[V(p) for p in points]
    out=[]
    for k in range(len(v)-1):
        a,b,c,d=v[max(0,k-1)],v[k],v[k+1],v[min(len(v)-1,k+2)]
        for i in range(n):
            t=i/n
            out.append(.5*(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(-a+b*3-c*3+d)*t**3))
    return out+[v[-1]]
def rot(x=0,y=0,z=0):
    return Matrix.Rotation(z,3,'Z') @ Matrix.Rotation(y,3,'Y') @ Matrix.Rotation(x,3,'X')
def ctl(name,loc,parent=None):
    ob=bpy.data.objects.new(name,None)
    scene.collection.objects.link(ob)
    ob.empty_display_size=.09
    ob.parent=parent
    ob.location=world(loc)-(world(parent['pivot']) if parent else V())
    ob['pivot']=loc
    return ob
base=ctl('Stance',(512,661,0))
torso=ctl('Tide • breath',(512,631,0),base)
head=ctl('Tide • nod',(505,342,0),torso)
wisp=ctl('Tide • suspended ephyra',(770,295,150),torso)
tendrils=[ctl('Tide • streamer '+str(i),(464,174,-60),head) for i in range(4)]
locks=[ctl('Tide • side lock '+str(i),(502,280,71),head) for i in range(2)]
@cache
def material(label,alpha):
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    t=m.node_tree
    bs=t.nodes.get('Principled BSDF')
    attr=t.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Iridescence'
    attr.location=(-330,300)
    t.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.52
    if alpha<1:
        bs.inputs['Alpha'].default_value=alpha
        m.surface_render_method='BLENDED'
        m.use_transparency_overlap=False
    return m
def mat(alpha):
    if alpha==1:return material('Nacre • mother of pearl',1)
    return material('Nacre • glass '+str(alpha),alpha)
objs=[]
isNeutral=False
def mesh(name,verts,faces,cols,parent,alpha=1,smooth=True,capped=False):
    global idx
    off=world(parent['pivot'])
    p=[world(v)-off for v in verts]
    if isNeutral:
        ob=objs[idx]
        assert ob.name.startswith(name) and len(ob.data.vertices)==len(p), (idx,name,ob.name)
        idx+=1
        if not any((a.co-b).length>.00001 for a,b in zip(ob.data.vertices,p)):return
        ob.shape_key_add(name='Ebb')
        sh=ob.shape_key_add(name='T-pose')
        sh.data.foreach_set('co',[k for v in p for k in v])
        return
    data=bpy.data.meshes.new(name)
    data.from_pydata(p,[],faces)
    if capped:
        bm=bmesh.new()
        bm.from_mesh(data)
        assert all(e.is_manifold for e in bm.edges),name
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
    if smooth:data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    attr=data.color_attributes.new(name='Iridescence',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[q for c in cols for q in (*rgb(c),1)])
    data.materials.append(mat(alpha))
    data.update()
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.parent=parent
    objs.append(ob)
def grid(name,n,m,fn,c,parent,wrap=True,cap=False,alpha=1,smooth=True,creases=(),folds=()):
    v=[]; cols=[]; faces=[]
    for j in range(m):
        for i in range(n):
            u=i/(n if wrap else n-1)
            t=j/(m-1)
            v.append(fn(u,t,i,j))
            cols.append(c(u,t,i,j) if callable(c) else c)
            if j and (i<n-1 or wrap):
                a=(j-1)*n+i; b=(j-1)*n+(i+1)%n
                faces.append((a,a+n,b+n,b))
    if cap:faces+=[tuple(range(n)),tuple(reversed(range(n*(m-1),n*m)))]
    mesh(name,v,faces,cols,parent,alpha,smooth,cap)
    if not isNeutral and smooth and (cap or creases or folds):
        # Split shading at the turned edges only. These edges survive glTF
        # export as split normals while the control mesh stays connected.
        sharp=set(creases)
        if cap:sharp.update((0,m-1))
        for e in objs[-1].data.edges:
            a,b=e.vertices
            if ((a//n==b//n and a//n in sharp) or
                (a%n==b%n and a%n in folds)):e.use_edge_sharp=True
def tube(name,path,r,c,parent,n=9,axis=(0,0,1),alpha=1,smooth=True):
    p=[V(a) for a in path]
    rr=[r]*len(p) if isinstance(r,(int,float)) else r
    x=[];z=[]; prev=None
    for j,o in enumerate(p):
        tangent=(p[min(j+1,len(p)-1)]-p[max(0,j-1)]).normalized()
        y=V(axis).cross(tangent)
        if y.length<.01:y=tangent.orthogonal()
        y.normalize()
        if prev is not None and y.dot(prev)<0:y=-y
        prev=y
        rad=rr[j]
        a,b=(rad,rad) if isinstance(rad,(float,int)) else rad
        x.append(y*a);z.append(tangent.cross(y)*b)
    grid(name,n,len(p),lambda u,t,i,j:p[j]+x[j]*sin(u*tau)+z[j]*cos(u*tau),c,parent,cap=True,alpha=alpha,smooth=smooth)
def gem(name,pos,r,c,parent,n=12,m=9,orient=None,alpha=1):
    size=(r,r,r) if isinstance(r,(float,int)) else r
    def fn(u,t,i,j):
        a=tau*u;b=(t-.5)*3.07
        q=V((size[0]*sin(a)*cos(b),size[1]*sin(b),size[2]*cos(a)*cos(b)))
        return V(pos)+(orient@q if orient else q)
    grid(name,n,m,fn,c,parent,cap=True,alpha=alpha)
def pearl(name,pos,r,parent):
    def shade(u,t,i,j):
        return grad(.39+.49*cos(u*tau+.42)*cos((t-.3)*pi), '635682','769aba','b2a0bd','fff8f6')
    gem(name,pos,r,shade,parent,16,10)
    gem(name+' • catch',V(pos)+V((-.29,-.33,.838))*r,r*.227,'fffaff',parent,8,5)
def flatstar(name,pos,size,c,parent,orient):
    q=[V((sin(k*tau/10),-cos(k*tau/10),0))*size*(1 if k%2==0 else .49) for k in range(10)]
    v=[V(pos)+orient@p for p in q]+[V(pos)+orient@V((0,0,d)) for d in [size*.46,-size*.22]]
    f=[(k,(k+1)%10,j) for k in range(10) for j in [10,11]]
    mesh(name,v,f,[grad(.5+a.y/size*.7,*c) for a in q]+['fffaf7',c[0]],parent,1,False,True)
def positioned(o,R):
    v=V(o)
    return lambda p:v+R@V(p)
def face():
    # A single parametric shell supports the eyes, painted shadows and mouth.
    O=(512,230,0) if isNeutral else (489,237,19)
    R=rot(.018 if isNeutral else -.081,0 if isNeutral else .326,0 if isNeutral else -.284)
    H=positioned(O,R)
    profile=[(-91,7,7,0),(-76,60,59,1),(-52,83,82,3),(-22,90,88,3),(-6,89,88,3),
             (11,85,84,5),(30,78,80,6),(46,68,72,9),(60,54,59,15),(77,31,43,23),(89,13,24,38),(94,3,6,54)]
    def skin(a,y):
        w,b,d=sample(profile,y)
        x=w*sin(a)
        z=d+b*cos(a)
        z+=max(0,cos(a))**4*(6*bell(y-39,5)*bell(x,6)+3*bell(y-32,17)*bell(x,7)
           -4*bell(y-21,12)*bell(abs(x)-41,20)+2.2*bell(y-59,7)*bell(x,14))
        return x,y,z
    def on(x,y,offset=0):
        w=sample(profile,y)[0]
        a=atan2(x,sqrt(max(.02,w*w-x*x)))
        _,_,z=skin(a,y)
        return H((x,y,z+offset))
    def shade(u,t,i,j):
        x,y,z=skin(tau*u,profile[j][0])
        c=ramp(y,[(-25,'605889'),(0,'8176ad'),(21,'c1b8dc'),(50,'e6d7e8'),(77,'d6c8df'),(96,'b7abdb')])
        return mix(c,color('c696c6'),.4*bell(y-36,12)*bell(abs(x)-48,21))
    grid('Moon • tapered head',64,len(profile),lambda u,t,i,j:H(skin(u*tau,profile[j][0])),shade,head,cap=True)
    def paint(name,fn,c,n=21,m=5):
        grid(name,n,m,lambda u,t,i,j:on(*fn(u,t)),c,head,wrap=False)
    def oval(name,x,y,w,h,z,c):
        paint(name,lambda u,t:(x+w*(u*2-1),y+h*(t*2-1)*sqrt(max(.0001,1-(u*2-1)**2)),z),c,15,9)
    for side in (-1,1):
        S=side
        # Upper lid rises sharply into its tapered outer wing.
        def lid(u):
            return 18-7*u-6.2*sin(pi*u)
        def eye(u,t):
            return S*(15+48*u),mix(lid(u),18-7*u+15*sin(pi*u)**.7,t),1.05
        paint('Moon • whites',eye,lambda u,t,i,j:grad(t,'7772a5','ebe0f0','ffeefe'))
        def iris(u,t):
            x=(u*2-1)
            lo=lid((23+13.7*x)/48)
            hi=18-7*((23+13.7*x)/48)+15*sin(pi*((23+13.7*x)/48))**.7
            return S*(38+13.7*x),mix(max(lo,16-15*sqrt(1-x*x)),min(hi,16+15*sqrt(1-x*x)),t),1.72
        def ice(u,t,i,j):
            v=iris(u,t); r=sqrt((u*2-1)**2+((v[1]-16)/15)**2)
            return mix(grad(t,'181633','36376a','4094b4','aaffee'),color('231840'),sat((r-.82)*6))
        paint('Moon • opal iris',iris,ice,23,12)
        oval('Moon • pupil',38*S,14,5,8,2.36,'25234a')
        oval('Moon • glint',38*S-4,12.2,3.5,2.6,2.76,'e6ffff')
        oval('Moon • reflected sea',38*S+3,24,1.9,2.3,2.77,'acffff')
        paint('Moon • liner',lambda u,t:(S*(14+51*u),lid(u)-(.4+9.4*sin(pi*u*.72)**.65)*(1-t)+1.3,3.2),'181531')
        paint('Moon • kohl',lambda u,t:(S*(51+32*u),9-12*u+12*(1-u)*(t-.58),3.49),'111129')
        paint('Moon • lash',lambda u,t:(S*(60+14*u),15-5*u+5*(1-u)*(t-.5),3.37),'14122e')
        paint('Moon • waterline',lambda u,t:(S*(16+47*u),18-7*u+15*sin(pi*u)**.7+2.3*t*u,2),'231837')
        for k,x in enumerate((31,42,52,59)):
            f=(x-15)/48
            y=18-7*f+15*sin(pi*f)**.7
            paint('Moon • lilac points',lambda u,t:(S*(x+3*t+(u-.5)*6*(1-t)),y+(8+3*(k==1))*t,1.93),'8060ae',5,4)
        paint('Moon • brow',lambda u,t:(S*(20+40*u),-6-5*sin(u*pi)+3*t*sin(u*pi),2.1),'493e6d')
        gem('Moon • ear',H((S*83,26,-7)),(12,21,12),'a28abb',head,orient=R)
    paint('Moon • nose shadow',lambda u,t:((u-.49)*8*(1-t),40+t*6,1.14),'8873a5',7,4)
    oval('Moon • light',-1,37,1.6,3,1.7,'fff7ff')
    paint('Moon • upper lip',lambda u,t:(22*u-11,60-3*sin(u*pi)-bell(abs(u-.5)-.18,.12)+4*t*sin(u*pi),1.47),'744b88')
    paint('Moon • lower lip',lambda u,t:(20*u-10,60+5*t*sin(u*pi),1.28),'ae8ab9')
    oval('Moon • lip light',0,62,2.1,.72,2.12,'fff8ff')
    # The bob has a single cut line curling in under the cheeks. The fringe
    # is a separate shingled surface over the crown with cut-in partings.
    def hair(front):
        n=132 if not front else 72
        def strand(u):
            a=(u-.5)*1.62 if front else .864+u*(tau-1.728)
            return a,(u*(8 if front else 22))%1
        def fn(u,t,i,j):
            a,l=strand(u)
            end=( -6+3*cos(4*a)+1.8*sin(11*a) if front else 88+12*cos(2*a)+13*sin(5*a))
            end-= (7 if front else 23)*abs(l*2-1)**12
            y=mix(-113,end,t)
            if front:
                r=sample([(-113,14),(-89,64),(-68,89),(-43,103),(-18,107),(8,101)],y)[0]
                a+=.05*t
            else:
                r=sample([(-113,13),(-89,68),(-68,92),(-39,109),(20,122),(53,131),(71,125),(100,99)],y)[0]
                # Register every lock to the same swirl at a given height.
                # Letting the cut length steer it made adjacent tips cross.
                h=(y+113)/208
                a+=.118*sin(h*pi)-.027*h
            r+=4.1*sin(l*pi)**.5*t
            return H((r*sin(a),y,r*cos(a)*.945-5+(9 if front else 0)))
        def dye(u,t,i,j):
            a,l=strand(u)
            k=.41*abs(l*2-1)**7+.108*sin(5*a)+.07
            shade=grad(t,'213b5a','416885','77b4c0','9adbd4','528da8' if not front else '6ab5c4')
            if front:shade=mix(shade,color('fbf3f5'),.71*(j in (19,20,21)))
            else:shade=mix(shade,color('b5f5ed'),.5*(j in (10,11)))
            return mix(shade,color('203057'),sat(k+.43*(not front)*t**8))
        count=29 if front else 19
        grid('Lagoon • '+('fringe' if front else 'bob'),n+1,count,fn,dye,head,False,folds=range(0,n,9 if front else 6))
        def turn(u,t,i,j):
            p=fn(u,1,i,0)
            a,l=strand(u)
            return p+R@V((-sin(a)*t*13,-t*3,-cos(a)*t*13))
        grid('Lagoon • undercut',n+1,2,turn,'315278',head,False)
    hair(False);hair(True)
    gem('Lagoon • under crown',H((0,-10,-17)),(93,93,83),'263865',head,34,18,R)
    # One deliberate asymmetry in the source, the star on her right ear.
    gem('Polaris • setting',H((-88,30,70)),(12,12,14),'686194',head,orient=R)
    flatstar('Polaris • stud',H((-93,30,84)),22,('7c6abb','fff2fc'),head,R@rot(0,-.64,.18))
    for s in [-1,1]:
        # Small cheek pieces turn in under the bob without hiding the eyes.
        ps=[H((x*s,y,z)) for x,y,z in [(77,-48,66),(83,-8,66),(82,27,62),(72,53,61),(59,70,54)]]
        tube('Lagoon • cheek taper',ps,[(6,6),(11,8),(10,7),(8,6),(1,1)],lambda u,t,i,j:grad(t,'3b526d','75b4bc','6593af'),head,12,R@V((0,0,1)))
    for side in (-1,1):
        s=side
        start=H((s*76,14,53))
        end=V((512+s*78,682,161)) if isNeutral else V((475,709,127) if s<0 else (620,707,130))
        track=curve([start,start.lerp(end,.15)+V((s*9,0,5)),(512+s*92,421,143) if isNeutral else ((449,428,148) if s<0 else (606,432,143)),end+V((s*5,-100,0)),end],6)
        def lock(u,t,i,j):
            r=sample([(0,8),(.27,9),(.73,17),(.87,17),(.958,12),(1,1)],t)[0]
            return track[j]+V((r*sin(u*tau),-35*(.5+.5*sin(2*u*tau))*t**14,cos(u*tau)*r*.65))
        grid('Lagoon • silk',16,len(track),lock,lambda u,t,i,j:grad(t,'31678a','73b3bf','6faec0','6eadbe','a16fc6')*(.81+.16*sin(tau*u*3)+.39*(j==12)),locks[int(s>0)],cap=True)

def marine(mini=False):
    # The bell's raised lip, crown and translucent skirt share a meridian.
    if mini:
        O=(797,303,160) if isNeutral else (770,280,86)
        R=rot(.19,0,.06)
    else:
        O=(512,192,-6) if isNeutral else (455,239,-24)
        R=rot(.344,0,0 if isNeutral else -.293)
    P=positioned(O,R)
    group=wisp if mini else head
    k=.226 if mini else 1.
    table=[(0,6,-203),(.12,61,-198),(.28,119,-181),(.46,175,-146),(.65,210,-102),
        (.84,231,-51),(.947,239,-18),(.987,240,-3),(1,239,0)]
    def dome(a,t,d=0):
        r,y=sample(table,t)
        scallop=9*sin(10*a+.6)*t**3
        r+=d-.35*scallop
        return P(V((r*sin(a)+(0 if mini or isNeutral else 82*sat(1-t)**1.65),y+scallop+d*(t-1),r*.916*cos(a)))*k)
    def shell(u,t,i,j):return dome(tau*(u+(j%2)*.005),table[j][0])
    def sheen(u,t,i,j):
        v=table[j][0];a=tau*u
        azure=ramp(v,[(0,'70dbf6'),(.4,'7e92cd'),(.68,'6264a9'),(.84,'5267b9'),(.95,'55d1ea'),(1,'acffff')])
        return mix(azure,color('77fffc'),sat(.94*abs(sin(a-.2))**12+.42*bell(a-5.33,.48)+.32*sin(421*u+11*j)-.08+.52*bell(v-.24,.18)))
    # Stagger the vertices and use triangular facets on the convex glass.
    n=38
    verts=[]; faces=[]; colours=[]
    for j,row in enumerate(table):
        for i in range(n):
            u=(i+.5*(j%2))/n
            verts.append(dome(tau*u,row[0]))
            colours.append(sheen(u,row[0],i,j))
            if j:
                a=(j-1)*n+i; b=(j-1)*n+(i+1)%n
                faces+=([(a,a+n,b),(a+n,b+n,b)] if j%2 else [(a,a+n,b+n),(a,b+n,b)])
    mesh('Aurelia • umbrella',verts,faces,colours,group,.72 if mini else .525,False)
    for i in range(7):
        def facet(u,t,k,j):
            a=(i-3)*.406
            return dome(a+.147*(1-t)*(2*u-1)+.12*t,1-.282*t,1.8)
        grid('Aurelia • glint',4,7,facet,lambda u,t,k,j:grad(t,'aaffff','6dc9df','7499e0'),group,False,alpha=.205,smooth=False)
    gem('Aurelia • apex',dome(0,0),V((11,3,11))*k,'a6fafa',group,n=12,m=5,orient=R,alpha=.46)
    path=[dome(tau*i/100,1) for i in range(101)]
    tube('Aurelia • lip',path,k*2.25,'78e9f3',group,6,axis=R@V((0,1,0)),alpha=.68)
    # Four violet gonads set directly on the curved surface.
    for s in (-1,1):
        for h in (-1,1):
            def petal(u,t,i,j):
                a=(.053+(1-cos(u*tau))*.181+sin(u*tau)*.128)
                a+=.077*cos(tau*u-.48)*(2*t-1)*(.01+1.4*sin(pi*u))
                z=.725+h*(.03+(1-cos(u*tau))*.087-sin(u*tau)*.061+.041*(2*t-1)*sin(tau*u))
                return dome(a*s-.041,z,3.6)
            grid('Aurelia • petal',32,3,petal,lambda u,t,i,j:grad(u,'a497e6','ffbeef','c7b3ff','c698ee'),group,False,alpha=.48)
    if mini:
        for s in (-1,1):
            for f in (-1,1):
                path=[P((s*((24+f*11)+sin(t*.1)*4+t*.13),t,16*f)) for t in range(-10,69,3)]
                tube('Ephyra • oral arm',path,[.3+5.1*sin(pi*j/(len(path)-1)) for j in range(len(path))],
                    lambda u,t,i,j:grad(t,'544aa9','746add','92fcff'),wisp,7,alpha=.77)
        gem('Ephyra • bud',P((0,-12,0)),(35,20,36),'bc9be9',wisp,orient=R,alpha=.58)
        return
    for l in range(4):
        side=1 if l>1 else -1
        outer=l in (0,3)
        def path(t,u):
            # Unequal projected width comes from turning the ribbons in depth.
            phi=pi*((4.7 if outer else 4.2)*t+.37*side)+l*.945
            wave=sin(phi)
            if isNeutral:
                x=512+side*((154 if outer else 139)+(166 if outer else 80)*sin(1.73*min(1,1.65*t)))
            else:
                x=455+side*((165 if outer else 133)+(158 if outer else 79)*sin(1.73*min(1,1.66*t)))
            reach=(882 if outer else 540)
            y=(136 if isNeutral else 173-side*38)+reach*t
            x+=side*(t*24+wave*43)*min(1,t*3)
            z=(-107 if outer else -183)-45*sin(t*pi)+36*cos(phi)
            w=(12+28*sin(t*pi*.85))*min(1,(1-t)*17)
            return V((x+(u*2-1)*w*cos(phi-.48),y+(u*2-1)*w*.19,z+(u*2-1)*w*sin(phi-.48)))
        group=tendrils[l]
        def twilight(u,t,i,j):
            return grad(.37+.27*cos(t*pi*10+l)+.35*abs(2*u-1)**4,'393789','695dbd','8870dc','b6c9ff')
        grid('Jelly • veil',7,88,lambda u,t,i,j:path(t,u),twilight,group,False,alpha=.57)
        for j in range(1,36 if outer else 22):
            t=j/(37 if outer else 24)
            gem('Veil • suspended pearl',path(t,.85),2.1+1.5*sin(pi*t),'d6cfef',group,7,5,alpha=.75)

def waves(a,n=12):return (abs(cos(n*a/2))**.66)
def body():
    def waist(y):
        if isNeutral:return V((512,y,0))
        return V((sample([(265,504),(335,511),(365,512),(425,522),(524,532),(645,505),(720,508),(828,495)],y)[0],y,0))
    def P(y,r,d,a,offset=0):return waist(y)+V((sin(a)*r,offset,cos(a)*d))
    def loom(name,rows,c,n=48,creases=()):
        grid(name,n,len(rows),lambda u,t,i,j:P(*rows[j],tau*u),c,torso,cap=True,creases=creases)
    loom('Moon • neck',[(266,26,25),(295,20,21),(328,18,21),(363,24,24),(382,42,39)],
        lambda u,t,i,j:grad(t,'71629c','8e7cb5','c6bbdc'),32)
    loom('Serge • mock neck',[(331,23,25),(334,24,25),(360,23,24),(372,39,31),(381,41,33)],
        lambda u,t,i,j:grad(u,'24254d','151534','100f29','232248','24254d'))
    main=[(359,33,27),(365,61,36),(373,78,40),(388,88,47),(404,81,55),
          (428,78,65),(446,77,68),(469,66,59),(489,51,43),(511,42,38),(529,39,36),
          (557,56,48),(601,82,69),(656,108,84),(686,124,94),(714,136,100),(749,145,106)]
    def sewn(a,j,y,r,d):
        bodice=bell(y-445,33)*max(0,cos(a))**4
        chest=13*bodice*(1-.47*bell(sin(a),.25))
        w=(max(0,y-538)/206)**1.45
        gathers=w*(3*cos(12*a)-1.7*cos(6*a))
        return P(y,r+gathers,d+gathers,a)+V((0,0,chest))

    def skirt(u,t,i,j):
        y,r,d=main[j]
        a=tau*u
        p=sewn(a,j,y,r,d)
        p.y+=(sat((y-632)/112)**2)*(-31+21*waves(a)-14*cos(a))
        return p
    def dye(u,t,i,j):
        y=main[j][0]
        a=tau*u
        v=.51+.14*sin(a*4)-.068*cos(a*12)-.08*cos(a*6)+.17*bell(y-431,15)-.28*bell(y-485,40)-.27*bell(y-370,35)
        return grad(v,'0c1027','191937','262854','343367','414585')
    grid('Serge • princess dress',120,len(main),skirt,dye,torso,creases=(10,))
    for s in (-1,1):
        path=[sewn(s*(.44+.2*bell(y-477,64)),j,y,r+.55,d+.7) for j,(y,r,d) in enumerate(main) if y>390 and y<710]
        tube('Serge • dart',path,.91,'1a193e',torso,5)
    # A turned-over, square-backed middy flap with alternating ribbon.
    def collar(a,t):
        front=cos(a)>=0
        x=abs(sin(a))
        flap=sat(-cos(a)*1.68)
        flap=flap*flap*(3-2*flap)
        y=354+36*t+(49-41*x**.72)*max(0,cos(a))**1.6 if front else 354+36*t+(33+6*t)*flap
        delta=0 if isNeutral else .305
        b=a+delta
        # Lift the striped facing over the shoulder before stretching out
        # the arm. Preserve the low V and the square back panel.
        side=exp(-(abs(cos(b))/.58)**4)
        y-=(26 if isNeutral else 14)*t*side
        r,d=sample(main,max(y,377))
        z=d+10+15*bell(y-427,31)
        r=mix(r,79+22*t,side)
        z=mix(z,59+10*t,side)
        if front:
            return waist(y)+V(((r+12)*sin(b),-2*x,z*cos(b)))
        return waist(y)+V(((r+12)*sin(b),-2*x,z*cos(b)-18*sin(2*a)**2))
    stops=[(0,'2e2752'),(.13,'19183d'),(.26,'d6cce0'),(.43,'cabadd'),(.44,'222149'),(.68,'222249'),(.69,'d7cce9'),(.88,'e9d9ee'),(.9,'25224c'),(1,'151737')]
    grid('Middy • double stripe',64,len(stops),lambda u,t,i,j:collar(tau*u,stops[j][0]),lambda u,t,i,j:stops[j][1],torso,folds=(0,16,48))
    def scarf(u,t,i,j):
        a=tau*u
        start=P(355,23.6,24.6,a)
        end=collar(a,.04)
        return start.lerp(end,t)+V((0,-5*sin(pi*t),0))
    grid('Middy • folded insert',64,7,scarf,lambda u,t,i,j:grad(t,'1a193c','292654','1c1b3f'),torso)
    for y in (445,468,490):
        r,d=sample(main,y)
        pearl('Middy • seed pearl',sewn(.337 if not isNeutral else 0,0,y,r,d+6),7.6,torso)
    # Pleated lining, scallops and the contrasting hem facing.
    def flounce(u,t,i,j):
        a=tau*u
        y=693+87*t+17*t*waves(a)-11*cos(a)
        r=(91+67*t**1.23)*(1-.012*cos(12*a))
        return P(y,r,r*.75,a)
    grid('Petticoat • sea foam',120,8,flounce,lambda u,t,i,j:grad(t*.8+.2*abs(sin(tau*u*6)),
        '323768','5d5eaa','918bd0','e4ccee'),torso,alpha=.86)
    for k in range(2):
        def edge(u,t,i,j):
            a=tau*u
            pt=skirt(u,1,i,len(main)-1) if k==0 else flounce(u,1,i,7)
            return pt+V((sin(a)*(1.2+(2.5*t)),t*(10 if k==0 else 2),cos(a)*(1.2+2*t)))
        grid('Petticoat • satin piping',120,3,edge,lambda u,t,i,j:grad(t,'b5ade6','dfc8ed','958ccb') if not k else 'ebd9fb',torso)
    # Inner opaque skirt and a separate rump beneath the pleated lining.
    loom('Serge • slip',[(552,49,42),(615,78,62),(645,92,70),(686,111,79),(719,125,90),(709,115,82)],'161434',creases=(4,))
    loom('Serge • hip lining',[(578,66,51),(641,87,60),(686,80,60),(703,65,47)],'24224b')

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

def limbs(s):
    raised=s==1 and not isNeutral
    if isNeutral:
        shoulder=V((512+s*80,391,0)); elbow=V((512+s*251,391,0)); wrist=V((512+s*474,391,0))
    elif s<0:
        shoulder=V((428,397,3)); elbow=V((397,550,70)); wrist=V((292,743,101))
    else:
        shoulder=V((590,396,-3)); elbow=V((625,552,-57)); wrist=V((720,397,70))
    up=elbow-shoulder; fore=wrist-elbow
    A=up.normalized(); B=fore.normalized()
    mid=elbow+fore*(.708 if raised else .51)
    # Cut the sleeve around a round elbow. On the raised arm the inside
    # of the fold has much less distance to travel than the outside.
    arm=shoulder+up*.32
    p=elbow-A*68; q=elbow+B*68
    if raised:
        # A tangent circular fillet keeps its inner radius positive even
        # in deep flexion. A quadratic here folds into itself at the crook.
        turn=A.angle(B)
        axis=(B-A*A.dot(B)).normalized()
        radius=68*cos(turn/2)/sin(turn/2)
        arc=[p+radius*(A*sin(t)+axis*(1-cos(t))) for t in [turn*i/10 for i in range(11)]]
    else:
        arc=[p.lerp(elbow,t).lerp(elbow.lerp(q,t),t) for t in [i/10 for i in range(11)]]
    inset=V() if isNeutral else V((-s*14,0,0))
    path=[shoulder-A*18+inset,shoulder-A*10+inset*.65,shoulder+inset*.3,arm,*arc,q.lerp(mid,.58),mid-B*3,mid+B,mid+B*4]
    widths=[10,21,25,24]+[20-1.8*sin(i*pi/10)+1.7*i/10 for i in range(11)]+[22,20,19,16]
    def fabric(u,t,i,j):
        return grad(.49+.23*sin(tau*u+.4)+.045*cos(tau*4*u)-.14*bell(t-.5,.11),'0d1029','202042','2c2b5c','44437d')
    tube('Middy • sleeve',path,widths,fabric,torso,24,axis=A.cross(B) if not isNeutral else (0,0,1))
    # A translucent bell is gathered into the sleeve seam. Its throat
    # follows the forearm before the bottom falls away under gravity.
    fall=V((-.28,.876,-.39)).normalized() if raised else V((-.4,.84,.36)).normalized() if not isNeutral else B
    start=-B if raised else B
    X=V((0,0,1)).cross(start).normalized(); Z=start.cross(X)
    def frill(u,t,i,j):
        a=tau*u
        scallop=waves(a,8)
        r=18.2+47*t**.86+t*4*cos(8*a)
        center=mid+start.lerp(fall,t)*t*((98 if raised else 79)+16*scallop)
        turn=start.rotation_difference(start.lerp(fall,t).normalized())
        return center+turn@(X*sin(a)*r+Z*cos(a)*r)
    def silk(u,t,i,j):
        return grad(.32+.3*t+.19*sin(8*tau*u)+.21*t**9,'514b99','7e78c4','a297df','e5c9f4','fff1ff')
    grid('Cuff • bell',96,10,frill,silk,torso,alpha=.72)
    grid('Cuff • binding',96,2,lambda u,t,i,j:frill(u,1,i,0)+fall*(2*t),'d5ccf9',torso,alpha=.92)
    tube('Cuff • pearl bracelet',[wrist+B*f for f in (-26,-25,-23,-11,-9,-8)],[13,17.2,18,18,17.2,13],
        lambda u,t,i,j:grad(t,'8c89b3','e4d8ee','b8b3d5','776f9f'),torso,24)
    # F is the metacarpal axis, L points towards the thumb, D towards
    # the back of the hand. Both hands share all transverse sections.
    if isNeutral:F=V((s,0,0)); L=V((0,0,1))
    elif raised:F=V((1,.095,.09)).normalized(); L=V((.04,-.36,-.91))
    else:F=V((-.573,.818,.075)).normalized(); L=V((.73,.44,.5))
    D=L.cross(F).normalized()*(-s)
    L=F.cross(D).normalized()*(-s)
    glove(s,mid,wrist,B,F,L,D,raised)

def glove(side,mid,wrist,B,F,L,D,raised):
    # One closed cage from under the bell to all five tips. Ten points on
    # each section split into four shared knuckle sockets. The thumb spans
    # the heel of the palm, the back of the hand and the first web space.
    pts=[];faces=[]
    def section(v):
        ids=list(range(len(pts),len(pts)+len(v)))
        pts.extend(v)
        return ids
    def bridge(a,b,web=False):
        for i in range(len(a)):
            if web and i in (3,4,5):continue
            j=(i+1)%len(a)
            faces.append((a[i],a[j],b[j],b[i]))
    def contour(p,w,h,x,n):
        return section([p+x*w*t+n*h*sqrt(1-t*t)*sign for sign in (1,-1)
            for t in ((-.95,-.61,0,.61,.95) if sign==1 else (.95,.61,0,-.61,-.95))])
    def palm(t,r,h):return wrist+F*t+L*r+D*h
    for i,(p,w,h,bend) in enumerate(((mid-B*6,16,16,0),(mid+B*2,17,17,0),
            (mid.lerp(wrist,.42),17,15,0),(wrist-B*22,16.5,14,0),(wrist-B*11,15.9,13.5,.12),
            (wrist-B*3,18.7,12.6,.52),(palm(4,1,0),21,12.6,.9))):
        turn=F.rotation_difference(B.lerp(F,bend).normalized())
        ring=contour(p,w,h,turn@L,turn@D)
        if i:bridge(prev,ring)
        else:faces.append(ring)
        prev=ring
    # The web wraps around the index metacarpal. Sweep the opposite
    # boundary back almost to the wrist, keeping the pad on the palm side.
    edges=(((12,9,11),(4,23,5),(4,21,-7),(10,8,-13)),
           ((36,9,10),(42.6,26.45,6),(43.5,26.45,-6),(34,9,-11)))
    for j,t in enumerate((19,34)):
        p=palm(t,0,0)
        ring=contour(p-L*1.8,24.5+j*2,12.4-j*1.5,L,D)
        pts[ring[3]:ring[6]+1]=[palm(*pt) for pt in edges[j]]
        if j:thumb=prev[3:7]+ring[6:2:-1]
        bridge(prev,ring,j)
        prev=ring
    # Roll off the fifth metacarpal and cup the palm across its width.
    # The radial knuckles sit higher than the little-finger side.
    arch=((38,-27,-3.6),(44,-16,-1),(48,-3,1),(51,10,1),(48,23.5,-.4))
    rear=[palm(t-5,x,h+8.4) for t,x,h in arch]
    inside=[palm(t-5,x,h-8.4) for t,x,h in reversed(arch)]
    rear[4]=palm(45.6,24.6,6.6)
    inside[0]=palm(46.5,24.7,-7.2)
    ring=section(rear+inside)
    bridge(prev,ring)
    prev=ring
    rim=[palm(*k) for k in arch]
    knuckles=section([t+D*6.8 for t in rim]+[t-D*7+F*2 for t in reversed(rim)])
    bridge(prev,knuckles)
    # Shape the thenar pad and the saddle between index and thumb separately.
    # Each loop runs from the back of the hand around the heel, across
    # the palm and up the inside of the web. The outer edge flares early.
    saddle=(
        ((15,18,9),(8.3,30,4),(8.3,27,-8),(15,17,-15),
         (30,17,-13),(40.3,28.6,-6),(40.5,29.6,4),(32,19,8)),
        ((19,27,7),(13,36,2),(13,33,-10),(19,26,-16),
         (29,24,-14),(37,30.7,-6),(37.4,32,3),(31,26,6)),
        ((23,34,4),(17.4,41,0),(17.4,38,-10),(23,33,-16),
         (28,31,-15),(34,33,-8),(35,35,0),(30,32,4)),
        ((28,39,2),(21.7,45,-2),(21.7,42,-11),(27,38,-16),
         (32,35,-15),(35.8,36.4,-10),(37,38,-3),(32,37,2)),
        ((33,43,0),(31,48,-4),(31,46,-12),(33,42,-16),
         (36,40,-16),(39,39.3,-11),(40,41.2,-5),(36,41,0)))
    # Roll the octagonal sections over the interphalangeal joint and
    # narrow gradually into a cloth-covered pad.
    outline=tuple((cos((i-1.5)*pi/4),-sin((i-1.5)*pi/4)) for i in range(8))
    across=V((-.6,.8,0))
    for t,x,h,width,depth in ((39,46,-8.8,6.5,8.35),(42.9,47.8,-9.4,5.9,7.4),
                             (47,49.6,-9.8,5.1,6.3),(50,51.4,-10,4.4,5.4),
                             (52,53,-10,2.85,3.1),(53.5,54,-10,1.1,1.35)):
        saddle+=(tuple(V((t,x,h))+across*(u*width)+V((0,0,v*depth)) for u,v in outline),)
    # Rotate the two phalanges together about the base. The compliant
    # web absorbs the movement and stays connected to the fixed knuckle.
    pivot=V((8,16,-2))
    swing,drop=(0,0) if isNeutral else ((-7,6) if raised else (-14.5,7))
    ip=V((37,44,-8))
    extend=0 if isNeutral else (2 if raised else 5)
    # The edge against the index stays anchored longer than the heel.
    flex=((.24,.31,.31,.24,.2,.13,.13,.2),
          (.49,.51,.51,.49,.4,.29,.29,.4),
          (.68,.67,.67,.68,.63,.53,.53,.63),
          (.87,.825,.825,.87,.85,.8,.8,.85),
          (.96,.95,.95,.96,.97,.97,.97,.97))
    old=thumb
    for k,loop in enumerate(saddle):
        # Uncurl the terminal joint slightly in the hanging gesture.
        joint=rot(0,0,radians(extend*sat((k-3)/3)))
        row=[]
        for n,xyz in enumerate(loop):
            w=flex[k][n] if k<len(flex) else 1.
            turn=rot(0,radians(drop*w),radians(swing*w))
            pt=ip+joint@(V(xyz)-ip)
            row.append(palm(*(pivot+turn@(pt-pivot))))
        ring=section(row)
        bridge(old,ring)
        old=ring
    faces.append(old)
    # Little, ring, middle and index. Bend and fan fixed lengths
    # at the joints. The lower wrist hangs loosely, the other cups a wisp.
    joints=[]
    for j,length in enumerate((40,52,57,52)):
        old=[knuckles[j],knuckles[j+1],knuckles[8-j],knuckles[9-j]]
        p=sum((pts[k] for k in old),V())/len(old)
        # The middle ray follows wrist / MCP / PIP / DIP / tip at
        # approximately 0 / .47 / .73 / .88 / 1 of the open hand.
        stations=(.09,.2,.38,.445,.49,.545,.69,.77,.82,.91,.972,1)
        widths=(6.8,6.24,5.7,5.8,6,5.41,4.93,4.98,4.55,4.12,3,1.2)
        widths=tuple((.85,.97,1,1)[j]*r for r in widths)
        if isNeutral:
            fan=(-7,-4,1,10)[j]; angles=(2,3,4)
        elif raised:
            fan=(-6,-2,1,9)[j]
            angles=((9,46,57),(6,46,57),(7,43,57),(14,53,65))[j]
        else:
            fan=(-9,-3,-4,0)[j]
            angles=((8,30,42),(6,32,45),(3,27,39),(0,26,32))[j]
        def direction(f):
            bend=radians(angles[0 if f<=.49 else 1 if f<=.77 else 2])
            converge=(0 if isNeutral or raised or f<=.49 else (12,11,3,0)[j])
            angle=radians(fan+converge)
            return (F*cos(angle)+L*sin(angle))*cos(bend)-D*sin(bend)
        axis=(pts[old[1]]-pts[old[0]]).normalized()
        for k,(a,b,r) in enumerate(zip((0.,)+stations,stations,widths)):
            ray=direction(b)
            p+=ray*(length*(b-a))
            # Roll the cross-section through a joint before its centre
            # line changes direction. Close support loops can otherwise
            # fold over on the concave side of the smallest finger.
            tangent=direction(.1).lerp(direction(.6),sat((b-.37)/.24))
            tangent=tangent.lerp(direction(1),sat((b-.68)/.18)).normalized()
            if not k:axis=(axis-tangent*axis.dot(tangent)).normalized()
            else:axis=last.rotation_difference(tangent)@axis
            last=tangent
            normal=axis.cross(tangent)*(-side)
            xy=((-1,1),(1,1),(1,-1),(-1,-1))
            # Broader pad than nail plane, a defined hinge over the PIP,
            # and a shallow flattened glove tip.
            lift=(1.4,.65,.15,.33,.62,.1,0,.25,0,0,0,0)[k]
            thickness=1-.35*sat((b-.73)/.27)
            if b==.49:joints.append((p.copy(),normal))
            ring=section([p+axis*u*r+normal*(v*r*thickness+max(0,v)*lift) for u,v in xy])
            bridge(old,ring)
            old=ring
        faces.append(old)
    for _ in range(2):pts,faces=refine(pts,faces)
    # Ease the glove fabric over the thenar web without shrinking tips.
    links=[set() for p in pts]
    for face in faces:
        for i,u in enumerate(face):links[u].update((face[i-1],face[(i+1)%len(face)]))
    root=palm(30,29,-4)
    weights={j:min(.56,(29-(p-root).length)/14) for j,p in enumerate(pts) if (p-root).length<29}
    # Give the compressed web more room to turn towards the thumb
    # without pulling the relaxed pose into a corner on the back of it.
    if not (raised or isNeutral):
        center=palm(39,28,-5)
        for j,p in enumerate(pts):
            w=sat((17-(p-center).length)/9)
            if w:weights[j]=max(weights.get(j,0),w*.87)
    for _ in range(14):
        smooth={j:pts[j].lerp(sum((pts[i] for i in links[j]),V())/len(links[j]),w) for j,w in weights.items()}
        for j,p in smooth.items():pts[j]=p
    # Model the small convex planes of the knuckles, with a shallow
    # hollow between the four extensor lines across the back of the glove.
    crests=[((a[0]+b[0])*.5-6,(a[1]+b[1])*.5) for a,b in zip(arch,arch[1:])]
    cols=[]
    for p in pts:
        d=p-wrist
        t,x,h=d.dot(F),d.dot(L),d.dot(D)
        back=sat((h-2)/4)
        ridge=0
        if 0<t<64 and back:
            for m,r in crests:
                cross=x-r*(.62+.38*sat(t/m))
                ridge+=1.42*bell(t-m,5.8)*bell(cross,4.3)+.55*bell(t-31,15)*bell(cross,3.25)
            p+=D*(ridge-.68*bell(t-43,10))*back
        # A narrow satin reflection follows the raised knuckles.
        shine=sum(bell((p-c-n*5).length,4.4) for c,n in joints)
        value=.46+.09*sat(t/49)+.085*ridge*back+.11*shine-.09*sat((t-69)/12)
        cols.append(grad(value,'7c79a8','b9b8de','eeeafc'))
    mesh('Opera glove',pts,faces,cols,torso,capped=True)

def leg(s):
    if isNeutral:
        ankle=V((512+s*110,1314,0)); knee=V((512+s*75,940,1)); hip=V((512+s*52,650,0))
        R=rot()
    elif s<0:
        ankle=V((426,1303.76692,43));knee=V((458,940,43));hip=V((456,651,-13))
        R=rot(-.057,-.016,.015)
    else:
        ankle=V((624,1221,-108));knee=V((522,946,-16));hip=V((556,651,-10))
        R=rot(-.56,-.62,-.161)
    dims=[(-.04,40,46),(.11,51,57),(.31,51,53),(.51,47,48),(.76,37,40),(.94,31,33),(1,30,33),
          (1.07,29,32),(1.2,33,36),(1.35,37,40),(1.46,36,37),(1.62,30,32),(1.76,25,27),(1.9,22,24),(2,25,26),(2.09,24,24)]
    def center(k):
        if k<=1:return hip.lerp(knee,k)+V((0,0,13*sin(pi*k)))
        return knee.lerp(ankle,k-1)+V((s*9*sin((k-1)*pi),0,-15*sin((k-1)*pi)))
    def tights(u,t,i,j):
        k,r,b=dims[j]
        offset=V((r*sin(u*tau),0,b*cos(u*tau)))
        return center(k).lerp(ankle+R@V((0,(k-2)*351,0)),sat((k-1.92)/.17))+offset.lerp(R@offset,sat((k-1.92)/.17))
    def dye(u,t,i,j):
        return ramp(dims[j][0],[(0,'10132f'),(.48,'171530'),(.88,'2f2a54'),(1.02,'2b2855'),(1.22,'414479'),(1.48,'4379a5'),(1.84,'4aa3c5'),(2.2,'32769f')])*(.96+.07*cos(6*u*tau)+.28*abs(sin(u*tau))**9)
    grid('Twilight • stocking',32,len(dims),tights,dye,base,cap=True)
    P=positioned(ankle,R)
    # Platforms have a broad toe box, a pinched arch and an inset rear heel.
    def xy(a,w=1):
        c=cos(a);b=sin(a)
        def exponent(x):return (-1 if x<0 else 1)*abs(x)**.78
        return (55+13*c+15*bell(c-.63,.3))*exponent(b)*w,56+119*exponent(c)*w
    def acrylic(u,t,i,j):
        a=tau*u
        x,d=xy(a,1+.052*t)
        y=175-(1-t)*(60-11*cos(a))-19*bell(cos(a)+.33,.21)*t**2
        return P((x,y,d))
    def glass(u,t,i,j):
        return grad(.2+.33*t+.12*sin(tau*u*11)+.36*cos(tau*3*u)**12,'1c475c','2c758d','60c6db','a6ffff')
    grid('Platform • acrylic',36,6,acrylic,glass,base,cap=True)
    for k in [0,1]:
        grid('Platform • bevel',36,3,lambda u,t,i,j:acrylic(u,k,i,j)+R@V((sin(tau*u),t*5-2,cos(tau*u))),
            '7adddf' if k else '978fb4',base)
    # The last is widest at the ball of the foot. Wrap the vamp back toward
    # a real rim around a visible stretch of stocking over the instep.
    rows=[(121,1,1,0),(108,1,1,0),(98,.98,.98,0),(86,.94,.89,1),(77,.84,.8,1),
          (70,.74,.68,1),(68,.67,.59,1),(72,.61,.55,1),(85,.59,.52,1)]
    def upper(u,t,i,j):
        a=tau*u; c=cos(a)
        h,w,q,g=rows[j]
        x,d=xy(a,w)
        x*=1-.16*sat((t-.45)*2.3)
        d=56*q+((d-56)*q/w)
        y=h-(1-sat(c+.14))*75*sat(t*1.84)+9*c-3
        return P((x,y,d))
    def ceramic(u,t,i,j):
        return grad(.33+.22*sin(t*pi)+.2*cos(tau*u*4+.14)**8+.16*(j==4),'5c608b','948bc3','c6bce1','fff9ea')
    grid('Platform • slipper',36,len(rows),upper,ceramic,base,creases=(6,))
    tube('Platform • stocking',[P((0,y,z)) for y,z in ((-2,0),(14,0),(37,12),(58,41),(83,73),(98,100))],
        [(21,21),(26,26),(30,29),(36,30),(38,29),(36,24)],'3e89b1',base,18,axis=R@V((1,0,0)))
    # Neat ankle strap, raised welts and a pearl on the outer side.
    def band(a,h,r):
        return P((r*sin(a),h+8*abs(sin(a))**2,49*cos(a)+2))
    grid('Platform • strap',32,4,lambda u,t,i,j:band(tau*u,-6+t*27,39),ceramic,base)
    for h in (-7,20):
        tube('Strap • welt',[band(tau*i/32,h,39) for i in range(33)],2.1,'decff0',base,7,axis=R@V((0,1,0)))
    pearl('Platform • pearl',P((s*43,14,49)),18,base)
def build():
    body()
    for side in [-1,1]:
        limbs(side)
        leg(side)
    face()
    marine()
    marine(True)

def check_arms():
    # Check the two authored states before exporting. All items involved
    # share a rigid torso parent, so Idle preserves these clearances.
    from mathutils.bvhtree import BVHTree
    for pose in (0,1):
        def inspect(name):
            data=bpy.data.objects[name].data
            vertices=[p.co for p in data.shape_keys.key_blocks[pose].data]
            faces=[tuple(f.vertices) for f in data.polygons]
            tree=BVHTree.FromPolygons(vertices,faces)
            assert not any(i<j and set(faces[i]).isdisjoint(faces[j])
                           for i,j in tree.overlap(tree)),(name,'self-intersection',pose)
            return tree,vertices
        collar,_=inspect('Middy • double stripe')
        scarf,_=inspect('Middy • folded insert')
        dress,_=inspect('Serge • princess dress')
        hands=[]
        for suffix in ('','.001'):
            sleeve,_=inspect('Middy • sleeve'+suffix)
            bell,_=inspect('Cuff • bell'+suffix)
            band,_=inspect('Cuff • pearl bracelet'+suffix)
            hand,points=inspect('Opera glove'+suffix)
            assert sleeve.overlap(dress) and sleeve.overlap(bell),(suffix,'sleeve seam',pose)
            assert sleeve.overlap(hand) and hand.overlap(band),(suffix,'glove seam',pose)
            assert not (sleeve.overlap(collar) or sleeve.overlap(scarf)),(suffix,'collar clip',pose)
            hands.append(points)
        if pose:
            error=max((a-V((-b.x,b.y,b.z))).length for a,b in zip(*hands,strict=True))
            assert error<1e-5,('Unequal neutral gloves',error)
            print('Nacre: arm seams and clearances passed. Max T-pose mirror error',error)

def nla(o,label):
    d=o.animation_data
    action, slot=d.action,d.action_slot
    d.action=None
    track=d.nla_tracks.new()
    track.name=label
    st=track.strips.new(label,1 if label=='TPose' else 0,action)
    st.extrapolation='NOTHING'
    st.action_slot=slot
def shade():
    # Occlusion is short range. Exclude glass from the contact calculation
    # and keep the highlights of the irises clear of the dark painted line.
    from mathutils.bvhtree import BVHTree
    opaque=[ob for ob in objs if ob.data.materials[0]==mat(1)]
    points=[]; faces=[]
    bpy.context.view_layer.update()
    for ob in opaque:
        n=len(points)
        points.extend(ob.matrix_world@v.co for v in ob.data.vertices)
        faces.extend(tuple(n+i for i in poly.vertices) for poly in ob.data.polygons)
    tree=BVHTree.FromPolygons(points,faces)
    rays=[V((cos(j*2.4)*sqrt(1-z*z),sin(j*2.4)*sqrt(1-z*z),z)) for j in range(21) for z in [sqrt((j+.5)/21)]]
    for ob in opaque:
        if ob.name.startswith(('Polaris','Moon •','Middy • seed pearl','Strap','Platform • pearl')):continue
        data=ob.data
        colors=data.color_attributes['Iridescence']
        for v in data.vertices:
            n=v.normal
            frame=n.to_track_quat('Z','Y').to_matrix()
            p=ob.matrix_world@v.co+n*.006
            occ=0
            for r in rays:
                d=tree.ray_cast(p,frame@r,.138)[3]
                if d is not None:occ+=1-d/.138
            c=colors.data[v.index]
            red,green,blue,_=c.color
            gain=1-.76*occ/len(rays)
            rim=.23*max(0,-.97*n.x+.24*n.z)**12
            c.color=(red*gain**1.1+rim*.19,green*gain+rim*.36,blue*gain**.89+rim*.65,1)

def export():
    shade()
    controls=[torso,head,wisp,*locks,*tendrils]
    locs=[o.location.copy() for o in controls]
    for frame in range(0,217,6):
        a=tau*frame/216
        b=sin(2*a); c=sin(a)
        for j,(o,home) in enumerate(zip(controls,locs)):
            o.location=home
            if o is torso:
                o.rotation_euler=(b*.007,-c*.011,.005*c)
                o.location.z+=b*.009
            elif o is head:o.rotation_euler=(b*.012,c*.022,-.033*c)
            elif o is wisp:
                o.location.z+=.054*sin(2*a-.45)*sin(a)+.031*c
                o.rotation_euler=(b*.04,c*.075,c*.09)
            else:
                sway=sin(a+j)-sin(j)
                o.rotation_euler=((.012 if j<5 else .02)*b,.017*sway,.02*c)
            for path in ['rotation_euler','location']:o.keyframe_insert(path,frame=frame)
    for o in controls:nla(o,'Idle')
    shapes=[]
    for ob in objs:
        if ob.data.shape_keys:
            sh=ob.data.shape_keys.key_blocks[1]
            sh.value=1
            for f in (0,1):sh.keyframe_insert('value',frame=f)
            sh.value=0
            nla(sh.id_data,'TPose')
            shapes.append(sh)
    scene.frame_set(0)
    transforms={o:o.matrix_basis.copy() for o in scene.objects}
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_apply=False,export_vertex_color='NAME',
        export_vertex_color_name='Iridescence',export_morph=True,export_animations=True,export_animation_mode='NLA_TRACKS',
        export_frame_range=False,export_anim_slide_to_zero=True)
    for o,m in transforms.items():o.matrix_basis=m
    scene['T-pose']=False
    for sh in shapes:
        sh.id_data.animation_data_clear()
        sh.value=0
        dr=sh.driver_add('value').driver
        dr.type='AVERAGE'
        tar=dr.variables.new().targets[0];tar.id_type='SCENE';tar.id=scene;tar.data_path='["T-pose"]'
    scene.frame_set(0)
    data=bpy.data.cameras.new('Cover')
    data.type='ORTHO'
    data.ortho_scale=6.4
    scene.camera=bpy.data.objects.new('Matched',data)
    scene.collection.objects.link(scene.camera)
    scene.camera.location=(0,-11,724/240)
    scene.camera.rotation_euler=(pi/2,0,0)
    scene.render.resolution_x=1024
    scene.render.resolution_y=1536
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.region_3d.view_location=(0,0,3.11)
            view.region_3d.view_distance=9.1
            view.region_3d.view_rotation=(.70710678,.70710678,0,0)
            view.region_3d.view_perspective='ORTHO'
            view.shading.type='MATERIAL'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Nacre.blend'),compress=True)
    print('Nacre',len(objs),'parts',sum(len(o.data.vertices) for o in objs),'editable vertices',len(shapes),'neutral poses')
build()
idx=0
isNeutral=True
build()
assert idx==len(objs)
check_arms()
export()
