import type { Block, Skin } from '../../harbour/geometry.ts'
import { dye, type RGB, type V } from '../../harbour/surfaces.ts'
import { SCREEN } from './blocks.ts'

const reveal:RGB=[.008,.012,.018], frame:RGB=[.036,.048,.061]
const returnGain=.087
const paving:Skin={style:-2,u:0,v:0,cols:0,rows:0,gain:0}

// Cosines at both the lamp and the horizontal concrete. The same patch
// contributes a small, sand-coloured return to the foot of the door.
function floor(power:number,x:number,height:number,z:number) {
  const dx=Math.max(0,Math.abs(x)-1.34)
  const d2=height*height+dx*dx+z*z
  return .63*power*height*height/(d2*d2)
}

// Roller door seen from outside, including the reverse side of the mill.
// The hood, lens and the patch under it all use the same local lamp point.
// The shutter has no glazing. Turn the kit's ribbed screen on its side.
export function loadingBay(b:Block,y:number,z:number,side:number,width:number,
                           height:number,lamp:V,colour:RGB,power:number) {
  const x=lamp[0],half=width*.5-.21,top=height-.32
  const p=(u:number,v:number,d:number):V=>[x+u*side,y+v,z+d*side]
  for(const k of [-1,1])b.box(...p(k*(half+.09),0,.23),.22,height,.51,frame)
  b.box(...p(0,top,.23),width,.32,.61,frame,undefined,true)
  const throwZ=Math.abs(lamp[2]-z),rise=lamp[1]-y
  b.box(...p(0,rise+.13,throwZ),2.94,height-rise-.13,.4,reveal,undefined,true)
  b.box(...p(0,rise+.035,throwZ),2.68,.1,.27,power?dye(colour,.9):frame,undefined,true)

  const offset=throwZ-.18
  // Irradiance from a downward tube. The two ends of a slat can have
  // different exposures. Keep the short shadow of the roller casing.
  function light(u:number,v:number) {
    const down=rise-v,dx=Math.max(0,Math.abs(u)-1.34)
    const d2=down*down+offset*offset+dx*dx
    return Math.max(0,down)*offset*1.65*power/(d2*d2)
  }
  // Join pairs of slats in the grooves. The scalar on the first edge
  // interpolates the short gradient across each section of the roller.
  const pitch=2/5.7,slices=power?Math.ceil(top/pitch):1
  const n=power?6:1
  for(let j=0;j<slices;j++) {
    const bottom=j*pitch,upper=power?Math.min(bottom+pitch,top):top,h=(upper+bottom)*.5
    const skin={style:SCREEN,u:-upper*24,v:0,cols:(upper-bottom)*24,rows:0,gain:0}
    // Share one colour across the row. Adjacent sections must agree on
    // all three channels at the seam, even under a saturated sodium lamp.
    const back=floor(power,0,rise,throwZ-1.2)*returnGain/(1+h*h)
    const peak=light(0,h)
    const tint:RGB=[.019+(peak+back)*colour[0],.025+(peak+back*.93)*colour[1],.031+(peak+back*.82)*colour[2]]
    const scale=(u:number)=>(.025+.6*light(u,h))/(.025+.6*peak)
    for(let i=0;i<n;i++){
      const l=half*(2*i/n-1),r=half*(2*(i+1)/n-1)
      b.face(p(l,upper,.18),p(l,bottom,.18),p(r,bottom,.18),p(r,upper,.18),
        dye(tint,scale(r)),skin,scale(l)/scale(r))
    }
  }
}

// The loading strip is a separate raised pour. Only the exposed edges
// have a riser. Both ends of a mirrored placement wind the same way.
export function bayFloor(b:Block,y:number,z:number,side:number,lamp:V,colour:RGB,power:number) {
  const x=lamp[0],reach=3.04,w=6.75,h=.12
  const p=(u:number,v:number,t=h):V=>[x+u*side,y+t,z+v*side]
  b.face(p(-w,reach,0),p(w,reach,0),p(w,reach),p(-w,reach),frame,undefined,.38)
  for(const k of [-1,1]){
    const a=k>0?reach:0,c=reach-a
    b.face(p(k*w,a,0),p(k*w,c,0),p(k*w,c),p(k*w,a),frame,undefined,.38)
  }
  const rise=lamp[1]-y-h,offset=Math.abs(lamp[2]-z)
  const cuts=[-w,-5.34,-4.82,-2.18,0,2.18,4.82,5.34,w]
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i],u=(l+r)*.5
    const a=floor(power,l,rise,offset-2),c=floor(power,r,rise,offset-2),mid=(a+c)*.5
    const tint:RGB=[.014+mid*colour[0],.019+.93*mid*colour[1],.026+.82*mid*colour[2]]
    // Sky and direct light are cut off in the crease at the shutter.
    const contact=Math.abs(Math.abs(u)-5.34)<.84?.17:.42
    b.face(p(r,0),p(l,0),p(l,.71),p(r,.71),tint,paving,contact)
    b.face(p(l,.71),p(l,reach),p(r,reach),p(r,.71),
      dye(tint,(.019+.6*c)/(.019+.6*mid)),paving,(.019+.6*a)/(.019+.6*c))
  }
}
