"""Continuous foundation, fitted jacket, gauntlets and bell boots.
All shapes share one set of measured body landmarks in both poses.
"""
from math import pi,tau,sin,cos,exp,radians,sqrt,atan2
from atelier import mesh,connect,V,Matrix
from functools import lru_cache
import atelier as a
import bpy

SKIN='e18e78'
PEARL='baa2a3'
NICKEL='a18989'
WHITE='fff8f8'
INK='201016'
BLACK='0d090f'
RED='da1639'
X=V((1,0,0)); Y=V((0,1,0)); D=V((0,0,1))
def rot(deg,axis=D): return Matrix.Rotation(radians(deg),3,axis)
def clamp(t): return max(0.,min(t,1.))
def interp(rows,t):
    i=min(len(rows)-2,max(0,int(t)))
    f=t-i
    a,b,c,d=rows[max(0,i-1)],rows[i],rows[i+1],rows[min(i+2,len(rows)-1)]
    # Monotone Hermite tangents keep narrow ribs from folding over longer spans.
    def tangent(x,y):
        return 0 if x*y<=0 else 2*x*y/(x+y)
    def hermite(u,v,w,z):
        p=tangent(v-u,w-v) if i else w-v
        q=tangent(w-v,z-w) if i+2<len(rows) else w-v
        return v+(w-v)*(3-2*f)*f*f+f*(1-f)*((1-f)*p-f*q)
    return tuple(hermite(*p) for p in zip(a,b,c,d))
def matloc(p,t,axis):return V(p)+axis*t
def pair(name,pts,faces,c,sub=0,solid=0):
    return mesh(name,[p[0] for p in pts],faces,c,sub=sub,solid=solid,neutral=[p[1] for p in pts])

def volume(name,f,rows,c,sub=1,n=40,cap=True,solid=0):
    pts=[(f(t,tau*j/n,False),f(t,tau*j/n,True)) for t in rows for j in range(n)]
    return pair(name,pts,connect(len(rows),n,caps=cap),c,sub,solid)

def welt(name,fn,rows,r,c,wrap=False,sub=1,seg=7):
    def sweep(z):
        path=[V(fn(i,z)) for i in rows]
        out=[]
        for i,p in enumerate(path):
            axis=(path[(i+1)%len(path) if wrap else min(len(path)-1,i+1)]-path[i-1 if wrap else max(i-1,0)]).normalized()
            if not i:u=axis.cross(Y if abs(axis.y)<.88 else X).normalized()
            else:u=old.rotation_difference(axis)@u
            old=axis
            v=axis.cross(u)
            w=r if isinstance(r,(float,int)) else r[i]
            out.extend(p+w*(u*cos(j*tau/seg)+v*sin(j*tau/seg)) for j in range(seg))
        return out
    return pair(name,list(zip(sweep(0),sweep(1))),connect(len(rows),seg,closed=wrap),c,sub)

def strip(name,fn,keys,c,sub=1,solid=.52,steps=4):
    # Curved inlays use the garment's local surface coordinates.
    pts=[]
    # Sample the rails on the collar or bell itself so curved highlights cannot
    # tunnel through the fabric between distant control points.
    if sub:
        keys=[interp(keys,i/6) for i in range((len(keys)-1)*6+1)]
        steps=max(steps,9)
        sub=0
    for t,u,v in keys:
        if keys[len(keys)//2][2]>keys[len(keys)//2][1]:v=max(u+.0025,v)
        else:v=min(u-.0025,v)
        for j in range(steps+1):
            h=u+(v-u)*j/steps
            pts.append((fn(t,h,False),fn(t,h,True)))
    faces=[(a,a+1,a+steps+2,a+steps+1) for i in range(len(keys)-1) for j in range(steps) for a in [i*(steps+1)+j]]
    return pair(name,pts,faces,c,sub,solid)

def joints(s,neutral):
    if neutral:
        return [V((736,221,s*k)) for k in (89,89+ARM,89+ARM+FORE)]
    shoulder=V((650,243,91*s))
    # The hands overlap in the drawing. A small backswing at the far
    # shoulder keeps the forearms aligned in perspective at full length.
    swing=rot(2.6 if s<0 else 0)
    return [shoulder,shoulder+swing@V((-4,188,28*s)),shoulder+swing@V((8,394,48*s))]
def leg(s,neutral):
    if neutral:
        return [V((748,h,s*59)) for h in (588,588+THIGH,588+THIGH+SHIN)]
    if s==1:return [V((761,591,56)),V((780,864,60)),V((820,1215,62))]
    # The far shin bends behind the weight-bearing shin in depth.
    h=V((748,606,-56))
    k=h+V((95,sqrt(THIGH**2-95**2-7**2),-7))
    return [h,k,k+V((-199,sqrt(SHIN**2-199**2-6**2),-6))]
def lengths(pts):return [(b-a).length for a,b in zip(pts,pts[1:])]
ARM,FORE=lengths(joints(1,False))
THIGH,SHIN=lengths(leg(1,False))

# At the collar each ring is cambered over the clavicle. The front expands
# over two princess seams, then tucks back underneath the woven binding.
# back, front, y, half width, arc at side, bust projection, neutral center, y
TOP=[
(646,673,148,18,0,0,738,124),(641,668,172,21,0,0,736,153),
(635,667,192,22,0,0,735,170),(630,670,204,29,-3,0,735,181),
(621,675,213,51,-3,0,736,194),(612,681,227,82,-7,0,736,208),
(611,697,251,98,-7,0,738,230),(617,715,274,94,-1,5,740,258),
(623,730,294,87,0,17,744,283),(630,740,318,81,0,43,748,309),
(640,744,341,79,0,46,749,334),(649,747,358,74,0,34,749,352),
(657,757,368,69,-3,0,748,370),(667,766,389,66,-10,0,748,388),
(676,773,409,63,-16,0,748,404),(689,779,428,58,-8,0,748,424),
(701,783,448,56,-3,0,748,444),(703,789,465,61,0,0,748,463),
(696,797,483,70,0,0,748,481),(684,806,503,80,0,0,748,500),
(673,816,527,91,0,0,748,524),(669,825,551,102,0,0,748,548),
(669,831,575,111,0,0,748,572),(674,835,596,114,0,0,748,593)]
@lru_cache(None)
def bodice(t,u,z,pad=0):
    b,f,y,w,arc,profile,nx,ny=interp(TOP,t)
    a=cos(u);v=sin(u)
    x=(nx if z else (b+f)*.5)+a*((f-b)*.5+pad)
    if profile and a>0:
        x+=profile*exp(-((abs(v)-.43)/.39)**2)*a**.5
    h=(ny if z else y)+arc*(1-a*a)
    if not z and t<5:
        h+=clamp(t-1)*clamp((5-t)/2.35)*(7+9*a)
    if not z and 12<t<16:
        h-=a*max(0,1-abs(t-14)*.5)*17
    if t>=20:
        # Rear centre crease flowing into the saddle topology.
        x+=max(0,-a)**12*clamp((t-20)/3)*10
    return V((x,h,(w+pad)*v))
def band(name,f,t,s,c,edge,offset=0):
    def B(j,u,z):
        k,o=((.04,.08),(0,.46),(.07,.94),(.23,1),(.77,1),(.95,.94),(1,.5),(.96,.08))[j]
        return f(t+s*k,u,z,offset+o*2.8)
    volume(name,B,range(8),c,n=56,cap=False,solid=.55)
    for j in (1,6):
        welt(name+' • edge',lambda u,z:B(j,u,z),[i*tau/56 for i in range(56)],.85,edge,True)
def torso():
    volume('Dancer • neck',bodice,[0,1,2,3,4],SKIN)
    volume('Mercury • fitted shell',bodice,[1.78,1.88,2,3,4,5,6,7,8,9,10,10.65,11,11.32,11.69,12,12.5,13,13.5,14,14.05],PEARL,n=64,cap=False,solid=2.8)
    for s in (-1,1):
        strip('Edge of neck',lambda k,u,z:bodice(k,u*s,z,.6),[(.12,2.53,2.54),(1,2.36,2.74),(2,2.14,2.53)],WHITE)
    band('High collar',bodice,1.68,.86,PEARL,'4f393a',1)
    band('Folded collar',bodice,2.36,.9,NICKEL,'4c3839',1.8)
    band('Ribbed facing',bodice,12.96,1.12,'b49c99','573d3e',1)
    band('Pearl turnback',bodice,13.51,.61,'c9b0aa','5f4543',2.5)
    for s in (-1,1):
        # Seams define the tailored volume without cutting the chest into separate objects.
        path=[(4,.93),(5,1.04),(6,1.02),(7,.94),(8,.94),(9,.81),(10,.72),(11,.57),(11.7,.47),(12.6,.16),(13.2,.1)]
        welt('Corsage tuck',lambda k,z:bodice(k[0],s*k[1],z,1.42),path,.88,'69484c')
        strip('Satin • clavicle',lambda k,h,z:bodice(k,h*s,z,2),[(6.5,.58,.60),(7.6,.60,.68),(8.4,.6,.74),(8.85,.58,.63),(8.99,.563,.57)],WHITE,1,.32)
        strip('Satin • shoulder light',lambda k,h,z:bodice(k,h*s,z,1.52),[(3,.68,.72),(4,.69,1.45),(4.5,1,1.6),(5.3,1.46,1.47)],'fff2ef')
        strip('Satin • side dart',lambda k,h,z:bodice(k,h*s,z,1.8),[(6.5,1.73,1.75),(8,1.77,2.0),(11,1.61,1.84),(13,1.46,1.5)],'9a7e80')
        strip('Satin • luster',lambda k,h,z:bodice(k,h*s,z,2.2),[(7.5,1.97,1.98),(11,1.79,1.85),(13,1.51,1.52)],'f4d8d7')
    for h in (2.1,2.52,2.87):
        welt('Collar • folded rib',lambda u,z:bodice(h,u,z,4.62),[i*tau/48 for i in range(48)],.85,'745553',True)
    # Double hip strapping follows the local turn of the pelvis.
    for label,t,s,c in [('Trace',16.06,.37,'c8aca6'),('Girdle',16.99,.88,'a08786'),('Girdle • satin',17.62,.61,'ceb7b0')]:
        def belt(k,u,z,pad):
            slope=0 if z else 2.13
            return bodice(k+slope*(1-cos(u))-(1.07 if not z else 0)*sin(u)**2,u,z,pad)
        band(label,belt,t,s,c,'513436',.5)
    # The bottom garment and both thighs share a saddle at the inseam.
    hips()

def hips():
    pts=[];faces=[]
    def point(p,q):
        pts.append((p,q));return len(pts)-1
    def stitch(a,b):
        for j,k in enumerate(a): faces.append((a[j-1],k,b[j],b[j-1]))
    n=24
    r=None
    for i in [12.1,12.7,13,13.5,14,14.5,15,16,17,18,19,20,21,22,23]:
        ring=[point(*[bodice(i,j*pi/n,z,-.7 if i<=13 else 0) for z in (0,1)]) for j in range(2*n)]
        if r:stitch(r,ring)
        else:faces.append(tuple(ring))
        r=ring
    inner=[point(*[V(((748 if z else 764)+70*cos(pi*j/8),(593 if z else 596)+27*sin(pi*j/8)**.8,0)) for z in (0,1)]) for j in range(7,0,-1)]
    for s in (-1,1):
        old=[r[(s*j)%(n*2)] for j in range(n+1)]+inner
        def thigh(j,t,z):
            h,k,_=leg(s,z)
            x,y,d=h.lerp(k,t)
            u=j*tau/32-pi/4
            # Transition from the half-pelvis arc to independent thigh rings.
            phi=j*pi/24 if j<=24 else (pi+(j-24)*pi/8)
            a=clamp((t-.05)*5.4)
            u=u*a+(1-a)*phi
            width=55-11*t
            back=73-57*t
            rad=back if cos(u)<0 else 75-24*t
            x+=rad*cos(u)
            if not z and s<0:y-=cos(u)*t*58
            return V((x,y,d+s*width*sin(u)))
        cut=boot(s,True)
        for t in [.087,.134,.181,.227,.295,.36]:
            rr=[]
            for j in range(32):
                def loc(z):
                    q=thigh(j,t,z)
                    if s<0 and not z:q.y-=14*(1-clamp((t-.087)/.098))
                    u=j*tau/32-pi/4
                    if j>24 and t<.18:
                        v=pts[old[j]][z]
                        q.y=max(q.y,v.y+3)
                        q.z=s*(.45 if t<.12 else 2.25)+q.z*clamp((t-.1)*8)
                    fit=cut(max(0,(t-.155)*11),u,z,-1.5 if t<.21 else -5.9)
                    return q.lerp(fit,clamp((t-.085)/.093))
                rr.append(point(loc(0),loc(1)))
            stitch(old,rr);old=rr
        faces.append(tuple(old))
    # The silver straps continue into a lined dance brief on the two
    # faces hidden in profile. Colour it directly on the foundation loops.
    obj=pair('Foundation • waist to thigh',pts,faces,SKIN,2)
    # UVs are sewn into the foundation before it flexes. U measures distance
    # to the groin panel edge and V measures distance below the waist trim.
    data=obj.data
    layer=data.uv_layers.new(name='Binding')
    uv=[]
    for p,q in pts:
        x,y,d=q
        front=clamp((x-680)/142)
        cut=17.46+2.13*(2-2*front)-1.07*min(1,(d/73)**2)
        start=interp(TOP,cut)[2]
        y0=p[1]-start
        edge=65-(y-478)*.31+(1-front)*15
        uv.append((clamp(.5+(edge-abs(d))/200),clamp(.45+y0/526)))
    for l in data.loops:layer.data[l.index].uv=uv[l.vertex_index]
    import numpy as np
    n=256
    v,u=np.mgrid[0:n,0:n]
    u=(u+.5)/n-.5;v=(v+.5)/n-.45
    image=np.full((n,n,4),a.rgb(SKIN),dtype=np.float32)
    inside=(v>0)&(u>0)
    image[inside]=a.rgb('a48789')
    image[inside&(u<.048)]=a.rgb('cfb3ac')
    image[inside&((u<.009)|(abs(u-.046)<.0035))]=a.rgb('65474b')
    image[inside&(u>.068)&(v<.12)]=a.rgb('bca3a3')
    image[inside&(abs(v-.12)<.0025)]=a.rgb('71525a')
    tex=bpy.data.images.new('Halter • pearlescent binding',width=n,height=n,alpha=True)
    # A byte-backed generated image receives sRGB bytes before packing.
    image[:,:,:3]=np.where(image[:,:,:3]>.0031308,1.055*image[:,:,:3]**(1/2.4)-.055,image[:,:,:3]*12.92)
    tex.pixels.foreach_set(image.ravel())
    tex.pack()
    m=data.materials[0].copy()
    m.name='Satin • brief'
    data.materials[0]=m
    nodes=m.node_tree.nodes
    im=nodes.new('ShaderNodeTexImage')
    im.image=tex;im.extension='EXTEND';im.location=(-520,140)
    m.node_tree.links.new(im.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

def build():
    torso()
    for s in (-1,1):
        boot(s)
        sleeve(s)
        hand(s)


# Knee axes in the two camera planes. The stirrup hem and the boot last share
# the very same local frame. Positive depth denotes the side nearest the viewer.
def shoe_frame(s,z):
    pos=leg(s,z)[2]
    tilt=0 if z or s>0 else 42
    return pos,rot(tilt)@Matrix.Diagonal((1.,1.,float(s)))
def shoe_point(v,s,z):
    o,r=shoe_frame(s,z)
    return o+r@(V(v)-V((820,1215,0)))

# Stations on the stocking, expressed as sections relative to the leg axis.
# longitudinal distance from knee, bias, depth in sagittal plane, radius, hem slope
BELL=[
(-223,17,55,55,-5),(-213,17,55,55,-5),(-185,15,54,54,-4),
(-140,12,49,50,-2),(-70,8,41,43,0),(-36,6,36,37,0),(-27,4,35,37,0),
(-22,3,36,37,0),(-15,4,35,36,0),(0,3,36,37,0),(13,1,37,37,0),
(17,-1,38,38,0),(22,-2,37,38,0),(30,-5,38,40,0),(73,-12,45,44,0),
(130,-15,52,47,0),(185,-11,54,46,0),(257,-3,60,50,0),
(315,-1,64,53,19),(340,0,63,54,30),(348,0,62,53,32),(351,0,61.5,52,32)]
def boot(s,fit=False):
    @lru_cache(None)
    def bootline(t,u,z,pad=0):
        l,dx,r,w,slope=interp(BELL,t)
        h,k,b=leg(s,z)
        up=(k-h).normalized()
        low=(b-k).normalized()
        ax=up if l<0 else low
        o=k+ax*l
        a=cos(u);v=sin(u)
        fold=clamp(1-abs(t-9)/5)
        satin=clamp((t-14)/7)
        if not z and s<0:
            ang=radians(-20+62*clamp((l+70)/142))
            o.x-=9*clamp((-l-20)/38)
            # Spread the bend across the kneecap. Keep the inside crease full.
            if abs(l)<45:
                t1=(l+45)/90
                o=k-up*(45*(1-t1)**2)+low*(45*t1*t1)
                o.x+=4.2*(1-(l/45)**2)**2
                r+=8*(1-(l/45)**2)**2
        else:ang=0
        x=dx+(r+pad)*a
        y=slope*a-14*v*v*max(0,1-t/3)
        y+=fold*(.37 if s<0 and not z else .52)*(7*sin(u*2+2*t*.22)+1.5*cos(u*3+t))
        y+=satin*(5*sin(u*3-.5)-2*sin(u*2))
        x+=satin*2*sin(u*4+t*.28)
        return o+V((x*cos(ang)-y*sin(ang),y*cos(ang)+x*sin(ang),s*v*(w+pad)))
    if fit:return bootline
    volume('Gaiter • flare',bootline,[i/3 for i in range(64)],PEARL,sub=0,n=64,cap=False,solid=2.6)
    for k in (0,.21,20.35,21):
        welt('Gaiter • piped hem',lambda u,z:bootline(k,u,z,1.2),[tau*i/56 for i in range(56)],1 if k in (0,21) else .62,'41252a' if k in (0,21) else '8d7472',True)
    # Surface inlays and the broken, hard-edged reflections of the black heel guard.
    def shine(name,rows,c,lift=1.6,sub=1):
        strip(name,lambda t,u,z:bootline(t,u,z,lift),rows,c,sub)
    shine('Black opal • counter',[(13.4,2.45,2.50),(13.6,2.27,2.97),(13.75,2.19,3.16),
        (14,2.11,3.57),(15,1.94,4.02),(16,1.93,4.07),(17,1.97,4.02),(18,2.05,3.7),
        (18.8,2.18,3.72),(19.6,2.17,3.46),(20.7,2.20,3.23),(21,2.22,3.18)],BLACK,1.95)
    shine('Black opal • reflected silk',[(13,2.79,2.84),(13.4,2.47,3.05),(14,2.47,2.83),(15.7,2.65,2.7)],WHITE,2.55)
    shine('Black opal • inner mirror',[(13.8,3.25,3.28),(14.5,3.37,3.62),(15.7,3.42,3.71),(17.7,3.48,3.54)],WHITE,2.62)
    shine('Stocking • inner edge',[(.8,5.97,6),(2,5.96,6.12),(4,5.84,6.06),(8.46,5.96,5.99)],WHITE,2.4)
    shine('Nickel • isthmus',[(14,2,2.1),(15,1.86,1.96),(16,1.82,1.94),(17,1.88,1.99),(18,1.99,2.04),(19.6,2.18,2.19)],'916f71',1.92)
    shine('Pewter • dart',[(14.8,2.07,2.09),(16.5,2.04,2.12),(18.6,2.14,2.15)],'edd4d2',2.29)
    shine('Stocking • white edge',[(2.7,2.49,2.51),(3.1,2.45,2.56),(4,2.29,2.69),(5,2.39,2.64),(5.72,2.53,2.55)],WHITE,2)
    shine('Stocking • fold',[(5.55,2.71,2.75),(6,2.65,2.94),(7.6,2.03,2.09)],'f2dcdc')
    shine('Stocking • fold',[(8.9,2.71,2.73),(10.6,2.38,2.75),(11.3,2.61,2.62)],WHITE)
    shine('Stocking • side gleam',[(14.9,.45,.46),(17,.32,.44),(19.2,.51,.56),(20.7,.64,.65)],'dfc2c4')
    for i in [6.2,9.6,11.7]:
        welt('Knee crease',lambda j,z:bootline(i+.49*j,2.34-.4*j,z,1.32),[-1,-.65,0,.45,1],[.1,.66,1,.49,.06],'825f64')
    for start,delta in [(8.08,1.25),(8.37,-.88),(8.7,1.9)]:
        welt('Knee • inner dart',lambda j,z:bootline(start+delta*j,3.35+1.65*j,z,1.56),
            [0,.12,.25,.45,.66,.8,.9,1],[.12,.62,.91,.94,.76,.52,.31,.08],'75565b')
    shine('Gaiter • facing',[(16.2,4.08,4.15),(16.84,3.62,4.42),(17.35,3.53,4.3),(18.17,3.4,3.62)],BLACK,2.32)
    for t,edge,col in [(18.94,2.45,BLACK),(19.34,2.95,RED)]:
        welt('Gaiter • instep braid', lambda u,z:bootline(t-.86*(u-4.26),u,z,edge),
             [3.98+j*.081 for j in range(14)],[.2,1,1.6,2,2.4,2.5,2.6,2.6,2.5,2.4,2.2,1.7,1,.18],col)
    shine('Gaiter • fillet',[(17.83,4.66,4.69),(18.45,4.5,4.61),(19.33,4.36,4.47),(20.84,4.35,4.38)],BLACK,2.73)
    # Garnet over a chevron. These are graphic marks, flush with the thigh.
    shine('Team mark • garnet',[(1.27,.936,.941),(1.46,.869,1.01),(1.81,.755,1.125),(2.11,.918,.961),(2.16,.937,.941)],'300d16',2,0)
    for u in [-1,1]:
        shine('Team mark • coral',[(1.94,.946+.18*u,.946+.218*u),(2.29,.946,.946+.175*u),(2.48,.946,.946+.009*u)],'ce344a',2,0)
    def place(pts,neutral):return ([shoe_point(p,s,0) for p in pts],[shoe_point(p,s,1) for p in pts])
    import shoes
    a.transform=place
    shoes.build()
    a.transform=None


# The filigree and dark panels follow the sleeve coordinates across both bends.
# Negative stations are on the shoulder cap. There is a continuous upper arm.
SLEEVE=[
(-29,5,5),(-26,15,14),(-17,26,24),(0,32,28),(28,30,28),
(67,26,24),(132,24,21),(169,22,20),(182,22,19),(188,21,19),(191,22,19),
(195,20,18),(199,22,19),(204,21,19),(231,24,20),(276,22,19),
(329,17,16),(370,14.5,14),(375,15,15),(379,14,13),(383,15,14),
(389,14,14),(397,15,14),(405,17,15),(410,17,15)]
# Carry the far palm's rotation gradually from elbow to cuff.
FAR_ROLL=-56
def sleeve(s):
    @lru_cache(None)
    def arm(k,u,z,pad=0):
        t,r,w=interp(SLEEVE,k)
        p,q,o=joints(s,z)
        c=p.lerp(q,t/ARM) if t<ARM else q.lerp(o,(t-ARM)/FORE)
        b=sin(u);a=cos(u)
        crease=(2.4*sin(2*u+.35*k)*clamp(1-abs(k-10)/4)+2*sin(2*u+k*.78)*clamp(1-abs(k-19)/3))
        dl=crease+clamp((k-21)/3)*(4*a+7*(1-b*b)-4)
        if z:
            return c+X*(a*(r+pad))-Y*((w+pad)*b)+D*(s*dl)
        x=(r+pad)*a+clamp((k-9)/5)*clamp((20-k)/4)*4*cos((k-14)*.41)
        if k>21:x-=clamp((k-21)/3)*4
        section=V((x,dl,s*b*(w+pad)))
        if s<0:
            u=clamp((t-ARM)/FORE)
            section=rot(FAR_ROLL*u*u*(3-2*u),Y)@section
        return c+section
    volume('Mercury • fitted sleeve',arm,[i/3 for i in range(73)],PEARL,sub=0,n=48,cap=False,solid=1.7)
    def mark(name,rows,c,height=1.15):
        strip(name,lambda t,u,z:arm(t,u,z,height),rows,c,1,.38)
    mark('Chrome • upper',[(4,2.3,2.32),(4.2,2.28,2.58),(5.8,1.84,2.73),(7.3,1.84,2.66),
        (9.74,1.95,2.26),(10,2.0,2.02)],BLACK,1.2)
    mark('Chrome • edge',[(3.4,2.39,2.43),(4.25,2.36,2.78),(6.23,2.31,2.56),(7.6,2.41,2.42)],WHITE,1.7)
    mark('Mercury • wet light',[(1,1.30,1.335),(2,1.3,1.47),(3.9,1.42,1.47)],'ffdcde')
    mark('Chrome • vambrace',[(11.2,2.47,2.51),(12.9,1.99,2.85),(14.1,1.82,2.9),(16,1.57,2.96),
        (17.2,1.47,2.73),(18.34,1.92,2.03)],BLACK)
    mark('Chrome • coral',[(12.8,2.47,2.49),(13,2.46,2.72),(14,2.35,2.67),(16.7,2.24,2.25)],'ffbbab',1.61)
    mark('Chrome • mirror',[(13.4,2.32,2.4),(14.2,2.16,2.45),(16.6,2.28,2.34),(17.1,2.28,2.3)],WHITE,1.78)
    for k in [8.47,9.76,10.8,17.7,18.91,19.8,20.85]:
        welt('Sleeve • gather',lambda t,z:arm(k+.24*sin(t),2.2-t,z,1.01),[-.96,-.74,-.19,.36,.74,1.08],[.12,.8,1.08,1,.52,.1],'472c34')
    welt('Gauntlet • binding',lambda u,z:arm(23.96,u,z,0),[i*tau/36 for i in range(36)],1.12,'633e45',True)
    mark('Gauntlet • snap',[(20.35,1.65,1.69),(21.21,1.21,2.14),(22.35,1.57,1.83),(22.65,1.72,1.73)],INK,1.23)
    welt('Shoulder • gusset',lambda u,z:arm(2.7+.62*cos(2*u),u,z,1),[.1,.7,1,1.5,2,2.5,3],[.05,.5,.76,.9,.86,.69,.1],'825f62')

# The two faces of the palm share the outer seams and taper into four 8-edge
# phalange loops. The webs are shared vertices rather than overlapping digits.
def hand(s):
    P=[];N=[];F=[];pig=[]
    wrist=joints(s,0)[-1]; T=joints(s,1)[-1]
    def put(x,y,d,across,length,lift,color=SKIN):
        P.append(V((x,y,s*(139+d))))
        N.append(T+V((across,-lift,s*length)))
        pig.append(color)
        return len(P)-1
    def join(one,two):
        for i in range(len(one)):F.append((one[i-1],one[i],two[i],two[i-1]))
    last=None
    # radial edge to ulnar edge in each row
    for i,(x,y,dx,dy,thick,w,length) in enumerate([
        (644,629,24,3,10,12,-7),(641,641,30,4,12,14,5),
        (638,652,32,7,13.7,16,16),(632,665,33,6,14.8,18.2,30),
        (625,678,31,4,14,20,44),(617,686,34,9,12,21,55),
        (610,692,35,17,9.7,22,63),(606,695,36,19,8.1,22,67)]):
        row=[]
        for side in [1,-1]:
            line=[]
            for j in range(9):
                u=j/8
                b=(1-(2*u-1)**2)**.38
                shape=.55+.45*b
                zz=side*shape*thick-5*u+(i/7)*2*sin(pi*u)
                if i==7 and not j%2:zz*=.69
                p=put(x+dx*u,y+dy*u+2.4*sin(pi*u),zz,(2*u-1)*w,length+4*sin(pi*u)*i/7,zz)
                line.append(p)
            row.append(line)
        e0=put(x-1.4,y,0,-w-1.4,length,0)
        e1=put(x+dx+1.4,y+dy,-5,w+1.4,length,-5)
        ring=row[0]+[e1]+row[1][::-1]+[e0]
        if last:join(last,ring)
        else:F.append(tuple(ring))
        last=ring
    mids=[e0]+[put(606+9*j,695+4.75*j+sin(j*pi/4)*2.4,-1.25*j,11*j-22,67+4*sin(pi*j/4),-1.25*j) for j in range(1,4)]+[e1]
    # Distinct finger spread and distal taper are legible even at figure size.
    fingers=[
       [(600,699,1,6.1),(587,702,1,5.0),(576,704,-1,3.76),(567,707,-3,.57)],
       [(611,711,1,6.55),(595,728,-.5,5.32),(581,735,-3,4.5),(569,743,-5,.54)],
       [(623,724,-1,6.2),(602,745,-3,5.61),(589,754,-6,4.6),(576,764,-11,.55)],
       [(634,725,-7,5.2),(616,747,-11,4.9),(604,763,-16,3.8),(599,777,-19,.52)]]
    for j,tip in enumerate(fingers):
        l=2*j
        start=row[0][l:l+3]+[mids[j+1]]+row[1][l:l+3][::-1]+[mids[j]]
        k=sum((P[l] for l in start),V())/8
        d=sum((N[l] for l in start),V())/8-T
        across=d.x;reach=d.z*s
        for idx,(x,y,h,r) in enumerate(tip):
            next=V((x,y,s*(139+h)))
            delta=next-k
            reach+=delta.length
            across+=(j-1.45)*.055*delta.length
            side=V((delta.y,-delta.x,0)).normalized()
            ring=[]
            for i in range(8):
                phase=(i-1)*pi/4
                a,b=sin(phase)*r,cos(phase)*r
                p=next+side*a+D*(s*b)
                ring.append(put(p.x,p.y,p.z*s-139,across+a*.84,reach,b-d.y,SKIN if idx<2 else ('e38878' if idx<3 else '9b3647')))
            join(start,ring)
            start=ring;k=next
        F.append(tuple(ring))
    # The obscured palm follows the forearm's roll. Keep finger lengths
    # and splay unchanged, with just a small flexion at the wrist.
    relax=rot(-4)@rot(FAR_ROLL,Y)@rot(3,X)
    def place(p):
        if s>0:return p
        return wrist+relax@(p-V((658,637,-139)))
    P=[place(p) for p in P]
    pair('Hands • shared knuckles',list(zip(P,N)),F,pig,2)
    # A folded thumb lies on the palm side, mostly occluded by the index.
    base=[(648,657,-8,7),(637,668,-9,12),(628,679,-13,10),(619,691,-16,8),(606,704,-18,6),(601,717,-19,2)]
    reach=20
    neutral=[]
    for i,(x,y,h,r) in enumerate(base):
        if i:
            prev=V(base[i-1][:3]);reach+=.80*(prev-V((x,y,h))).length
        neutral.append((5+i*6.5,reach,-10-i*1.2,r))
    def thumb(i,u,z):
        x,y,h,r=(neutral if z else base)[i]
        if z:return T+V((x+r*cos(u),-h+r*sin(u),s*y))
        return place(V((x+r*.76*cos(u),y+r*.65*cos(u),s*(139+h+r*sin(u)))))
    volume('Hand • thenar fold',thumb,range(len(base)),SKIN,sub=2,n=12)
