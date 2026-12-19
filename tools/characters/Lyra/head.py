"""Lyra's portrait, modelled in her own upright frame, in design pixels.

x runs from nape to nose, h increases downwards, d spans the ears. At rest
the head pitches forward 33 degrees about the centre of the earcups. The
same transform controls the face, fitted crown, enamel and chrome headset.
"""
from math import sin, cos, pi, tau, radians, exp, sqrt
from atelier import mesh, tube, connect
from bisect import bisect_right

PITCH = radians(33)
A, B = cos(PITCH), sin(PITCH)
INK = '190e16'
# The upper shell follows the temples. Slide each complete earcup inwards
# to keep its padding against the head without changing the driver shape.
CROWN_FIT = .93
CUP_INSET = (1-CROWN_FIT)*85


def pt(f, h, d):
    return (683 + A*f - B*h, 126 + B*f + A*h, d)


def mix(c, d, t):
    t = max(0., min(1., t))
    return bytes(round(a+(b-a)*t) for a,b in zip(bytes.fromhex(c),bytes.fromhex(d))).hex()


def sample(rows, u):
    i = min(len(rows)-1, max(1, bisect_right([r[0] for r in rows], u)))
    a,b = rows[i-1:i+1]
    t = min(1., max(0., (u-a[0])/(b[0]-a[0])))
    return tuple(x+(y-x)*t for x,y in zip(a[1:],b[1:]))


# Height, occiput, front plane, temple radius and central relief.
# A continuous bridge, tip, philtrum and chin share these section loops.
FACE = [
    (-76,  5, 42, 14,0),(-71,-18, 61, 37,0),(-60,-36, 75, 51,0),
    (-49,-47,83,59,0),(-38,-54,88,63,0),(-29,-57,91,64.4,0),
    (-19,-60,95,65,0),(-14,-60,96,64.9,0),(-9,-60,95.5,64.6,0),
    (-5,-60,94,64.3,0), (0,-60,92,63.7,.1), (4,-59,90.8,63,.4),
    (8,-58,90.5,62.1,1.1),(12,-57,89.9,61,1.8),
    (16,-56,89.4,59.7,2.4),(20,-54,89.2,58.25,3.8),
    (24,-51,89.1,56.6,5.9),(27,-48,89.1,55.25,8.4),
    (30,-45,89.1,53.8,11),(33,-42,89,52.2,14.6),
    (35,-40,89,51.05,16.2),(36,-39,89,50.45,16.5),
    (37,-37,89,49.85,14.6),(39,-33,89,48.6,10.9),
    (41,-27,88.9,47.3,9.2),(44,-19,88.6,45.3,8.6),
    (46,-12,88.3,43.9,9.1),(48,-5,88,42.45,8.1),
    (50,1,87.6,40.9,7.3),(52,8,87,39.3,7),(54,14,86.7,37.55,6.9),
    (56,19,86.2,35.65,5),(60,28,85.5,31.55,1.7),
    (64,36,84,27,.2),(68,46,81.8,22,0),(72,55,80,16.5,0),
    (75,63,78,11.6,0),(77,69,76,6.8,0),(77.7,72,74.4,3.4,0)
]


def sculpt(h, a):
    back, front, width, relief = sample(FACE,h)
    x = (back+front)*.5 + (front-back)*.5*cos(a)
    d = width*sin(a)
    near = max(0.,cos(a))
    if near:
        spread = 8.5+max(0., min(6.,h-35))
        x += relief*exp(-(d/spread)**2)*near
        x += 2.2*exp(-((abs(d)-33)/20)**2-((h-18)/13)**2)
        x -= 11*exp(-((abs(d)-31)/27.5)**2-((h+2)/18)**2)
    return x, d


def skull():
    n = 96
    vs, colors = [], []
    for h,*_ in FACE:
        for i in range(n):
            a = tau*i/n
            x,d = sculpt(h,a)
            vs.append(pt(x,h,d))
            shadow = max((38-x)/46,(-h-13)/18,(h-75)/6,0.)
            c = mix('eb9b85','b96662',shadow)
            c = mix(c,'f67977',.46*exp(-((x-77)/18)**2-((h-20)/12)**2))
            c = mix(c,'ffc2aa',.63*max(0.,min(1.,(x-94)/7)) if 23<h<38 else 0.)
            colors.append(c)
    mesh('Portrait • jaw and bridge', vs, connect(len(FACE), n), colors)


def swatch(name, rows, tone, offset, side=0, q=6):
    # Brush-shaped cosmetics are parameterized on the actual facial surface.
    # Latitude bounds at each facial longitude follow the cheek as it turns.
    vs, fs = [], []
    for j, (u, upper, lower) in enumerate(rows):
        for k in range(q+1):
            h = upper+(lower-upper)*k/q
            a = radians(u)*(side if side else 1)
            f,d = sculpt(h,a)
            vs.append(pt(f+offset*cos(a),h,d+offset*sin(a)))
            if j and k:
                l = len(vs)-1
                fs.append((l-q-2,l-q-1,l,l-1))
    mesh(name,vs,fs,tone,solid=.19)


def makeup():
    for side in (-1,1):
        # Fit the entire lid to one socket, then mirror. Preserve the
        # inner corner's clearance below the fringe as the tip sweeps up.
        def paint(name,rows,tone,offset):
            lids = []
            for u,top,bottom in rows:
                rise = min(1., (u-24)/17)
                lids.append((u-12-rise,top-1.6*rise,bottom-1.6*rise))
            swatch(name,lids,tone,offset,side)
        paint('Dusk • graduated eye shadow',
              [(24,-2,-1.7),(27,-4,-1),(30,-6,1),(35,-8,2),(40,-9,3),
               (47,-10,3),(54,-11,3),(61,-12,1),(65,-12,-5),(69,-12,-10)],'a5444a',.52)
        paint('Dusk • garnet liner',
              [(33,-1,-.7),(38,-5,2),(46,-7,4),(53,-8,4.5),(59,-9,3),
               (64,-10,1),(69,-11,-10.8)],'86142c',.88)
        paint('Eyes • porcelain crescent',
              [(26,1.1,1.5),(29,-2,4),(32,-1,6),(35,-1,7.6),
               (39,-2,8),(45,-3,7),(48,-3,4),(52,-4,-3.6)],'ffe5d8',.99)
        paint('Eyes • lowered ruby',
              [(32,-2,-1),(34,-3,3),(37,-4,6.5),(40,-4.5,8.5),
               (42,-5,9),(44,-5,9),(46,-5,8),(50,-6,4),(51,-6,-3)],'240e1b',1.36)
        paint('Eyes • iris facet',
              [(36,2,2.3),(38,3.1,5),(41,2.5,6),(44,2.6,5.3),(46,1.7,2)],'5d142e',1.74)
        paint('Eyes • glint',[(34,1.6,1.7),(35.6,.8,3.6),(37,1.6,1.9)],'c79c97',1.94)
        paint('Eyes • winged lash',
              [(24,1.9,2.08),(27,-.3,1.9),(29,-3.5,1),(31,-5.8,1),(33,-6,1.8),
               (37,-5,2.2),(44,-5.5,2.7),(50,-6.6,2.3),(57,-8,1),
               (63,-10,-1),(68,-12,-5),(74,-13,-12.75)],'170d19',2.25)
        paint('Eyes • crease',
              [(24,-9,-8.86),(28,-10.5,-10.2),(33,-12,-11.2),(38,-13,-12.1),
               (44,-13.2,-12.5),(52,-14,-13.85)],'a3605c',.88)
        paint('Eyes • crow tip',
              [(53,-4,-3),(60,-5,-1),(65,-7,-3),(71,-8,-7.8)],'241122',2.61)
        swatch('Brow • taper',
              [(8,-17,-16.75),(11,-20,-17.5),(15,-21.5,-18.5),(20,-23,-20),
               (27,-25,-22.5),(33,-26,-23.8),(39,-25,-23.9),(44,-24,-23.78)],'8f514b',.75,side)
        swatch('Nose • alar mark',[(4,37,37.1),(5.5,36.3,37.6),(7,36.2,36.4)],'af5041',.93,side)
    # Keep the bow full as the jaw narrows.
    def lip(name,rows,tone,offset):
        swatch(name,[(u*1.06,top,bottom) for u,top,bottom in rows],tone,offset)
    lip('Mouth • rose bow',
        [(-23,49,49.3),(-18,48,50),(-12,46,50.3),(-5,45.1,50.6),
         (0,46,51),(5,45.1,50.6),(12,46,50.3),(18,48,50),(23,49,49.3)],'ac182a',1.07)
    lip('Mouth • lower lip',
        [(-15,50,50.3),(-9,49.8,53),(-4,49.9,55.4),(0,50,56.1),
         (4,49.9,55.4),(9,49.8,53),(15,50,50.3)],'da4947',1.05)
    lip('Mouth • line',
        [(-23,48.9,49.1),(-13,48.8,50.4),(-5,48.7,50.1),(0,49,50.6),
         (5,48.7,50.1),(13,48.8,50.4),(23,48.9,49.1)],'6f0b18',1.55)
    lip('Mouth • satin', [(-7,52.1,52.2),(-4,51.5,53),(1,52,52.3)],'ffbf9c',1.54)



# The crown is one swept shell. Uneven angular intervals place the cut
# edges of the bangs, nape and temple with shared roots and a deep lining.
CROWN = [
    (-89.4,   6,  20,  6),
    (-88,    -1,  30, 15),(-86,   -8,  42, 26),(-82,-17, 54, 36),
    (-77,   -29,  70, 45),(-72,  -36,  80, 53),(-66,-44, 88, 60),
    (-60,   -53,  96, 65),(-53,  -62, 101, 70),(-47,-70,105, 73),
    (-40,   -76, 109, 76),(-34,  -83, 111, 77),(-24,-92,112, 79),
    (-15,   -98, 109, 80),(-5,  -104, 102, 81),(4,-108,94, 82),
    (14,   -113,  94, 83),(22,  -117,  92, 84),(35,-120,88, 85),
    (39,   -121,  84, 84)
]
# Angle, cut height and local flare. The centre falls just over one eye.
CUT = [
    (-180,32,0),(-170,29,0),(-159,24,1),(-151,34,-1),(-146,20,-3),
    (-138,23,0),(-128,21,0),(-117,24,1),(-108,28,0),(-94,16,0),
    (-80,-4,0),(-72,-17,-1),(-66,-29,-1),(-62,-21,0),(-57,-36,0),
    (-52,-29,0),(-47,-39,-2),(-38,-25,0),(-34,-34,-2),(-29,-22,0),
    (-18,-13,0),(-15,-26,-.5),(-11,-15,0),(-5,-6,.8),(-3,-11,0),
    (3,1,0),(7,-6,1),(11,-21,1),(14,-34,0),(17,-19,.2),(21,-25,0),
    (29,-35,0),(32,-44,-1),(37,-29,0),(43,-39,0),(49,-50,-1),
    (54,-41,0),(59,-30,.1),(62,-20,.2),(65,-35,0),(69,-25,0),
    (76,-12,0),(85,12,0),(99,23,0),(110,25,1),(121,20,-1),
    (128,21,-1),(130,13,-2),(133,22,0),(140,24,0),(148,28,.2),
    (152,24,-1),(154,30,-1),(160,32,0),(170,35,0),(180,32,0)
]


def dome(h, deg, flare=0., lining=False):
    back, front, width = sample(CROWN,h)
    a = radians(deg+sin(radians(deg))*5*sin(pi*(h+89.4)/112))
    r = (.935+.043*max(0.,1-abs(abs(deg)-62)/17)*max(0.,min(1,(h+47)/20))) if lining else 1.
    return ((front+back)/2+cos(a)*((front-back)/2+flare)*r,
            h+(max(0, -h-64)*.08 if lining else 0),CROWN_FIT*(width+flare)*r*sin(a))


def hair():
    arc = []
    for a,b in zip(CUT,CUT[1:]):
        n = max(1,round((b[0]-a[0])/4))
        for i in range(n):
            arc.append(a[0]+i*(b[0]-a[0])/n)
    rings, tint, ends = [], [], []
    for deg in arc:
        h,flare = sample(CUT,deg)
        ends.append((h,flare))
    stages = [0,.01,.024,.046,.07,.10,.14,.18,.23,.28,.34,.40,.46,.52,
              .58,.64,.70,.76,.82,.865,.90,.93,.95,.97,.985,1]
    for t in stages:
        for deg,(end,flare) in zip(arc,ends):
            h = -89.4 + (end+89.4)*t
            rings.append(pt(*dome(h,deg,flare*t*t)))
            col = mix('fffafa','f5ebef',max(0,h+60)/90)
            shade = min(1,max(0.,(h+81)/5))*max(0.,min(1.,(87-abs(deg))/12))
            col = mix(col,'c2aaa9',shade)
            if deg > 0:
                # A wedge of broad reflected pearl on the side of the bob.
                c = min(max(0.,(deg-65)/14),1.)*min(max(0.,(-h-48)/12),1.)
                col = mix(col,'fffbfa',c)
            delta = min(abs(deg-d) for d in [-146,-47,-34,-15,0,14,32,49,65,130,152])
            seam = min(1.,max(0.,(t-.65)*4))*min(1.,max(0.,1.-delta/4))
            col = mix(col,'846466',seam*.65)
            if t>=.985: col=mix(col,'8c6c6e',(t-.985)*22)
            tint.append(col)
    k = len(arc)
    # Open cut with a rolled rim, then a soft matte inner surface.
    for t in reversed(stages):
        for deg,(end,flare) in zip(arc,ends):
            h = -89.4 + (end+89.4)*t
            rings.append(pt(*dome(h,deg,flare*t*t,True)))
            tint.append('956c6d' if t > .93 else '634955')
    mesh('Bob • continuous crown and cut fringe',rings,connect(len(stages)*2,k),tint)
    # Sable cut lines and the secondary sweep are attached to the crown.
    for deg,root,bend in [(130,-47,2),(152,-9,2),(-146,-28,-2),(-47,-61,-6),
                           (49,-63,5),(14,-57,4),(32,-55,1),(65,-73,-5)]:
        edge, flare = sample(CUT,deg)
        if edge-root<5:continue
        path=[]
        for i in range(15):
            u=i/14
            h=root+u*(edge-root)
            t=(h+89.4)/(edge+89.4)
            ang=deg+bend*(1-u)**2
            path.append(pt(*dome(h,ang,flare*t*t-.1)))
        tube('Bob • taper',path,[.08+.8*(i/14)**1.3 for i in range(15)],'6b4e55',sides=6)

    # Two graded C-shaped hems. Both are open around the neck. The lower
    # tips sweep forward under the ears with a sliver of reflected light.
    for lower in (True,False):
        vs,colors,faces=[],[],[]
        n=81
        levels=[0,.15,.35,.5,.65,.8,.9,.96,1]
        for i,t in enumerate(levels):
            for j in range(n):
                u=j*2/(n-1)-1
                a=u*pi/2
                cut=max(0,1-abs(abs(u)-.925)*20)
                if lower:
                    back=-65-35*t+14*t*t
                    ear=5-32*t*t
                    width=56+10*sin(t*pi)-9*t
                    h=-20+(72+16*(1-cos(a))-cut*5.5)*t
                    col=mix('3c2832','bfa6a0',min(1,t*1.15))
                    col=mix(col,'150e17',max(0.,min(1.,(38-h)/7)))
                    col=mix(col,'fffbfa',min(1,1.36*t**5)*max(0,1-abs(abs(u)-.83)*15))
                else:
                    back=-72-34*t
                    ear=-11-4*t
                    width=52+8*t
                    h=-25+(65-16*abs(sin(a))**3)*t
                    col=mix('170f18','ae928d',t*t*.6)
                    col=mix(col,'170e17',min(1.,max(0.,(t-.72)*4)))
                vs.append(pt(ear+(back-ear)*cos(a),h,CROWN_FIT*width*sin(a)))
                colors.append(col)
                if i and j:
                    l=len(vs)-1
                    faces.append((l-n-1,l-n,l,l-1))
        mesh('Bob • nape' if lower else 'Bob • tucked layer',vs,faces,colors,solid=2.6)


def band():
    # Shaped metal arc following the crown. The enamel insert narrows near
    # each sprung end above the earcup.
    sections = [
        (  0,-89.6,  1.5, 27,'fffdfc'),( 10,-89.1,1,27,'fff9fa'),
        ( 20,-87.2,-.5,27,'fff9fa'),(30,-84.8,-2,27,'fff9fa'),
        (40,-81.0,-6,28,'fff7f5'),(49,-77.8,-10,29,'fffaf7'),
        (53,-76.0,-11,29,'eee0de'),(54,-75.3,-11.5,29,'241820'),
        (61,-69,-12.5,30,'180d14'),(62,-67.7,-13,30,'c5b7b0'),
        (66,-63,-14,30,'9b8e8a'),(66.5,-62.4,-14,30,'150c12'),
        (70,-57,-15,30,'110c14'),(70.6,-56,-15,31,'b29896'),
        (74,-50,-16,32,'f9e5df'),(78,-46,-16,32,'a88581'),
        (82,-44,-16,32,'bda5a5'),(84,-43,-16,32,'180e15'),(85,-36,-16,29,'7b6867'),
        (85,-28,-16,28,'33232b')]
    sections=[(d*CROWN_FIT,h,x,w,c) for d,h,x,w,c in sections]
    rows=[(-d,h,x,w,c) for d,h,x,w,c in reversed(sections[1:])]+sections
    vs,colors=[],[]
    for j,(d,h,x,w,c) in enumerate(rows):
        d0,h0=rows[max(0,j-1)][:2]
        d1,h1=rows[min(j+1,len(rows)-1)][:2]
        scale=sqrt((d1-d0)**2+(h1-h0)**2)
        dh,dd=-(d1-d0)/scale,(h1-h0)/scale
        for r,b,shade in [(-.50,-3,INK),(-.50,0,INK),(-.46,.9,INK),(-.42,1,c),
                           (.39,1,c),(.425,.7,INK),(.50,.25,INK),(.50,-3,INK)]:
            slope=1.0-min(1,abs(d)/55)
            arch=(5.4*(.5-r)-2.2)*slope
            vs.append(pt(x+w*r,h+b*dh+arch,d+b*dd))
            colors.append(shade)
    mesh('Headset • sprung segmented headband',vs,connect(len(rows),8),colors)
    for side in (-1,1):
        # Lathed enamel. Widths are measured to the near side of each
        # radius. Independent collars have bevels and separate materials.
        def lathe(name,profile,cx,cy,n=64):
            points, tint = [], []
            for r,z,col in profile:
                for i in range(n):
                    a=tau*i/n
                    points.append(pt(cx+r*cos(a),cy+r*sin(a),side*(z-CUP_INSET)))
                    hue=col
                    if col in ('bda4a0','9d8180','d8bcb4'):
                        hue=mix(col,'fff4eb',max(0.,cos(a+2.3))**14*.74)
                        hue=mix(hue,'634546',max(0.,cos(a-.18))**7*.65)
                        if z < 90:
                            hue=mix(hue,'df8783',max(0.,cos(a-.5))**3*.81)
                    if col in ('dc0c31','dc1430','c91431'):
                        hue=mix(col,'ff424b',max(0.,cos(a+1.9))**8*.46)
                        hue=mix(hue,'8f092a',max(0.,cos(a-.6))**4*.45)
                    tint.append(hue)
            mesh(name,points,connect(len(profile),n),tint)
        lathe('Headset • cushion',[(33,58,'2e2029'),(39,64,'150c14'),
                   (41.5,71,'261c25'),(41,78,'180f18'),(38,81,'150a12')],1,4)
        lathe('Headset • chrome yoke',
              [(36,74,INK),(41,76,INK),(44,79,INK),(44,82,INK),
               (43,84,INK),(42,86,'bda4a0'),(41,88,'9d8180'),
               (39,89,'9d8180'),(37,89.6,INK),(34,90,INK)],1.2,4)
        lathe('Headset • garnet drivers',[
            (34,85,INK),(37,89,INK),(38.4,91,INK),(38.4,93,INK),
            (37.3,94.4,INK),(36,95,INK),(34.8,96,'b10c27'),
            (33,97.5,'c91431'),(30,98,'dc0c31'),(27,97.8,'dc1430'),
            (24.2,96.8,'bf0d2c'),(22.8,96,'950c1c'),(21.7,95,INK),
            (19,94.5,INK),(18,95,'661129'),(17,96.5,'ad162d'),
            (15.7,97.7,'c91431'),(14.5,98,'691626'),(13,97.6,INK),
            (11.4,97,INK),(10.2,98.7,'795254'),(9,99.9,'bda4a0'),
            (7,100.6,'bda4a0'),(3,101,'bda4a0')],-1.8,-2.8)
        lathe('Headset • hinge',[(5,78,INK),(8.8,80,INK),(10.2,85,INK),
              (10.2,91,INK),(9,92,'37262b'),(8,93,'937775'),
              (6,94,'bda4a0'),(4,94.5,'bda4a0')],14,40,36)
        path=[pt(f,h,(d-CUP_INSET)*side) for f,h,d in [(17,42,88),(20,47,86),(25,47,82),(29,37,80),(30,29,79)]]
        tube('Headset • clip',path,3.3,'53424a',sides=10,sub=1)
        path=[pt(-1.8+16*cos(a),-2.8+16*sin(a),(97.55-CUP_INSET)*side) for a in (3.96,4.13,4.30,4.52)]
        tube('Headset • glint',path,[.12,1.12,1,.1],'ff9793',sides=7)


def build():
    skull()
    makeup()
    hair()
    band()
