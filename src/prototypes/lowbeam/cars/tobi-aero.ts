import { Group } from 'three'
import { lerp, mid, sides } from './loft'
import type { P } from './loft'
import type { Finishes, Parts, Wing } from './finishes'
import { abs, ends, face, iron, red, rubber, side } from './tobi-panels'
import { stamp } from './tobi-finish'

function splitter({paint,black,trim,metal,plate}:Parts) {
  // One wraparound moulding joins the lower grille to both wheel arches.
  // The upper fold slips under the bumper, the lowest returns under the tray.
  const rows=[
    [.158,-.007],[.153,.012],[.144,.033],[.099,.077],[.095,.086],
    [.094,.1],[.089,.108],[.079,.103],[.079,-.115],
  ]
  const front=(q:number,i:number):P=>{
    const [h,d]=rows[i],y=h+.009*q**10
    const p=face(-1,side(q,ends[0],y)[0],y,d*(1-q**12))
    p[0]+=q**5*d*.795
    return p
  }
  const edge=(s:number,u:number,i:number):P=>{
    const [h,d]=rows[i]
    return side(s,lerp(ends[0],-1.518,u),h+.009+.012*u*u,d*(.795-.219*u))
  }
  for(const batch of [paint,black]){
    const k=batch===paint?0:4
    const shade=k?rubber:0xffffff
    batch.skin(40,4,(u,v)=>front(2*u-1,k+Math.round(v*4)),shade)
    for(const s of sides){
      batch.skin(5,4,(u,v)=>edge(s,u,k+Math.round(v*4)),shade)
      batch.skin(1,4,(u,v)=>{
        const p=edge(s,1,k+Math.round(v*4))
        p[0]=lerp(p[0],.711*s,u)
        return p
      },shade)
    }
  }
  // The enamel trim badge sits flush on the sloping central facet.
  stamp(plate,'rating',(u,v)=>{
    const q=lerp(.239,.068,u)
    const p=mid(front(q,3),front(q,2),.052+.901*v)
    p[2]-=.002
    return p
  },5,1)
  for(const s of sides){
    // Bolt-on stays with wide feet on the bumper and splitter.
    const top=face(-1,s*.415,.236,.009)
    const foot=front(s*.623,4)
    foot[2]-=.004
    black.pod(top,[.019,.012,.013],abs,.56,8)
    trim.pod(foot,[.021,.012,.009],iron,.39,8)
    metal.rod(top,foot,.0046,0x9b9187,7)
    for(const t of [.09,.81])trim.rod(mid(top,foot,t),mid(top,foot,t+.1),.007,iron,7)

    // The two little pressure vanes are folded ABS sections. Each inboard
    // chord runs into the bumper, with a red edge only on the longer vane.
    for(const tier of [0,1]){
      const outer=[[.682,-1.755],[.756,-1.747],[.813,-1.697],[.846,-1.602],[.788,-1.533]]
      const vane=(u:number,v:number,h:number):P=>{
        const y=.174+.062*tier+.048*u*u
        const [x,z]=outer[Math.round(4*u)]
        const a=mid(face(-1,s*.656,y,-.009),side(s,-1.535,y,-.019),u)
        const b:P=[s*(x-.017*tier*u),y+.013+.01*u,z+.009*tier]
        const p=mid(a,b,v)
        p[1]+=h
        return p
      }
      for(const h of [0,.011])black.skin(4,2,(u,v)=>vane(u,v,h),abs)
      black.skin(4,1,(u,v)=>vane(u,1,.011*v),rubber)
      for(const u of [0,1])black.skin(2,1,(v,k)=>vane(u,v,.011*k),abs)
      if(tier===0)trim.rail(4,t=>vane(t,1,.009),.0025,red)
    }
  }
}

function touringTrim(parts:Parts) {
  const {paint,trim,black}=parts
  for(const s of sides){
    const skirt=(u:number,v:number):P=>{
      const z=lerp(-.766,.857,u)
      const end=.047*(u**7+.75*(1-u)**7)
      const [h,d]=[[.205+end,.004],[.19+end,.028],[.149+end,.055],
        [.124,.069+end*.23],[.097,.075+end*.23],[.091,.023]][Math.round(v*5)]
      return side(s,z,h,d)
    }
    paint.skin(20,5,skirt,(_,v)=>v>.75?0xb5bcc4:0xffffff)
    black.skin(22,2,(u,v)=>{
      const [x,,z]=skirt(u,.8)
      return [x+s*.011*Math.sin(Math.PI*v),.099-.015*v,z]
    },rubber)
    trim.rail(20,t=>skirt(t,.604),.004,red)
    for(const k of [0,1]) {
      paint.skin(5,1,(u,v)=>{
        const [x,y,z]=skirt(k,u)
        return [lerp(x,.71*s,v),y,z]
      })
    }
  }
  splitter(parts)
}

export function tobiAero(kind:Wing,finishes:Finishes) {
  const group=new Group()
  group.name=kind==='touring'?'Tobi / Touring pack':'Tobi / '+kind
  const parts=finishes.batch()
  const {black,paint,trim,metal,stop}=parts
  const race=kind==='circuit',works=kind==='touring',clean=kind==='clean'
  const width=race?.717:works?.666:.592
  const z=clean?1.265:race?1.507:works?1.459:1.394
  const y=clean?1.294:race?1.438:works?1.365:1.322
  const profile=[[0,-.019],[0,.007],[.136,.022],[.8,.036],[1,.038],[1,.009],[.892,.002],[.39,-.018],[0,-.019]]
  const panel=(q:number,t:number):P=>{
    const [a,h]=profile[Math.round(t*(profile.length-1))]
    const crown=(race?.018:-.034)*q*q+(works?.041:0)*q**8
    return [width*q,y+h+crown-(1-a)*(works?.058:.021),
      z-(1-a)*(clean?.113:.286)-.034*q*q]
  }
  const foil=race||clean?trim:paint
  const shade=race?0x2d3240:clean?abs:0xffffff
  foil.skin(26,8,(u,v)=>panel(2*u-1,v),shade)
  for(const s of sides){
    const loop=profile.slice(0,-1).map((_,i)=>panel(s,i/8))
    foil.section(loop,loop.map(([x,y,z])=>[x+.009*s,y,z]),shade)
    if(!clean) {
      const post=(d:number):P[]=>[
        [.481*s+d,1.288,1.094],[.481*s+d,1.231,1.23],
        [.476*s+d,y-.024,z-.093],[.476*s+d,y-.034,z-.222],
      ]
      black.section(post(-.019),post(.019),abs)
    }
    if(race||works) {
      const fin=(k:number):P[]=>[
        [s*(width+k),y-.08,z-.297],[s*(width+k),y+.018,z-.282],
        [s*(width+k),y+.096,z-.012],[s*(width+k),y+.041,z+.011],
        [s*(width+k),y-.064,z-.069],
      ]
      const edge=works?paint:trim
      edge.section(fin(-.008),fin(.008),works?0xf5f5f6:abs)
      for(const h of [.083,.196])
        metal.pod([s*(width+.009),y+.015,z-h],[.005,.007,.007],iron,.8,6)
    }
  }
  black.box([0,y+.021,z+.004],[.379,.029,.016],rubber)
  stop.box([0,y+.021,z+.013],[.346,.019,.006],0xffffff)
  if(works) {
    touringTrim(parts)
    // A second, lower blade directs air cleanly across the tailgate.
    trim.skin(26,3,(u,v)=>{
      const x=(u-.5)*1.32
      return [x,1.273+.023*v-.012*x*x,1.255+.136*v]
    },abs)
    trim.rail(15,t=>[lerp(-.609,.609,t),1.297-.012*(2*t-1)**2,1.393],.004,red)
  }
  for(const part of Object.values(parts))part.flush(group)
  return group
}

export function tobiTouring(finishes:Finishes){return tobiAero('touring',finishes)}
