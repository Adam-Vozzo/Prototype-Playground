import { Vector3 } from 'three'
import { Block } from '../../harbour/geometry.ts'
import type { RGB, V } from '../../harbour/surfaces.ts'

const lens:V=[-2.12,5.406,.56], landing=3.2
const amber:RGB=[.85,.41,.155]
const returnGain=.079

// One shielded strip per exit. Sample across the lens so the light near
// the head of the door follows its width, then falls away down the panel.
function strip(x:number,y:number,z:number,nx:number,ny:number,nz:number) {
  const v=lens[1]-y,w=lens[2]-z
  if (v<=0 || y<landing-.005) return 0
  let flux=0
  for(const offset of [-.31,0,.31]) {
    const u=lens[0]+offset-x
    const d2=.235+u*u+v*v+w*w
    flux+=v*Math.max(0,u*nx+v*ny+w*nz)/(d2*d2)
  }
  return flux*.16
}

// One storey shared by the whole waterfront. The near flight returns on
// the outside track, leaving a full storey of headroom over every tread.
// Origin at the backing wall. The pavement is the first landing.
export function stair() {
  const b=new Block()
  const iron:RGB=[.023,.032,.047], rim:RGB=[.093,.107,.122], panel:RGB=[.047,.062,.077]
  for (const k of [-1,1]) {
    const u=2.12*k,y=k>0?1.6:3.2
    b.box(u,y-.18,1.49,1.46,.18,2.98,panel,undefined,true)
    // Posts on the return connect to the continuous outer columns.
    b.box(k*2.8,y,1.53,.077,1.06,.074,rim)
    for (const h of [.48,1.02]) {
      b.box(k*2.8,y+h,1.48,.086,.08,2.94,rim)
      b.box(u,y+h,2.87,1.47,.08,.084,rim)
    }
    const z=k>0?.88:2.2
    // Steps have separate risers and nosings, closed from below by a
    // sloping soffit. The strings carry the treads between landings.
    const p=(t:number,lift:number,v:number):V=>[k*(t*2.8-1.4),y-1.6+t*1.6+lift,z+k*v]
    for (let i=0;i<10;i++) {
      const a=i/10,c=(i+1)/10
      b.face(p(a,.16,.64),p(c,0,.64),p(c,0,-.64),p(a,.16,-.64),rim)
      b.face(p(a,0,-.64),p(a,0,.64),p(a,.16,.64),p(a,.16,-.64),iron)
    }
    b.beam(p(0,-.065,0),p(1,-.065,0),.128,iron,1.26)
    for (const s of [-.64,.64]) b.beam(p(0,.025,s),p(1,.025,s),.26,panel,.075)
    const side=k>0?.64:-.64
    for (const t of [0,.34,.66,1]) b.box(...p(t,.046,side),.076,1.01,.074,rim)
    for (const h of [.52,1.06]) b.beam(p(0,h,side),p(1,h,side),.073,rim)
  }
  const x=lens[0]
  b.box(x,landing,.16,1.32,2.29,.2,iron)
  // Split only the exposed leaf, at the sill, glass and head. The side
  // returns carry its projecting edge back to the frame.
  const door=(u:number,y:number,z=.303):V=>[x+u,y,z]
  for (const u of [-.55,0]) {
    let bottom=landing
    for(const top of [3.36,4.4,5.04,5.33]){
      b.face(door(u,bottom),door(u+.55,bottom),door(u+.55,top),door(u,top),panel)
      bottom=top
    }
  }
  for(const s of [-1,1]) {
    const u=.55*s, a=s>0?.303:.26, c=s>0?.26:.303
    b.face(door(u,landing,a),door(u,landing,c),door(u,5.33,c),door(u,5.33,a),panel)
  }
  b.face(door(-.55,5.33),door(.55,5.33),door(.55,5.33,.26),door(-.55,5.33,.26),panel)
  b.box(x,4.4,.31,.47,.64,.034,[.047,.082,.107])
  b.box(x,5.49,.36,1.22,.16,.61,rim,undefined,true)
  b.box(...lens,.87,.089,.123,amber,undefined,true)

  const g=b.finish(),p=g.getAttribute('position'),tint=g.getAttribute('tint')
  const patch=strip(x,landing,.94,0,1,0)*returnGain
  const a=new Vector3(),edge=new Vector3(),n=new Vector3()
  for(let i=0;i<p.count;i+=4) {
    if (p.getY(i)<landing-.2 || tint.getX(i)>.3)continue
    a.fromBufferAttribute(p,i)
    edge.fromBufferAttribute(p,i+2).sub(a)
    const {x:nx,y:ny,z:nz}=n.fromBufferAttribute(p,i+1).sub(a).cross(edge).normalize()
    for(let j=i;j<i+4;j++){
      const u=p.getX(j),y=p.getY(j),z=p.getZ(j)
      const height=y-landing
      const direct=strip(u,y,z,nx,ny,nz)
      const facing=(x-u)*nx-height*ny+(.94-z)*nz
      const back=patch*Math.max(0,facing)/(1+(u-x)**2+height*height+(z-.94)**2)
      const shade=ny<0?.57:height<.05 && z<.4?.47:.84
      const paint=(base:number,k:number)=>base*shade+Math.min(1,base*15)*amber[k]*
        (direct+back*panel[k]/panel[2])
      tint.setXYZ(j,paint(tint.getX(j),0),paint(tint.getY(j),1),paint(tint.getZ(j),2))
    }
  }
  return g
}
