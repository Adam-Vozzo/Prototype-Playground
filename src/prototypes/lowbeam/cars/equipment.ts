import { Group } from 'three'
import { lerp, releaseGeometry, sides, step, tau } from './loft'
import { face as asterFace } from './panels'
import { face as ibisFace, inlet } from './ibis-panels'
import { IBIS_BODY } from './ibis-spec'
import type { P } from './loft'
import type { Finishes, Parts } from './finishes'

const black=0x161c23
const titanium=0x8ea9bc
const satin=0xbec3c6
const bronze=0xb98a62

function exhaust(parts:Parts,level:number,ibis:boolean) {
  const {trim,metal}=parts
  const outlet=ibis?IBIS_BODY.exhaust:{x:.545,y:.179,z:2.303}
  const face=ibis?ibisFace:asterFace
  const rad=.077+.005*level
  const rim=.007*level
  for(const s of sides){
    if(!ibis&&s>0)continue
    const tube=(u:number,r:number,z:number):P=>[
      s*outlet.x+r*Math.cos(u*tau),outlet.y+r*Math.sin(u*tau),outlet.z+z,
    ]
    const band=(u:number,v:number)=>tube(u,rad-.008*(1-v)**2,lerp(-.116,rim,v))
    const hue=level===1?[0x646c75,0x848d95,0x9ca4aa,0xbcc6d3,0xc7cdd0,0xd4d9da]:
      level===2?[0x352a2a,0x75503b,0x916145,0xc69055,0xd8a966,0xefcea0]:
      [0x3b3330,0xa87555,0x764272,0x4557a8,0x347db8,0x95c9d7]
    metal.skin(24,5,band,(_,v)=>hue[Math.round(v*5)])
    metal.skin(24,1,(u,v)=>tube(u,rad-.009*v,rim+.001*v),0xebe9db)
    trim.skin(24,1,(u,v)=>tube(u,lerp(rad-.009,.062,v),rim+.001-(rim+.005)*v),0x2b2730)
    if(level>1){
      // A stamped horseshoe around the aperture protects the bumper above
      // the hot gas. The twin shields meet below the Ibis plate recess.
      const shield=(t:number,r:number,d:number):P=>{
        const a=lerp(.161,Math.PI-.161,t)
        const x=Math.max(.006,outlet.x+r*Math.cos(a))
        return face(1,s*x,outlet.y+r*Math.sin(a),d)
      }
      const size=ibis?.119:.13
      trim.skin(18,2,(u,v)=>shield(u,lerp(.084,size,v),.028),black)
      metal.skin(18,2,(u,v)=>shield(u,lerp(.091,size-.005,v),.031),level===2?0x65534d:0x465361)
      for(let j=0;j<5;j++){
        const p=shield(.053+.224*j,size-.012,.034)
        metal.pod(p,[.0054,.0054,.0047],satin,.83,6)
      }
    }
  }
}

function frontCore({trim,metal}:Parts,level:number) {
  const hue=[0,satin,bronze,titanium][level]
  const rows=8+2*level
  const depth=.009*level
  for(const s of sides){
    trim.box([s*.171,.262,-2.149],[.342,.146,.008],0x181f24)
    metal.pod([s*.367,.263,-2.143],[.031,.083,.024],hue,.52,10)
    for(let j=0;j<rows;j++){
      const y=lerp(.19,.33,j/(rows-1))
      metal.skin(3,2,(u,v)=>[s*.343*u,y+.007*v,-2.153-.002*Math.sin(Math.PI*v)],
        (u,v)=>v===.5?u===1?hue:satin:0x4b555d)
    }
    for(let j=0;j<7;j++){
      trim.box([s*(.023+.05*j),.261,-2.156],[.004,.145,.003],0x3e464f)
    }
    for(const y of [.18,.342])metal.box([s*.174,y,-2.15],[.348,.011,.012],hue)
    if(level>=2){
      const z=-2.137-depth
      metal.rod([s*.375,.273,z],[s*.426,.271,z+.016],.047,0x8c96a1,12)
      trim.rod([s*.387,.273,z+.003],[s*.413,.272,z+.011],.051,level===2?0xb43820:0x305286,12)
    }
  }
  if(level>=2) {
    // An enamel rating plate mounted in front of the core.
    trim.box([.059,.267,-2.162],[.189,.057,.007],black)
    for(let j=0;j<level;j++){
      const x=.104-j*.032
      metal.quad([x,.248,-2.167],[x+.017,.248,-2.167],[x+.042,.287,-2.167],[x+.025,.287,-2.167],hue)
    }
  }
}

function sideCores({trim,metal}:Parts,level:number) {
  for(const s of sides){
    const hue=[0,satin,bronze,titanium][level]
    const reach=.36+.067*level
    // The cooler follows the recessed inlet, behind the three black leaves.
    const panel=(u:number,v:number,d:number)=>inlet(s,lerp(.887-reach,.944,u),lerp(.132,.878,v),d)
    trim.skin(8,8,(u,v)=>panel(u,v,.012),black)
    const rows=8+level*2
    for(let j=0;j<rows;j++){
      const t=.029+.911*j/(rows-1)
      metal.skin(7,1,(u,v)=>panel(u,t+.022*v,.016),(_,v)=>v?hue:0x4c5356)
    }
    const bend=(u:number,t:number,d:number)=>{
      const end=step(0,.136,t)*step(1,.864,t)
      return panel(u,lerp(-.143,1.134,t),lerp(-.049,d,end))
    }
    for(const i of [0,1]){
      metal.rail(12,t=>bend(i,t,.022),.008,hue,4)
      trim.rail(6,t=>panel(t,i,.018),.012,0x36424b,5)
    }
    if(level>=2){
      metal.rail(16,t=>bend(.048,t,.023),.018,0xa8b0b9,7)
      for(const k of [.164,.739]){
        trim.rail(3,t=>bend(.048,k+.094*t,.023),.02,level===2?0xb33d27:0x285785,7)
        for(const v of [k,k+.091])metal.rail(1,t=>bend(.048,v+.01*t,.023),.022,satin,7)
      }
    }
    if(level===3){
      for(let i=0;i<3;i++){
        trim.rail(12,t=>bend(.347+.252*i,t,.031),.009,0x222e39,5)
      }
    }
  }
}

export type Hardware={
  exhaust(parts:Parts,level:number):void
  cooler(parts:Parts,level:number):void
}

// These are bolt-on meshes sharing the stock materials. Rebuild only the
// active hardware, and only if a purchase or replay changes its level.
export function equipment(root:Group,finishes:Finishes,ibis:boolean,onBuild:(group:Group)=>void,custom?:Hardware) {
  const add=new Group()
  add.name='Performance hardware'
  root.add(add)
  let turbo=0,tyres=0,cooler=0
  const tier=(n:number)=>Math.max(0,Math.min(3,n|0))
  return (upgrades:readonly number[])=>{
    const a=tier(upgrades[0]),b=tier(upgrades[1]),c=tier(upgrades[2])
    if(b!==tyres){
      tyres=b
      finishes.setCompound(tyres)
    }
    if(a===turbo&&c===cooler)return
    turbo=a
    cooler=c
    finishes.setScorch(a/3)
    releaseGeometry(add)
    add.clear()
    if(!turbo&&!cooler)return
    const parts=finishes.batch()
    if(turbo)(custom?.exhaust??exhaust)(parts,turbo,ibis)
    if(cooler)(custom?.cooler??(ibis?sideCores:frontCore))(parts,cooler)
    parts.trim.flush(add)
    parts.metal.flush(add)
    onBuild(add)
  }
}
