import { plateFit } from './plate-fit'
import { rolledTip } from './rolled-tip'
import { face, side } from './panels'
import { asterFront } from './front'
import { badge } from './insignia'
import { reflector } from './lamp-glass'
import { lerp, mid, plus, sides, step, tau } from './loft'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'

// Near the outer illuminated surface. Reflect x for the opposite lamp.
// The positions sit a few centimetres proud, so flare sprites clear the lens.
export const TAIL = {x:.55,y:.705,z:2.21} as const
export { HEAD } from './front'

const seal=0x0b1016
const graphite=0x222832

// Brightwork follows the paint curvature, including the soft rollover at each end.
function backlight(parts:Parts,s:number) {
  const {tail,black,trim,metal}=parts
  const panel=(u:number,v:number,offset:number):P=>{
    const x=lerp(.23-.053*v,.795+.01*v,u)
    const y=lerp(.591+.023*u,.771+.018*u,v)
    return face(1,s*x,y,offset)
  }
  black.skin(27,7,(u,v)=>panel(u,v,.008),0x110e12)
  // The smoke-grey seal turns over the top of the moulding. A bright
  // diagonal return separates the clear strip from the two red chambers.
  const outer=(u:number,v:number)=>panel(.026+.953*u,.079+.852*v,
    .017+.006*Math.sin(v*Math.PI)+.003*Math.sin(Math.PI*u))
  tail.skin(28,8,outer)
  for(const k of [0,1]) {
    trim.skin(22,2,(u,v)=>mid(panel(u,k,.01),outer(u,k),v),
      (_,v)=>v===.5?0x674446:0x2b1b21)
    trim.skin(6,2,(u,v)=>mid(panel(k,u,.01),outer(k,u),v),
      (_,v)=>v===.5?0x502834:0x230f1a)
  }
  const split=(t:number,v:number)=>plus(outer(t,.218+.034*v),[0,0,.001+.002*v])
  trim.skin(21,1,split,0x23191f)
  metal.skin(21,1,(u,v)=>plus(split(u,0),[0,.0017*v,.0007]),0x8b7573)
  trim.skin(1,3,(u,v)=>plus(outer(.492+.014*u,v),[0,0,.0029]),0x43101c)
  for(const h of [0,1]) {
    trim.rail(22,t=>panel(t,h,.011),.006,0x2e252a)
    black.rail(8,t=>panel(h,t,.011),.006,0x221a24)
  }
  // The lens wraps from its curved black bezel to a separate side marker.
  const flank:Surface=(u,v)=>{
    const y=lerp(.613,.78,v)
    if (u<.61) return side(s,lerp(1.971-.031*v,2.1,u/.61),y,.004)
    const ratio=(u-.61)/.39
    const edge=side(s,2.1,y)
    const p=face(1,lerp(edge[0],s*(.795+.01*v),ratio*ratio),y,.007*ratio)
    p[0]+=s*.004*(1-ratio)**2
    return p
  }
  trim.skin(20,5,flank,0x251921)
  const marker:Surface=(u,v)=>{
    const bow=.006+.006*(1-(2*v-1)**4)*(1-(2*u-1)**4)
    const turn=step(.58,.986,u)
    return plus(flank(.064+.876*u,.143+.721*v),[s*bow*(1-.53*turn),0,bow*turn])
  }
  tail.skin(16,6,marker,(u,v)=>v===0||v===1||u===0||u===1?0x853638:0xcf7772,false,
    undefined,(u,v)=>[.805+.151*u,.365+.486*v])
  for(const k of [0,1]){
    trim.skin(16,2,(u,v)=>mid(flank(u,k),marker(u,k),v),(_,v)=>v===.5?0x7c3540:0x2b101c)
    trim.skin(6,2,(u,v)=>mid(flank(k,u),marker(k,u),v),(_,v)=>v===.5?0x581e2d:0x20151c)
  }
  for(const t of [.19,.37,.55,.73]){
    trim.skin(1,4,(u,v)=>plus(marker(t+u*.013,v),[s*.0016,0,.0013]),0x501323)
  }
  black.rail(18,t=>flank(t,0),.0035,seal)
  black.rail(18,t=>flank(t,1),.0035,seal)
}

// Factory lettering is a cut metal applique, laid directly over the lamp panel.
function lettering(parts: Parts) {
  const glyphs = [
    [[0,0,2,5,4,0],[1,2,3,2]],
    [[4,5,0,5,0,2.5,4,2.5,4,0,0,0]],
    [[0,5,4,5],[2,5,2,0]],
    [[4,0,0,0,0,5,4,5],[0,2.5,3,2.5]],
    [[0,0,0,5,4,5,4,2.5,0,2.5],[2,2.5,4,0]],
  ]
  for(let i=0;i<glyphs.length;i++) {
    for(const run of glyphs[i]) {
      const mark=(k:number)=>face(1,(i-2)*.055+(run[k]-2)*.009,.64+run[k+1]*.008,.015)
      for(let j=0;j<run.length-2;j+=2) {
        parts.metal.rod(mark(j),mark(j+2),.0037,0xcdd3d8,6)
      }
    }
  }
  // The short-run 26R enamel is separate from the polished model script.
  // Lean the die and each numeral together along the bumper's curved face.
  const sealAt=(x:number,y:number,d:number)=>face(1,.521+x*.0066+y*.0013,.478+y*.0066,d)
  parts.metal.skin(6,2,(u,v)=>sealAt(-1+23*u,-1+8*v,.004),(_,v)=>v===1?0xd3dadd:0x757975)
  parts.trim.skin(6,1,(u,v)=>sealAt(-.6+22.2*u,-.6+7.2*v,.005),0x111a1e)
  const bars=[
    [0,5,5,6],[0,2.5,5,3.5],[0,0,5,1],[0,1,1.2,2.5],[3.8,3.5,5,5],
    [7,5,12,6],[7,2.5,12,3.5],[7,0,12,1],[7,1,8.2,5],[10.8,1,12,2.5],
    [14,0,15.5,6],[14,5,20,6],[18.5,3.3,20,5],[15.5,2.4,19.3,3.4],
  ]
  for(const [x,y,a,b] of bars)parts.trim.quad(sealAt(x,y,.006),sealAt(a,y,.006),
    sealAt(a,b,.006),sealAt(x,b,.006),x<14?0xf2efe8:0xee3329)
  parts.trim.quad(sealAt(18.4,0,.006),sealAt(20.3,0,.006),
    sealAt(17.9,2.4,.006),sealAt(16,2.4,.006),0xee3329)
}

// The rear spat turns continuously into the diffuser. Its raised inner edge
// forms a return above the exhaust shield instead of ending in a square cut.
function spat({paint,trim,black}:Parts,s:number) {
  const surface=(t:number,v:number):P=>{
    const toBack=step(0,1,t),cut=step(1.34,2,t)
    const low=.123+.025*toBack+.057*cut
    const high=.252+.056*toBack-.017*cut
    const y=lerp(low,high,v)
    const d=.031*(1-step(.229,1,v))-.001*step(.839,1,v)
    if(t<=1)return side(s,lerp(1.6,2.1,t),y,d)
    const u=t-1
    const x=lerp(side(1,2.1,y)[0],.662+.045*(1-v)**2,u*u)
    const p=face(1,s*x,y,d*(1-(1-u)**3))
    return plus(p,[s*d*(1-u*u)**2,0,0])
  }
  const n=26
  paint.skin(n,7,(u,v)=>surface(u*2,v),(_,v)=>v===0?0xb9bfc7:v<.5?0xebecf0:0xffffff)
  const returnAt=(t:number,i:number):P=>{
    const [r,h]=[[.001,.006],[.004,-.005],[.003,-.019],[-.016,-.024],[-.147,-.014]][i]
    const q=step(.936,1.684,t)
    return plus(surface(t,0),[s*r*(1-q),h,r*q])
  }
  trim.skin(n,4,(u,v)=>returnAt(u*2,Math.round(v*4)),(_,v)=>v<=.29?0x343a44:0x141a22)
  black.skin(n,1,(u,v)=>{
    const inside=returnAt(2*u,4)
    return mid(inside,[s*.55,.122,Math.min(2.046,inside[2])],v)
  },seal)
  black.skin(2,6,(u,v)=>plus(surface(0,v),[-s*.198*u,0,-.001]),seal)
  black.skin(2,6,(u,v)=>plus(surface(2,v),[-s*.021*u,0,-.116*u]),graphite)
  for(const k of [0,2]){
    const edge=(i:number)=>returnAt(k,i)
    black.quad(edge(0),edge(1),edge(3),edge(4),seal)
  }
}

function rear(parts:Parts) {
  const { trim, metal,black,plate,ember }=parts
  const z=2.21
  trim.skin(48,8,(u,v)=>{
    const x=(u*2-1)*.829
    const y=lerp(.584+.023*Math.abs(x),.781+.022*Math.abs(x),v)
    return face(1,x,y,.005)
  },0x211e26)
  badge(parts,1,.731,face)
  lettering(parts)
  // Recessed license carrier and a slim top lip shielding two downlights.
  black.box([0,.417,z-.022],[.388,.197,.019],seal)
  const tag:Surface=(u,v)=>[(u-.5)*.346,lerp(.333,.503,v),z+.002-.005*v]
  plate.skin(1,1,tag)
  plateFit(parts,1,tag)
  trim.box([0,.524,z-.009],[.39,.018,.057],0x1f2429)
  for(const s of sides) {
    backlight(parts,s)
    parts.plate.box([s*.11,.515,z+.009],[.058,.004,.014],0xdaceb8)
    // Recessed bumper strip tapers away just above the passive reflector.
    black.skin(20,2,(u,v)=>{
      const t=1-(1-u)**1.41
      const fade=1-t**16
      const y=.414+.008*t+.0086*(v-.5)*fade
      return face(1,s*lerp(.253,.81,t),y,(v===.5?.0046:.0034)*fade)
    },(_,v)=>v===1?0x4b4c52:v===0?0x393d42:0x0d1116)
    reflector(trim,(u,v,d)=>face(1,s*lerp(.651,.806,u),lerp(.311,.347,v)+.02*u,d))
    spat(parts,s)
    for(const x of [.225,.394]) {
      const p=(dx:number):P[]=>[[s*x+dx,.119,1.783],[s*x+dx,.102,2.116],[s*x+dx,.198,2.19],[s*x+dx,.211,1.783]]
      trim.section(p(-.006),p(.006),0x242832)
    }
  }
  // The diffuser curves into the bumper. Its asymmetric cut-out carries the can.
  black.skin(36,7,(u,v)=>{
    const x=(2*u-1)*(.714-.049*step(.363,.961,v))
    const low=.135+.026*Math.abs(x)
    const high=.246+.03*step(.46,.66,Math.abs(x))
    const y=lerp(low,high,v)
    const p=face(1,x,Math.max(.202,y),.015-.012*step(.626,.714,Math.abs(x)))
    return [x,y,p[2]-.082*step(.211,.135,y)]
  },graphite)
  const pipe = (t:number,r:number,angle:number):P=>[-.509-.036*t+Math.cos(angle)*r,.17+.009*t+Math.sin(angle)*r,lerp(1.81,2.303,t)]
  metal.skin(32,1,(u,v)=>pipe(v,.077-.009*v,tau*u),0x95969a)
  // Thin, heat-coloured lip around a deep, black bore.
  metal.skin(32,6,(u,v)=>pipe(.899+.101*v,.069+.002*v,tau*u),
    (_,v)=>[0x837e78,0xbb9576,0x866375,0x5e688c,0x7293aa,0x9ab3b9,0xe4dce1][Math.round(v*6)])
  rolledTip(metal,32,(u,d,r)=>pipe(1+d/.493,r,tau*u),.071,.062)
  black.skin(32,1,(u,v)=>pipe(.742+(.258-.005/.493)*v,.062,tau*u),0x0a090a)
  ember.skin(24,1,(u,v)=>pipe(.818,.063*v,tau*u))
  // Tow loop right of the exhaust.
  metal.rod([.492,.182,2.067],[.492,.19,2.187],.012,0x8e4342)
  trim.rail(22,t=>[.492+.033*Math.sin(t*tau),.157+.034*Math.cos(t*tau),2.189],.0072,0xba3933,6)
}

export function fascia(parts:Parts) {
  rear(parts)
  asterFront(parts)
}
