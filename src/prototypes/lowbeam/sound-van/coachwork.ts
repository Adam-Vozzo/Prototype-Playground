import { bell, lerp, mid, sides, spline, step, tau } from '../cars/loft'
import type { P } from '../cars/loft'
import { abs, axes, chrome, coal, oxblood, seal } from './finishes'
import type { Parts } from './finishes'

// A horizontal section has a broad flat flank, a swept return and a slight
// bow across the end. Apertures, bumpers and lamps use these same stations.
export const belt=1.062, header=1.811, floor=.155
export const front=spline([[.15,-2.146],[.53,-2.179],[.85,-2.154],[.94,-2.126],
  [1.062,-2.07],[1.328,-1.932],[1.679,-1.721],[1.811,-1.633],[1.887,-1.53]])
const rear=spline([[.15,2.161],[.536,2.194],[1.02,2.181],[1.68,2.132],[1.89,2.105]])
const transverse=spline([[.155,.835],[.197,.862],[.36,.882],[.615,.892],[.801,.895],
  [.975,.888],[1.014,.891],[1.033,.888],[1.050,.876],[1.068,.87],
  [1.146,.866],[1.415,.841],[1.702,.796],[1.811,.772],[1.856,.762],[1.886,.737]])
const wheel=(z:number)=>Math.abs(Math.abs(z)-axes[1])
function width(y:number,z:number) {
  return transverse(y)+.013*bell(wheel(z)/.451)*(1-step(.651,.966,y))
    -.009*step(1.71,2.13,Math.abs(z))
}
export const side=(s:number,z:number,y:number,d=0):P=>[s*(width(y,z)+d),y,z]
const radius=(e:number)=>e<0?.176:.135
const crown=(e:number)=>e<0?.052:.014
export const endZ=(e:number,y:number)=>(e<0?front:rear)(y)-e*(radius(e)+crown(e))
export const edgeX=(e:number,y:number)=>width(y,endZ(e,y))
export function face(e:number,x:number,y:number,d=0):P {
  const r=radius(e),w=edgeX(e,y)-r
  const turn=Math.max(0,(Math.abs(x)-w)/r)
  const d0=crown(e)*(1-Math.min(1,Math.abs(x)/w)**2)
  return [x,y,endZ(e,y)+e*(d+d0+r*Math.sqrt(Math.max(0,1-turn*turn)))]
}
export function capPoint(e:number,s:number,t:number,y:number,d=0):P {
  // Angled samples near the corners avoid a flat facet on the return.
  const a=Math.min(1,t/.66),b=Math.max(0,(t-.66)/.34)*Math.PI/2,r=radius(e)
  const k=(edgeX(e,y)-r)*a+r*Math.sin(b)
  const p=face(e,s*k,y,d*Math.cos(b))
  p[0]+=s*d*Math.sin(b)
  return p
}

const contour=spline([[0,.682],[.123,.674],[.221,.638],[.3,.566],[.347,.461],[.366,.345],[.371,.221],[.373,floor]])
export const arch=(z:number)=>contour(wheel(z))
const crest=[.373,.371,.366,.359,.347,.33,.3,.262,.221,.178,.123,.065,0]
const distances=[...crest.map(v=>-v),...crest.slice(0,-1).reverse()]
const lowerRows=[.742,.815,.916,.972,1.002,1.014,1.033,1.05,belt]
function flank({paint,trim,metal}:Parts,s:number) {
  const zs=[-1.79,-.795,-.674,-.64,-.53,-.28,0,.27,.48,.68,.805,1.827,1.913]
  for(const z of axes)for(const d of distances)zs.push(z+d)
  zs.sort((a,b)=>a-b)
  const steps=zs.length+1
  const at=(i:number,j:number):P=>{
    const z=zs[i-1]
    const bottom=z===undefined?floor:arch(z)
    const h=j<8?lerp(bottom,.742,j/8):lowerRows[j-8]
    return side(s,i===0?endZ(-1,h):i===steps?endZ(1,h):z,h)
  }
  const normal=([,y,z]:P):P=>[s,500*(width(y-.001,z)-width(y+.001,z)),500*(width(y,z-.001)-width(y,z+.001))]
  paint.skin(steps,16,(u,v)=>at(Math.round(u*steps),Math.round(v*16)),(_,v)=>v<.12?0xcdc9c9:0xffffff,s>0,normal)

  for(const z of axes) {
    const n=distances.length-1
    const lip=(u:number,w:number,depth:number)=>{
      const t=distances[Math.round(u*n)],height=contour(Math.abs(t))
      const f=Math.min(1,Math.abs(t)/.35)
      return side(s,z+t+Math.sign(t)*f*w,height+w*(1-f**3),depth)
    }
    trim.skin(n,5,(u,v)=>{
      const [w,d]=[[.039,-.006],[.036,.007],[.03,.016],[.009,.02],[0,.015],[0,-.042]][Math.round(v*5)]
      return lip(u,w,d)
    },(_,v)=>v<.4?0x38424e:v<.91?abs:coal)
    trim.skin(n,1,(u,v)=>mid(lip(u,0,-.041),lip(u,0,-.364),v),coal)
    trim.skin(n,1,(u,v)=>{
      const p=lip(u,0,0)
      return [s*(.597+.013*v),lerp(.148,p[1]+.003,v),p[2]]
    },coal)
    for(const end of sides) {
      trim.skin(2,3,(u,v)=>[s*(.52+.29*u),.159+v*.297,z+end*(.372-.025*v*v)],coal)
    }
    // Flexible mud guards are bolted to the rear return only.
    trim.box([s*.776,.17,z+.389],[.198,.184,.022],seal,.042)
    metal.box([s*.776,.195,z+.403],[.161,.015,.005],0x777b80)
  }
  const span=(u:number,h:number,d:number)=>side(s,lerp(-.902,.902,u),h,d)
  const bottom=[[.305,-.005],[.278,.011],[.238,.014],[.19,.023],[.147,.016],[.14,-.02],[.155,-.102]]
  paint.skin(9,6,(u,v)=>{
    const [h,d]=bottom[Math.round(v*6)]
    return span(u,h,d)
  },(_,v)=>v<.55?0xeeeeef:0x9d9fa2)
  const heights=[.373,.369,.356,.306,.289,.279]
  trim.skin(12,5,(u,v)=>{
    const i=Math.round(v*5)
    return span(u,heights[i],[-.002,.012,.022,.025,.016,-.003][i])
  },(_,v)=>v<.4?0x343b45:abs)
  metal.skin(12,1,(u,v)=>span(u,.319+.013*v,.0265),oxblood)
  for(const k of [0,1]){
    trim.skin(2,1,(u,v)=>span(k,lerp(heights[5],heights[0],v),u*.024),abs)
  }
}

function lowerFace({paint}:Parts,e:number) {
  const heights=[floor,.217,.295,.381,.456,.515,.54,.614,.733,.82,.882,.94,1.002,1.014,1.033,1.05,belt]
  for(const s of sides){
    const rows=e>0?6:heights.length-1
    paint.skin(e>0?16:24,rows,(u,v)=>{
      const y=heights[Math.round(v*rows)]
      return capPoint(e,s,e>0?.66*u:u,y)
    },0xffffff,e*s<0)
    if(e>0) {
      paint.skin(12,heights.length-1,(u,v)=>{
        const y=heights[Math.round(v*(heights.length-1))]
        return capPoint(e,s,.66+.34*u,y)
      },0xffffff,s<0)
      // The bench and open frame start where the load sill ends.
      paint.skin(2,10,(u,v)=>{
        const y=heights[6+Math.round(v*10)]
        return face(e,s*lerp(.714,edgeX(e,y)-radius(e),u),y)
      })
    }
  }
}

function bumper({trim,metal,paint}:Parts,e:number) {
  const bands=[[.543,-.013],[.537,.025],[.516,.068],[.501,.089],[.474,.094],[.394,.092],[.368,.079],[.354,.019],[.356,-.006]]
  const p=(s:number,u:number,y:number,d:number):P=>{
    const a=Math.max(0,(u-.66)/.34)*Math.PI/2
    const r=capPoint(e,s,u,y,d)
    r[0]-=s*Math.max(d-.025,0)*Math.sin(a)
    return r
  }
  for(const s of sides) {
    trim.skin(24,8,(u,v)=>{
      const [y,d]=bands[Math.round(v*8)]
      return p(s,u,y,d)
    },(_,v)=>v<.4?0x394352:v>.76?seal:abs)
    metal.skin(24,1,(u,v)=>p(s,u,.419+.013*v,.095),oxblood)
    const low=[[.363,.005],[.333,.023],[.242,.034],[.184,.025],[.151,.014],[.149,-.013]]
    paint.skin(24,5,(u,v)=>{
      const [h,d]=low[Math.round(v*5)]
      return p(s,u,h,d)
    },(_,v)=>v<.65?0xeaeafa:0xa5a4ad)
    trim.skin(24,3,(u,v)=>{
      const [h,d]=[[.176,.018],[.155,.034],[.132,.023],[.139,-.081]][Math.round(v*3)]
      return p(s,u,h,d)
    },seal)
    // Return to the wheel arch. Include the small increase in plan width
    // through the bumper without leaving an exposed open end.
    const anchor=(y:number,d:number)=>p(s,1,y,d)
    const to=(q:P,y:number,d:number,u:number)=>mid(q,side(s,e*1.668,y,d),u)
    trim.skin(7,8,(u,v)=>{
      const [y,d]=bands[Math.round(v*8)]
      return to(anchor(y,d),y,Math.min(d,.024),u)
    },(_,v)=>v<.4?0x394352:v>.76?seal:abs)
    metal.skin(7,1,(u,v)=>to(anchor(.419+.013*v,.095),.419+.013*v,.026,u),oxblood)
    paint.skin(6,5,(u,v)=>{
      const [y,d]=low[Math.round(v*5)]
      return to(anchor(y,d),y,Math.min(d,.02),u)
    },0xe1e3e6)
    trim.skin(6,2,(u,v)=>to(anchor(.132+.035*v,.023),.132+.035*v,.023,u),seal)
  }
}

function doorwork({trim,metal,ink}:Parts,s:number) {
  const seam=(a:number,b:number,path:(v:number)=>number,n=13)=>trim.rail(n,u=>{
    const y=lerp(a,b,u)
    return side(s,path(y),y,.002)
  },.0034,coal)
  const f=(y:number)=>endZ(-1,y)+.013
  const b=(y:number)=>-.687+.017*step(.48,.8,y)
  seam(.54,belt,f)
  seam(.38,header,b,24)
  trim.rail(6,u=>side(s,lerp(-.878,-.687,u),.38,.002),.003,coal)
  trim.rail(5,u=>side(s,lerp(f(.545),-1.638,u),.545,.003),.003,coal)
  if(s<0){
    seam(.38,header,()=>-.582,22)
    seam(.38,header,y=>.814+.05*step(.64,.82,y),22)
    trim.rail(13,u=>side(s,lerp(-.582,.814,u),.381,.003),.003,coal)
    trim.pod(side(s,-.486,.901,.003),[.011,.082,.032],seal,.42,12)
    metal.pod(side(s,-.486,.899,.013),[.012,.065,.013],0x7e858c,.4,9)
    const track=(u:number,v:number,d:number)=>side(s,.865+1.095*u,.82+.042*v+.016*step(.0,.084,u),d)
    trim.skin(18,3,(u,v)=>track(u,v,.005+.006*v),coal)
    metal.skin(18,1,(u,v)=>track(u,.85+.2*v,.014),0x74797c)
    for(const u of [0,1])trim.skin(1,1,(a,v)=>track(u,v,.013*a),abs)
  }else{
    trim.rail(30,u=>{
      const t=tau*u,q=(a:number)=>Math.sign(a)*Math.abs(a)**.32
      return side(s,.659+.087*q(Math.cos(t)),.546+.071*q(Math.sin(t)),.003)
    },.0031,coal)
  }
  trim.pod(side(s,-.797,.963,.004),[.015,.035,.095],seal,.48,12)
  metal.pod(side(s,-.797,.975,.016),[.013,.016,.082],0x757a7e,.48,12)
  metal.rod(side(s,-.728,.906,0),side(s,-.728,.906,.009),.011,chrome,9)
  trim.rod(side(s,-.728,.906,.009),side(s,-.728,.906,.01),.006,seal,8)
  ink.ink('badge',6,2,(u,v)=>side(s,-1.306-s*(u-.5)*.354,.917+.083*(v-.5),.003),[.085])
}

export function coachwork(parts:Parts) {
  for(const s of sides) {
    flank(parts,s)
    lowerFace(parts,s)
    bumper(parts,s)
    doorwork(parts,s)
  }
}
