"""Skull, expression, swept cornrows, visor, hair puffs."""
from studio import *
hair='2c2224';shair='3a2e30';light='493b40';lash='1c1113';lip='70351f'
profile=[
 (-103,5,9,49),(-100,15,18,42),(-92,30,32,33),(-80,48,50,20),
 (-62,64,64,10),(-45,75,74,6),(-33,80,77,4),(-20,83,79,2),
 (-6,84,82,1),(12,85,85,0),(36,83,83,-2),(58,77,74,-5),(77,60,57,-6),(88,38,35,-7),(93,10,10,-7)]
def fp(x,y,d=0):
    rx,rz,z=interp(profile,y)
    return V((x,y,z+rz*max(0,1-(abs(x)/rx)**2.35)**(1/2.35)+d))
def face(g):
    def complexion(p):
        x,y,z=p
        # Soft warmth across the cheeks, fading smoothly into the temples.
        rose=math.exp(-((abs(x)-43)/28)**2-((y+44)/17)**2)*max(0,z/83)
        tone=.94+.095*math.exp(-((y+29)/65)**2)+.035*math.exp(-((y+53)/36)**2)
        return shade(mix(tan,'dd6a49',.38*rose),tone)
    first=len(g.v)
    g.loft(profile,tan,64,2/2.35,True)
    g.gradient(first,complexion,skin=True)
    def dot(x,y,w,h,c,d=1.25,n=10):
        ring=[fp(x+w*sin(a),y+h*cos(a),d) for a in steps(n)]
        g.grid([ring,[fp(x+w*sin(a)*.15,y+h*cos(a)*.15,d+.05) for a in steps(n)]],c,caps=False,smooth=True)
        g.face([g.vertex(v.lerp(fp(x,y,d+.05),.84)) for v in ring],c)
    def line(p,r,c,d=1.25):
        g.tube([fp(x,y,d) for x,y in p],r,c,7)
    def shape(p,c,d=1.4):
        rows=[(fp(x,y,d),fp(x,z,d)) for x,y,z in p]
        g.grid(rows,c,False,False,True)
    for s in [-1,1]:
        ear=g.sub((s*81,-33,5),R(7,s*28,-s*9))
        ear.ball((0,0,0),(15,24,9),tan)
        ear.ball((s*1,2,6),(10,18,5),'793a24')
        ear.ball((s*3,3,8),(7,11,4),'a55531')
        ear.ball((-s*3,-5,10),(5,8,4),tan)
        ear.ring((s*2,-32,7),(10.5,13),4.2,cream)
        ear.ball((s*3,-19,9),(4,4,4),silk)
        # Winged liner. Outer corners lifted, golden lashes below.
        def lids(x):
            t=(x-15)/43
            return -26+9*t + 44*t*(1-t), -26+9*t - 34*t*(1-t)
        xx=[15+i*43/18 for i in range(19)]
        shape([(s*x,*lids(x)) for x in xx],silk,1.3)
        shape([(s*x,lids(x)[0],lids(x)[0]-(lids(x)[0]-lids(x)[1])*.29) for x in xx],'d3aa7e',1.5)
        cx=39-s*4
        def iris(rx,ry,y,c,d):
            rows=[]
            for i in range(27):
                t=-1+i/13
                x=cx+rx*t;h=ry*sqrt(max(.00001,1-t*t));a,b=lids(x)
                if min(y+h,a)>max(y-h,b):rows.append((s*x,min(y+h,a),max(y-h,b)))
            shape(rows,c,d)
        iris(12.5,13,-17,lash,1.86)
        iris(11.15,11.8,-17, 'b65805',2.1)
        iris(10.75,6.2,-22,'ffac0c',2.36)
        iris(4.25,8.4,-15,lash,2.76)
        dot(s*cx-4,-15.9,1.7,2.22,'fff5c6',3.17)
        dot(s*cx-.6,-15.8,.69,.91,'ffc774',3.14)
        line([(s*x,lids(x)[0]) for x in xx],[.66+3.65*((x-15)/43)**.72 for x in xx],lash,3.1)
        line([(s*x,lids(x)[1]) for x in xx],[.54+1.56*((x-15)/43)**1.7 for x in xx],lash,2.8)
        line([(s*x,lids(x)[0]+5+2*(x-15)/43) for x in xx[:15]],[.16+.5*sin(i*pi/15) for i in range(15)],'653420')
        for a,b,c,e,w in [(46,-11,58,3,2.9),(52,-14,72,-6,4),(56,-16,68,-17,2.4),(55,-20,66,-25,1.5)]:
            line([(s*a,b),(s*(a*.5+c*.5),b*.7+e*.3),(s*c,e)],[w,w*.76,.07],lash,3.25)
        for x in (31,40,48,54):
            b=lids(x)[1]
            line([(s*x,b+.1),(s*(x+2+(x-30)*.17),b-6.5)],[1.37,.15],'ffbb2e',3.2)
        shape([(s*x,a,b) for x,a,b in [(13,-1,-1.4),(18,6,1),(33,14,6),(45,17,10),(53,16,13),(61,13,12.7)]],hair,1.42)
        for i,(x,y,a) in enumerate([(3,-37,.6),(9,-35,1.03),(16,-39,.77),(22,-38,.59),(27,-41,.81),(34,-39,.69),(42,-40,1),(47,-37,.55),(54,-39,.72),(39,-44,.48)]):
            dot(x*s,y+(0 if s<0 else sin(i*2.7)*1.5),a,a*1.14,'76391f')
    # Bridge, tip, underplane and smile.
    first=len(g.v)
    g.loft([(-53,2,2,77),(-50,6,6,78),(-48,7.5,8,79),(-46,7.5,9,80),
            (-42,5.4,8,80),(-37,3.1,5,79),(-29,2,2,79)],tan,20,smooth=True)
    g.gradient(first,lambda p:mix('934726',complexion(p),.5+.48*math.tanh((p.y+49)/2.4)),skin=True)
    for s in (-1,1):dot(5.8*s,-49,1.9,1.1,'632813',5)
    g.ball((-1,-43.6,89),(2,1.05,.4),'efae78',9,5)
    shape([(x,y,b) for x,y,b in [(-24,-61,-61.1),(-18,-64,-66),(-7,-64,-72),(8,-63,-72),(17,-64,-68),(22,-62,-62.2)]],lip,1.2)
    shape([(x,y,b) for x,y,b in [(-24,-61,-61.1),(-18,-65,-67),(-10,-66,-76),(0,-66,-81),(7,-66,-80),(16,-65,-72),(22,-62,-62.1)]],'40201b',1.83)
    shape([(x,y,b) for x,y,b in [(-18,-65,-65.1),(-11,-67,-71),(-4,-67,-73),(5,-66.7,-73),(12,-66.3,-71),(17,-65,-65.2)]],'fff2d0',2.5)
    line([(-26,-59),(-25,-61),(-18,-65),(-10,-66),(0,-66.5),(10,-66),(18,-65),(23,-62),(24,-60)],[.45,.92,.63,.61,.65,.63,.66,.98,.5],lash,2.9)
    line([(-11,-76),(-6,-80),(0,-82),(7,-80),(11,-78)],[.24,1.8,2,1.67,.2],'7b3925',1.7)
    line([(-4,-79),(0,-80),(4,-79)],[.3,.84,.37],'dd9565',3.58)
def ringlet(g,path,radii):
    # Round the corners of the curl without losing the zigzag silhouette.
    p=list(map(V,path));points=[p[0]];width=[radii[0]]
    for j in range(1,len(p)-1):
        a=p[j].lerp(p[j-1],.32);b=p[j].lerp(p[j+1],.32)
        ra=radii[j]*.68+radii[j-1]*.32
        rb=radii[j]*.68+radii[j+1]*.32
        for t in (0,.33,.67,1):
            points.append(a*(1-t)**2+p[j]*(2*t*(1-t))+b*t*t)
            width.append(ra*(1-t)**2+radii[j]*2*t*(1-t)+rb*t*t)
    g.tube([*points,p[-1]],[*width,radii[-1]],shair,16,True)
def curls(g):
    # One scalp surface runs continuously from tie to tie. The ridges
    # are modelled in the section, with shared normals across each parting.
    rows=[]
    for j in range(-18,19):
        t=abs(j)/18
        row=[]
        for i in range(16*10):
            a=i*tau/160-1.1
            b=t*1.1
            yy=cos(a);zz=sin(a)
            ridge=sin(pi*i/10)**2
            x=sin(b)*105*(-1 if j<0 else 1)
            y=(yy*91+11)*cos(b)+sin(b)*37
            z=(zz*96-10)*cos(b)-t*25
            if z>0 and y<26:y+=(26-y)*max(0,(z/89)**.86)
            row.append((x,y+yy*ridge*2.6,z+zz*ridge*2.6))
        rows.append(row)
    # Return the sides underneath the ties so the scalp has no open ends.
    for end,side in [(0,-1),(-1,1)]:
        rim=[V(p) for p in rows[end]]
        for ratio,x in ((.78,98),(.32,100),(.06,101)):
            band=[V((x*side,39+(p.y-39)*ratio,-30+(p.z+30)*ratio)) for p in rim]
            if end==0:rows.insert(0,band)
            else:rows.append(band)
    ids=g.grid(rows,shair,caps=True,smooth=True)
    for j,ring in enumerate(ids):
        for i,k in enumerate(ring):
            shine=.92+.075*sin(pi*i/10)**2+.045*sin(pi*(i+1.8)/10)**2
            g.paint[k]=shade(shair,shine+.04*math.cos((j-21)*.42))
    # Squared fringe with deliberately uneven taper.
    for x,t,b,w in [(-73,3,25,14),(-60,13,23,20),(-42,18,16,22),(-21,18,14,20),(4,15,6,20),(26,16,0,17),(45,11,-4,16),(61,15,-7,15),(73,6,-7,12)]:
        rows=[]
        for y,q in [(t,0),(t+8,.15),(39,.63),(56,1)]:
            row=[]
            for j in range(6):
                u=j/5
                xx=(x+b*q)*(1-q*.26)+(u-.5)*w*(1-.2*q)
                row.append(fp(xx,y+u*1.2,4+6*q+sin(pi*u)*2))
            rows.append(row)
        g.grid([row+[v-Z*9 for v in row[::-1]] for row in rows],shair,smooth=True,corners=(0,5,6,11))
    for s in [-1,1]:
        ringlet(g,[(s*63,49,23),(s*70,39,34),(s*74,30,42),(s*73,5,48),(s*69,-10,53),(s*76,-35,39),(s*71,-48,43),(s*60,-58,49),(s*56,-54,53)],
           [6,9,10,10,8,7.5,6.6,4.7,1.1])
def visor(g):
    # Curved shield with moulded nose arch.
    def point(u,top=False,off=0):
        a=1.1*u
        y=76-14*u*u if top else 39+18*math.exp(-((u/.17)**2))
        return V(((95+off)*sin(a),y,(101+off)*cos(a)-8))
    rows=[]
    for i in range(33):
        u=i/16-1
        rows.append([point(u),point(u,True),point(u,True,-6),point(u,False,-6)])
    shield=g.grid(rows,lambda i,j:'ed7109' if j==0 else cream,smooth=True,corners=range(4))
    for i,(a,b,*_) in enumerate(shield):
        u=i/16-1
        brightness=.84+.075*math.cos(6*u)+.16*math.exp(-((u+.62)/.15)**2)+.12*math.exp(-((u-.24)/.1)**2)
        g.paint[a]=shade('f77209',brightness)
        g.paint[b]=shade('ff8614',brightness+.03)
    g.tube([a[0] for a in rows]+[a[1] for a in rows[::-1]],2.55,cream,8,True,True)
    g.tube([point(i/16,-0,1.8) for i in range(-16,17)],1.42,'ffa51d',7)
    for s in [-1,1]:
        path=[]
        for i in range(17):
            a=1.1+(pi-1.1)*i/16
            p=V((s*96*sin(a),50-i*2.4,100*cos(a)-6))
            path.append(p)
        g.tube(path,(4,8),lambda i,j:cream if i<4 else trim,12,True,False,Y)
        g.tube([point(s,False),point(s,True)],4.5,cream)
        u=.57*s
        g.face([g.vertex(point(u-.106,True,1.65)),g.vertex(point(u+.11,True,1.65)),g.vertex(point(u,True,1.65)-Y*12)],gold)
@lru_cache(None)
def puff_surface():
    # A common radial surface keeps the cloud silhouette and produces
    # valleys between curls without a pile of interpenetrating spheres.
    import numpy as np
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=6,radius=1)
    bm.verts.index_update()
    directions=np.asarray([tuple(v.co.normalized()) for v in bm.verts])
    faces=[tuple(v.index for v in face.verts) for face in bm.faces]
    bm.free()
    x,y,z=directions.T
    layout=random.Random(317)
    radius=np.full(len(x),112.)
    # Blend neighbouring volumes only in a narrow band at their borders.
    for level,n,rad,depth,size in [(0,8,99,0,53),(1,6,83,66,57),(-1,6,83,-66,57),
                                    (2,3,37,100,59),(-2,3,37,-100,59)]:
        for angle in steps(n):
            a=angle+level*.42+layout.uniform(-.08,.08)
            center=np.array([cos(a)*rad,sin(a)*rad,depth])
            distance=np.linalg.norm(center)
            r=size*layout.uniform(.89,1.1)
            separation=1-directions@(center/distance)
            dome=distance+r-1.27*separation*distance*(1+distance/r)
            blend=np.maximum(0.,1-np.abs(radius-dome)/9.)
            radius=np.maximum(radius,dome)+2.25*blend**2
    # Low frequency variation follows the clumps through the turn.
    radius+=2.5*np.cos(7*x+3*y)*np.sin(8*y-4*z)+1.2*np.sin(11*z-5*x)
    radius+=1.3*np.sin(16*x-7*y)*np.cos(13*z+6*x)
    return [V(pt) for pt in directions*radius[:,None]],faces
def puff(g,s):
    vs,fs=puff_surface()
    first=len(g.v)
    ids=[g.vertex((v.x*s,v.y,v.z)) for v in vs]
    for tri in fs:g.face([ids[i] for i in tri],hair,True)
    def sheen(p):
        k=.35+.22*p.y/153+.08*sin(.037*p.x+.023*p.z)
        k+=.30*math.tanh((p.length-142)/13)
        k+=.065*sin(.103*p.y+.077*p.z)*cos(.087*p.x-.033*p.y)
        return mix(hair,light,max(0,k))
    g.gradient(first,sheen)
    # Hair clips sit directly on the fluted leading curl.
    from mathutils.bvhtree import BVHTree
    surface=BVHTree.FromPolygons(g.v,g.f)
    anchor=V((-36*s,-21,240))
    apex=surface.ray_cast(anchor,-Z)[0]
    # The star must clear every curl beneath the four points, including
    # when the shoulder-facing point crosses a neighbouring ridge.
    samples=[surface.ray_cast(anchor+V((21*sin(t),29*cos(t),0)),-Z)[0] for t in steps(20)]
    height=max(v.z for v in [apex,*samples])+1
    pad=height-apex.z
    g.sub(V((apex.x,apex.y,height)),R(0,0,7)).burst(O,22,32,orange,8)
    g.ball(apex+Z*(pad*.5),(9,10,pad*.5+2),amber,16,10)
    # Long zigzag emerging below each puff.
    path=[(14,-74,83),(-8,-105,95),(14,-123,108),(-10,-142,112),(14,-165,106),(-11,-182,99),(8,-198,98),(0,-204,101)]
    ringlet(g,[(s*x,y,z) for x,y,z in path],[18,17,14,12,10,7,4,1.7])
def head():
    g=Mesh();face(g);curls(g);visor(g)
    for s in [-1,1]:
        band=g.sub((s*88,65,4),R(0,0,-s*39))
        band.loft([(-10,27,29),(-7,31,34),(8,31,34),(12,28,29)],orange,24,smooth=True,creases=(1,2))

    return g
