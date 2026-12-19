"""Static's swept undercut. Coordinates are relative to the unrotated head."""
from math import sin, cos, tau, pi, exp
from mathutils import Vector as V


def sculpt(geo, face, interp, mix, shade):
    points, faces, paint, sharp = [], [], [], set()
    facets={}

    def vertex(p, c):
        points.append(V(p))
        paint.append(c)
        return len(points)-1

    def crease(i, j):
        sharp.add((min(i,j), max(i,j)))

    def join(rows, ridges=()):
        for a,b in zip(rows, rows[1:]):
            for i in range(len(a)):
                faces.append((a[i-1], a[i], b[i], b[i-1]))
            for i in ridges:
                crease(a[i],b[i])

    def ramp(x):
        x=min(1,max(0,x))
        return x*x*(3-2*x)

    # Follow the socket and jaw rings under the short hair. The neckline
    # falls farther behind the ear, with just a few small steps at the temple.
    fade=[]
    for j in range(13):
        u=j/12
        row=[]
        for i in range(96):
            angle=tau*i/96
            a=min(i,96-i)
            end=interp([(0,-46),(8,-43),(10,-40),(11,-32),(12,-35),
                        (13,-21),(15,-26),(16,-3),(17,9),(18,-4),(22,-11),
                        (26,-9),(29,18),(33,32),(36,50),(38,44),(42,59),
                        (44,53),(48,67)],a)[0]
            y=-67+(end+67)*u
            w,h,d=interp(face,y)
            x=(w+4)*sin(angle)
            z=d+(h+5)*cos(angle)
            if cos(angle)>0:
                z=d+(h+6)*max(0,1-abs(sin(angle))**2.35)**(1/2.35)
            row.append(vertex((x,y,z),mix('1e1821','42343b',.25+.5*u+.07*sin(4*angle))))
        fade.append(row)
    join(fade)
    faces.append(tuple(fade[0]))
    # Turn the edge under the skin so it stays closed around the nape.
    join([fade[-1],[vertex(points[k]*.88,'251e26') for k in fade[-1]]])

    # Unbroken foundation, with an offset high point. It supports the full
    # sweep above the left ear and cuts back over the shaved right temple.
    start_base=len(faces)
    base=[]
    for y,w,h,x,z in [(-81,9,9,12,3),(-79,28,26,9,1),(-74,50,51,4,-3),
                      (-66,68,68,-2,-7),(-50,77,76,-4,-9),(-32,79,78,-5,-11),
                      (-13,77,73,-4,-11),(8,67,60,-3,-14),(26,46,41,-3,-17)]:
        row=[]
        for j in range(64):
            t=tau*j/64
            inset=ramp((y+54)/42)*ramp((cos(t-.72)+.35)/.6)
            pos=(x+(w-inset*12)*sin(t), y, z+(h-inset*19)*cos(t))
            row.append(vertex(pos,mix('241e26','827e69',ramp((-y-32)/54))))
        base.append(row)
    join(base)
    faces.extend([tuple(base[0]),tuple(base[-1])])
    end_base=len(faces)
    lock_ranges=[]

    # Each lock has its own spine, half-width, depth and facing directions.
    # Preserve two broad satin planes on either side of a moving ridge.
    def lock(knots, normals, tint=0, value=1, part=-.22, glint=.4):
        path=[V(p[:3]) for p in knots]
        ends=[V(v).normalized() for v in normals]
        last=len(path)-1
        def evaluate(t):
            j=min(last-1,int(t))
            u=t-j
            a,b,c,d=path[max(j-1,0)],path[j],path[j+1],path[min(j+2,last)]
            # Hermite handles leave a gentle change of plane at the bend.
            p=b.lerp(c,u*u*(3-2*u))+(c-a)*(.4*u*(1-u)**2)-(d-b)*(.4*u*u*(1-u))
            return p
        rows=[]
        for k in range(last*7):
            t=k/7
            s=t/last
            j=int(t)
            u=t-j
            p=evaluate(t)
            tangent=(evaluate(min(last,t+.08))-evaluate(max(0,t-.08))).normalized()
            f=s*(len(ends)-1)
            outward=ends[int(f)].lerp(ends[int(f)+1],f-int(f))
            across=outward.cross(tangent).normalized()
            normal=tangent.cross(across)
            # The tip tapers continuously into one vertex.
            w,h=[knots[j][i]*(1-u)+knots[j+1][i]*u for i in (3,4)]
            h*=.80
            top=part+.06*sin(s*pi)
            row=[]
            profile=((-1,0,.95),(-.86,.18,.94),(-.62,.49,.98),
                     (top-.045,.96,1.07),(top,1,1.28),(top+.04,.97,1.03),
                     (.55,.43,.97),(.89,.12,.93),(1,0,.94),
                     (.69,-.58,.85),(.02,-.92,.73),(-.7,-.59,.89))
            for m,(x,y,light) in enumerate(profile):
                q=p+across*(w*x)+normal*(h*y)
                color=mix('beb294','82bdab',tint+.32*ramp((-q.x-25)/86))
                shine=exp(-((s-glint-.1*x-.025*sin(17*x))/.045)**2)
                color=mix(color,'fff4db',.14+.35*shine if m<9 else 0)
                # Broken, tapered brush marks across the upper plane.
                gleam=exp(-((s-glint-.07*x)/.083)**2)
                brush=(.32,.11,.09,.32,.2,.03,.23,.09,.29,0,0,0)[m]
                color=mix(color,'fff6d9',brush*gleam)
                depth=.69+.33*ramp(s/.48)-.21*ramp((s-.61)/.39)
                row.append(vertex(q,shade(color,value*depth*light)))
            rows.append(row)
        first=len(faces)
        join(rows,(0,4,8))
        faces.append(tuple(rows[0]))
        point=vertex(path[-1],shade(mix('958f7a','8bc2ab',tint),value*.86))
        for i,b in enumerate(rows[-1]):
            faces.append((rows[-1][i-1],b,point))
            if i in (0,4,8):crease(b,point)

        # Separate the two planes and the turned-under face without
        # splitting the geometry. Keep the same ink across the whole bend.
        for i in range(first,len(faces)):
            sector=(i-first)%12
            side=.73 if 1<=sector<=4 else .99 if 5<=sector<=8 else .38
            facets[tuple(sorted(faces[i]))]=side
        lock_ranges.append((first,len(faces)))

    up=(0,-1,0)
    back=(0,0,-1)
    left=(-1,0,0)
    right=(1,0,0)
    front=(0,0,1)
    # Low nape layer. Longer, bent sections alternate with narrow insets.
    lock([(-24,-50,-26,14,8),(-56,-42,-57,24,14),(-75,3,-58,19,11),
          (-84,52,-35,0,0)], [up,(-1,0,-1),left],.28,.76)
    lock([(-22,-55,-34,14,10),(-35,-45,-79,26,15),(-48,5,-86,22,12),
          (-48,63,-73,0,0)], [up,(-.5,-.4,-1),back],.08,.87,.19)
    lock([(-3,-50,-40,16,10),(-8,-33,-92,27,16),(4,19,-99,22,10),
          (12,56,-91,0,0)], [up,back,back],.06,.85)
    lock([(29,-56,-28,9,8),(33,-47,-77,23,14),(34,-6,-91,20,13),
          (47,38,-86,0,0)], [up,(.4,-.4,-1),back],.08,.8,.14)
    lock([(41,-49,-21,14,8),(60,-35,-62,22,12),(62,5,-72,21,12),
          (59,80,-55,0,0)], [up,(.7,-.1,-1),(.6,0,-1)],.21,.82)
    lock([(49,-46,-13,12,9),(75,-29,-44,23,13),(83,3,-52,17,11),
          (81,58,-49,0,0)], [up,(1,0,-.55),right],.23,.85,.16)
    # Longer upper sweeps roll diagonally down the occiput. No common ring
    # of tips or highlights. The shorter pieces break at different heights.
    lock([(8,-61,2,9,8),(-14,-82,-24,18,11),(-52,-68,-56,26,14),
          (-79,-45,-66,21,13),(-109,-20,-61,0,0)], [up,(-.3,-1,-.6),(-.5,0,-1)],.34,1,.2,.54)
    lock([(16,-65,20,9,7),(4,-86,-12,26,13),(-11,-63,-74,27,14),
          (-19,-43,-103,24,12),(-37,19,-116,0,0)],[up,(0,-1,-.8),back],.15,.97,-.28,.65)
    lock([(18,-67,2,10,9),(31,-80,-24,22,12),(25,-61,-72,26,14),
          (30,-36,-102,19,9),(18,8,-115,0,0)],[up,(.26,-1,-.8),back],.09,1,.15,.46)
    lock([(30,-58,6,9,7),(54,-69,-18,24,13),(69,-45,-56,22,12),
          (76,-11,-91,0,0)],[up,(.85,-1,-.4),(.62,0,-1)],.25,.94,-.12,.35)
    # Shaved side and the small tips over the eyebrow.
    lock([(29,-56,5,9,7),(58,-57,-9,21,14),(83,-31,-28,21,13),
          (100,27,-40,0,0)], [up,(1,-.7,0),right],.16,.89,-.1,.58)
    lock([(32,-63,-6,8,5),(48,-82,-9,8,7),(76,-85,-9,0,0)],[front,(.35,0,1)],.37,1.09)
    lock([(14,-64,24,9,8),(51,-72,23,20,14),(79,-54,20,18,10),
          (108,-34,-13,0,0)],[up,(.5,-1,.5),(.5,-1,.45)],.14,1,.16,.59)
    lock([(22,-65,15,8,7),(52,-65,38,17,11),(77,-45,28,14,10),
          (94,-23,15,0,0)],[up,(.65,-.6,1),front],.1,.93,.1)
    lock([(25,-63,15,8,7),(48,-67,49,13,10),(57,-53,52,12,8),
          (73,-31,47,0,0)],[up,(.4,-1,1),front],.02,.96,-.09,.6)
    lock([(16,-66,10,6,6),(32,-79,43,14,11),(45,-60,64,13,8),
          (51,-35,57,0,0)], [up,(.35,-.8,1),front],0,.97,.13)
    # Tucked sweep above the far ear.
    lock([(-18,-61,-9,12,8),(-59,-63,-26,28,15),(-84,-35,-33,32,15),
          (-92,1,-36,20,10),(-101,31,-38,0,0)],[up,(-1,-.3,-.4),left],.16,.85,.18)
    lock([(-8,-67,14,10,8),(-49,-78,5,20,13),(-86,-46,9,30,15),
          (-93,-11,5,21,11),(-100,22,17,0,0)],[up,(-1,-1,0),left],.25,.95,-.2,.64)
    # Left side, under the main crest. Leave the undercut visible on
    # the other side even when the head returns to its neutral pose.
    lock([(-33,-59,3,14,9),(-72,-48,3,23,15),(-87,4,4,21,12),
          (-86,65,14,0,0)], [up,left,left],.16,.79,.17)
    lock([(-18,-64,14,8,8),(-59,-55,41,24,16),(-76,-10,54,22,14),
          (-68,72,53,0,0)],[up,(-1,-.4,.4),(-1,0,.5)],.09,.84)
    lock([(-19,-57,27,13,9),(-42,-39,69,26,16),(-48,8,85,19,11),
          (-44,66,84,0,0)],[up,(-.7,-.4,1),front],.06,.87,.1)
    lock([(-5,-56,18,13,8),(-43,-68,37,20,13),(-76,-45,64,27,16),
          (-100,-16,71,19,11),(-132,14,82,0,0)], [up,(-.65,-1,.75),(-.65,-.2,1)],.31,1,-.14,.54)
    # Fringe. A wide curtain to the left, two narrow knife edges over
    # the face and a small deep lock separating the fringe from the crest.
    lock([(15,-63,24,11,9),(-18,-73,69,24,15),(-48,-37,92,21,15),
          (-64,9,98,16,11),(-85,57,95,0,0)], [up,(-.65,-.45,1),(-.35,0,1)],.02,1,-.19,.48)
    lock([(12,-62,21,12,8),(-9,-69,58,21,14),(-27,-44,83,17,10),
          (-37,7,88,0,0)],[up,(-.1,-.5,1),front],.07,.88,.16)
    lock([(25,-58,24,9,6),(10,-73,60,17,12),(-5,-43,89,19,13),
          (-3,-3,103,15,12),(1,40,115,0,0)],[up,(-.2,-.5,1),front],0,1.05,.16,.505)
    lock([(24,-59,21,8,9),(27,-75,58,14,12),(18,-51,90,13,12),
          (16,-17,102,9,9),(15,23,103,0,0)],[up,(.16,-.48,1),front],.04,.95,-.32,.45)
    # Two high sculpted planes sweep across the part and over the fringe.
    lock([(10,-66,6,10,7),(-25,-84,-11,17,12),(-66,-91,-4,18,10),
          (-112,-86,0,0,0)],[up,(0,-1,-.32),up],.32,.89)
    lock([(48,-54,21,12,8),(21,-84,38,18,14),(-35,-91,50,27,14),
          (-78,-79,62,17,11),(-130,-69,65,0,0)], [(.65,-1,.3),(0,-1,.52),(0,-1,.8)],.48,1.06,-.22,.58)
    lock([(41,-68,-2,8,7),(26,-84,14,15,11),(8,-95,13,21,11),
          (-22,-103,1,13,9),(-55,-116,-14,0,0)],[(.85,-.25,.9),(.32,-.58,1),(.1,-.8,1)],.12,1,.09,.4)
    # The compressed crease at the part lies between the two highest
    # locks. A forward sweep turns under the main crest and into the fringe.
    lock([(32,-63,25,8,6),(14,-76,52,11,8),(-10,-80,79,14,10),
          (-46,-59,101,13,10),(-99,-11,114,0,0)],[(0,-1,.5),(.2,-1,1),front],.03,1.06,.11,.66)
    # Roots overlap the continuous foundation. A single lock should
    # never double back through its own surface.
    from mathutils.bvhtree import BVHTree
    core=BVHTree.FromPolygons(points,faces[start_base:end_base])
    for number,(start,end) in enumerate(lock_ranges,1):
        strip=faces[start:end]
        tree=BVHTree.FromPolygons(points,strip)
        assert core.overlap(tree),('Unanchored lock',number)
        assert not any(i<j and set(strip[i]).isdisjoint(strip[j])
                       for i,j in tree.overlap(tree)),('Folded lock',number)
    print('Crown',len(lock_ranges),'anchored locks checked')
    geo(points,faces,paint,True)
    return sharp, facets
