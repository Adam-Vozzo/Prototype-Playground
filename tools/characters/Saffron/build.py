"""Rebuild Saffron with Blender 5.3 in background mode."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import portrait,clothes,skates,sleeves
setup()
root=newCtrl('Saffron')
spine=newCtrl('Breath',root)
head=newCtrl('Look',spine)
p=pos(335,702,-46);r=R(0,6,-8.5)
np=pos(512,610.1472);nr=R()
gaze=pos(423,249,2);gr=R(11,16,-16);ng=np+Y*453
portrait.head().object('Portrait',head,gaze,gr,ng,nr)
clothes.suit().object('Sprint suit',spine,p,r,np,nr)
clothes.jacket().object('Cropped racing jacket',spine,p,r,np,nr)
clothes.straps().object('Shoulder strap',spine,p,r,np,nr)
bag=pos(201,713,111);bag_r=R(3,-24,-10)
# Preserve the pouch's position relative to the strap's anchor in both poses.
clothes.pouch().object('Crossbody',spine,bag,bag_r,np+r.transposed()@(bag-p),r.transposed()@bag_r)
def depth(base,x,y,L,sign):
    d=pos(x,y)-base;d.z=0
    assert d.length <= L,(d,L)
    return base+d+Z*sign*sqrt(L*L-d.length_squared)
legs={}
for s,label in [(-1,'Right'),(1,'Left')]:
    prefix=label+' • '
    poof=newCtrl(prefix+'bounce',head)
    g=Mesh();portrait.puff(g,1);g.side(s)
    pc=pos(260,159,-103) if s<0 else pos(587,175,-141)
    g.object(prefix+'puff',poof,pc,R(),ng+V((s*164,73,-75)),R())
    sway(poof,pc,lambda t:(R(1.5*sin(2*t),0,s*1.6*sin(t)),Y*3*sin(2*t)))
    h=p+r@V((s*74,10,0));hn=np+V((s*74,10,0))
    k=depth(h,303 if s<0 else 563,952 if s<0 else 995,skates.upper,1)
    a=depth(k,222 if s<0 else 759,1255 if s<0 else 1260.4625,skates.lower,-1)
    kn=hn-Y*skates.upper;an=kn-Y*skates.lower
    print(label,'hip, knee and ankle',h,k,a)
    front=R(0,21 if s<0 else 27)@Z
    femur=Yframe(h-k,front)@R(0,-12 if s>0 else -2)
    legs[s]=r.transposed()@femur
    skates.thigh().side(s).object(prefix+'thigh',root,h,femur,hn,nr)
    skates.calf().side(s).object(prefix+'leg warmer',root,k,Yframe(k-a,front),kn,nr)
    skates.knee().side(s).object(prefix+'shield',root,k,Yframe(unit(h-k)+unit(k-a),front)@R(0,0,-8 if s<0 else 0),kn,nr)
    shoe=skates.skate().side(s)
    shoe_r=R(5 if s<0 else 6,29 if s<0 else 54,2 if s<0 else 8)
    # Let the leather shaft follow shin inclination while the sole stays rigid.
    neutral=skates.skate().side(s)
    for v in shoe.v:
        t=max(0,min(1,(v.y+110)/134))
        v+=shoe_r.transposed()@V((11 if s<0 else -27,-1,0))*t
    shoe.object(prefix+'quad',root,a,shoe_r,an,nr,neutral)
    joint=newCtrl(prefix+'balance',spine)
    sh=p+r@V((s*94,276,0));sn=np+V((s*94,276,0))
    el=depth(sh,188 if s<0 else 555,528 if s<0 else 591,sleeves.arm,-1)
    wr=depth(el,259 if s<0 else 673,499 if s<0 else 779,sleeves.fore,1)
    en=sn+s*X*sleeves.arm;wn=en+s*X*sleeves.fore
    print(label,'shoulder, elbow and wrist',sh,el,wr)
    sleeve=sleeves.sleeve(O,M.Diagonal((s,1,1))@(el-sh),M.Diagonal((s,1,1))@(wr-sh),1).side(s)
    sleeve.object(prefix+'chequered silk',joint,sh,nr,sn,nr,sleeves.sleeve(O,(en-sn)*s,(wn-sn)*s,1).side(s))
    rot=R(0,0,-51)@R(27,-17) if s<0 else R(0,0,-112)@R(0,-58)
    # Open hand, palm down and thumb forward in the neutral inspection pose.
    sleeves.glove(1,s<0).side(s).object(prefix+'grip',joint,wr,rot,wn,R(0,-s*90,-s*90),sleeves.glove(1,False,True).side(s))
    if s>0:sway(joint,sh,lambda t:(R(.75*sin(t),0,1.4*sin(t)),O))
clothes.shorts(legs).object('Cycling shorts',root,p,r,np,nr,clothes.shorts({-1:nr,1:nr}))
sway(spine,p,lambda t:(R(.36*sin(t*2),.43*sin(t),-.68*sin(t)),Y*2.3*sin(2*t)))
sway(head,gaze-Y*70,lambda t:(R(1.1*sin(2*t),3.8*sin(t),1.2*sin(t*2)),O))
finish_paint()
finish()
