from studio import *
arm=181;fore=224

def sleeve(a,b,c,s):
    g=Mesh()
    u=unit(b-a);v=unit(c-b)
    # Horizontal cuts for checkers, eased through the elbow.
    rings=[]
    cuts=[(-52,14),(-42,35),(-27,46),(-10,52),(9,53),(29,54),(51,55),
          (76,57),(101,62),(122,63),(132,67),(155,72),(181,79),
          (197,88),(216,97),(242,98),(263,95),(285,83),(302,65),(313,53),(316,36)]
    # A constant-radius bend avoids stacking the insides of two cylinders.
    # Ease the checkered cloth around the outside and gather at the inner fold.
    angle=u.angle(v)
    tangent=min(118,220*math.tan(angle*.5))
    radius=tangent/math.tan(angle*.5) if angle>.001 else 1000
    bend=unit(v-u*v.dot(u)) if angle>.001 else O
    prev=None
    for i,(d,w) in enumerate(cuts):
        if abs(d-arm)>=tangent:
            vec=u if d<arm else v
            p=b+(d-arm)*vec
            inside=bend if d<arm else bend*cos(angle)-u*sin(angle)
        else:
            t=angle*(.5+.5*(d-arm)/tangent)
            p=b-u*tangent+radius*(u*sin(t)+bend*(1-cos(t)))
            vec=u*cos(t)+bend*sin(t)
            inside=bend*cos(t)-u*sin(t)
        side=unit(s*X+.5*Y+.62*Z)
        if prev is None:
            x=unit(side-vec*vec.dot(side))
        else:x=unit(prev-vec*vec.dot(prev))
        prev=x;z=s*vec.cross(x)
        ring=[]
        for k in range(60):
            t=tau*k/60
            r=w*(1+.027*sin(6*t+d*.073)+.019*sin(3*t-d*.019))
            offset=(x*cos(t)+z*sin(t))*r
            if radius<130:
                depth=inside.dot(offset)
                allowance=radius*.76+max(0,abs(d-arm)-tangent)*.46
                if depth>0:
                    offset+=inside*(allowance*math.tanh(depth/allowance)-depth)
            ring.append(p+offset+vec*(1.3*sin(3*t+d*.047)))
        rings.append(ring)
    def checker(i,j):
        if j>=57 or j<3:return cream if (i+j//3)%2 else brown
        return amber if i in (9,18,19) else orange
    g.grid(rings,checker,smooth=True,creases=(9,10,18,20))
    for j in (3,-3):g.tube([r[j] for r in rings],.7,amber,5)
    g.tube(rings[4],.86,'d9580a',6,True,True)
    hand=g.sub(c,Yframe(v))
    hand.loft([(-95,25,26),(-47,21,21),(-12,20,20),(2,19,18),(9,16,15),(14,12,11)],tan,32,smooth=True)
    rows=[]
    for y,r in [(-99,36),(-87,46),(-80,47),(-43,37),(-36,36),(-33,33),(-33,24),(-37,22),(-55,21),(-99,24)]:
        rows.append([V((sin(t),0,cos(t)))*(r-(1.45 if j%3==0 else 0))+Y*y for j,t in enumerate(steps(66))])
    hand.grid(rows,lambda i,j:shade('413331',.8 if j%3==0 or i>=5 else 1),smooth=True,closed=True,creases=(0,5,6,9))
    return g
def glove(s,curl,neutral=False):
    g=Mesh()
    g.loft([(-12,22,19),(-6,24,21),(6,26,21),(16,32,20),(35,34,20),(51,34,19),(57,31,15),(61,26,10)],brown,28,.86,True)
    g.loft([(-11,22,21),(-9,25,23),(6,27,22),(8,24,20)],coal,28,.81,True,creases=(1,2))
    g.grid([[(x,y,z-.006*x*x) for x in range(-13,14,2)] for y,z in [(10,21),(16,20.8),(42,20)]],tan,False,False,True)
    # Broad thumb web tapering into the short bare tip.
    if curl:
        thumb=[(17,19,-4),(21,31,-16),(23,39,-25),(21,47,-39),(13,49,-49),(3,51,-56),(-3,52,-57)]
    elif not neutral:
        thumb=[(18,22,-2),(28,32,-6),(37,42,-11),(46,51,-17),(57,62,-25),(66,72,-32),(69,76,-35)]
    else:
        thumb=[(18,22,-3),(28,33,-5),(38,43,-7),(47,54,-8),(57,68,-10),(65,80,-11),(68,85,-11)]
    path=[(s*x,y,z) for x,y,z in thumb]
    g.tube(path[:4],[17,16.5,14,12.5],brown,16)
    g.tube(path[2:],[10.7,11,10.3,9.2,5],tan,16)
    for i,(x,w,L) in enumerate([(23,9.6,109),(7,9.2,111),(-10,8.75,102),(-25,7.9,91)]):
        x*=s
        if curl:
            path=[(x,43,1),(x,56,5),(x,65,5),(x,79,0),(x,86,-10),(x,87,-27),(x,77,-41),(x,64,-45),(x,53,-41)]
            path=[(x,y+x*.39,z) for x,y,z in path]
        elif not neutral:
            end=[(24,173,-8),(9,163,-52),(-11,132,-76),(-31,115,-67)][i]
            path=[(x,43,1),(x,61,1),(x,78,2-i*4)]
            for t in [.25,.47,.66,.81,.93,1]:
                path.append((x+(end[0]-x)*t,78+(end[1]-78)*t,2-i*4+(end[2]-2+i*4)*t**1.35+4*sin(t*tau)))
        else:
            offset=[11,2,-3,-10][i]*s
            drop=[-16,-29,-37,-31][i]
            path=[(x,43,0),(x,59,0),(x+.16*offset,73,0),(x+.27*offset,82,drop*.05),(x+.4*offset,53+.5*L,drop*.12),
                (x+.64*offset,54+.72*L,drop*.62),(x+.73*offset,54+.81*L,drop*.78),(x+.85*offset,54+.89*L,drop*.97),(x+offset,54+L,drop)]
        path=[V(p) for p in path]
        g.tube(path[:3],[w*1.28,w*1.2,w*1.11],brown,16)
        g.tube([path[2]-.8*unit(path[2]-path[1]),path[2]+.7*unit(path[2]-path[1])],w*1.13,coal,16)
        cap=path[-1].lerp(path[-2],.35)
        g.tube(path[1:-1]+[cap,path[-1]],[w,w*1.01,w,w*.98,w*.96,w*.91,w*.84,w*.66,w*.36],tan,16)
    return g
