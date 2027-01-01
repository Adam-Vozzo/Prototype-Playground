import { plus, sides } from './loft'
import { blue, bolt, brass, capGold, caseGrey, cast, chrome, coupler, hose, lid, red, rubber, steel, tube, turn } from './motor-tools'
import { crossmember, fuseBox, loom, reservoir, strutBrace, strutTowers } from './motor-systems'
import { charge, filter, turbo } from './motor-boost'
import type { P } from './loft'
import type { Parts } from './finishes'
import type { MotorInk } from './motor-print'
import type { Powerplant } from './driver-hood'

function cylinderBank(parts:Parts,ink:MotorInk,s:number){
  const {trim,black,metal}=parts
  const section=(u:number,v:number,z:number):P=>[
    s*(.166+.949*u+.313*v),.629-.313*u+.949*v,z,
  ]
  const block=(x:number,y:number,w:number,h:number,z0:number,z1:number,tint:number)=>{
    const plane=(z:number)=>[
      section(x,y,z),section(x+w,y,z),section(x+w,y+h,z),section(x,y+h,z),
    ]
    trim.section(plane(z0),plane(z1),tint)
  }
  // A longitudinal V6, with a three-port exhaust branch outside each head.
  block(-.102,-.19,.217,.189,.81,1.296,0x56585c)
  block(-.109,-.019,.224,.016,.798,1.307,cast)
  block(-.104,-.002,.211,.072,.805,1.299,red)
  block(-.047,.071,.104,.011,.837,1.276,0x542329)
  ink.label('induction',section(0,.084,1.058),[0,0,-.388*s],[-.044*s,.0141,0])
  for(const k of sides) {
    metal.rod(section(.069*k,.071,.842),section(.069*k,.071,1.262),.0042,0xffcaba,6)
    for(const z of [.839,.997,1.124,1.268])bolt(metal,section(.086*k,.071,z),.007,steel)
  }
  lid(black,section(.072,.069,.9),.026,.02,rubber,12)
  ink.flat('oil',section(.072,.092,.9),.038,.019,true)
  const fuel=(z:number)=>section(.123,.032,z)
  metal.rod(fuel(.84),fuel(1.263),.012,0x927c54,10)
  const plug=section(.109,.032,.836)
  trim.rod(plug,fuel(.867),.018,caseGrey,7)
  const vent=tube(black,[section(.095,.023,.841),[.327*s,.691,.86],[.361*s,.619,.782],
    [.321*s,.562,.679]],.009,hose,9,7)
  coupler(black,metal,vent,.009,.122,.301,caseGrey)
  const wires:P[]=[]
  for(let i=0;i<3;i++){
    const z=.896+.154*i
    const start=section(-.093,.023,z)
    tube(metal,[start,plus(start,[-.043*s,.035,0]),[.037*s,.682,z],[.032*s,.71,z]],
      .029,cast,8,8)
    tube(trim,[section(.093,-.056,z),section(.178,-.026,z),[.33*s,.526,z],
      [.313*s,.469,1.013+.034*i]],.023,0x966444,11,8)
    const socket=section(.106,.028,z)
    trim.box(socket,[.049,.041,.051],0x222627)
    tube(black,[socket,[.311*s,.641,z],[.326*s,.609,z+.066],
      [.352*s,.584,z+.093]],.006,0x171c21,7,6)
    wires.push([.352*s,.584,z+.093])
  }
  tube(black,[[.386*s,.588,.759],...wires,[.388*s,.513,1.393]],.011,hose,12,7)
  // Oil return, crimped into the rear of the two heads.
  const returnLine=tube(black,[section(.063,.023,1.282),[.215*s,.643,1.321],
    [.165*s,.491,1.368],[.136*s,.441,1.36]],.012,0x191d23,9,7)
  coupler(black,metal,returnLine,.012,.13,.331,blue)
}

function* build(parts:Parts,ink:MotorInk){
  const {metal,trim,black}=parts
  black.box([0,.373,1.102],[.351,.202,.635],0x292a2b)
  for(const s of sides){
    cylinderBank(parts,ink,s)
    yield
  }
  // Short plenums meet over the valley. The aft badge can be read from
  // the rear corner, even with one of the larger wings installed.
  metal.pod([0,.701,1.067],[.087,.042,.213],0x929595,.41,16)
  trim.box([0,.741,1.052],[.113,.012,.349],0x1b2027)
  ink.label('word',[0,.748,1.049],[0,0,.322],[.047,0,0])
  for(const s of sides){
    metal.rod([s*.045,.749,.915],[s*.045,.749,1.217],.0025,chrome,5)
    for(const z of [.908,1.194])bolt(metal,[s*.043,.748,z],.006)
  }
  trim.box([0,.71,1.256],[.145,.021,.069],caseGrey)
  ink.flat('series',[0,.722,1.256],.134,.046,true)
  turn(metal,[0,.447,1.273],2,[[.003,.126],[.119,.142],[.181,.127],[.352,.085],
    [.368,.051],[.376,0]],0x777c7d,16)
  for(let i=0;i<9;i++){
    const z=1.404+i*.021
    metal.box([0,.565-.005*i,z],[.166,.036,.009],cast)
  }
  yield
  strutTowers(parts,.409,.716,1.255,.07,0x612128)
  strutBrace(parts,.374,.733,1.235,.166)
  trim.box([0,.751,1.401],[.151,.014,.045],caseGrey)
  ink.flat('shop',[0,.759,1.401],.141,.03,true)
  yield
  for(const s of sides){
    // Side stays tie the rear cross beam into the bulkhead.
    const foot:P=[s*.371,.449,1.564]
    const tip:P=[s*.369,.64,.691]
    metal.rod(tip,foot,.018,steel,7)
    metal.rod(foot,[s*.198,.361,1.595],.016,cast,7)
    trim.pod(foot,[.042,.032,.04],0x373638,.61,8)
    // Cradle around the gearbox, with a separate rub strip at the foot
    // of the louvres and hoses disappearing into the outboard coolers.
    metal.rod(foot,[s*.348,.667,1.617],.021,cast,8)
    trim.rod(foot,[s*.347,.51,1.445],.031,hose,7)
    metal.rod([s*.117,.445,1.479],[s*.335,.52,1.496],.018,cast,8)
    const coolant=tube(black,[[s*.131,.474,1.336],[s*.174,.463,1.487],[s*.328,.517,1.522],
      [s*.377,.625,1.473],[s*.417,.607,1.346]],.017,rubber,12,7)
    coupler(black,metal,coolant,.017,.417,.584,0x532b28)
    metal.rod([s*.344,.674,1.591],[s*.295,.686,1.644],.011,steel,6)
    bolt(metal,plus(foot,[0,.032,0]),.009,brass)
  }
  black.box([0,.515,.617],[.827,.381,.037],rubber)
  loom(parts,[0,.647,.658],.396)
  fuseBox(parts,[.329,.708,.711],.125,.121)
  reservoir(parts,[-.348,.661,.737],.069,capGold)
  yield
  crossmember(parts,[0,.738,1.639],.44,true)
  metal.box([.219,.748,1.622],[.186,.016,.081],0x555c60)
  ink.flat('body',[.219,.757,1.622],.178,.068,true)
  trim.box([-.228,.744,1.629],[.148,.014,.074],rubber)
  ink.flat('heat',[-.228,.752,1.629],.127,.064,true)
  yield
}

function tune(parts:Parts,power:number,cooling:number){
  const {black,metal}=parts
  for(const s of sides){
    turbo(parts,[s*.315,.498,1.159],2,1,.075,power)
    const feed=tube(power?metal:black,[[s*.315,.498,1.191],[s*.308,.514,1.265],[s*.261,.622,1.303],
      [s*.226,.644,1.368]],.039,power?steel:hose,15,10)
    coupler(black,metal,feed,.039,.093,.247,power>1?red:caseGrey)
    filter(parts,[s*.226,.644,1.36],.073,.169,2,1,power)
    charge(parts,[[s*.314,.55,1.139],[s*.356,.568,1.087],
      [s*.388,.531,.935],[s*.432,.443,.791]],.028,cooling)
    charge(parts,[[s*.42,.498,.797],[s*.269,.664,.76],[s*.186,.703,.753],
      [s*.072,.699,.806],[s*.032,.681,.902]],.032,cooling)
  }
}

export const ibisMotor:Powerplant={build,tune}
