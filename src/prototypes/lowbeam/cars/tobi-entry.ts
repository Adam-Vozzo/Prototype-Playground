import type { Entry } from './driver-door'
import { tobiHub } from './steering'
import { driverDoors } from './door-spec'
import { bucket } from './seat'
import type { Jamb } from './door-jamb'
import type { Parts } from './finishes'
import type { P, Surface } from './loft'
import type { CabinPrint } from './cabin-print'
import { lerp, mid, plus, sides } from './loft'
import { doorCard, doorJamb } from './door-jamb'
import { abs, edgeZ, iron, rubber, shoulder, side, threshold } from './tobi-panels'
import { roof, screen, windowPoint } from './tobi-canopy'
import { stamp } from './tobi-finish'
import { bezel, block, dial, floorControls, legend, mount, seatRails, shifter, steering, vent } from './dash-detail'
import { art, sweep, tobiAtlas } from '../cockpit/tobi-print'
import mirror from './tobi-mirror.webp'

const seat=0x383f51,thread=0xb54331,edge=0x20232a,coal=0x10141b

const skin:Surface=(u,v)=>{
  const a=lerp(-.703,.59,u)
  const y=lerp(threshold,shoulder(a),v)
  return side(1,lerp(edgeZ(-1,y),edgeZ(1,y),u),y)
}
const gate:Jamb={
  skin,hinge:driverDoors[2].hinge,
  lining(u,v){
    const [,,z]=skin(u,v)
    return [.675+.019*v**6,lerp(.25,shoulder(z)-.008,v),z+.041*(1-2*u)]
  },
  frame(u,v){
    const [,,z]=skin(u,v)
    return [.625+.036*v**6,lerp(.311,shoulder(z)-.009,v),z+.077*(1-2*u)]
  },
}

function* opening(frame:Parts,leaf:Parts) {
  doorJamb(frame,leaf,gate)
  yield
  const {black,trim,paint}=frame
  const card:Surface=(u,v)=>gate.lining(u,v)
  for(const s of sides){
    const door=s>0?leaf:frame
    const at=(u:number,v:number,d=0):P=>{
      const p=card(u,v)
      return [s*(p[0]-d),p[1],p[2]]
    }
    door.black.skin(10,7,(u,v)=>at(u,v),(_,v)=>v>.82?abs:edge)
    // Tartan cloth and a red welt flow from the seat up to the latch.
    stamp(door.plate,'tartan',(u,v)=>at(.065+.83*u,.599+.254*v,.003),10,4)
    door.black.rail(16,t=>at(.044+.881*t,.862,.005),.0031,thread)
    door.black.rail(16,t=>at(.029+.932*t,.573,.004),.005,0x383d49)
    door.black.rail(10,t=>at(t,.943,.007),.016,abs,5)
    door.trim.rail(10,t=>at(t,.903,.017),.002,iron)
    doorCard(door,s,{x:.675,y:.77,front:-.621,rear:.528,accent:thread,pad:seat})
    yield
    for(const k of [0,1]){
      black.skin(5,5,(u,v)=>{
        const a=gate.frame(k,v)
        const p=mid(a,k?[.598,lerp(.288,.818,v),1.256]:[.572,lerp(.272,.75,v),-.81],u)
        return [s*p[0],p[1],p[2]]
      },edge)
      if(s>0)continue
      black.skin(5,9,(u,v)=>{
        const [x,y,z]=mid(gate.frame(k,v),gate.skin(k,v),u)
        return [-x,y,z]
      },edge)
    }
    black.box([.607*s,.606,.928],[.083,.438,.741],edge)
    black.box([.55*s,.569,1.261],[.125,.384,.613],abs)
    black.rail(6,t=>[.625*s,.747+.031*t,.553+.848*t],.011,rubber,5)
    // The broad painted A pillar is visible on both sides of the door
    // seal. Wrap its cabin face from the glass down to the inner gasket.
    black.skin(4,12,(u,v)=>{
      const glass=plus(screen(-1,.875*s,v),[-.005*s,-.006,.012])
      const lining=windowPoint(s,.048,v,-.021)
      return plus(mid(glass,lining,u),[-.011*s*Math.sin(u*Math.PI),-.005*u,0])
    },(_,v)=>v>.83?edge:0x373b42)
    for(const u of [.04,.593]) {
      // Soft inner pillar trim with a second, inset weatherstrip.
      const flank=(t:number,d:number)=>windowPoint(s,u,t,d)
      black.rail(8,t=>flank(t,-.02),u<.1?.027:.031,0x373b42,6)
      black.rail(8,t=>flank(t,-.005),.013,rubber,4)
    }
    black.rail(12,t=>windowPoint(s,.018+.936*t,.943,-.019),.023,0x36383e,5)
    black.rail(12,t=>windowPoint(s,.03+.892*t,.911,-.011),.008,rubber,4)
    // The hatchback's framed side window carries the upper gasket with it.
    for(const k of sides){
      const a=k<0?.046:.577
      door.black.rail(7,t=>windowPoint(s,a,.02+.898*t,-.004),.011,edge,4)
    }
    door.black.rail(10,t=>windowPoint(s,.045+.533*t,.909,-.005),.012,rubber,5)
    door.trim.rail(9,t=>windowPoint(s,.045+.533*t,.025,-.009),.005,iron)
    const under=(u:number,v:number)=>plus(roof(s*u,v),[0,-.022,0])
    black.skin(5,8,under,0x3c3e43)
    black.box([.313*s,1.273,-.091],[.419,.022,.152],0x3c3f47,-.09)
    trim.box([.313*s,1.258,-.082],[.298,.008,.092],abs,-.09)
  }
  black.rail(14,t=>plus(roof(2*t-1,0),[0,-.027,.011]),.021,rubber,6)
  // Reinforced folded sill and shallow ridges over the metal step.
  black.box([.589,.295,.011],[.093,.059,1.185],edge)
  paint.box([.675,.286,.011],[.059,.023,1.063],0xbac1c5)
  black.box([.634,.327,.027],[.073,.013,.992],abs)
  for(let i=0;i<4;i++)trim.box([.609+.014*i,.335,.027],[.005,.003,.914],iron)
  black.box([-.643,.302,.02],[.143,.052,1.311],edge)
}

function* dash(parts:Parts,ink:CabinPrint) {
  const {black,metal,trim}=parts
  const centre=mount([.31,.844,-.613],.195)
  const deck=(x:number,y:number,z:number):P=>[x,y-.037*(x/.704)**4,z+.026*(x/.704)**2]
  const sections=[[.721,-.818],[.78,-.776],[.799,-.739],[.799,-.651],
    [.792,-.596],[.78,-.557],[.755,-.542],[.66,-.55],[.608,-.572],[.556,-.624],[.518,-.681]]
  black.skin(21,sections.length-1,(u,v)=>{
    const [y,z]=sections[Math.round(v*(sections.length-1))]
    return deck(1.366*(u-.5),y,z)
  },(_,v)=>v<.6?0x3f4249:abs)
  for(const s of sides) {
    black.skin(1,sections.length-1,(u,v)=>{
      const [y,z]=sections[Math.round(v*(sections.length-1))]
      return mid(deck(s*.683,y,z),[s*.671,.651,-.708],u)
    },edge)
  }
  black.rail(24,t=>deck(1.351*(t-.5),.663,-.544),.004,edge)
  const glove=mount([-.366,.679,-.529],.174)
  bezel(black,glove,0,0,0,.429,.151,.035,.017,abs)
  block(trim,glove,.049,.042,.007,.121,.019,.009,edge)
  block(metal,glove,.05,.046,.008,.085,.005,.008,iron)
  vent(parts,mount([-.587,.759,-.548],.227,.172),.116,.053)
  vent(parts,mount([.589,.756,-.519],.241,-.168),.092,.061)
  const tag=mount([-.221,.739,-.525],.145,.102)
  block(black,tag,0,0,0,.144,.034,.027,coal)
  legend(ink,tag,art.panel,0,0,.001,.117,.017,0xaaa89c)
  const note=mount([-.197,.709,-.516],.145,.09)
  legend(ink,note,art.port,0,0,.002,.077,.03,0xaba595)
  trim.box([-.208,.705,-.506],[.014,.021,.005],iron,.14)
  yield
  // Square-edged visor and ivory tach/speed pair in the same positions
  // and same printed stock as the driving view.
  bezel(black,centre,0,-.006,.002,.415,.175,.019,.029,0x34373e)
  bezel(black,centre,0,-.006,.005,.384,.162,.012,.024,coal)
  for(const s of sides) {
    const at=mount(centre(.085*s,0,.007),.195)
    dial(parts,ink,at,s<0?art.tach:art.speed,.056,sweep(0),true)
    for(let j=0;j<3;j++) {
      const y=.035*(j-1)
      block(black,centre,s*.165,y,.01,.03,.031,.007,edge)
      block(trim,centre,s*.165,y,.016,.024,.022,.008,j===2&&s>0?thread:0x4a5059)
      block(metal,centre,s*.165,y+.004,.018,.012,.002,.003,0xa1a3a2)
    }
  }
  for(let i=0;i<6;i++)legend(ink,centre,art.digit[[0,1,6,1,6,0][i]],.068+.00656*i,-.0375,.008,.00648,.0101,0xb9b7ae)
  legend(ink,centre,art.digit[11],0,.031,.009,.018,.03,0xffbd67)
  legend(ink,centre,art.digit[0],.014,-.003,.009,.014,.024)
  legend(ink,centre,art.signal[0],0,.061,.009,.056,.011)
  yield
  const stack=mount([-.025,.884,-.611],.321,.227)
  bezel(black,stack,0,-.105,.008,.223,.302,.053,.014,abs)
  bezel(black,stack,0,-.048,.015,.211,.176,.017,.012,edge)
  vent(parts,mount(stack(-.036,0,.017),.321,.227),.131,.055)
  dial(parts,ink,mount(stack(.068,0,.019),.321,.227),art.pod,.029,sweep(.24))
  block(trim,stack,0,-.079,.018,.201,.065,.009,coal)
  ink.tuner(mount(stack(0,-.064,.019),.321,.227),.135,.024)
  for(const s of sides){
    const x=s*.083
    trim.rod(stack(x,-.066,.018),stack(x,-.066,.032),.011,iron,12)
    trim.pod(stack(x,-.066,.032),[.011,.011,.006],rubber,.65,9)
    block(metal,stack,x,-.06,.039,.0016,.005,.002,0xc1bebb)
  }
  for(let i=0;i<6;i++){
    const x=.0228*(i-2.5)
    block(black,stack,x,-.091,.023,.021,.014,.007,iron)
    legend(ink,stack,art.preset(i),x,-.091,.024,.009,.008,0xc3c7c4)
  }
  block(black,stack,0,-.172,.043,.215,.12,.086,abs)
  block(black,stack,0,-.14,.05,.199,.046,.01,edge)
  block(black,stack,.013,-.14,.053,.144,.016,.008,coal)
  legend(ink,stack,art.cassette,-.079,-.14,.055,.029,.012,0xb0b4af)
  legend(ink,stack,art.scale,0,-.178,.052,.147,.013,0xbfc3c7)
  block(trim,stack,0,-.196,.05,.166,.006,.008,iron)
  block(metal,stack,.037,-.196,.071,.012,.014,.025,0x756e68)
  black.pod([-.017,.506,-.537],[.118,.145,.119],edge,.42,12)
  yield
  const hub=tobiHub
  black.rod([.31,.755,-.619],hub,.038,edge,10)
  for(const s of sides){
    const p:P=[.31+.172*s,.822,-.532]
    black.rod([.31,.8,-.559],p,.013,rubber,7)
    black.box(p,[.073,.024,.026],edge)
    legend(ink,mount(p,.364,-s*.15),s<0?art.stalk:art.beam,0,0,.016,s<0?.046:.022,.012,0xaeaea9)
  }
  steering(parts,hub,.148,.359,0xd53f2a,0x565962)
}

function* interior(parts:Parts,ink:CabinPrint) {
  const {black,trim,metal}=parts
  black.box([0,.252,.257],[1.30,.057,2.353],coal)
  black.box([0,.301,.805],[1.292,.058,1.154],rubber)
  const floor=.282
  black.quad([-.654,.267,-.688],[.654,.267,-.688],[.679,.753,-.787],[-.679,.753,-.787],edge)
  black.box([0,.641,-.794],[1.344,.195,.068],edge)
  for(const s of sides){
    const x=.31*s
    bucket(parts,{x,y:.48,z:.078,high:.965,tilt:.111,half:.215,length:.465,
      cloth:seat,edge:0x282d39,piping:thread,insert:(at,n)=>stamp(parts.plate,'tartan',at,8,n)})
    // Woven belt between the upper webbing guide and the floor anchor.
    const guide=windowPoint(s,.594,.638,-.043)
    const fastener:P=[.56*s,.339,.177]
    const band=(t:number,w:number):P=>{
      const p=mid(guide,fastener,t)
      p[2]+=.022*w-.077*Math.sin(t*Math.PI)
      return p
    }
    black.skin(1,7,(u,v)=>band(v,2*u-1),rubber)
    black.rail(6,t=>band(t,1),.0017,iron,3)
    black.box(guide,[.034,.042,.075],abs)
    metal.rod(guide,plus(guide,[-.031*s,0,0]),.009,iron,7)
    black.box(fastener,[.041,.09,.04],edge)
    trim.box(band(.466,0),[.01,.031,.054],0x6f737a,-.37)
    black.box([s*.584,.457,-.739],[.17,.34,.238],edge,.216)
    black.box([s*.573,.49,1.013],[.166,.38,.426],edge)
    black.box([x,.401,.647],[.562,.149,.441],edge)
    black.pod([x,.47,.61],[.283,.066,.244],abs,.46,12)
    stamp(parts.plate,'tartan',(u,v)=>[x+.39*(u-.5),.54-.039*v**7,.782-.389*v],5,5)
    yield
  }
  seatRails(parts,.31,floor,.424,-.135)
  floorControls(parts,.31,floor,-.631,0x703b36)
  black.pod([0,.367,-.092],[.081,.099,.443],rubber,.34,12)
  shifter(parts,[0,.464,-.236],.074,.151,thread,true)
  black.pod([.024,.458,-.017],[.035,.051,.078],edge,.41,10)
  black.rod([.023,.474,.044],[.023,.533,-.083],.016,rubber,8)
  metal.rod([.023,.534,-.083],[.023,.54,-.097],.009,iron,6)
  black.rod([0,1.279,-.249],[0,1.17,-.33],.011,rubber,7)
  black.pod([0,1.17,-.321],[.12,.034,.018],rubber,.47,13)
  metal.box([0,1.17,-.302],[.217,.049,.003],0x43484e)
  ink.mirror(mount([0,1.17,-.3]),.215,.048)
  yield
  yield* dash(parts,ink)
}

export const tobiEntry:Entry={car:2,atlas:tobiAtlas,mirror,
  *build(frame,leaf,print) {
    yield* opening(frame,leaf)
    yield
    yield* interior(frame,print)
  },
}
