import mirror from './ibis-mirror.webp'
import { ibisAtlas, ink, sweep } from '../cockpit/ibis-print'
import { deck, doorZ, edgeY, flank } from './ibis-panels'
import { roof, screen, sideWindow } from './ibis-canopy'
import { doorCard, doorJamb } from './door-jamb'
import { bezel, block, dial, floorControls, legend, mount, seatRails, shifter, steering } from './dash-detail'
import { driverDoors } from './door-spec'
import { bucket } from './seat'
import { lerp, mid, plus, sides, step, tau } from './loft'
import type { Entry } from './driver-door'
import type { CabinPrint } from './cabin-print'
import type { Mount } from './dash-detail'
import type { Jamb } from './door-jamb'
import type { Parts } from './finishes'
import type { P, Surface } from './loft'

const shadow=0x0e1117,seal=0x191a21,hide=0x292830,pad=0x34333c
const saddle=0x6c342f,welt=0xa3543e,amber=0xd79b62,anodised=0x56505a
const skin:Surface=(u,v)=>{
  const z=lerp(doorZ(-1,1-v),doorZ(1,1-v),u)
  return flank(1,z,lerp(.231,edgeY(z),v))
}
const gate:Jamb={
  skin,hinge:driverDoors[1].hinge,
  lining(u,v){
    const z=skin(u,v)[2]
    return [.656+.039*v**4,lerp(.251,deck(.871,z)[1]-.009,v),z+.049*(1-2*u)]
  },
  frame(u,v){
    const z=skin(u,v)[2]
    return [.611+.057*v**5,lerp(.282,deck(.871,z)[1]-.008,v),z+.066*(1-2*u)]
  },
}

function* opening(frame:Parts,leaf:Parts) {
  doorJamb(frame,leaf,gate)
  yield
  const {black,metal,trim}=frame
  for(const s of sides){
    const door=s>0?leaf:frame
    const card=(u:number,v:number,d=0):P=>{
      const [x,y,z]=gate.lining(u,v)
      return [s*(x-d),y,z]
    }
    door.black.skin(11,9,(u,v)=>card(u,v),(_,v)=>v>.79?hide:seal)
    // A saddle insert swells away from the leading corner into the pull.
    const inset=(u:number,v:number)=>{
      const height=lerp(.444+.171*u,.852+.054*u,v)
      return card(.037+.896*u,height,.009+.009*Math.sin(v*Math.PI))
    }
    door.black.skin(13,4,inset,saddle)
    door.trim.rail(13,t=>inset(t,.943),.0016,welt,4)
    door.black.rail(12,t=>inset(t,0),.005,seal,4)
    door.black.rail(12,t=>card(t,.949,.013),.02,hide,6)
    door.metal.rail(12,t=>card(t,.914,.015),.002,0x827371,4)
    doorCard(door,s,{x:.656,y:.743,front:-.651,rear:.174,accent:welt,pad:saddle})
    yield

    // Single frameless sheet. Dark roof gaskets stay fixed while its fine
    // outer edge moves with the door and mirror through the entire swing.
    const triangle=sideWindow(screen,s),upper=sideWindow(roof,s)
    door.trim.rail(12,t=>triangle(.124+.876*t,.995,-.001),.002,0x71908f,4)
    door.trim.rail(13,t=>upper(.882*t,.995,-.001),.002,0x71908f,4)
    door.trim.rail(7,t=>upper(.881,t,-.001),.002,0x738d87,4)
    black.rail(15,t=>plus(screen(.978*s,t),[-.016*s,-.015,.008]),.027,pad,7)
    black.rail(12,t=>plus(screen(.947*s,t),[-.012*s,-.009,.004]),.008,seal,5)
    black.rail(12,t=>plus(roof(.982*s,t),[-.01*s,-.016,0]),.023,hide,6)
    black.rail(10,t=>upper(.913,t,-.016),.027,pad,6)
    black.rail(10,t=>upper(.882,t,-.004),.008,seal,4)
    black.skin(9,6,(u,v)=>plus(roof(s*u,v),[0,-.019,0]),0x302f38)
    black.box([s*.273,1.114,-.305],[.351,.018,.117],0x35343c,-.049)
    for(const k of [0,1]) {
      black.skin(2,8,(u,v)=>{
        const point=gate.frame(k,v)
        const p=mid(point,k?[.576,lerp(.236,.831,v),.379]:[.58,lerp(.233,.723,v),-1.039],u)
        return [s*p[0],p[1],p[2]]
      },seal)
    }
    black.box([s*.562,.501,.322],[.096,.542,.299],hide)
    black.box([s*.574,.428,-.943],[.108,.381,.361],seal)
    const recess=(u:number,v:number):P=>{
      const p=gate.frame(0,v)
      return [s*lerp(.544,p[0],u),p[1]-.114*step(.49,.997,v),lerp(-.837,p[2]-.046,u)]
    }
    black.skin(5,8,recess,hide)
    black.rail(10,t=>recess(.813,.062+.928*t),.006,seal,4)
    black.rail(8,t=>recess(t,.98),.012,hide,6)
    black.box([s*.623,.255,-.237],[.092,.071,.976],seal)
    if(s<0)black.box([-.688,.269,-.242],[.192,.052,.939],pad)
  }
  black.rail(17,t=>plus(roof(2*t-1,0),[0,-.013,0]),.021,seal,6)
  black.box([.639,.285,-.252],[.122,.023,.82],pad)
  metal.box([.643,.298,-.257],[.083,.005,.747],anodised)
  for(const k of sides)trim.box([.643+.032*k,.301,-.257],[.003,.002,.691],0xa79482)
  for(let k=0;k<6;k++){
    const z=-.063+.017*k
    trim.quad([.623,.302,z],[.663,.302,z+.01],[.663,.302,z+.021],[.623,.302,z+.011],k>3?amber:seal)
  }
}

function* interior(parts:Parts) {
  const {black,trim,metal}=parts
  black.box([0,.222,-.373],[1.26,.032,1.559],shadow)
  black.box([0,.443,-1.095],[1.267,.432,.155],seal)
  black.box([0,.523,.299],[1.281,.593,.216],seal)
  black.pod([0,.811,.283],[.621,.053,.109],hide,.46,13)
  black.box([0,.574,.182],[.206,.336,.037],pad)
  for(let j=0;j<10;j++){
    const y=.511+j*.012
    black.box([0,y,.159],[.178,.009,.017],shadow)
    trim.box([0,y+.001,.155],[.15,.002,.014],anodised)
  }
  for(const s of sides){
    // The rear bulkhead is just behind the seats, with each shoulder
    // strap attached directly to the crossmember below the rear glass.
    const x=.334*s
    metal.rod([s*.538,.372,.151],[s*.483,1.045,.188],.016,0x5c5a61,8)
    bucket(parts,{x,y:.363,z:-.117,high:1.067,tilt:.189,half:.216,length:.481,
      cloth:saddle,edge:hide,piping:welt,integrated:true,harness:{tone:0x9b352c,y:.85,z:.222}})
    yield
  }
  seatRails(parts,.334,.238,.299,-.355)
  floorControls(parts,.335,.238,-.991,0x79372d)
  black.pod([.009,.358,-.421],[.116,.157,.546],seal,.34,13)
  black.pod([.008,.471,-.561],[.108,.081,.264],saddle,.45,14)
  for(const s of sides) {
    black.skin(6,3,(u,v)=>[s*(.108+.006*v),.277+(.26+.08*u**4)*v,-.512-.321*u],hide)
    black.rail(6,t=>[s*.115,.536+.076*t**4,-.512-.321*t],.004,welt,5)
  }
  const base=mount([.008,.549,-.572],Math.PI*.5)
  bezel(trim,base,0,0,.002,.196,.237,.026,.037,anodised)
  bezel(black,base,0,0,.004,.182,.213,.009,.033,shadow)
  shifter(parts,[.008,.555,-.573],.078,.127,amber)
  black.pod([.007,.516,-.176],[.114,.066,.151],hide,.52,12)
  black.pod([.008,.554,-.179],[.108,.044,.136],saddle,.42,12)
  for(const s of sides)black.rod([.008+.087*s,.587,-.289],[.008+.087*s,.587,-.073],.0018,welt,4)
  black.rod([.091,.494,-.271],[.112,.548,-.468],.014,hide,7)
  metal.rod([.112,.548,-.461],[.113,.554,-.486],.008,anodised,7)
  trim.box([-.047,.515,-.355],[.084,.017,.058],shadow)
  for(const s of sides)trim.box([-.047+s*.019,.524,-.355],[.028,.009,.041],anodised,.143)
}

function roundVent(parts:Parts,at:Mount) {
  const {black,trim,metal}=parts
  const circle=(u:number,r:number,d:number)=>at(r*Math.cos(tau*u),r*Math.sin(tau*u),d)
  black.skin(21,3,(u,v)=>{
    const [r,d]=[[.044,-.028],[.043,-.004],[.04,.002],[.033,.002]][Math.round(v*3)]
    return circle(u,r,d)
  },hide)
  trim.skin(21,1,(u,v)=>circle(u,.039-.005*v,.003),anodised)
  metal.rail(21,t=>circle(t,.037,.0035),.001,0xad9381,4)
  black.skin(21,1,(u,v)=>circle(u,.034*v,.001),shadow)
  for(let i=-3;i<=3;i++) {
    const y=.0085*i,w=Math.sqrt(.032**2-y*y)
    black.quad(at(-w,y-.002,.004),at(w,y-.002,.004),at(w,y+.003,.001),at(-w,y+.003,.001),pad)
  }
  block(trim,at,.003,0,.007,.015,.008,.007,anodised)
  block(metal,at,.003,0,.008,.012,.002,.004,0xac9a89)
}

function instrumentPod(parts:Parts,print:CabinPrint) {
  const {black,trim}=parts
  const cluster=mount([.335,.76,-.927],.361)
  // The hood falls away over a shallow phosphor speed display. Its large
  // recessed tach and tiny warning strip share the driving gauge artwork.
  const shape=(u:number,width:number,height:number,z:number)=>{
    const flatten=(x:number,p:number)=>Math.sign(x)*Math.abs(x)**p
    const x=flatten(Math.cos(u*tau),.6),y=flatten(Math.sin(u*tau),.69)
    const rise=Math.max(0,y)
    return cluster(x*width-.003,y*height-.007-rise*(x*.015+x*x*.012),z+rise*.029-.01*x*x)
  }
  const rings:P[]=[[.194,.071,-.115],[.203,.09,-.063],[.2,.106,-.018],[.193,.106,.031],
    [.188,.103,.042],[.182,.097,.044],[.173,.091,.036],[.167,.084,-.045],[0,0,-.061]]
  black.skin(38,rings.length-1,(u,v)=>shape(u,...rings[Math.round(v*(rings.length-1))]),
    (_,v)=>v>.676?shadow:v>.54?seal:hide)
  trim.rail(34,t=>shape(t,.186,.1,.043),.0021,anodised,4)
  black.rail(19,t=>shape(t*.5,.198,.108,-.014),.0016,welt,4)
  const at=mount(cluster(-.047,0,.001),.361)
  dial(parts,print,at,ink.face,.069,sweep(0))
  print.neutral(mount(cluster(-.047,-.029,.003),.361),.0163,.0242)
  bezel(black,cluster,.08,.004,.006,.108,.091,.024,.008,seal)
  bezel(trim,cluster,.08,.004,.008,.103,.085,.007,.006,shadow)
  legend(print,cluster,ink.screen,.08,.004,.0092,.098,.078,0xffffff)
  for(let i=0;i<3;i++)legend(print,cluster,ink.digit[i===2?0:10],.0439+i*.0221,.0049,.0095,.0202,.0335,0xffffff)
  for(let i=0;i<17;i++)legend(print,cluster,ink.diode[0],.0608+.00385*i,-.0191,.0095,.00285,.0054)
  for(let i=0;i<7;i++)legend(print,cluster,ink.diode[0],.056+.0104*i,.0346,.0095,.0086,.0036)
  legend(print,cluster,ink.units[0],.1173,-.0006,.0095,.0206,.0091,0xffffff)
  for(const s of sides) {
    const x=.147*s
    black.rod(cluster(x,-.017,-.019),cluster(x,-.017,.011),.005,seal,8,.004)
    trim.pod(cluster(x,-.017,.011),[.004,.004,.003],anodised,.48,7)
  }
}

function* dashboard(parts:Parts,print:CabinPrint) {
  const {black,trim,metal}=parts
  const bands=[[.706,-1.191],[.736,-1.133],[.751,-1.074],[.762,-.986],[.766,-.935],
    [.758,-.884],[.731,-.849],[.691,-.827],[.643,-.833],[.584,-.856],[.519,-.898],[.489,-.966]]
  const padAt=(x:number,i:number):P=>{
    const [y,z]=bands[i],q=x/.721,a=Math.abs(x)
    const recess=step(.236,.166,Math.abs(x-.335))*step(.566,.712,y)
    const curve=step(.132,.558,a)
    const cowl=step(-.961,-1.15,z)*.317*q*q
    const stack=step(.189,.102,a)*step(-1.027,-.917,z)
    const glove=step(-.11,-.184,x)*step(.751,.635,y)
    return [x,y-.051*q*q-.101*recess,z+.054*curve-.094*recess+cowl-.109*stack-.072*glove]
  }
  const n=bands.length-1
  black.skin(34,n,(u,v)=>padAt((u-.5)*1.442,Math.round(v*n)),(_,v)=>v>.67?saddle:pad)
  for(const s of sides){
    black.skin(1,n,(u,v)=>mid(padAt(.721*s,Math.round(v*n)),[s*.656,.569,-.903],u),hide)
    for(let i=0;i<6;i++){
      const x=s*(.155+.062*i)
      const p=padAt(x,2)
      black.rod(plus(p,[-.024,.002,.004]),plus(p,[.024,.002,.004]),.004,seal,5)
    }
  }
  black.rail(28,t=>plus(padAt((t-.5)*1.396,7),[0,-.006,.001]),.008,hide,6)
  black.rail(28,t=>plus(padAt((t-.5)*1.396,8),[0,.006,.002]),.0016,welt,4)
  const glove=mount([-.368,.575,-.784],.192,.134)
  bezel(black,glove,0,0,.005,.464,.168,.114,.027,saddle)
  bezel(black,glove,.058,.038,.012,.137,.031,.012,.011,hide)
  block(metal,glove,.059,.042,.015,.084,.006,.008,0x988473)
  const tag=mount([-.264,.713,-.795],.21,.19)
  bezel(trim,tag,0,0,0,.123,.029,.051,.008,shadow)
  legend(print,tag,ink.panel,0,0,.001,.112,.025,0xbbb4a8)
  roundVent(parts,mount([.62,.718,-.776],.195,-.244))
  roundVent(parts,mount([-.604,.711,-.751],.195,.18))
  yield
  instrumentPod(parts,print)
  yield
  const centre=mount([-.012,.75,-.845],.366,.383)
  bezel(black,centre,0,-.097,.002,.237,.319,.105,.036,saddle)
  bezel(black,centre,0,-.092,.007,.22,.302,.067,.032,hide)
  bezel(trim,centre,0,-.079,.012,.204,.269,.012,.025,anodised)
  for(const s of sides) {
    roundVent(parts,mount(centre(.053*s,.002,.017),.366,.383-s*.056))
    black.rail(9,t=>centre(.107*s,-.206+.229*t,.008),.0022,welt,4)
  }
  bezel(black,centre,0,.003,.017,.021,.036,.009,.007,shadow)
  block(trim,centre,0,.004,.021,.017,.028,.008,0x8e281e)
  legend(print,centre,ink.hazard,0,.004,.022,.013,.013)
  bezel(black,centre,0,-.074,.017,.189,.061,.011,.008,shadow)
  legend(print,centre,ink.climate,0,-.065,.018,.105,.025)
  legend(print,centre,ink.scale,0,-.091,.019,.146,.008)
  for(const s of sides){
    const x=s*.074
    metal.rod(centre(x,-.065,.018),centre(x,-.065,.026),.016,0xaa9784,14)
    black.rod(centre(x,-.065,.024),centre(x,-.065,.035),.014,seal,14)
    trim.pod(centre(x,-.065,.036),[.014,.014,.005],pad,.68,10)
    block(metal,centre,x,-.056,.041,.002,.004,.005,amber)
  }
  bezel(black,centre,0,-.148,.019,.188,.069,.013,.007,shadow)
  print.tuner(mount(centre(0,-.132,.021),.366,.383),.151,.026)
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*.024
    block(black,centre,x,-.163,.024,.022,.016,.008,pad)
    legend(print,centre,ink.key(i),x,-.163,.025,.013,.013)
  }
  block(black,centre,0,-.197,.017,.165,.018,.012,seal)
  legend(print,centre,ink.cassette,0,-.197,.018,.13,.014,0x9e938b)
  yield
  const hub:P=[.335,.744,-.772]
  black.rod([.335,.659,-.966],hub,.044,hide,12)
  for(const s of sides){
    const grip=mount([.335+.18*s,.737,-.843],.37,-s*.172)
    black.rod([.335,.668,-.862],grip(0,0,0),.011,seal,7,.007)
    bezel(black,grip,0,0,.011,.076,.024,.024,.009,hide)
    block(black,grip,s*.031,0,.014,.021,.027,.027,seal)
    legend(print,grip,s>0?ink.beam:ink.stalk,-s*.008,0,.012,s>0?.019:.049,.014,0xaeaaa6)
  }
  steering(parts,hub,.155,.31,saddle,anodised,'split')
  const mirror=mount([.024,1.061,-.584],-.013,.265)
  black.rod([0,1.142,-.452],mirror(0,.012,-.025),.011,seal,8)
  bezel(black,mirror,0,0,0,.23,.063,.029,.016,hide)
  print.mirror(mount(mirror(0,0,.001),-.013,.265),.213,.048)
}

export const ibisEntry:Entry={
  car:1,atlas:ibisAtlas,mirror,
  *build(frame,leaf,print){
    yield* opening(frame,leaf)
    yield
    yield* interior(frame)
    yield
    yield* dashboard(frame,print)
  },
}
