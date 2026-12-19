from studio import *
upper=332;lower=333
def thigh():
    g=Mesh()
    g.loft([(-341,35,35),(-313,41,39,1),(-280,47,47,3),(-230,62,62,4),
        (-175,70,72,1),(-141,71,72),(-126,70,71),(-106,60,60)],tan,36,smooth=True)
    return g
def calf():
    g=Mesh()
    g.loft([(-344,35,37),(-297,34,38),(-249,37,39),(-184,43,45,-3),(-152,48,51,-7),
        (-120,52,56,-10),(-82,51,53,-9),(-45,43,42,-3),(2,38,39),(26,38,39)],tan,18,smooth=True)
    # Thick ribbing narrows and opens over each gathered fold.
    rows=[(-336,37,38),(-319,47,46),(-300,58,56),(-292,61,60),(-278,57,57),
          (-267,46,48),(-256,58,58),(-250,62,62),(-237,63,63),(-229,58,58),
          (-220,47,50),(-213,54,55),(-204,58,59),(-194,57,57),
          (-187,50,53),(-171,53,57),(-168,52,56),(-168,45,47)]
    rings=[]
    for y,w,z in rows:
        ring=[]
        for i in range(60):
            t=(i//3+[0,.13,.54][i%3])*tau/20
            k=1.8 if i%3==0 else 0
            ring.append(((w-k)*sin(t),y+min(1,max(0,(-y-161)/26))*sin(t+y*.055)*8,(z-k)*cos(t)-4))
        rings.append(ring)
    def rib(i,j):
        return shade(cream,(.85 if j%3==0 else 1)*(.87 if i in [0,5,10] else 1))
    g.grid(rings,rib,smooth=True,creases=(4,5,9,10,14,16))
    return g
def knee():
    g=Mesh()
    g.loft([(-67,46,50,-7),(-65,51,58,-7),(-50,53,60,-5),(-47,51,57,-5),(-26,54,58,-3),(-16,51,57),
         (-12,56,60),(6,55,60),(11,51,58),(24,55,60),(39,55,58),(42,56,62),(62,56,62),(66,51,58)],
        lambda i,j:shade(brown,.89 if i in [2,4,5,7,10] else 1),32,smooth=True,creases=(1,2,3,6,7,10,11,12))
    pad=g.sub((0,0,46),R(90))
    pad.loft([(-26,44,52),(-19,51,56),(0,53,57),(12,48,54),(24,27,32),(26,17,20)],'453635',28,.67,True,creases=(1,2))
    for sx in (-1,1):
        for sy in (-1,1):g.sub((sx*36,sy*33,61),R(-sy*18,sx*19,0)).disk(O,6.75,4,cream)
    return g
def wheel(g):
    # Hollow tyre and stepped concentric amber and champagne hub.
    g.loft([(-18,20,20),(-18,31,31),(-15,35,35),(-10,35,35),(-9,34.5,34.5),
        (7,34.5,34.5),(8,35,35),(14,35,35),(17,33,33),(18,30,30),(18,23,23),
        (16,20,20),(11,19,19),(11,16,16),(6,14,14),(6,9,9),(-14,9,9)],
        lambda i,j:['cf5605','ff8604','ff9f0e','b74305','ed6b00','c14a01','ff8001','ffb323','ff8d00','ffac11','f96900',
          'de5905','ff9b04','b94c07','d87004','865035','993a0f'][i],32,smooth=True,closed=True,creases=(1,3,4,5,6,9,10,12,13,14,15,16))
    g.loft([(-16,10,10),(10,10,10),(13,8,8),(15,8,8),(17,6.2,6.2)],lambda i,j:['865239','ebbb71','96623f','e7b579'][i],10)
    for a in steps(6):
        g.sub(O,R(0,math.degrees(a))).box((0,9,16),(3.5,4,12),'ef7405',1,8)
def skate():
    g=Mesh()
    for z in (-8,126):
        g.box((0,-198,z),(39,30,31),trim,5)
        g.sub((0,-220,z),R(0,0,90)).loft([(-56,11,11),(-35,11,11),(-33,16,16),(33,16,16),(35,11,11),(56,11,11)],'806457',10)
        for s in (-1,1):wheel(g.sub((s*53,-220,z),R(0,0,-s*90)))
    g.box((0,-184,42),(59,24,197),coal,7)
    stop=g.sub((0,-188,147),R(-21))
    stop.loft([(-52,10,10),(-55,15,15),(-55,25,25),(-50,30,30),(-7,27,27),(-4,21,21),(6,22,22)],lambda i,j:ink if i==0 else trim,14)
    # Continuous raised heel and curved rubber sole.
    sole=[(-181,50,110,54),(-179,54,114,54),(-175,55,115,54),(-159,55,115,54),(-156,53,113,54)]
    def points(y,w,h,z,k=.57):
        result=[]
        for a in steps(32):
            x=sp(sin(a),k);f=sp(cos(a),k)
            result.append(V((w*x,y+13*min(1,max(0,-f*1.7)),z+h*f)))
        return result
    g.grid([points(*p) for p in sole],lambda i,j:shade(cream,.88 if i<1 else 1),smooth=True,creases=(2,3))
    g.box((0,-164,-24),(99,26,74),shoe,7)
    g.box((0,-175,-18),(93,10,69),trim,4)
    boot=[(-158,53,113,54),(-135,54,114,53),(-115,53,112,52),
        (-105,51,105,44),(-97,48,90,32),(-85,47,78,23),(-68,46,65,14),
        (-48,46,57,7),(-22,48,55,1),(7,51,55,0),(17,49,54,0)]
    coverage=[points(*p) for p in boot]
    def color(i,j):
        x=min(j,31-j)
        if i<=1 and x>=12 or i==0 and x>=6 or x>=14:return brown
        if 5<=x<=6 and i<2:return amber
        if x<=6 and x>=4 and i in (2,3) or x<=4 and i>=4:return trim
        if i>=6 and x<=1:return coal
        if i==9:return cream
        return shoe
    g.grid(coverage,color,smooth=True,creases=(1,9))
    # Deep padded tongue and stitched toe box.
    g.loft([(-86,33,16,79),(-57,30,12,62),(-31,29,15,47),(16,29,12,46),(24,24,10,44)],brown,24,.6,True)
    g.tube([row[0]+Z*.8 for row in coverage[:5]],.65,'b88661',6)
    for s in [-1,1]:
        g.sub((s*51,-97,8),R(0,s*90)).burst(O,25,32,amber,4.2)
        g.tube([row[5*s]+X*s*.6 for row in coverage[:4]],1.5,orange,6)
        g.tube([row[6*s]+X*s*.65 for row in coverage[4:]],.95,'b98656',6)
    # Ankle strap with contrasting piping and buckle.
    g.loft([(-54,47,57,6),(-50,53,65,5),(-16,55,66,4),(-13,54,64,4),(-13,45,53,2)],amber,32,.77,True,creases=(1,2,3))
    for y in (-48,-18):
        g.tube([(55*sp(sin(a),.77),y,4+66*sp(cos(a),.77)) for a in steps(36)],1.35,orange,6,True,True)
    for s in [-1,1]:
        clip=g.sub((s*55,-33,15),R(0,s*90))
        clip.box(O,(48,42,8),trim,3)
        clip.box((0,0,6),(41,38,9),orange,2)
        clip.box((0,0,11),(34,30,2),amber,.7)
    # Flat cotton laces folded over the curved tongue.
    binding=[(-99,142,25),(-89,122,27),(-77,103,26),(-63,84,23),(-48,71,21)]
    for i,(y,z,w) in enumerate(binding):
        for s in [-1,1]:
            eye=g.sub((s*w,y,z),R(-43,0,0))
            eye.ring(O,(4,4),1.25,cream,10,6)
            if i+1==len(binding):continue
            yy,zz,ww=binding[i+1]
            g.tube([(s*w,y,z),(-s*3,(y+yy)/2+4,(z+zz)/2+9+s*2),(-s*ww,yy,zz)],(4.25,2.1),cream,8,True,False,unit(Y+Z))
    knot=g.sub((0,-49,76))
    knot.ball(O,(10,11,11),cream,10,6,False)
    for s in [-1,1]:
        knot.tube([(s*x,y,z) for x,y,z in [(4,2,4),(27,-2,9),(49,-10,14),(59,-25,17),(55,-33,19),(46,-34,17),(25,-19,10),(1,1,0)]],
            (5.6,3.3),cream,7,False,False,Z)
        knot.tube([(s*x,y,z) for x,y,z in [(3,3,4),(17,-12,16),(35,-34,31),(44,-51,46)]],(5.2,2.7),cream,7,False,False,Z)
        knot.tube([(s*44,-51,46),(s*47,-60,50)],2.66,shoe)
    return g
