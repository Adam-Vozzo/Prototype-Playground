from studio import *

def suit():
    g=Mesh()
    # Fitted top and neck. The lower edge tucks into the cycling waistband.
    shape=[(77,76,65,-3),(92,75,66,-2),(104,74,68),(110,72,68),(116,72,68),
        (152,78,75),(190,91,79,4),(224,104,94,12),(249,107,98,16),(270,106,91,12),
        (293,101,82,8),(310,85,66,3),(323,45,44),(328,41,42)]
    g.loft(shape,lambda i,j:cream if min(j,47-j) in (8,9) else brown,48,smooth=True)
    g.tube([(0,y,h+z+.08) for y,w,h,z,*_ in [(r+(0,))[:4] for r in shape[2:]]],.66,coal,5)
    g.loft([(304,39,41),(334,37,38),(358,36,37),(380,37,38),(414,39,42)],tan,18,smooth=True)
    g.loft([(309,46,46),(317,44,45),(321,43,44),(352,44,44),(358,42,43)],lambda i,j:shade(coal,[.94,.84,1,.95][i]),32,smooth=True,creases=(1,2,3))
    g.sub((-8,262,114),R(-6)).burst(O,36,40,cream,3)
    return g

def shorts(legs):
    """A shared rise and saddle divide one waist into two fitted legs.

    Both lower openings follow their actual femur frames, even in the skating
    pose. No separate hip mass or overlapping leg caps at the centre front.
    """
    g=Mesh()
    # Start inside the waistband and roll the top edge over the tucked shirt.
    waist=[(95,68,62,-1),(104,72,66,-1),(104,78,72,-1),(102,79,73,-1),
           (94,81,75,-1),(92,82,75,-1),(89,84,76,-1),(72,98,83,-2),
           (53,119,92,-3),(33,137,100,-4),(16,147,104,-4)]
    rows=[[(w*sin(t),y,z+h*cos(t)) for t in steps(48)] for y,w,h,z in waist]
    def colour(i,j):
        base=cream if min(j,47-j) in (8,9) else brown
        return shade(base,.8 if i in (0,1,4) else 1)
    rings=g.grid(rows,colour,caps=False,smooth=True,creases=(1,2,4,5))
    hip=rings[-1]
    # Shared inner seam. Endpoints are the front and back waist vertices.
    inseam=[g.vertex((0,16-76*sin(t),-4-104*cos(t))) for t in [pi*k/8 for k in range(1,8)]]
    relax=set(hip+inseam+rings[-2])
    for s in [-1,1]:
        head=V((74*s,10,0))
        def leg_ring(y,w,h):
            ring=[]
            mid=sum((basis@V((0,y,0))).x for basis in legs.values())*.5
            for k in range(32):
                t=(k-4)*tau/32
                pt=head+legs[s]@V((s*w*sin(t),y,h*cos(t)))
                # Keep the two inside panels clear at rest.
                x=s*(pt.x-mid)
                if x<6:pt.x=mid+s*(1+5*math.exp((x-6)/5))
                ring.append(pt)
            return ring
        start=[hip[s*k] for k in range(25)]+inseam
        end=leg_ring(-103,78,82)
        last=start
        for t in [.2,.4,.6,.8,1]:
            row=[]
            for j,(i,target) in enumerate(zip(start,end)):
                v=g.v[i].lerp(target,t)
                a=(j-4)*tau/32
                fullness=sin(pi*t)*max(0,sin(pi*j/24))
                v+=V((s*5*sin(a),0,8*cos(a)))*fullness
                row.append(g.vertex(v))
            g.band(last,row,lambda j:cream if j in (8,9) else brown)
            relax.update(row);last=row
        for idx,(y,w,h) in enumerate([(-114,77,81),(-116,78,82),(-119,78,82),
                                      (-135,76,79),(-139,75,77),(-139,69,70),(-135,67,68)]):
            row=[g.vertex(v) for v in leg_ring(y,w,h)]
            g.band(last,row,lambda j:shade(cream if j in (8,9) else brown,.81 if idx in (1,5,6) else 1))
            if idx in (0,1,4,5):
                for i,j in zip(row,row[1:]+row[:1]):g.crease(i,j)
            last=row
    # Relax only the junction. All widths, leg openings and the waist stay fixed.
    neighbours={i:set() for i in relax}
    for f in g.f:
        for i,j in zip(f,f[1:]+f[:1]):
            if i in relax:neighbours[i].add(j)
            if j in relax:neighbours[j].add(i)
    for _ in range(6):
        relaxed={i:g.v[i].lerp(sum((g.v[j] for j in n),O)/len(n),.45) for i,n in neighbours.items()}
        for i,p in relaxed.items():g.v[i]=p
    return g

def jacket():
    g=Mesh()
    # Hem to collar. The zipper traces the open section of the shell.
    sections=[(161,132,108,9,.56),(166,130,108,9,.56),(187,127,103,9,.56),(190,126,104,9,.55),
        (216,128,113,10,.53),(249,132,116,12,.51),(276,133,111,9,.44),(296,123,103,6,.39),
        (313,100,87,3,.36),(319,73,70,1,.38),(329,82,78,0,.43),
        (359,106,91,0,.46),(372,114,94,0,.46),(376,110,92,0,.46)]
    count=40
    def row(sec,inset):
        y,w,h,z,a=sec
        return [V(((w-inset)*sin(t),y+max(0,205-y)*.5*cos(t)-max(0,y-315)*.16*cos(t),(h-inset)*cos(t)+z))
                 for t in [a+(tau-a*2)*j/count for j in range(count+1)]]
    outer=[row(sec,0) for sec in sections]
    lining=[row(sec,8 if i<10 else 16) for i,sec in enumerate(sections)]
    for j in range(count+1):
        lining[-1][j].y+=4
    rings=[a+b[::-1] for a,b in zip(outer,lining)]
    def pigment(i,j):
        if j==count or j==count*2+1:return cream
        if j>count:return shoe if i>8 else '9f460e'
        return [amber,'f97c0e','ca5605',orange,orange,orange,orange,orange,orange,amber,amber,amber,cream][i]
    ids=g.grid(rings,pigment,caps=False,smooth=True,creases=(1,2,3,9,12),corners=(0,count,count+1,-1))
    # Strip caps follow the curved open edges rather than spanning the jacket.
    for k in (0,-1):
        g.band(ids[k][:count+1],ids[k][count+1:][::-1],cream if k else amber,False,False)
    for s in (-1,1):
        zipper=[a[0 if s==1 else count] for a in outer]
        g.tube(zipper,4.25,cream,8,True)
        for a,b in zip(zipper,zipper[1:]):
            n=max(1,round((b-a).length/7))
            for k in range(n):
                p=a.lerp(b,(k+.5)/n)
                g.sub(p+Z*3.4,Yframe(b-a)).box(O,(9,4,4),silk,1,8)
        for y,i in [(337,10),(359,11)]:
            a=outer[i][2 if s==1 else -3]
            g.sub((a.x,y,a.z+11),R(-33,s*30)).disk(O,8.6,4,cream)
    g.tube(outer[0],1.8,amber,6);g.tube(outer[-1],3.5,cream,7)
    return g
def straps():
    g=Mesh()
    front=[(-113,35,165),(-82,50,127),(-32,100,88),(-9,132,90),(17,178,99),
        (42,226,122),(58,252,128),(73,277,113),(82,302,90),(89,318,62),(92,334,22),
        (92,328,-21),(89,319,-59),(76,306,-84),(63,285,-100),(46,258,-108),(22,213,-109),
        (-2,180,-107),(-24,145,-106),(-47,110,-90),(-64,87,-81),
        (-102,49,-81),(-145,25,-55),(-175,10,-1),(-183,3,60),(-176,-6,127)]
    rows=[]
    n=[unit(Y+Z),unit(Y+Z)]+[Z]*6+[unit(Y+Z),unit(Y+Z),Y,Y,unit(Y-Z),unit(Y-Z)]+[-Z]*8+[unit(-X-Z),-X,-X,-X]
    # Interpolate rail and outward normal together around the shoulder.
    points=list(map(V,front))
    path=[]
    for i,(a,b) in enumerate(zip(points,points[1:])):
        head=(b-points[max(0,i-1)])*.5
        tail=(points[min(len(points)-1,i+2)]-a)*.5
        for j in range(4):
            t=j/4
            p=a.lerp(b,t*t*(3-2*t))+t*(1-t)*((1-t)*head-t*tail)
            path.append((p,n[i].lerp(n[i+1],t)))
    path.append((points[-1],n[-1]))
    for i,(p,normal) in enumerate(path):
        d=unit(path[min(len(path)-1,i+1)][0]-path[max(0,i-1)][0])
        v=unit(d.cross(normal));q=v.cross(d)
        rows.append([V(p)+v*x+q*z for x,z in [(-17,-3),(-17,2),(-15,3),(15,3),(17,2),(17,-3)]])
    g.grid(rows,lambda i,j:trim if j in [0,1,3,4] else '443838',smooth=True,corners=range(6))
    for j in [2,3]:g.tube([r[j] for r in rows],.78,'574645',6)
    buckle=g.sub((-2,142,98),R(0,0,-36))
    buckle.tube([(-17,-12,0),(-17,12,0),(17,12,0),(17,-12,0)],3.1,cream,9,True,True,Z)
    buckle.box((0,0,-2),(28,6,6),trim)
    rear=g.sub((5,190,-113),R(0,0,-36))
    rear.tube([(-17,-12,0),(-17,12,0),(17,12,0),(17,-12,0)],3.1,cream,9,True,True,Z)
    rear.box((0,0,2),(28,6,6),trim)
    return g
def pouch():
    g=Mesh()
    g.box(O,(133,142,74),amber,10,24)
    g.box((0,0,28),(127,137,34),'ef7008',8,24)
    g.box((-6,-7,43),(111,110,17),brown,6,24)
    g.box((-6,-7,54),(100,98,12),'ef6605',5,24)
    g.burst((10,-5,61),21,35,cream,3.7)
    g.tube([(-19,65,-4),(-18,79,-4),(-12,82,-4),(12,82,-4),(18,79,-4),(19,65,-4)],4,coal,8)
    path=[(-63,-31,28),(-64,46,28),(-60,59,28),(-55,66,28),(-41,68,28),(43,68,28),(55,65,28),(61,58,28),(64,42,28),(64,-31,28)]
    g.tube(path,5,brown,8)
    for a,b in zip(path,path[1:]):
        n=round((V(a)-V(b)).length/4)
        for i in range(n):
            p=V(a).lerp(V(b),i/n)
            delta=Y if p.y>61 else (X if p.x>0 else -X)
            g.box(p+delta*4+Z*2,(2,2,3),shoe,.5,6)
    for s in [-1,1]:
        g.sub((s*66,13,33),R(0,s*42)).box(O,(11,17,7),cream,2,10)
        g.sub((s*69,0,37),R(0,s*42)).tube([(-4,9,0),(4,9,0),(4,-9,0),(-4,-9,0)],2,cream,7,True,True,Z)
        g.box((s*66,-31,0),(6,63,53),'ec6602')
    g.tube([(69,-7,38),(69,-12,42),(70,-15,44)],1.6,cream,8)
    g.burst((70,-29,44),13,22,cream,4)
    g.sub((42,68,0),R(0,0,-19)).tube([(-15,-7,0),(-15,12,0),(15,12,0),(15,-7,0)],3,cream,8,True)
    return g
