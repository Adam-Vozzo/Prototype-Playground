import { Block } from '../../harbour/geometry.ts'
import type { RGB, V } from '../../harbour/surfaces.ts'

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
  // The exit on the upper landing sits behind a metal frame. Its shield
  // and the wall behind the lamp catch a small amount of sodium light.
  b.box(-2.12,3.2,.16,1.32,2.29,.2,iron)
  b.box(-2.12,3.2,.27,1.1,2.13,.066,panel)
  b.box(-2.12,4.4,.31,.47,.64,.034,[.047,.082,.107])
  b.box(-2.12,5.49,.24,1.22,.16,.37,rim,undefined,true)
  b.box(-2.12,5.406,.35,.87,.089,.123,[.85,.41,.155],undefined,true)
  return b.finish()
}
