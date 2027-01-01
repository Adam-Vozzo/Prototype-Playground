import { face, side } from './panels'
import { asterFront } from './front'
import { badge } from './insignia'
import { lerp, mid, plus, sides, step, tau } from './loft'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'

// Near the outer illuminated surface. Reflect x for the opposite lamp.
// The positions sit a few centimetres proud, so flare sprites clear the lens.
export const TAIL = {x:.55,y:.705,z:2.21} as const
export { HEAD } from './front'

const seal=0x0b1016
const graphite=0x222832
const silver=0xc3c9d2

// Brightwork follows the paint curvature, including the soft rollover at each end.
function backlight(parts:Parts,s:number) {
  const {tail,black,trim}=parts
  const panel=(u:number,v:number,offset:number):P=>{
    const x=lerp(.23-.053*v,.795+.01*v,u)
    const y=lerp(.591+.023*u,.771+.018*u,v)
    return face(1,s*x,y,offset)
  }
  black.skin(27,7,(u,v)=>panel(u,v,.008),0x110e12)
  tail.skin(28,7,(u,v)=>panel(.026+.953*u,.079+.852*v,.012+.003*Math.sin(v*Math.PI)))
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
    return face(1,lerp(edge[0],s*(.795+.01*v),ratio*ratio),y,.007)
  }
  trim.skin(20,5,flank,0x251921)
  tail.skin(16,6,(u,v)=>plus(flank(.064+.876*u,.143+.721*v),[s*.0048,0,.003]),0xffffff,false,undefined,
    (u,v)=>[.87+.068*u,.385+.433*v])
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
  plate.skin(1,1,(u,v)=>[(u-.5)*.346,lerp(.333,.503,v),z+.002-.005*v])
  trim.box([0,.524,z-.009],[.39,.018,.057],0x1f2429)
  for(const s of sides) {
    backlight(parts,s)
    parts.plate.box([s*.11,.515,z+.009],[.058,.004,.014],0xdaceb8)
    // Bolted, recessed bumper strip and amber reflectors.
    black.rail(20,t=>face(1,s*lerp(.253,.811,t),.414+.008*t,.002),.0027,0x31343b)
    trim.skin(8,2,(u,v)=>face(1,s*lerp(.651,.806,u),lerp(.311,.347,v)+.02*u,.003),0x5f1319)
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
  metal.skin(32,1,(u,v)=>pipe(1,.071-.009*v,tau*u),silver)
  black.skin(32,1,(u,v)=>pipe(.742+.257*v,.062,tau*u),0x0a090a)
  ember.skin(24,1,(u,v)=>pipe(.818,.063*v,tau*u))
  // Tow loop right of the exhaust.
  metal.rod([.492,.182,2.067],[.492,.19,2.187],.012,0x8e4342)
  trim.rail(22,t=>[.492+.033*Math.sin(t*tau),.157+.034*Math.cos(t*tau),2.189],.0072,0xba3933,6)
}

export function fascia(parts:Parts) {
  rear(parts)
  asterFront(parts)
}
