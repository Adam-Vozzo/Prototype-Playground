import { bonnet, face, outside, shadow, smoke } from './rival-form'
import { lerp, mid, plus, sides, tau } from './loft'
import type { P } from './loft'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'

// These broad changes to the outline follow each challenger onto the road.
// The parked variants also get their fasteners, cut-outs and smaller trim.
function ferry({main,trim,flash,lamps}:RivalParts,close:boolean) {
  const nose=(u:number,y:number,d:number):P=>{
    const x=(2*u-1)*.853
    return [x,y+.031*(2*u-1)**8,-2.359+.184*(2*u-1)**6-d]
  }
  const n=close?22:10
  trim.skin(n,1,(u,v)=>nose(u,.119+.042*v,.016-.008*v),shadow)
  main.skin(n,1,(u,v)=>mid(nose(u,.162,.009),face(-1,(2*u-1)*.844,.215),v))
  flash.skin(n,1,(u,v)=>nose(u,.137+.011*v,.017),0xf7dc98)
  for(const s of sides) {
    trim.box([.397*s,.219,-2.316],[.035,.159,.094],smoke,-.294)
    flash.box([.397*s,.203,-2.362],[.024,.074,.011],0xe7c891,-.294)
    const lamp=(t:number,r:number,d:number):P=>[
      s*(.313+r*Math.cos(t*tau)),.313+r*Math.sin(t*tau),-2.343-d,
    ]
    trim.skin(close?22:9,1,(u,v)=>lamp(u,.079,.016-.082*v),shadow)
    flash.skin(close?22:9,1,(u,v)=>lamp(u,.079-.011*v,.016),0xebe1bc)
    lamps.skin(close?22:9,1,(u,v)=>lamp(u,.069*v,.018),(_,v)=>v?0xd96c13:0xffe092)
    if(close) {
      for(let i=-3;i<=3;i++){
        const y=i*.016,h=Math.sqrt(.068*.068-y*y)
        trim.rod([s*.313-h,.313+y,-2.364],[s*.313+h,.313+y,-2.364],.0022,smoke,4)
      }
      for(let i=0;i<4;i++)trim.rod(lamp(i/4,.074,.016),lamp(i/4,.074,.019),.003,smoke,6)
      const pad=face(-1,s*.697,.151,.017)
      trim.rod(pad,plus(pad,[.054*s,.093,-.069]),.007,smoke,6)
    }
  }
}

function vented({main,trim,flash}:RivalParts,close:boolean) {
  // A pressed return along each cheek of the scoop runs down to the bonnet.
  // The recess narrows at the corners, with two fins set behind the rolled lip.
  const shell=(q:number,v:number):P=>{
    const z=lerp(-1.812,-1.072,v)+(.012*q*q+.067*q**10)*(1-v)
    const p=bonnet(q*(.451+.044*v),z)
    const crown=.116*(1-v)**1.46*(1-.159*q*q-.829*q**14)
    return plus(p,[0,.004+crown,0])
  }
  const n=close?18:8,m=close?8:4
  const bias=(u:number)=>.551*(2*u-1)+.449*Math.sin((u-.5)*Math.PI)
  main.skin(n,m,(u,v)=>shell(bias(u),v))
  const flange=(q:number,t:number):P=>{
    const [x,y,z]=shell(q,0)
    return [x,lerp(y,bonnet(q*.451,z)[1]+.003,t),z+.013*Math.sin(t*Math.PI)]
  }
  const throat=(u:number,v:number,r=0):P=>{
    const q=(2*u-1)*(.85-.048*(2*v-1)**4)
    return plus(flange(q,.136+.728*v),[0,0,r])
  }
  for(const e of [0,1]){
    main.skin(n,1,(u,v)=>mid(flange(.802*(2*u-1),e),throat(u,e),v))
    const cheek=(t:number,u:number)=>lerp(.85-.048*(2*t-1)**4,1,u)*(2*e-1)
    main.skin(close?4:2,close?6:3,(u,v)=>flange(cheek(v,u),.136+.728*v))
    for(const k of [0,1])main.skin(close?4:2,1,(u,v)=>flange(cheek(k,u),lerp(k,.136+.728*k,v)))
    trim.skin(n,1,(u,v)=>throat(u,e,.027*v),smoke)
    trim.skin(1,close?6:3,(u,v)=>throat(e,v,.027*u),smoke)
    flash.skin(n,1,(u,v)=>throat(u,.263+.418*e+.043*v,.008),0x939ba1)
  }
  trim.skin(n,2,(u,v)=>throat(u,v,.028),shadow)
  if(close){
    for(let j=0;j<7;j++){
      const u=.111+.129*j
      trim.skin(1,3,(t,v)=>throat(u+.008*t,v,.015),0x30373f)
    }
    for(const s of sides){
      main.skin(1,m,(u,v)=>plus(shell(s,v),[s*.01*u,-.009*u,0]))
      trim.rail(8,t=>plus(shell(s,t),[s*.008,-.003,0]),.0023,shadow,4)
    }
  }
  // A shallow exposed cooler replaces the number plate at the centre.
  // The bright bevel on each fin faces the sky.
  trim.skin(9,2,(u,v)=>face(-1,(2*u-1)*.391,.219+.178*v,.035),0x343b43)
  for(let j=0;j<(close?10:5);j++) {
    const y=.228+(close?.017:.034)*j
    flash.skin(8,1,(u,v)=>face(-1,(2*u-1)*.363,y+.007*v,.045-.008*v),0xbac8ca)
  }
  for(const s of sides){
    trim.skin(1,1,(u,v)=>face(-1,s*(.355+.029*u),.219+.174*v,.043),0x62656b)
    if(!close)continue
    for(let j=0;j<5;j++){
      const z=-1.573+.075*j
      const strip=(u:number,v:number)=>plus(bonnet(s*(.537+.168*u),z+.041*v),[0,.006+.017*v,0])
      trim.skin(6,2,strip,(_,v)=>v===1?0x465462:shadow)
      trim.skin(6,1,(u,v)=>plus(strip(u,1),[0,-.027*v,0]),shadow)
      for(const k of [0,1])trim.skin(1,1,(u,v)=>plus(strip(k,u),[0,-v*(.009+.019*u),0]),shadow)
    }
    const pin=bonnet(s*.61,-1.938)
    flash.pod(plus(pin,[0,.007,0]),[.047,.012,.032],0x9eacb4,.76,10)
    trim.rod(plus(pin,[.023,.022,-.009]),plus(pin,[-.028,.022,.016]),.006,smoke,6)
  }
}

function newsprint({trim,flash}:RivalParts,close:boolean) {
  // The bundles sit across both factory crossbars. Black elastic and
  // a pair of yellow tie-downs keep the covers clear of the rear visor.
  trim.box([0,1.445,.942],[1.102,.038,1.117],0x1b212a)
  for(const s of sides){
    const x=.266*s
    trim.box([x,1.547,.949],[.509,.175,1.029],0x263039)
    trim.box([x,1.64,.949],[.523,.035,1.04],0x404552)
    for(const z of [.558,1.348]) {
      const top=1.662
      flash.box([x,top,z],[.539,.011,.045],0xfed45b)
      flash.box([s*.531,1.547,z],[.009,.235,.045],0xfed45b)
      if(close)trim.box([s*.539,1.511,z],[.017,.049,.063],smoke)
    }
    if(!close)continue
    for(const k of sides)for(let i=0;i<4;i++){
      const y=1.481+i*.034
      trim.box([x,y,.949+.518*k],[.494,.009,.011],0x575c65)
      trim.box([x+.255*k,y,.949],[.008,.009,1.006],0x535762)
    }
    for(const z of [.61,.95,1.29]) {
      trim.box([s*.52,1.527,z],[.011,.139,.023],0x151c25)
      trim.box([x,1.661,z],[.502,.012,.022],0x161d28)
    }
  }
}

function antenna({main,trim,glass,flash,tails}:RivalParts,close:boolean) {
  // A low smoke-coloured wind fence kicks up on the leading edge of the
  // hoop. A coral bead caps the original whip aerial.
  const fence=(u:number,v:number):P=>{
    const t=2*u-1
    return [.667*t,1.253-.052*t*t+.104*v-.027*t**8*v,.512+.106*v-.045*t*t]
  }
  const n=close?19:8
  glass.skin(n,2,fence,0x94748b)
  flash.skin(n,1,(u,v)=>plus(fence(u,.921+.079*v),[0,.002,.001]))
  for(const k of [0,1]){
    const joint=(d:number):P[]=>[
      plus(fence(k,0),[d,-.027,-.072]),plus(fence(k,1),[d,.004,.005]),
      plus(fence(k,0),[d,-.013,.137]),
    ]
    main.section(joint(-.013),joint(.013),0xe9e2ec)
  }
  const jewel:P=[-.642,1.416,1.927]
  trim.rod([-.641,1.382,1.918],jewel,.015,0x332936,6,.011)
  tails.pod(jewel,[.023,.027,.023],0xff6388,.86,close?10:5)
  if(!close)return
  for(const s of sides) {
    const skin=(u:number,v:number):P=>{
      const z=lerp(-.218,.538,u)
      return [s*(.67+.039*v),1.193-.064*v-.018*(1-u)**4,z]
    }
    glass.skin(8,2,skin,0x946a92)
    flash.rail(9,t=>skin(t,1),.003,0xdb849f,4)
    trim.box([.674*s,1.162,.494],[.029,.058,.064],smoke)
  }
}

function circuit({main,trim,flash}:RivalParts,close:boolean) {
  for(const s of sides){
    // The mounting foot follows the bumper roll. A spoon-shaped vane rises
    // from the lip toward the blister, with a folded edge and sealed tips.
    const wing=(u:number,v:number,d=0):P=>{
      const run=Math.sin(Math.PI*u),w=.043+.069*u+.107*run
      const z=-2.19+.376*u
      const y=.161+.137*u+.134*u*u
      const x=outside(z,y)-.018
      return [s*(x+w*v),y+(.019*run-.031)*v-.053*v*(1-v)-.011*d,
        z+.051*run*v+.014*v]
    }
    const n=close?10:4,m=close?4:2
    trim.skin(n,m,wing,0x181d27)
    trim.skin(n,2,(u,v)=>wing(u,v,1),shadow)
    flash.skin(n,1,(u,v)=>wing(u,1,v))
    for(const k of [0,1]){
      trim.skin(m,1,(u,v)=>wing(k,u,v),smoke)
    }
    if(close){
      trim.skin(n,1,(u,v)=>plus(wing(u,.932+.068*v),[0,.001,0]),0x4e5263)
      for(const t of [.24,.691]){
        const z=wing(t,.217)[2],y=wing(t,.217)[1]
        const joint=(d:number):P[]=>[
          [s*(outside(z,y)-.012),y,z+d],
          plus(wing(t,.55,.86),[0,0,d]),
          [s*(outside(z,y-.057)-.012),y-.057,z+d],
        ]
        trim.section(joint(-.008),joint(.008),0x303844)
      }
    }
    const scoop=(u:number,v:number):P=>{
      const p=bonnet(s*lerp(.401,.671,u),lerp(-1.676,-1.147,v))
      return plus(p,[0,.067*v+.009,0])
    }
    main.skin(3,2,scoop)
    trim.skin(3,1,(u,v)=>plus(scoop(u,1),[0,-.081*v,0]),shadow)
    for(const t of [0,1])trim.skin(4,1,(u,v)=>plus(scoop(t,u),[0,-v*(.067*u+.012),0]),smoke)
    if(close){
      for(let j=0;j<4;j++) {
        trim.skin(6,1,(u,v)=>plus(scoop(u,.137+.179*j+.11*v),[0,.005+.012*v,0]),shadow)
        trim.rod(wing(.21+j*.187,.427),plus(wing(.21+j*.187,.427),[0,.009,0]),.005,0xa49e96,6)
      }
      for(let j=0;j<6;j++){
        const x=s*(.537+.032*j)
        trim.rod(face(-1,x,.261,.018),face(-1,x+.013*s,.339,.018),.0025,0x787a78,4)
        trim.rod(face(-1,x,.261,.018),face(-1,x-.013*s,.339,.018),.0025,0x64696e,4)
      }
    }
  }
  const post=face(-1,.283,.233,.021)
  trim.rod(post,plus(post,[0,0,-.086]),.017,smoke,7)
  const loop=(u:number):P=>plus(post,[.042*Math.cos(u*tau),-.039+.041*Math.sin(u*tau),-.089])
  trim.rail(close?16:8,loop,.008,0xd7482d,5)
}

export function rivalIdentity(parts:RivalParts,style:RivalBody,close=false) {
  if(style==='notch')ferry(parts,close)
  if(style==='hatch')vented(parts,close)
  if(style==='estate')newsprint(parts,close)
  if(style==='targa')antenna(parts,close)
  if(style==='gt')circuit(parts,close)
}
