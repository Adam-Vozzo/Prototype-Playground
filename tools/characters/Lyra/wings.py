"""Articulated paired blade wings. Stations on the leading edge, spline and web.

Both sides share one mesh per component. Every station is a closed forged
cross-section, with the edges held in common between the dark blade and bevel.
Reflective streaks use face-corner colour on the actual curved metal.
"""
import bpy
from math import cos, sin, tau, sqrt
from atelier import mesh, tube, ellipsoid, loft, V, rgb

INK='100e12'
GUN='272329'
ROSE='d79a9b'
NICKEL='b99693'
ICE='fffcff'
SLATE='54474a'

# Cubics run from the descending point up to the free upper tine. The
# branching edge and inner scallop meet the shoulder clevis at the top.
PATTERN = (
    [(466,1334), (367,1282),(258,1182),(185,1071),
     (103,945),(42,827),(46,675),
     (48,587),(62,531),(84,483),
     (120,393),(196,302),(299,242),
     (397,186),(493,155),(590,166)],
    [(466,1334), (374,1270),(267,1160),(221,1063),
     (156,937),(134,795),(178,631),
     (201,553),(232,489),(283,435),
     (307,401),(292,336),(363,309),
     (352,251),(459,158),(590,166)],
    [(466,1334), (378,1264),(278,1164),(230,1062),
     (163,910),(149,765),(232,587),
     (268,507),(333,436),(385,410),
     (430,379),(491,388),(527,432),
     (505,378),(533,298),(578,251)],
    [(283,435),(341,376),(426,332),(470,313),
     (514,296),(546,274),(578,251)],
)


def sample(points,t):
    j=min(len(points)//3-1,int(t))
    a,b,c,d=points[3*j:3*j+4]
    t-=j
    v=1-t
    return V(a)*v**3 + V(b)*(3*t*v**2) + V(c)*(3*v*t**2) + V(d)*t**3


def value(keys,t):
    for (a,u),(b,v) in zip(keys,keys[1:]):
        if t<=b:
            return u+(v-u)*min(1,max(0,(t-a)/(b-a)))
    return keys[-1][1]


# Sheet-space optical center, lens distance to the sagittal plane, and
# the depth at which 200 pixels equal a Blender unit. Both sides use one lens.
LENS = (946,330,3500,99)

def forge(x,y,offset=0):
    # The reference gives us the outline on the outside wing. Place its
    # stations along the camera rays, with the spar flaring out from the
    # root and sweeping back towards the tip. Roll the upper horn outward.
    cx,cy,distance,plane=LENS
    lateral=55+(580-x)*.85+max(0,y-260)*.281
    lateral+=max(0,290-y)*max(0,(x-300)/280)**1.35*.63
    fraction=(lateral-plane)/(distance-plane)
    return x+(cx-x)*fraction,y+(cy-y)*fraction,lateral+offset


def pigment(name,verts,faces,colors):
    obj=mesh(name,verts,faces,[INK]*len(verts))
    data=obj.data
    data.color_attributes.remove(data.color_attributes['COLOR_0'])
    attr=data.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='CORNER')
    attr.data.foreach_set('color',[c for poly,col in zip(data.polygons,colors)
                                   for _ in poly.loop_indices for c in rgb(col)])
    data.color_attributes.active_color_index=0
    return obj


def blade(web):
    o,d,e,r=PATTERN
    def edges(t):
        if web:
            return sample(d,t) if t<=3 else sample(r,t-3),sample(e,t)
        return sample(o,t),sample(d,t)

    def cross(t):
        # Each track is a terminal u and the color of the metal up to it.
        if web:
            w=value([(0,.965),(1,.96),(2,.95),(3,.96),(3.74,.35),(4,.89),(4.36,.93),(5,.96)],t)
            # Split seam follows a mitred line from the leading hinge into
            # the inner scallop, independent of the orientation of a station.
            hard='b59a95'
            cut=value([(0,.042),(2,.10),(2.6,.64),(3.04,.942),(3.81,.044),(5,.042)],t)
            line=hard
            trim=.004
            if 3.06<t<3.8:
                a,b=edges(t)
                axis=V((40,-66))
                cut=(V((393,403))-a).cross(axis)/(b-a).cross(axis)
                cut=max(.036,min(.942,cut))
                trim=.035 if .06<cut<.28 else .012
                line='382526' if cut<.3 or cut>.8 else '885955'
            w=max(cut+trim+.005,w)
            return [(.018,INK),(.028,SLATE),(.032,'907271'),(cut,hard),
                    (cut+trim,line),(w,hard),(.985,'cd9693'),(1,INK)]
        glint=value([(0,.6),(1,.55),(1.63,.34),(2,.33),(2.62,.23),(3,.16),
                     (3.36,.17),(3.89,.05),(4.16,.025),(4.5,.13),(5,.32)],t)
        shine=value([(0,.004),(3.13,.004),(3.6,.21),(3.92,.15),(4.31,.004),
                     (4.54,.004),(4.57,.35),(4.78,.005),(5,.005)],t)
        shade=value([(0,.004),(1.68,.004),(1.77,.08),(2.4,.076),(3.15,.036),(3.52,.004),(5,.004)],t)
        stripe=value([(0,.008),(.95,.009),(1.48,.148),(1.83,.155),(1.88,.005),(2.73,.005),
                      (3.12,.04),(3.53,.005),(5,.005)],t)
        lip=value([(0,.03),(2,.04),(3,.035),(3.99,.09),(4.5,.34),(5,.52)],t)
        accent='9d8180' if t<3.3 else 'fff4f2'
        a=glint+shine
        b=a+.021+shade
        c=b+.027+stripe
        rim=value([(0,.004),(3.26,.004),(3.62,.084),(3.8,.052),(4.07,.004),(5,.004)],t)
        return [(rim,'4b393e' if rim>.009 else INK),(glint,'242326' if t<1.15 else '100f12'),
                (a,ICE if shine>.007 else INK),(a+.021,INK),
                (b,NICKEL if shade>.007 else INK),(b+.027,INK),
                (c,accent if stripe>.01 else INK),
                (max(c+.005,1-lip),INK),
                (.997,ROSE if t>=4 else '16151a'),(1,INK)]
    # Add support loops to keep the rounded ground bevel stable even where
    # a reflection tapers to a point. Every end closes on a shared tip.
    count=24
    verts=[]
    faces=[]
    colors=[]
    prev=None
    stops=[j/count for j in range(5*count+1)]
    if web:stops=sorted(stops+[2.006])
    for t in stops:
        a,b=edges(t)
        tip=t==0 or t==5
        layers=cross(t)
        cuts=[0]
        tones=[]
        for lane,(u,tone) in enumerate(layers):
            start=cuts[-1]
            assert u>start, (web,t,u,start)
            # Fixed number of midpoints where variable stripes can be wide.
            if web:n=4 if lane in (3,5,6) else 1
            else:n=3 if len(cuts)==2 else 1
            cuts.extend(start+(u-start)*i/n for i in range(1,n+1))
            tones.extend([tone]*n)
        inner=cuts
        if web:
            # Shape the pink inlay independently of the seams on the
            # outside. Both halves still share the two ground edges.
            border=value([(0,.984),(1.5,.94),(2.2,.57),(3,.26),(3.52,.32),
                          (4,.84),(4.2,.984),(5,.984)],t)
            inner=cuts[:3]+[.032+(border-.032)*i/5 for i in range(5)]
            inner.extend(border+(.985-border)*i/8 for i in range(9))
            inner.append(1.)
            assert len(inner)==len(cuts)
        ring=[]
        size=(b-a).length
        for k,u in enumerate([0.] if tip else cuts+inner[-2:0:-1]):
            x,y=a.lerp(b,u)
            h=min(size*.23,14 if web else 23)
            yoke=1 if k<len(cuts) else -1
            offset=h*sqrt(max(0,4*u*(1-u)))
            ring.append(len(verts))
            verts.append(forge(x,y,yoke*offset))
        if prev:
            for k,col in enumerate(tones+tones[::-1]):
                if t==2.006:col='664f4c'
                # Inner faces on BOTH wings are black enamel with a pink
                # return edge. The exterior has the wider nickel panel.
                if k>=len(tones):
                    face=2*len(tones)-k-1
                    if web:
                        col=INK
                        if 8<=face<16 and border<.98:col='e49a9e'
                        if 3.15<t<3.94 and face in (3,4):col='946c64'
                    elif col==ICE:col='624e50'
                q=prev[k%len(prev)],prev[(k+1)%len(prev)],ring[(k+1)%len(ring)],ring[k%len(ring)]
                faces.append(tuple(dict.fromkeys(q)))
                colors.append(col)
        prev=ring
    pigment('Rose bevel' if web else 'Obsidian scythe',verts,faces,colors)


def bridge():
    # Link the upper scimitar to the shoulder strut with a thin, concave
    # section. The arched upper margin gives the fork its open silhouette.
    _,d,_,r=PATTERN
    end=.78
    span=[sample(d,4),V((372,332)),
          V((398,331)),sample(r,end)]
    verts=[]
    faces=[]
    cols=[]
    count=16
    for i in range(count+1):
        t=i/count
        a,b=sample(d,3+t),sample(r,t*end)
        for j in range(2*count if i else 1):
            u=1-abs(1-j/count)
            x,y=a.lerp(b,u)+(sample(span,u)-span[0].lerp(span[3],u))*t**2
            h=sin(u*3.14159265)*t*(10 if j<count else -10)
            verts.append(forge(x,y,h))
        if not i:continue
        for j in range(count*2):
            k=1+(i-1)*2*count
            p=k+j
            q=k+(j+1)%(2*count)
            faces.append((0,p,q) if i==1 else (p-2*count,p,q,q-2*count))
            stain=INK
            if abs(t-.53)<.055 and j in [1,2,3,5,7,8,9]:
                stain='826563' if j>4 else SLATE
            if .54<t<.76 and j==6:stain='3b3132'
            if j==1 and t>.25:stain='574344'
            if .33<t<.86 and 2*count-j in (8,12,13):stain='907569'
            cols.append(stain)
    for j in range(count):
        k=1+(count-1)*2*count
        indices=[k+j,k+j+1,k+2*count-j-1,k+(2*count-j)%(2*count)]
        faces.append(tuple(dict.fromkeys(indices)))
        cols.append(GUN)
    pigment('Shoulder web',verts,faces,cols)
    # Twin fins where the lower motor housing joins the long spar.
    for n,keys in enumerate([[(286,336),(311,320),(339,301),(353,290),(356,306),(333,310)],
                             [(319,327),(333,312),(353,290)]]):
        pts=[forge(x,y,14) for x,y in keys]
        tube('Fork latch',pts,[.2,1.5,2,3,2,.2] if n==0 else [.35,2,1],'8d7070')


def hinge():
    # A nickel and ceramic knuckle with inset annular races. Sawn upper arch
    # fits into a rotating fork and rises into the spine of each wing.
    def pipe(name,pts,r,col,sides=12):
        tube(name,pts,r,col,sides=sides)
    def ring(name,p,r,w,c):
        x,y,z=p
        tube(name,[(x+r*cos(i*tau/40),y+r*sin(i*tau/40),z) for i in range(40)],
             w,c,sides=8,cyclic=True)
    pipe('Tension rail',[(629,268,17),(601,254,35),(581,254,50),(572,263,58)],
         [20,22,15,7],GUN)
    pipe('Ventral stay',[(631,339,28),(615,335,47),(594,307,54),(584,273,56)],
         [19,23,11,13],SLATE)
    pipe('Nickel strut',[(610,334,65),(589,313,65),(584,283,65),(580,267,65)],
         [5,3.4,2,1.7],NICKEL)
    for x,y,r,d in [(588,263,20,62),(613,337,28,57)]:
        ellipsoid('Pivot drum',(x,y,(d-9)),(r,r,19),INK)
        ring('Bearing shell',(x,y,d),r-.5,3.5,SLATE)
        ring('Porcelain keeper',(x,y,d+4),r-3,3,'cac0b9')
        ring('Rubber gasket',(x,y,d+7),r-8,2,INK)
        ellipsoid('Lock plate',(x,y,(d+7)),(r-9,r-9,7),'a28583',24,16)
        pipe('Dial highlight',[(x-r*.51,y-r*.17,d+12),(x-r*.28,y-r*.45,d+13),
                               (x+r*.15,y-r*.53,d+12)],[.3,2.6,.4],ICE)
        ellipsoid('Hex retainer',(x,y,(d+14)),(4,4,2.7),GUN,6,6)
    pipe('Socket return',[(606,363,52),(623,374,40),(638,380,26),(652,377,18)],
         [6,7,11,14],GUN)
    pipe('Chrome groove',[(604,365,56),(622,374,47),(632,377,39)],
         [1,2.5,1],NICKEL)
    brace=[(583,258),(571,265),(553,288),(529,327),(512,345)]
    fittings=[forge(x,y) for x,y in brace]
    pipe('Clevis blade',fittings,[11,11,8,4,.7],GUN)
    pipe('Nickel inlay',[(x,y,d+r) for (x,y,d),r in zip(fittings,[9,11,8,4,0])],
         [1,2.5,1.8,1,.1],NICKEL)
    pipe('Slotted keeper',[(614,230,23),(599,236,43),(583,242,53),(575,250,62)],
         [4,5,4,1.5],NICKEL)
    pipe('Spring latch',[(580,281,67),(574,290,61),(577,295,64),(589,285,73),(595,282,67)],
         [2,3,3,2.5,2],INK)
    pipe('Spring catch',[(581,280,69),(576,290,65),(579,292,66),(588,285,75),(594,282,69)],
         [1,1.6,1,.6,.7],NICKEL)


def housing():
    # Inferred service panel on the back. Recessed fins repeat the beveled
    # headphone hardware and the legs' ruby chevron in the same scale.
    ellipsoid('Spine case',(612,312,0),(22,58,37),GUN)
    for s in (-1,1):
        tube('Housing perimeter',[(604,232,20*s),(584,252,22*s),(581,264,24*s),
             (595,287,25*s),(594,327,25*s),(609,354,20*s),(618,364,14*s)],
             [1,3,3,4,4,3,1],SLATE,sub=1)
        tube('Rear blade guide',[(602,235,18*s),(583,253,19*s),(580,264,21*s),
             (593,287,22*s),(592,327,22*s),(608,354,17*s),(617,364,11*s)],
             [.5,1.1,1.1,1.5,1.5,1,.4],NICKEL,sub=1)
    for x,y,r in [(581,260,16),(590,314,22)]:
        ellipsoid('Locking plate',(x,y,0),(5,r,r),INK,24,12)
        tube('Rotary bearing',[(x-2,y+r*cos(i*tau/36),r*sin(i*tau/36)) for i in range(36)],
             2.2,NICKEL,sides=8,cyclic=True)
        ellipsoid('Catch',(x-5,y,0),(3,r*.61,r*.61),SLATE,24,12)
        tube('Lock rim',[(x-7.7,y+r*.75*cos(i*tau/36),r*.75*sin(i*tau/36)) for i in range(36)],
             2.7,INK,sides=8,cyclic=True)
        tube('Catch lever',[(x-8,y-r*.62,0),(x-8.5,y,r*.39),(x-8,y+r*.62,0),
             (x-8.5,y,-r*.39)],1.5,'cb203c',sides=8,cyclic=True)
        ellipsoid('Retainer bolt',(x-8,y,0),(1.8,r*.27,r*.27),INK,6,6)


def build():
    loft('Spinal yoke',[(609,216,0,3,10),(611,231,0,13,24),
         (609,248,0,18,39),(603,264,0,22,47),(609,301,0,15,44),
         (621,333,0,28,42),(625,361,0,23,36),(650,389,0,11,11)],GUN,sub=1)
    housing()
    # Linked duplicates keep the edit cage, thickness and paint identical.
    # The world X axis is perpendicular to the character's midline.
    collection=bpy.context.collection
    before=set(collection.objects)
    blade(False)
    blade(True)
    bridge()
    hinge()
    for part in sorted(set(collection.objects)-before,key=lambda obj:obj.name):
        label=part.name
        part.name='Left · '+label
        twin=part.copy()
        twin.name='Right · '+label
        twin.scale.x=-1
        collection.objects.link(twin)
