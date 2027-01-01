import { lerp, mid, sides, step } from '../cars/loft'
import type { Batch, P } from '../cars/loft'
import { belt, edgeX, face, header } from './coachwork'
import { abs, chrome, coal, oxblood, seal } from './finishes'
import type { Parts } from './finishes'

const run=1.376,rise=.437
const length=Math.hypot(run,rise)
const frame=(t:number)=>.689+.038*step(.04,.5,t)-.013*step(.918,1,t)

// Local hatch coordinates, in metres. t runs from the hinge down to the
// latch. Positive depth is the painted exterior, negative is the headlining.
function lid(x:number,t:number,depth:number):P{
  const curve=(.018+.012*Math.sin(Math.PI*t))*(1-(x/.74)**4)
  return [x,1.885+rise*t+(depth+curve)*run/length,2.118+run*t-(depth+curve)*rise/length]
}

function jambs({paint,trim,metal}:Parts) {
  const opening=(h:number)=>.714-.057*step(1.055,1.801,h)-.024*step(1.718,1.819,h)
  for(const s of sides) {
    paint.skin(12,14,(u,v)=>{
      const y=lerp(belt,header,v)
      return face(1,s*lerp(opening(y),edgeX(1,y),1-(1-u)**2),y)
    })
    const bead=(v:number)=>face(1,s*opening(.537+1.274*v),.537+1.274*v)
    paint.skin(5,20,(u,v)=>{
      const p=bead(v)
      const [x,z]=[[.011,.0],[-.006,-.006],[-.013,-.028],[-.02,-.087],[-.016,-.15],[.043,-.385]][Math.round(u*5)]
      return [p[0]+s*x,p[1],p[2]+z]
    },u=>u<.36?0xe2dce0:0x98a2ae)
    trim.rail(22,u=>bead(u),.012,seal,6)
    trim.rail(19,u=>{
      const [x,y,z]=bead(u)
      return [x-s*.018,y,z-.064]
    },.008,coal,5)
    metal.box([s*.701,1.265,2.119],[.033,.108,.067],0x8d8e94)
    trim.box([s*.69,1.269,2.154],[.024,.056,.039],abs)
    const lower:P=[s*.704,1.273,2.168]
    const upper=lid(s*.692,.656,-.071)
    for(const p of [lower,upper]) {
      metal.pod(p,[.021,.021,.021],0x6f7176,.79,8)
    }
    trim.box(upper,[.027,.043,.081],seal,-.305)
    const along=(t:number)=>mid(lower,upper,t)
    metal.rod(along(0),along(.475),.008,chrome,9)
    trim.rod(along(.403),along(.981),.015,seal,10)
    metal.rod(along(.413),along(.437),.016,0x929792,10)
    trim.rod(along(.968),along(1),.013,abs,8,.009)
    const bracket=lid(s*.462,.004,-.034)
    trim.box([s*.462,1.825,2.098],[.145,.055,.088],seal)
    metal.rod([bracket[0]-.06,bracket[1],bracket[2]],[bracket[0]+.06,bracket[1],bracket[2]],.021,0x8a8176,10)
    metal.box([s*.462,1.864,2.151],[.079,.026,.112],0x756f67,-.302)
    // Short flexible wiring trunk to the demister.
    if(s<0)trim.rail(10,u=>[s*(.56+.036*u),1.825+.047*u-.016*Math.sin(u*Math.PI),2.094+.122*u],.012,seal,6)
  }
  trim.box([0,1.807,1.983],[1.33,.048,.283],abs)
  trim.rail(20,t=>face(1,1.273*(t-.5),1.817),.013,seal,6)
  trim.box([0,.531,2.042],[1.438,.052,.303],seal)
  trim.box([0,.534,2.218],[1.294,.023,.101],abs)
  for(let i=0;i<18;i++){
    const x=(i-8.5)*.066
    metal.box([x,.546,2.216],[.041,.004,.078],0x67686a)
  }
  metal.box([0,.553,2.191],[.104,.018,.04],0x827e7a)
  trim.rod([-.031,.567,2.19],[.031,.567,2.19],.005,seal,6)
}

function gate({trim,paint,metal,ink,glass}:Parts) {
  const at=(u:number,t:number,d:number)=>lid((u*2-1)*frame(t),t,d)
  const panel=(batch:Batch,a:number,b:number,d:number,color:number)=>{
    batch.skin(20,5,(u,v)=>at(u,lerp(a,b,v),d),color)
  }
  for(const s of sides){
    const gather=(t:number)=>.599+.024*step(.06,.419,t)
    const rail=(u:number,t:number,d:number)=>lid(s*lerp(gather(t),frame(t),u),t,d)
    for(const d of [-.063,.025]){
      paint.skin(5,11,(u,v)=>rail(u,.067+.466*v,d),d<0?0xcacdd0:0xffffff)
    }
    paint.skin(3,22,(u,v)=>lid(s*(frame(v)+.007*Math.sin(u*Math.PI)),v,lerp(-.065,.025,u)))
    trim.skin(3,11,(u,v)=>rail(0,.067+v*.466,lerp(-.064,.026,u)),seal)
    trim.rail(14,t=>rail(.33,.068+.466*t,-.066),.01,abs)
    trim.rail(22,t=>rail(.864,t,-.068),.009,seal)
    trim.rail(14,t=>rail(.053,.067+.466*t,.026),.009,seal)
    metal.rail(5,t=>rail(.61,.824+.121*t,-.069),.004,0x8e8780)
  }
  for(const [a,b] of [[0,.067],[.533,1]]){
    panel(paint,a,b,.025,0xffffff)
    panel(paint,a,b,-.063,0xd2d7df)
    for(const t of [a,b])paint.skin(20,3,(u,v)=>at(u,t,lerp(-.063,.025,v)),0xc6d0db)
  }
  glass.skin(20,10,(u,v)=>lid((u*2-1)*(.6+.024*step(.06,.419,.067+.467*v)),.067+.467*v,.01),0x9baabd)
  for(let i=0;i<8;i++){
    const t=.106+.053*i
    metal.skin(12,1,(u,v)=>lid((u-.5)*1.179,t+.00086*v,.007),0x785946)
  }
  for(const t of [.068,.534])trim.rail(18,u=>lid(1.25*(u-.5),t,.012),.011,seal,6)
  // Inset trim panel, pull pocket and two end screws on the liner.
  trim.skin(20,6,(u,v)=>lid(1.236*(u-.5),.561+.373*v,-.07),0x283545)
  for(const t of [.619,.78])trim.rail(18,u=>lid(1.052*(u-.5),t,-.071),.006,0x1b2431,5)
  for(const t of [.566,.92]){
    trim.rail(20,u=>lid(1.226*(u-.5),t,-.072),.008,seal,5)
  }
  for(const s of sides) {
    trim.rail(9,u=>lid(s*.611,.561+.364*u,-.072),.007,seal,5)
    for(const t of [.575,.905])metal.rod(lid(s*.576,t,-.072),lid(s*.576,t,-.076),.007,chrome,7,.00001)
    trim.skin(7,2,(u,v)=>lid(s*(.15+.39*u),.895+.019*v,-.083),coal)
    ink.ink('white',7,1,(u,v)=>lid(s*(.154+.381*u),.899+.01*v,-.085),[1.64,'mid'],0x78fff1)
  }
  // The tally lamp points down and back at the announcer. A separate
  // webbing loop is anchored above the listener's right shoulder.
  const tally=(u:number,v:number,d:number):P=>{
    const [x,y,z]=lid((u-.5)*.263,.89,-.091)
    return [x,y+.065*(v-1)-d*.47,z+.035*(v-.5)+d*.88]
  }
  for(const u of [0,1]){
    trim.section([tally(u,0,0),tally(u,1,0),lid((u-.5)*.263,.79,-.069)],
      [tally(u,0,.004),tally(u,1,.004),lid((u-.5)*.263,.79,-.067)],abs)
  }
  trim.skin(6,1,(u,v)=>mid(tally(u,0,0),lid((u-.5)*.263,.79,-.069),v),seal)
  trim.skin(6,1,(u,v)=>mid(tally(u,1,0),lid((u-.5)*.263,.906,-.069),v),abs)
  trim.skin(6,1,(u,v)=>tally(u,v,0),seal)
  ink.ink('tally',6,1,(u,v)=>tally(.034+.932*u,.07+.86*v,.003),[1.44,'sign'])
  const pull=(u:number,v:number):P=>{
    const k=Math.sin(Math.PI*u)
    const p=lid(.473+.066*(u-.5)+.012*(v-.5),.952+.01*(v-.5),-.082)
    return [p[0]+.027*k**3,p[1]-.129*k,p[2]+.022*k+.017*(v-.5)*k]
  }
  trim.skin(18,3,pull,(_,v)=>v===0||v===1?0x60272a:0xb35039)
  for(const u of [0,1]){
    const p=pull(u,.5)
    trim.box(p,[.024,.016,.032],seal,-.31)
    metal.rod(p,[p[0],p[1]-.011,p[2]],.006,chrome,7,.004)
  }
  trim.box(lid(0,.954,-.075),[.171,.029,.061],seal,-.306)
  metal.box(lid(0,.958,-.091),[.112,.012,.035],0x8f918b,-.306)
  trim.box(lid(0,.994,-.042),[.095,.039,.049],coal,-.306)
  metal.box(lid(0,1.008,-.04),[.052,.039,.023],0x716860,-.306)
  // Wiper lies against the outside of the raised backlight.
  const pivot=lid(-.114,.557,.038)
  trim.rod(pivot,lid(-.114,.557,.068),.022,abs,10)
  trim.rod(lid(-.114,.557,.068),lid(.232,.486,.039),.01,seal,6)
  trim.rail(15,t=>lid(-.021+.542*t,.488-.021*t,.029),.008,seal,5)
  panel(trim,.582,.665,.029,seal)
  panel(metal,.612,.631,.032,oxblood)
  ink.ink('badge',8,2,(u,v)=>lid((u-.5)*.441,.584+.073*v,.036),[.035])
  panel(trim,.816,.87,.03,abs)
  trim.box(lid(0,.847,.05),[.224,.048,.055],seal,-.306)
  ink.ink('tail',10,2,(u,v)=>lid((u-.5)*.47,.023+.02*v,.031),[.021],0x8c1a26)
}

export function hatch(parts:Parts) {
  jambs(parts)
  gate(parts)
}
