"""Build the Yuki study from the reference front, turnaround and UV sheet.
Run from Blender 5.3 in background mode. All coordinates in h() and p()
use the artist's sheet pixels, X right, Y down and depth toward the viewer.
"""
from pathlib import Path
from math import sin, cos, tau
from mathutils import Vector
import bpy, bmesh

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 287

def world(x, y, z):
    return Vector(((x-275)/136, -z/136, (830-y)/136))

def p(x,y,z,u,v,w=None):
    return world(x,y,z), world(275+u*2.32, 830+(v-399)*2.32, z if w is None else w*2.32)

def pivot(name, x,y,z, parent=None):
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    o.parent=parent
    o.empty_display_size=.07
    o.location=world(x,y,z) - (anchors[parent] if parent else Vector())
    anchors[o]=world(x,y,z)
    return o

anchors={None:Vector()}
chest=pivot('Breathing',285,358,0)
head=pivot('Nape',292,157,0,chest)
locks=pivot('Long hair',295,70,-38,head)
sleeves={1:pivot('Left sleeve',345,207,-20,chest),-1:pivot('Right sleeve',224,207,20,chest)}
# All graphic islands are painted by paint.cjs, including the hand-drawn
# face, bows, sleeve motifs and boot laces. Keep one UV layout in the file.
tex=bpy.data.images.load(str(HERE/'Frost.png'))
tex.pack()
mat=bpy.data.materials.new('Snow pink | Yuki')
mat.use_nodes=True
nodes=mat.node_tree.nodes
img=nodes.new('ShaderNodeTexImage')
img.image=tex
img.location=(-550,290)
mat.node_tree.links.new(img.outputs[0],nodes['Principled BSDF'].inputs[0])
mat.use_backface_culling=False

class Surface:
    def __init__(self,name,parent=None):
        self.name=name
        self.parent=parent
        self.verts=[]
        self.keys=[]
        self.polys=[]
        self.uv=[]
        self.index={}
    def face(self,points,uv):
        indices=[]
        for a,b in points:
            key=tuple(a)+tuple(b)
            if key not in self.index:
                self.index[key]=len(self.verts)
                self.verts.append(a-anchors[self.parent])
                self.keys.append(b-anchors[self.parent])
            indices.append(self.index[key])
        self.polys.append(indices)
        if isinstance(uv[0],(int,float)): uv=[uv]*len(points)
        if self.name.startswith('Fringe'):
            uv=[(165+(u-118)/2,130+(v-100)/1.6) if u>100 else (138+u,32+v) for u,v in uv]
        self.uv.extend([(u/180,1-v/180) for u,v in uv])
    def strip(self,A,B,U,V,loop=False):
        for i in range(len(A) if loop else len(A)-1):
            j=(i+1)%len(A)
            self.face([A[i],B[i],B[j],A[j]],[U[i],V[i],V[i+1],U[i+1]])
    def finish(self):
        m=bpy.data.meshes.new(self.name)
        m.from_pydata(self.verts,[],self.polys)
        uvs=m.uv_layers.new(name='Sheet UV')
        assert len(self.uv)==len(uvs.data)
        for l,uv in zip(uvs.data,self.uv): l.uv=uv
        bm=bmesh.new()
        bm.from_mesh(m)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(m)
        bm.free()
        m.update()
        m.materials.append(mat)
        ob=bpy.data.objects.new(self.name,m)
        scene.collection.objects.link(ob)
        ob.parent=self.parent
        ob.shape_key_add(name='Lifted foot')
        key=ob.shape_key_add(name='Turnaround')
        for v,co in zip(key.data,self.keys): v.co=co
        for frame in (0,1):
            key.value=1.0
            key.keyframe_insert('value',frame=frame)
        key.value=0
        to_track(m.shape_keys,'TPose',True)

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

def row(xs,y): return [(x,y) for x in xs]

# Turned head. A diamond on each cheek supports the painted eyes, with
# a small projection at the nose and a tapered lower jaw.
def h(x,y,z):
    X=x*2.35
    Y=(y-85)*2.35
    Z=z*2.35
    a,b=.16,.195
    u=X*cos(a)+Z*sin(a)
    return p(300+u*cos(b)-Y*sin(b),110+u*sin(b)+Y*cos(b),28+Z*cos(a)-X*sin(a),x,y,z)
face=Surface('Face and jaw',head)
fore=h(0,60,14)
brow=h(0,86,25)
nose=h(0,94,26)
lip=h(0,100,24)
chin=p(304,164,72,0,111,18)
rear=h(0,80,-21)
nape=h(0,104,-9)
for s in (-1,1):
    temple=h(16*s,69,10)
    outer=h(16.5*s,88,19)
    cheek=h(15.3*s,102.2,15.5)
    ear=h(21*s,85,-2)
    u=24+22*s
    face.face([fore,temple,outer,brow],[(24,2),(u,12),(u,25),(24,23)])
    face.face([brow,outer,nose],[(24,23),(u,25),(24,34)])
    face.face([nose,outer,cheek,lip],[(24,34),(u,25),(u,41.5),(24,39.5)])
    face.face([lip,cheek,chin],[(24,39.5),(u,41.5),(24,52)])
    face.face([temple,ear,cheek,outer],[(8,14),(6,10),(4,40),(6,35)])
    face.face([cheek,ear,nape,chin],[(12,48),(4,15),(27,48),(24,52)])
    face.face([temple,fore,rear,ear],(12,14))
    face.face([rear,ear,nape],(12,14))
face.finish()

crown=Surface('Fringe and crown',head)
ears=Surface('Frosted ears',head)
hair=Surface('Back hair | three falls',locks)
for s in (-1,1):
    def f(x,y,z): return h(s*x,y,z)
    tip=p(*((270,5,49) if s<0 else (369,25,30)),s*22,43,2)
    l=p(*((245,44,43) if s<0 else (373,67,17)),s*30,61,0)
    base=p(*((256,74,56) if s<0 else (360,91,43)),s*24,74,6)
    root=p(*((302,46,72) if s<0 else (333,53,64)),s*6,58,11)
    ridge=p(*((270,44,77) if s<0 else (351,58,67)),s*19,61,12)
    back=p(*((271,46,22) if s<0 else (351,63,1)),s*19,61,-9)
    for i,(a,b) in enumerate([(tip,l),(l,base),(base,root),(root,tip)]):
        outline=[(8.4,60.8),(20.5,69),(19.7,79),(2.5,79),(8.4,60.8)]
        ears.face([a,b,ridge],[outline[i],outline[i+1],(13,69)])
        ears.face([b,a,back],[(129,72),(120,58),(119,83)])
    peak=p(308,31,29,0,51,1)
    part=p(310,51,74,0,57,20)
    side=p(*((269,45,75) if s<0 else (355,62,63)),s*19,61,14)
    edge=p(*((255,76,68) if s<0 else (361,107,57)),s*22,77,14)
    eye=p(*((275,108,87) if s<0 else (344,120,72)),s*16,87,22)
    mid=p(*((309,73,93) if s<0 else (329,77,89)),s*4.5,69,26)
    center=p(319,75,94,0,69,27)
    end=p(*((294,115,95) if s<0 else (314,117,92)),s*4.3,87,26)
    end0=p(304,116,95,0,87,27)
    rear=f(0,65,-24)
    flank=f(22,72,-12)
    crown.face([peak,side,part],[(16,61),(35,64),(16,65)])
    crown.face([part,side,mid,center],[(5,64),(30,64),(8,71),(5,71)])
    crown.face([side,edge,eye,mid],[(31,63),(33,79),(2,91),(6,70)])
    crown.face([center,mid,end,end0],[(10,70),(5,70),(4,93),(10,93)])
    crown.face([peak,rear,flank,side],[(16,61),(12,71),(30,86),(35,64)])
    crown.face([side,flank,edge],[(35,64),(30,86),(32,80)])
    # Two narrow front locks flare out at the tips.
    hinge=p(*((246,146,93) if s<0 else (354,159,57)),s*21,104,22)
    inner=p(*((261,147,95) if s<0 else (338,160,76)),s*16,104,25)
    outer=p(*((237,142,57) if s<0 else (356,152,22)),s*25,105,11)
    bot_in,bot_out=(p(225,287,108,-24,168,31),p(194,274,84,-38,166,23)) if s<0 else (p(333,306,91,24,168,31),p(357,303,75,38,166,23))
    crown.face([edge,outer,hinge,eye],[(34,79),(29,91),(13,89),(2,91)])
    crown.face([eye,hinge,inner],[(3,79),(13,89),(2,91)])
    # A short temple lock sits behind each hanging section.
    wisp=p(*((275,133,76) if s<0 else (332,143,65)),s*14,98,21)
    crown.face([eye,inner,wisp],[(3,79),(6,92),(24,90)])
    crown.face([inner,hinge,bot_out,bot_in],[(144,102),(123,102),(123,178),(144,178)])
    crown.face([hinge,outer,bot_out],[(135,102),(122,103),(122,177)])
    # Broad side fans share the ridge and crown of the hair.
    a=f(31,99,-25)
    b=f(0,126,-61)
    hinge=p(*((171,202,-47) if s<0 else (366,262,-96)),s*46,143,-35)
    tip=p(*((62,311,-41) if s<0 else (417,349,-115)),s*86,194,-35)
    edge_in=p(*((169,403,-80) if s<0 else (325,404,-135)),s*18,231,-60)
    hair.face([rear,flank,a,b],[(90,95),(84,84),(79,63),(88,63)])
    hair.face([flank,edge,outer,a],[(95,79),(104,78.4),(101,64),(88,63)])
    hair.face([a,outer,hinge],[(81,55),(89,59),(64,32)])
    hair.face([a,hinge,b],[(82,42),(82,23),(104,37)])
    hair.face([hinge,edge_in,b],[(76,25),(101,3),(102,43)])
    hair.face([hinge,tip,edge_in],[(82,40),(104,3),(63,4)])
    # The middle fall ends below the backs of the knees.
    crease=p(267,454,-192,0,262,-63)
    end=p(*((223,573,-164) if s<0 else (348,553,-213)),s*30,297,-57)
    point=p(285,589,-188,0,312,-68)
    hair.face([b,crease,end],[(44,66),(57,68),(76,94)])
    hair.face([crease,point,end],[(57,68),(44,95),(76,94)])
crown.finish()
ears.finish()
hair.finish()


# Six facets around the waist are visible in the drawing. The jacket splits
# the front and back facets again to carry the two sides of the tie.
def shell(x,y,w,d,u,v,tilt=0,turn=.27):
    return [p(x+a*w*cos(turn)+b*d*sin(turn),y+a*tilt,b*d*cos(turn)-a*w*sin(turn),
              a*u,v,b*d/2.32) for a,b in [(0,1),(.56,1),(1,0),(.56,-1),(0,-1),(-.56,-1),(-1,0),(-.56,1)]]

def cut(r,s): return [r[(i*s)%8] for i in range(5)]

def ring_strip(m,A,B,us,y1,y2):
    for s in (-1,1):
        m.strip(cut(A,s),cut(B,s),row(us,y1),row(us,y2))

cape=Surface('High collar and tied cape',chest)
collar=shell(288,143,57,53,23,104,6)
neck=shell(284,188,45,47,19,120,4)
shoulder=shell(282,209,64,46,26,132,5)
hem=shell(281,308,98,68,37,178,2)
hem[0]=p(310,290,76,0,171,29)
hem[1]=p(346,312,42,24,178,19)
hem[7]=p(242,300,73,-24,178,19)
collar[0]=p(304,164,65,0,112,20)
collar[1]=p(335,158,58,15,106,13)
collar[-1]=p(258,146,64,-15,106,13)
collar[2]=p(331,156,-9,20,107,0)
collar[6]=p(251,149,16,-20,107,0)
collar[3]=p(313,153,-25,12,108,-13)
collar[4]=p(283,152,-27,0,108,-15)
collar[5]=p(260,151,-22,-12,108,-13)
for s in (-1,1):
    a,b,c,d=[cut(r,s) for r in [collar,neck,shoulder,hem]]
    # The tie and center placket use mirrored halves of the same island.
    cape.strip(a,b,row([137.1,144,153,166,177],54),row([137.1,144,153,166,177],65))
    cape.strip(b[:3],c[:3],row([137,143,153],65),row([137,147,154],69))
    cape.strip(c[:3],d[:3],row([137,147,154],69),row([137,150,155],88.7))
    cape.strip(b[2:],c[2:],row([154,165,177],65),row([159,169,177],69))
    cape.strip(c[2:],d[2:],row([163,169,177],69),row([163,169,177],88.5))
cape.finish()

body=Surface('Neck and torso',chest)
top=shell(290,129,21,18,10,97)
ribs=shell(284,216,42,27,18,137)
mid=shell(282,279,46,33,19,165)
waist=shell(286,364,62,47,27,203,-3)
ring_strip(body,top,ribs,[15,18,24,26,30],104,119)
ring_strip(body,ribs,mid,[88,107,119,137,149],133,140)
ring_strip(body,mid,waist,[88,107,119,137,149],132,153)
body.face(top,(19,103))
body.face(waist,(95,150))
body.finish()
straps=Surface('Suspender tabs',chest)
for s in (-1,1):
    top=[p(294+s*31+i*7,277,42-s*9,13*s+i*3,167,17) for i in (-1,1)]
    bottom=[p(297+s*34+i*7,363-s*2,52-s*9,16*s+i*3,203,21) for i in (-1,1)]
    straps.strip(top,bottom,row([158.3,163.6],152),row([158.3,163.6],177))
straps.finish()

skirt=Surface('Knife pleat skirt')
belt=shell(286,355,67,50,28,201,-3)
edge=shell(287,423,101,74,41,233,-5)
edge[7]=p(242,436,88,-20,236,31)
edge[0]=p(300,436,80,0,236,34)
edge[1]=p(356,435,64,20,236,31)
belt[0]=p(299,358,52,0,201,22)
belt[7]=p(255,356,59,-15,201,19)
belt[1]=p(336,356,42,15,201,19)
for s in (-1,1):
    # The texture includes the band and fine hem piping.
    a,b=[cut(r,s) for r in (belt,edge)]
    skirt.strip(a,b,row([73,85,96,86,73],156.3),row([73,86,100,88,73],177.5))
skirt.finish()
shorts=Surface('Underskirt')
hips=shell(286,391,67,49,29,217)
seat=shell(286,419,76,57,32,228,-3)
ring_strip(shorts,waist,hips,[89,94,96,99,95],116,122)
ring_strip(shorts,hips,seat,[89,94,96,99,95],122,128)
shorts.face(seat,(94,124))
shorts.finish()

# A diamond section through each trumpet sleeve. The long forearm lies
# inside the bell with only the two angular glove tips visible.
for s in (-1,1):
    arm=Surface('Trumpet sleeve '+str(s),sleeves[s])
    hand=Surface('Pointed glove '+str(s),sleeves[s])
    def ring(x,y,z,w,d,u,v,t,twist=0):
        if u==30: u=21
        ax,ay=cos(t),sin(t)
        return [p(x+s*(a*w*ay+b*d*twist),y-a*w*ax,z+b*d,s*u,131-a*v,b*v) for a,b in [(1,0),(0,1),(-1,0),(0,-1)]]
    if s<0:
        cap=ring(245,222,13,29,27,30,12,.83)
        cap[0]=p(232,211,12,-21,119,0)
        elbow=ring(162,307,21,37,39,66,13,.69)
        cuff=ring(81,382,40,49,56,126,22,.69,-.17)
        cuff[0]=p(49,344,45,-126,109,0)
        cuff[2]=p(112,420,42,-126,153,0)
        cuff[1]=p(83,382,96,-126,131,22)
        cuff[3]=p(72,383,-14,-126,131,-22)
        tip=p(43,404,55,-145,139,6)
        thumb=p(78,400,68,-139,134,13)
    else:
        cap=ring(331,229,-12,29,27,30,12,.97)
        cap[0]=p(336,218,-12,21,119,0)
        elbow=ring(385,312,-28,35,36,66,13,.81)
        cuff=ring(463,395,-54,38,50,126,22,.80,-.22)
        cuff[0]=p(489,367,-52,126,109,0)
        cuff[2]=p(437,424,-57,126,153,0)
        cuff[1]=p(456,389,2,126,131,22)
        cuff[3]=p(469,401,-105,126,131,-22)
        tip=p(487,435,-43,145,139,6)
        thumb=p(460,414,-19,139,134,13)
    # Wrap the snowflake motif over the sleeve ridge.
    def sleeve_uv(u): return [(u,y) for y in [26.7,47.5,50,45,26.7]]
    arm.strip(cap,elbow,sleeve_uv(119),sleeve_uv(145),True)
    arm.strip(elbow,cuff,sleeve_uv(145),sleeve_uv(177.6),True)
    arm.face(cap,(141,41))
    arm.finish()
    def slim(r,f):
        def at(i):
            return tuple(sum((v[k] for v in r),Vector())*((1-f)/4)+r[i][k]*f for k in (0,1))
        return [at(i) for i in range(4)]
    a,b,c=slim(cap,.6),slim(elbow,.55),slim(cuff,.155)
    if s<0:
        c[0]=p(65,368,47,-126,127,0)
        c[1]=p(72,374,60,-126,131,8)
        c[2]=p(75,380,44,-126,134,0)
        c[3]=p(67,373,33,-126,131,-4)

    hand.strip(a,b,row([14,19,24,26,14],108),row([14,19,24,26,14],129),True)
    hand.strip(b,c,row([93,96,98,95,93],116),row([93,96,98,95,93],128),True)
    hand.face(a,(17,112))
    for i in range(4):
        hand.face([c[i],c[(i+1)%4],tip],[(93,119),(98,125),(94,124)])
    # Separate the short angular thumb from the main point, keeping its
    # base sewn to the dorsal seam of the mitten.
    root=p(*((87,385,63) if s<0 else (458,399,-15)),s*128,134,11)
    hand.face([c[1],root,thumb],(94,124))
    hand.face([c[1],c[2],root],(95,123))
    hand.finish()


for s in (-1,1):
    def section(x,y,z,w,d,v,reach=0,twist=0,thigh=False):
        u=s*13.5
        r=15 if thigh else w*.43
        return [p(x+w*a+b*twist,y+reach*b-a*twist,z+d*b,
                  u+r*a,v,r*b) for a,b in [(0,1),(1,0),(0,-1),(-1,0)]]
    if s<0:
        thigh=section(258,397,13,29,40,226,13,9,True)
        knee=section(279,578,48,20,21,296,0,4)
        sock=section(288,689,27,13,15,348,0,0)
        ankle=section(290,721,21,11,12,363,0,3)
    else:
        thigh=section(321,396,-12,44,40,226,20,11,True)
        knee=section(393,528,-101,18,19,296,10,7)
        sock=section(416,583,-189,11,12,348,7,9)
        sock[0]=p(410,593,-177,13.5,348,6)
        sock[3]=p(404,586,-189,8,348,0)
        ankle=section(421,604,-212,11,12,363,5,6)
        ankle[0]=p(419,615,-199,13.5,363,5)
    leg=Surface('Leg and sock '+str(s))
    def arc(y): return row([13,23,40,3,13],y)
    leg.strip(thigh,knee,arc(100),arc(139),True)
    leg.strip(knee,sock,arc(139),arc(166),True)
    leg.strip(sock,ankle,arc(167),arc(177),True)
    leg.face(ankle,(16,175))
    leg.face(thigh,(18,104))
    leg.finish()
    # Boot cuff, laced shaft, vamp, heel counter and projecting sole.
    boot=Surface('Ribbon boot '+str(s))
    def boot_ring(pts,wire):
        return [p(*xyz,s*13.5+u,v,d) for xyz,(u,v,d) in zip(pts,wire)]
    if s<0:
        A=[(281,712,43),(305,712,37),(308,703,2),(273,704,8)]
        B=[(294,760,55),(313,758,47),(306,764,3),(271,771,16)]
        C=[(315,817,105),(347,815,88),(320,786,44),(308,777,1),(269,782,16),(286,804,55)]
        D=[(315,830,105),(350,829,87),(322,805,44),(307,792,0),(267,794,14),(286,810,55)]
    else:
        A=[(417,617,-193),(437,600,-190),(426,576,-223),(398,593,-219)]
        B=[(414,637,-218),(436,634,-218),(447,608,-255),(412,612,-257)]
        C=[(417,687,-197),(450,679,-196),(454,651,-224),(453,619,-257),(417,623,-258),(415,661,-226)]
        D=[(415,696,-202),(452,687,-201),(455,655,-227),(455,622,-259),(416,625,-263),(414,664,-231)]
    a=boot_ring(A,[(-8,358,8),(8,358,8),(7,358,-7),(-7,358,-7)])
    b=boot_ring(B,[(-7,382,9),(7,382,9),(8,382,-8),(-8,382,-8)])
    c=boot_ring(C,[(-7,395,26),(7,395,26),(10,395,10),(9,395,-8),(-9,395,-8),(-10,395,10)])
    d=boot_ring(D,[(-7,399,26),(7,399,26),(10,399,10),(9,399,-8),(-9,399,-8),(-10,399,10)])
    boot.strip(a[:3],b[:3],[(54,130),(68,130),(80,130)],[(54,144),(68,144),(80,153)])
    boot.face([a[2],a[3],b[3],b[2]],[(69,130),(80,130),(80,153),(69,153)])
    boot.face([a[3],a[0],b[0],b[3]],[(44,130),(54,130),(54,144),(44,153)])
    boot.face([b[0],b[1],c[1],c[0]],[(55,101),(66,101),(67,126),(54,126)])
    boot.face([b[1],c[2],c[1]],[(66,101),(77,112),(67,126)])
    boot.face([b[0],c[0],c[5]],[(55,101),(54,126),(44,112)])
    boot.face([b[1],b[2],c[3],c[2]],[(69,136),(79,136),(79,153),(69,153)])
    boot.face([b[3],b[0],c[5],c[4]],[(44,136),(54,136),(54,153),(44,153)])
    boot.face([b[2],b[3],c[4],c[3]],[(47,136),(52,136),(52,153),(47,153)])
    boot.strip(c,d,row([55,66,65,64,57,56,55],125),row([55,66,65,64,57,56,55],128.7),True)
    boot.face(d,(54,128))
    boot.face(a,(47,135))
    boot.finish()

# Twelve seconds. The hem stays rooted at the hips. Both feet are fixed.
for frame in range(0,289,3):
    t=tau*frame/288
    breath=sin(3*t+.23*sin(t))
    sway=sin(t)*.015+sin(2*t)*.006
    chest.rotation_euler=(-breath*.013,sway, .018*sin(2*t))
    chest.location=anchors[chest]+Vector((0,-.005*breath,.011*breath))
    chest.keyframe_insert('location',frame=frame)
    head.rotation_euler=(-.025*breath,.045*sin(2*t)-sway,.063*sin(t))
    locks.rotation_euler=(.009*breath,-.023*sin(2*t),-.048*sin(t))
    for s in (-1,1):
        sleeves[s].rotation_euler=(.016*sin(2*t),.025*s*breath-sway,.008*sin(t))
    for obj in (chest,head,locks,*sleeves.values()): obj.keyframe_insert('rotation_euler',frame=frame)
for obj in (chest,head,locks,*sleeves.values()): to_track(obj,'Idle')
scene.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.region_3d.view_location=(0,0,3)
        v.region_3d.view_distance=9.6
        v.region_3d.view_rotation=(.7071,.7071,0,0)
        v.region_3d.view_perspective='ORTHO'
        v.shading.color_type='TEXTURE'
        v.shading.light='FLAT'
        v.overlay.show_overlays=False
for o in scene.objects:
    if o.type=='MESH': o.data.shape_keys.animation_data.nla_tracks[0].mute=False
bpy.ops.export_scene.gltf(filepath=str(ROOT/'src/prototypes/characters/Yuki.glb'),
    export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',
    export_morph=True,export_frame_range=False,export_anim_slide_to_zero=True)
for o in scene.objects:
    if o.type=='MESH': o.data.shape_keys.animation_data.nla_tracks[0].mute=True
scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Yuki.blend'),compress=True)
