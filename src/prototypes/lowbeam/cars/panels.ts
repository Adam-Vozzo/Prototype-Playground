import { underfloor } from './underfloor'
import { bumperJoint, foldedGap } from './shut-line'
import { sillEnd, wheelHouse } from './wheel-house'
import type { HoodCuts } from './hood-cut'
import { bell, lerp, plus, sides, spline, step } from './loft'
import type { P, XY } from './loft'
import type { Parts } from './finishes'
import type { Cut, DoorCuts } from './door-cut'
import { doorPull } from './door-pull'
import { runningGear } from './wheel-angles'

const datum=runningGear[0].body
export const axles = [datum.frontZ,datum.rearZ] as const
export const wheelY = datum.tyreRadius
const aft = 2.10
const archR = .351
const archSteps = 28
const seam = 0x121418
const edge = 0x292d33
const width = spline([[-2.1,.818],[-1.94,.856],[-1.63,.889],[-1.34,.900],[-.92,.874],[-.51,.858],
  [.01,.852],[.45,.86],[.78,.885],[1.27,.915],[1.57,.908],[1.89,.872],[2.1,.836]])
const ridge = spline([[-2.1,.638],[-1.96,.681],[-1.51,.746],[-1.03,.787],[-.68,.797],
  [.1,.811],[.67,.845],[1.25,.891],[1.76,.892],[1.96,.884],[2.1,.872]])
const floor = spline([[-2.1,.108],[-1.85,.116],[-1.36,.132],[-.79,.128],[.6,.123],[1.6,.154],[1.95,.179],[2.1,.203]])
const bumper = spline([[.15,2.135],[.207,2.166],[.24,2.175],[.27,2.196],[.36,2.227],[.47,2.243],
  [.53,2.248],[.567,2.24],[.59,2.196],[.62,2.18],[.79,2.158],[.85,2.149],[.89,2.121]])
const nose = spline([[.1,2.25],[.14,2.241],[.165,2.215],[.32,2.218],[.39,2.24],[.428,2.23],[.45,2.191],[.55,2.172],[.612,2.141],[.65,2.113]])

const flare = (z:number) => bell((Math.abs(z+.05)-1.29)/.43)
export const edgeY = (z:number) => ridge(z)-.061 + .013*flare(z)
function sweep(q:number) {
  // Rounded bumper corners meet the side panel tangentially in plan.
  return .33*(1-q*q)+.67*Math.sqrt(Math.max(0,1-q**6))
}
const archDist = (z:number,y:number) => Math.hypot(Math.abs(z+.05)-1.29,Math.max(0,y-wheelY))
function sideX(z:number,y:number) {
  const line = ridge(z)-.145
  const arch = (.022+.009*step(-.903,-1.06,z)*step(.31,.534,y))*bell((archDist(z,y)-.363)/.079)
  return width(z) + arch - .035*step(.49,.13,y)
     - .033*Math.pow(step(line-.02, edgeY(z)+.044,y),2)
     + .003*bell((line-y)/.039) - .009*bell((y-.242)/.058)
}
export function side(s:number,z:number,y:number,d=0): P {
  return [s*(sideX(z,y)+d),y,z]
}

// The central hood and rear deck roll down into the wings. The ends curve
// forward in plan, so the same functions also locate the lamp buckets.
export function deck(u:number,z:number,lift=0): P {
  const q=Math.abs(u), haunch=flare(z)
  const y=ridge(z)-.026*q*q-.035*q**27 + haunch*(.013*q*q + .019*bell((q-.832)/.14)*step(1,.86,q))
    + .007*bell((q-.61)/.07)*step(-.84,-1.28,z)*step(-2.1,-1.83,z)
  const x=u*sideX(z,edgeY(z))
  const end=step(1.68,aft,Math.abs(z))
  const curve=(z<0?2.135:2.14)-aft
  return [x,y+lift,z+Math.sign(z)*end*curve*sweep(q)]
}
export function asterLid(q:number,t:number):P{
  return deck(q*lerp(.82,.74,t),lerp(-.855,-2.035+.024*(1-q*q),t))
}

export function face(s:number,x:number,y:number,d=0): P {
  const q = Math.min(1,Math.abs(x)/sideX(s*aft,y))
  const shape = s>0 ? bumper(y) : nose(y)
  const recess = s>0 ? .052*step(.262,.204,Math.abs(x))*step(.287,.333,y)*step(.561,.517,y) : 0
  const z = aft+(shape-aft)*sweep(q)-recess
  return [x,y,s*(z+d)]
}

function skirt(parts:Parts,s:number) {
  const { paint, black } = parts
  const fill = (x:number,y:number,z:number) => [s*x,y,z] as P
  const rails:XY[]=[[.808,.226],[.839,.221],[.856,.211],[.863,.193],[.882,.157],[.889,.136],[.888,.118],[.866,.107],[.788,.107]]
  const form=(u:number,i:number)=>{
      const [x,y]=rails[i]
      const z=lerp(-.982,.88,u)
      const scoop=Math.pow(2*u-1,6)
      return fill(x+.024*scoop,y+.031*step(.75,1,u)*step(.128,.218,y),z)
  }
  paint.skin(20,rails.length-1,(u,v)=>form(u,Math.round(v*(rails.length-1))),(_,v)=>v>.68?0xdadade:0xffffff)
  for (const u of [0,1]) {
    const loop = rails.map((_,i)=>form(u,i))
    black.section(loop,loop.map(p=>plus(p,[0,0,(u*2-1)*.003])),0x171e23)
    sillEnd(black,s,u?.891:-.991,.925,.094,form(u,0)[2])
  }
  black.skin(20,1,(u,v)=>plus(form(u,6),[s*(.009+(2*u-1)**4*.004),-.004-.019*v,0]),edge)
  black.box([s*.814,.116,-.049],[.138,.036,1.861],edge)
}

function openings(parts:Parts,s:number) {
  const { paint, black } = parts
  for (const z0 of axles) {
    const front=z0===axles[0],fold=front?.009:.017
    // Separate, rolled cut line, return flange and dark inner wheel tub.
    const rim = (t:number,r:number,depth:number):P => {
      const a=(t-.5)*Math.PI
      const z=z0+r*Math.sin(a), y=wheelY+r*Math.cos(a)
      return side(s,z,y,depth)
    }
    paint.skin(archSteps,2,(u,v)=>rim(u,archR+.022*v,.003+.004*Math.sin(v*Math.PI)),0xffffff)
    paint.skin(archSteps,1,(u,v)=>rim(u,archR-.005*v,.004-fold*v),0xdfdee1)
    wheelHouse(black,s,front,archSteps,u=>rim(u,archR-.005,.004-fold),
      (end,v)=>side(s,z0+end*archR,lerp(floor(z0+end*archR),wheelY,v)),0x0c1117)
    for (const dir of sides) {
      const z0edge = z0 + dir*archR
      paint.skin(1,7,(u,v)=>side(s,z0edge+.022*dir*u,lerp(floor(z0edge),wheelY,v),.003),0xf3f3f2)
    }
  }
}

export const lower=.223
export function doorZ(end:number,t:number) {
  return (end<0?-.851:.618)-end*(.015*Math.sin(Math.PI*t)+.074*t**6)
}
const gate:Cut={
  planes:[(_,y)=>y-lower,...sides.map(end=>(_:number,y:number,z:number)=>{
    const t=1-Math.max(0,Math.min(1,(y-lower)/(edgeY(z)-lower)))
    return end*(doorZ(end,t)-z)
  })],
  inside:'leaf',
}

// Put the last knot close to the roll without smoothing out the swage.
const flankRow=(v:number)=>v+.049*(1-v**30)*v**6
// Longitudinal stations join the fender and shoulder at each wheel arch.
function sidesAndDeck(parts:Parts,s:number,cuts:DoorCuts,hood:HoodCuts) {
  const right=cuts.right(s)
  const { paint, black } = parts
  const runs: [number,number,number][] = [
    [-aft,axles[0]-archR,10],
    [axles[0]+archR,axles[1]-archR,24],
    [axles[1]+archR,aft,10],
  ]
  // The fenders share the same differential normal across each arch cut. A
  // triangulated normal along the vertical return gives a false crease in reflections.
  const normal=([,y,z]:P):P=>{
    const h=.0002
    return [s, (sideX(z,y-h)-sideX(z,y+h))/(2*h), (sideX(z-h,y)-sideX(z+h,y))/(2*h)]
  }
  const stations: [number,number][]=[]
  for (let i=0;i<runs.length;i++) {
    const [a,b,n] = runs[i]
    for (let k=0;k<=n;k++) {
      if (i>0 && k===0 || i<2 && k===n) continue
      const z=lerp(a,b,k/n)
      stations.push([z,wheelY])
    }
    const panel=()=>paint.skin(n,6,(u,v)=>{
      const z=lerp(a,b,u)
      return side(s,z,lerp(floor(z),wheelY,v))
    },(_,v)=>v<.5?0xd5d5d7:0xf5f5f8,s>0,normal)
    if(i===1)right(gate,panel)
    else panel()
    if (i<2) {
      for(let k=0;k<=archSteps;k++) {
        const angle=(k/archSteps-.5)*Math.PI
        stations.push([axles[i]+archR*Math.sin(angle),wheelY+archR*Math.cos(angle)])
      }
    }
  }
  const resolve = (u:number) => stations[Math.round(u*(stations.length-1))]
  right(gate,()=>paint.skin(stations.length-1,13,(u,v)=>{
    const [z,minY]=resolve(u)
    const y=lerp(minY,edgeY(z),flankRow(v))
    return side(s,z,y)
  },(_,v)=>v===0?0xf5f5f8:0xfcfcfe,s>0,normal))
  const waistRow=paint.vertexCount-stations.length
  // Preserve the belt under the side seals. The closed car needs the same
  // open footwell as the boarding model so both wrists can pass below.
  const shoulder:Cut={
    planes:[(_,__,z)=>z+.851,(_,__,z)=>.618-z,(x,_,z)=>x*s-deck(.897,z)[0]],
    inside:s>0?'leaf':'frame',outside:['frame','frame','omit'],
  }
  hood.panel('leaf',()=>cuts.mark(shoulder,()=>paint.skin(stations.length-1,17,(u,v)=>{
    const [z]=resolve(u)
    const q=1-(1-v)**1.46
    return deck(s*q,z)
  },0xffffff,false,undefined,undefined,(i,j)=>j<13&&stations[i][0]>=-.851&&stations[i+1][0]<=.618)))
  paint.joinRows(waistRow,stations.length)
  cuts.mark('omit',()=>black.box([s*.502,.262,0],[.042,.222,4.016],0x101319))
}

function valance(parts: Parts, end: number) {
  const { black } = parts
  const minY=floor(end*aft)
  // Front panels and their inset returns are constructed together in front.ts.
  bumperJoint(parts,{
    z:end*aft,y:end>0?.585:.439,drop:.021,axle:axles[end>0?1:0],hub:wheelY,radius:archR,face,flank:side,
  },end>0?{columns:52,rows:36,floor:minY,deck,tint:v=>v<.1?0xd8d8da:0xffffff}:undefined)
  // End the splash shield at the wheel-house return. A full-width floor
  // through the tyre would expose a bright horizontal edge inside the arch.
  const inner=end>0?axles[1]+archR+.005:axles[0]-archR-.005
  black.skin(32,1,(u,v)=>{
    const q=Math.sin((u-.5)*Math.PI)
    const p=face(end,q*sideX(end*aft,minY),minY)
    return [p[0],minY,lerp(p[2],inner,v)]
  },0x101319)
}

function coachLines(parts:Parts,s:number,cuts:DoorCuts,hood:HoodCuts) {
  const right=cuts.right(s)
  const { black,trim } = parts
  const seamAt=(z:number,y:number)=>side(s,z,y,.002)
  const door=(emit:()=>void)=>right('leaf',emit)
  const lid=(emit:()=>void)=>hood.mark('leaf',emit)
  for (const end of sides) {
    // Meet the skin at the same height on each row so even a deeply
    // pressed door won't swallow the shut line at the lip of a dent.
    const top=edgeY(doorZ(end,0))
    foldedGap(parts,17,(u,h,d)=>{
      const i=Math.round(u*17)
      const y=i<13?lerp(wheelY,top,flankRow(1-i/13)):lerp(wheelY,lower,(i-13)/4)
      const t=(top-y)/(top-lower)
      const z=doorZ(end,t)-end*h
      return side(s,z,lerp(edgeY(z),lower,t)+h*t**18,d+.00049*Math.sin(t*Math.PI))
    },door)
    foldedGap(parts,8,(t,h,d)=>{
      const bend=step(0,.37,t)
      const p=deck(s*lerp(1,.882,t),doorZ(end,0)-end*h,d*bend)
      p[0]+=s*d*(1-bend)
      return p
    },door)
  }
  foldedGap(parts,14,(t,h,d)=>side(s,lerp(doorZ(-1,1)+h,doorZ(1,1)-h,t),lower+h,d),door)
  foldedGap(parts,22,(t,h,d)=>plus(asterLid(s*(1-h/.666),t),[0,d,0]),lid)
  foldedGap(parts,14,(t,h,d)=>plus(asterLid(s*t*(1-h/.666),1-h/1.16),[0,d,0]),lid)
  foldedGap(parts,12,(t,h,d)=>deck(s*(lerp(.828,.808,t)-h/.865),lerp(1.57,2.1,t),d))
  // Recessed handle with a painted hinged pull and small chrome key cylinder.
  right('leaf',()=>doorPull(parts,(z,y,d)=>side(s,.435+z,.703+y,d),0))
  // Fold the upper edge of each fender outlet over a dark return.
  for(let i=0;i<2;i++) {
    const y=.44+.064*i
    const slot=(u:number,v:number,out:number)=>side(s,lerp(-.948,-.874,u)-.004*v,y+.034*v+.012*u,out)
    black.skin(5,2,(u,v)=>slot(u,v,.006),0x0d1016)
    for(const k of [0,1]){
      trim.skin(1,2,(u,v)=>slot(k,v,.003+.006*u),0x303741)
      trim.skin(5,1,(u,v)=>slot(u,k,.002+.006*v),0x1c2229)
    }
    trim.skin(5,3,(u,v)=>slot(u,.56+.47*v,.008+.005*Math.sin(Math.PI*v)),
      (_,v)=>v===0?0x161d24:v<.61?0x707883:0x393e41)
  }
  if (s<0) {
    // Fuel filler is on the kerb side only.
    black.rail(28,t=>{
      const a=t*Math.PI*2
      const f=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),.45)
      return seamAt(1.781+.086*f(Math.cos(a)),.681+.068*f(Math.sin(a)))
    },.0029,seam)
  }
}

export function panels(parts: Parts,cuts:DoorCuts,hood:HoodCuts) {
  for (const s of sides) {
    sidesAndDeck(parts,s,cuts,hood)
    openings(parts,s)
    skirt(parts,s)
    // Close the underside and the return ahead of the rear tyre. The road
    // reflection sees these faces even at a steep steering angle.
    parts.black.skin(1,1,(u,v)=>[s*lerp(.591,.829,u),.115,lerp(-.984,.884,v)],0x101318)
    parts.black.skin(1,1,(u,v)=>[s*lerp(.641,.818,u),.115+.104*v,.882],0x101318)
    valance(parts,s)
    coachLines(parts,s,cuts,hood)
  }
  underfloor(parts,0)
}
