import type { HoodCuts } from './hood-cut'
import { coal, deck, iron, seal } from './ibis-panels'
import { lerp, mid, plus, sides, spline, step } from './loft'
import type { Cut, DoorCuts } from './door-cut'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'
import { ibisDash, roadCabin } from './road-cabin'

export function roof(q:number,t:number):P {
  const y=1.134+.012*Math.sin(Math.PI*t)-.023*t*t
    +.037*(1-.47*q*q-.53*q**8)
  return [q*(.568+.029*t),y,lerp(-.469,.186,t)+.103*q*q]
}

export function screen(q:number,t:number):P {
  const lower=deck(.871*q,-1.163+.327*q*q,.003)
  const p=mid(lower,roof(q,0),t)
  return plus(p,[0,.022*Math.sin(t*Math.PI),-.029*Math.sin(t*Math.PI)])
}

function back(q:number,t:number):P {
  const lower=deck(q*.871,.442+.046*q*q,.003)
  return mid(roof(q,1),lower,t)
}

function surround({trim,black,glass}:Parts) {
  // The centre of the windshield reaches forward between the raised pods.
  // Shared edge functions carry it over the roof into a steep rear bulkhead.
  for(const panel of [screen,back]){
    const front=panel===screen
    const w=front?.937:.88
    const lift:P=front?[0,.001,-.003]:[0,.001,.003]
    glass.pane(26,front?14:6,(u,v)=>panel(w*(2*u-1),v),front?'front':'rear')
    for(const s of sides) {
      trim.skin(3,14,(u,v)=>panel(s*lerp(w,1,u),v),0x111923)
      black.rail(14,t=>plus(panel(s*w,t),lift),.009,coal)
      black.rail(14,t=>plus(panel(s,t),lift),.006,0x202731)
    }
    for(const t of [0,1]){
      black.skin(22,1,(u,v)=>plus(panel((2*u-1)*w,t+v*(t===0?.044:-.044)),lift),coal)
      trim.rail(22,u=>plus(panel((2*u-1)*w,t),lift),.006,iron)
    }
  }
  trim.skin(24,11,(u,v)=>roof(2*u-1,v),0x141e28)
  for(const s of sides){
    black.rail(14,t=>roof(s*.948,t),.005,coal)
    trim.rail(12,t=>roof(s*.934,t),.005,0x38444f)
  }
  // Single near-park pantograph wiper and the laminated roof's rear seam.
  const blade=(u:number,v:number)=>plus(screen(u,v),[0,.009,-.009])
  black.rail(12,t=>blade(lerp(.49,.01,t),.069+.072*t),.009,seal)
  black.rail(12,t=>blade(lerp(.426,.018,t),.063+.053*t),.005,iron)
  black.rail(19,t=>blade(lerp(-.574,.583,t),.123+.062*(t-.5)**2),.009,coal)
  black.rail(21,t=>roof(2*t-1,.869),.004,coal)
}

export const sideWindow=(panel:Surface,s:number)=>(u:number,v:number,d=0):P=>{
  const p=panel(s,u),b=deck(.871*s,p[2],.003)
  const q=mid(b,p,v)
  return plus(q,[s*(d+.016*Math.sin(v*Math.PI)*step(.02,.275,p[1]-b[1])),0,0])
}
const glassCut:Cut={planes:[(_,__,z)=>z+.786,(_,__,z)=>.212-z],inside:'leaf'}
function quarter({paint,black,glass,trim,metal}:Parts,s:number,cuts:DoorCuts) {
  const right=cuts.right(s)
  const sections=[screen,roof,back]
  for(const panel of sections){
    const at=sideWindow(panel,s)
    const n=panel===back?8:15
    const a=panel===screen?0:panel===roof?.395:.891
    const b=panel===screen?.395:panel===roof?.891:1
    right(glassCut,()=>glass.pane(n,7,(u,v)=>at(u,v),'side',a,b))
    for(const k of [0,1])right(k?'frame':glassCut,()=>{
      black.rail(n,t=>at(t,k,.002),k===0?.012:.009,coal)
      trim.rail(n,t=>at(t,k===0?.039:.956,.002),.0036,0x343e47)
    })
    if(panel===roof) {
      trim.skin(3,9,(u,v)=>at(.88+.12*u,v,.004),0x101922)
      black.rail(7,t=>at(.888,t,.006),.006,coal)
    }
  }
  right('leaf',()=>{
    const origin=deck(s*.878,-.691,.016)
    black.pod(origin,[.042,.069,.074],coal,.49,10)
    trim.rod(origin,[s*.913,.838,-.595],.024,iron,8,.019)
    paint.pod([s*.945,.862,-.576],[.112,.054,.072],0xffffff,.68)
    black.pod([s*.946,.863,-.536],[.108,.052,.029],coal,.58,12)
    metal.pod([s*.946,.864,-.515],[.095,.041,.014],0xb1c2ce,.54,12)
  })
}

const crest=spline([[.234,1.123],[.369,1.102],[.735,1.026],[1.134,.958],[1.448,.915],[1.69,.881]])
function sail({paint,trim,black}:Parts,s:number) {
  const station=(t:number)=>{
    const z=lerp(.234,1.69,t),side=deck(s*.884,z,.002),heel=deck(s*.596,z,.002)
    const arc=Math.sin(t*Math.PI)
    const a:P=[s*(.53+.048*arc+.062*t),crest(z)-.018,z]
    const b:P=[s*(.588+.079*arc+.215*t),crest(z),z]
    const fade=step(.794,1,t)
    return {inside:mid(a,heel,fade),outside:mid(b,side,fade),heel,side}
  }
  const crown:Surface=(u,v)=>{
    const p=station(u)
    const lift=.019*Math.sin(v*Math.PI)*(1-step(.8,1,u))
    return plus(mid(p.inside,p.outside,v),[0,lift,0])
  }
  const slope:Surface=(u,v)=>{
    const p=station(u)
    return plus(mid(p.outside,p.side,v),[s*.018*Math.sin(v*Math.PI)*(1-step(.67,1,u)),0,0])
  }
  paint.skin(24,5,crown)
  paint.skin(22,6,slope,(_,v)=>v>.8?0xe0e4e8:0xf9fbfc)
  trim.skin(20,3,(u,v)=>{
    const p=station(u)
    return mid(p.inside,p.heel,v)
  },0x17232a)
  black.rail(21,t=>crown(t,0),.006,coal)
  // A narrow inset on the outside face breaks the broad pillar behind the door.
  trim.skin(9,3,(u,v)=>plus(slope(.036+.33*u,.23+.66*v*(1-u**2)),[s*.005,0,0]),0x122029)
  for(let i=0;i<3;i++){
    black.rail(5,t=>plus(slope(.177+.052*i-.04*t,.318+.307*t),[s*.01,0,0]),.005,coal)
  }
}

function engine({paint,black,trim,metal}:Parts,hood:HoodCuts) {
  const bay=(q:number,z:number,lift=0)=>deck(q*.625,z,.013+lift)
  hood.panel('omit',()=>black.skin(28,13,(u,v)=>bay(2*u-1,lerp(.423,1.756,v)),0x0c1116))
  for(const s of sides) {
    black.rail(24,t=>bay(s,lerp(.457,1.736,t)),.012,coal)
    // The red plenums are visible between the blades at a high camera angle.
    hood.mark('omit',()=>trim.skin(6,15,(u,v)=>bay(s*(.14+.487*u),lerp(.608,1.521,v),.016+.018*Math.sin(u*Math.PI)),0x8c3027))
    for(let i=0;i<9;i++){
      const z=.504+.124*i
      const blade=(u:number,v:number):P=>{
        const [shift,height]=[[0,.036],[.019,.059],[.031,.06],[.089,.028],[.091,.021]][Math.round(v*4)]
        return bay(s*lerp(.047,.971,u),z+shift,height+.008*Math.sin(u*Math.PI))
      }
      hood.panel('leaf',()=>trim.skin(7,4,blade,(_,v)=>v===.25?0x55616a:v>.76?0x10181e:0x24303b))
      black.skin(1,4,(u,v)=>plus(blade(1,v),[-u*s*.014,-u*.028,0]),coal)
    }
    hood.mark('leaf',()=>metal.rod(bay(s*.865,1.671,.019),bay(s*.865,1.699,.017),.009,0x90999b,7))
  }
  hood.panel('leaf',()=>paint.skin(6,19,(u,v)=>bay((2*u-1)*.06,lerp(.438,1.72,v),.053+.016*Math.sin(u*Math.PI))))
  hood.panel('leaf',()=>trim.skin(18,2,(u,v)=>bay(2*u-1,1.711+.037*v,.012),iron))
}

function cabin(parts:Parts) {
  const {black,trim,metal}=parts
  roadCabin(parts,true)
  // Tie the depressed instrument recess to the curved cowl. From the
  // rear window the painted bonnet would otherwise show through the pad.
  black.skin(22,2,(u,v)=>{
    const q=.926*(2*u-1)
    if(v===1)return ibisDash.point(.721*q,3)
    const p=screen(q,.026+.172*v)
    return plus(p,[0,-.009-.043*v,.011+.017*v])
  },seal)
  black.pod([0,.82,.317],[.665,.087,.165],seal,.46,12)
  for(const s of sides){
    const x=s*.333
    black.pod([x,.875,.061],[.182,.177,.057],0x212731,.44,12)
    black.pod([x,1.002,.083],[.136,.096,.046],seal,.5,10)
    for(const hand of sides){
      black.pod([x+.148*hand,.852,-.054],[.051,.114,.114],0x272d34,.54,10)
      trim.box([x+.066*hand,.97,.123],[.063,.024,.013],coal)
      trim.rod([x+.066*hand,.969,.127],[x+.081*hand,.835,.264],.015,0x8d2d20,6)
    }
    metal.rod([s*.547,.747,.176],[s*.49,1.042,.146],.017,0x454f57,6)
  }
  black.rod([0,1.121,-.472],[0,1.056,-.556],.009,iron,6)
  black.pod([0,1.054,-.555],[.114,.031,.025],coal,.46,10)
}

export function ibisCanopy(parts:Parts,cuts:DoorCuts,hood:HoodCuts) {
  surround(parts)
  for(const s of sides){
    quarter(parts,s,cuts)
    sail(parts,s)
  }
  engine(parts,hood)
  cuts.mark('omit',()=>cabin(parts))
}
