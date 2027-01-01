import { lerp, sides, tau } from '../cars/loft'
import type { P } from '../cars/loft'
import { abs, chrome, coal, seal } from './finishes'
import type { Parts } from './finishes'

const brass=0xc4946e
const turquoise=0x3cffdb

// Blow-moulded boards follow the taper of the load bay. The upper pair of
// speaker boxes are set back from the subs to leave an illuminated shelf.
function cabinet({metal,trim,ink}:Parts) {
  trim.box([0,1.137,1.643],[1.311,1.212,.443],coal)
  trim.box([0,.844,1.831],[1.363,.601,.2],0x302c2f)
  for(const s of sides) {
    const side=(t:number,h:number,k:number):P=>[s*k,h,lerp(1.474,2.041,t)]
    trim.skin(3,6,(u,v)=>side(u,.553+v*1.16,.678-.039*v**4),0x332c33)
    trim.box([s*.674,.845,1.965],[.018,.592,.136],0x413940)
    metal.box([s*.669,.841,2.038],[.013,.575,.009],brass)
    trim.box([s*.654,1.359,1.913],[.026,.429,.192],0x453a3d)
    metal.box([s*.65,1.358,2.012],[.009,.41,.011],brass)
    trim.box([s*.682,1.003,2.007],[.029,.86,.12],seal)
    trim.box([s*.636,1.59,1.975],[.032,.313,.145],seal)
    // Fixing extrusions on both sides bridge the speaker box and the sill.
    metal.box([s*.643,.554,2.051],[.063,.016,.084],0x777173)
    trim.box([s*.643,.566,2.071],[.027,.017,.029],abs)
    ink.label('white',[s*.661,1.275,2.021],.004,.235,[.62,'mid'],turquoise)
  }
  trim.box([0,.559,2.009],[1.336,.028,.091],abs)
  trim.box([0,1.142,1.991],[1.352,.042,.114],0x332c32)
  metal.box([0,1.147,2.05],[1.334,.008,.013],brass)
  trim.box([0,1.583,1.959],[1.282,.022,.181],seal)
  trim.box([0,1.669,1.951],[1.259,.174,.098],0x1b2730)
  ink.label('marquee',[0,1.669,2.003],1.198,.156,[.702,'sign'])
  metal.box([0,1.766,1.956],[1.24,.024,.137],0x52505a)
  trim.box([0,1.776,2.031],[1.192,.036,.033],seal)
  ink.label('white',[0,1.764,2.05],1.117,.009,[1.57,'mid'],0x63f9ef)
  metal.box([0,1.581,2.049],[1.245,.013,.013],brass)
  for(const s of sides) {
    ink.label('white',[s*.326,1.574,2.057],.579,.005,[1.12,'air'],0xff883f)
    ink.label('white',[s*.33,1.135,2.052],.603,.007,[1.31,'bass'],0xff6826)
  }
  // Recess the rack faces between two extruded cheeks with a lip at the top.
  trim.box([0,1.36,1.949],[.56,.424,.167],abs)
  ink.label('rack',[0,1.36,2.034],.528,.41,[.127,'sign'])
  for(const s of sides){
    metal.box([s*.273,1.36,2.035],[.026,.418,.023],0x8b8c8b)
    for(let j=0;j<5;j++){
      const y=1.17+j*.095
      trim.rod([s*.274,y,2.046],[s*.274,y,2.05],.006,seal,7,.0001)
    }
  }
  for(const y of [1.234,1.337,1.436])trim.box([0,y,2.035],[.538,.005,.011],coal)
}

function decks({trim,metal,ink}:Parts) {
  for(const [i,y] of [1.384,1.283].entries()){
    const x=-.143
    trim.box([x,y-.004,2.036],[.192,.066,.017],coal)
    ink.label('tape',[x,y-.003,2.046],.166,.057,[.129,'sign'],i?0xa0bebc:0xffffff)
    if(i)ink.label('dub',[x,y+.017,2.047],.165,.017,[.118,'sign'])
    for(const s of sides){
      const xc=x+.039*s+.001*i
      const ring=(u:number,r:number,d:number):P=>[xc+r*Math.cos(tau*u),y+.002+r*Math.sin(tau*u),d]
      metal.skin(14,2,(u,v)=>ring(u,.014-.009*v,2.047+v*.0015),0xd1c6ac)
      trim.skin(9,1,(u,v)=>ring(u,.006*v,2.049),0x303236)
      for(let j=0;j<4;j++){
        const a=j/4
        trim.quad(ring(a,.006,2.05),ring(a+.027,.006,2.05),ring(a+.027,.01,2.05),ring(a,.01,2.05),seal)
      }
    }
    trim.box([x,y-.03,2.049],[.189,.009,.007],seal)
    for(let j=0;j<4;j++){
      const xp=-.227+.045*j
      metal.box([xp,y-.03,2.052],[.028,.007,.007],j===1?brass:0x9c9a98)
    }
    ink.label('white',[-.245,y+.017,2.047],.009,.011,[1.74,i?'mid':'sign'],i?0xff9a53:turquoise)
  }
  for(let i=0;i<4;i++){
    const x=-.005+.068*i,y=1.38
    ink.label('dial',[x,y,2.036],.057,.058,[.134,'sign'])
    trim.rod([x,y,2.036],[x,y,2.065],.02,seal,14,.019)
    metal.rod([x,y,2.065],[x,y,2.067],.019,0xad9d8c,14,.0001)
    const a=(i*.78-.91)
    trim.rod([x,y,2.068],[x+Math.sin(a)*.016,y+Math.cos(a)*.016,2.068],.0018,coal,4)
  }
  for(let i=0;i<6;i++) {
    const x=-.023+.047*i,y=1.284+.015*Math.sin(3.98*i)
    trim.box([x,y,2.044],[.024,.013,.02],seal)
    metal.box([x,y,2.057],[.024,.009,.01],i===5?0xe25b2d:chrome)
    ink.label('white',[x,1.25,2.036],.02,.004,[.964,'air'],i===5?0xff8128:turquoise)
  }
}

function meters({ink}:Parts) {
  // Independent programme channels with slow falling peak indicators.
  for(let i=0;i<25;i++) {
    const x=-.202+.0169*i
    for(const row of [0,1]){
      const y=1.518-.022*row
      const color=i<18?turquoise:i<22?0xffb534:0xff381b
      ink.label('white',[x,y,2.036],.0132,.015,[2.61,row?'right':'left',(i+.5)/25],color)
    }
  }
  // The on-air pilot on the exciter.
  ink.label('white',[-.035,1.195,2.037],.036,.008,[1.14,'sign'],0xff5a32)
}

// Both patch leads leave the faceplate along the socket normal.
function leads({trim,metal}:Parts) {
  for(const [i,color] of [0xcf5636,0x343b4a].entries()){
    const a=.04+.037*i,b=.157+.06*i
    const p=(t:number,d:number):P=>[lerp(a,b,t),1.192,d]
    for(const t of [0,1]){
      metal.rod(p(t,2.034),p(t,2.046),.013,chrome,9)
      trim.rod(p(t,2.045),p(t,2.069),.009,seal,8,.006)
      metal.rod(p(t,2.061),p(t,2.065),.008,brass,8)
    }
    trim.rail(22,t=>{
      const h=Math.sin(t*Math.PI)
      return [lerp(a,b,t*t*(3-2*t)),1.192-(.066+.035*i)*h*h,2.067+(.048+.034*i)*h]
    },.0046,color,6)
  }
}

// A wired microphone clipped to the left cheek. The cable has to drop
// below the plug before turning in towards the jack under the faders.
function microphone({trim,metal,ink}:Parts) {
  const p=(h:number,r=0,t=0):P=>[-.637+.117*h+r*Math.cos(t*tau),1.171+h,2.091+r*Math.sin(t*tau)]
  metal.box([-.635,1.261,2.047],[.047,.033,.092],0x655749)
  trim.rod(p(.01),p(.162),.014,0x30333c,14,.021)
  trim.rod(p(.073),p(.099),.023,seal,12)
  metal.rod(p(.15),p(.158),.022,brass,12)
  trim.rod(p(.158),p(.168),.025,abs,12,.031)
  // Rounded wire basket with a dark equator and ferrule.
  const wires=[[.163,.022],[.176,.033],[.193,.036],[.211,.034],[.222,.028],[.23,.013],[.232,.0001]]
  trim.skin(18,6,(u,v)=>{
    const [h,r]=wires[Math.round(6*v)]
    return p(h,r,u)
  },0x524e4c)
  ink.ink('mesh',18,6,(u,v)=>{
    const [h,r]=wires[Math.round(6*v)]
    return p(h,r+.001,u)
  },[.084,'sign'],0xffffff,(u,v)=>[u,.38*v])
  metal.rod(p(.189),p(.196),.038,0xa4a19c,18)
  metal.rod(p(0),p(.018),.016,0x96918d,14,.0156)
  trim.rod(p(-.026),p(.005),.008,seal,8,.016)
  const start=p(-.025)
  trim.rail(26,t=>{
    const k=t*t*(3-2*t),h=Math.sin(Math.PI*t)
    return [lerp(start[0],-.247,k),lerp(start[1],1.192,k)-.071*h,lerp(start[2],2.065,k)+.056*h*h]
  },.0047,0x2a2630,6)
  metal.rod([-.247,1.192,2.035],[-.247,1.192,2.055],.009,chrome,7)
  trim.rod([-.247,1.192,2.055],[-.247,1.192,2.07],.008,seal,7,.005)
}

export function rack(parts:Parts) {
  cabinet(parts)
  decks(parts)
  meters(parts)
  leads(parts)
  microphone(parts)
}
