import { stamp } from './tobi-finish'
import { rubber, abs, iron, red } from './tobi-panels'
import { lerp, sides, tau } from './loft'
import type { P } from './loft'
import type { Parts } from './finishes'
import type { DoorCuts } from './door-cut'

const cloth=0x383f51,edge=0x252c39,thread=0xb04a2b

function seats(parts:Parts,s:number) {
  const {black,trim,plate,metal}=parts
  const x=.31*s
  // The broad backrest tapers to meet a separate two-post head restraint.
  const seat=(u:number,v:number,h=0):P=>{
    const q=2*u-1
    return [x+q*(.197-.018*v),.461+.506*v,.054+.128*v-.081*q**4-h]
  }
  const cushion=(u:number,v:number,h=0):P=>{
    const q=2*u-1
    return [x+.201*q,.474+.051*v+.039*q**4+h,.058-.446*v]
  }
  black.skin(12,5,seat,cloth)
  black.skin(10,5,cushion,cloth)
  stamp(plate,'tartan',(u,v)=>seat(.194+.612*u,.048+.863*v,.005),8,6)
  stamp(plate,'tartan',(u,v)=>cushion(.19+.62*u,.016+.92*v,.004),8,6)
  black.pod([x,.716,.192],[.186,.242,.059],edge,.46,12)
  for(const k of sides){
    black.pod([x+k*.17,.716,.062],[.062,.26,.087],edge,.61,12)
    black.pod([x+k*.174,.461,-.156],[.058,.081,.224],cloth,.58,10)
    black.rail(8,t=>seat(.5+.297*k,t,.008),.003,thread)
    metal.rod([x+.074*k,.928,.188],[x+.074*k,1.051,.202],.007,iron,6)
    black.rail(8,t=>cushion(.5+.312*k,t,.006),.003,thread)
  }
  black.pod([x,1.068,.221],[.135,.085,.072],edge,.44,16)
  trim.pod([x,1.064,.29],[.058,.012,.004],0x161a22,.38,7)
  for(let i=0;i<3;i++){
    black.quad([x-.031+.021*i,1.056,.295],[x-.017+.021*i,1.056,.295],
      [x-.009+.021*i,1.072,.295],[x-.023+.021*i,1.072,.295],i===0?thread:0xaea28b)
  }
  black.box([x-s*.228,.526,-.038],[.038,.096,.056],rubber)
  trim.box([x-s*.228,.576,-.038],[.028,.007,.048],red)
}

function controls({black,metal,trim,plate}:Parts) {
  black.pod([0,.691,-.662],[.685,.103,.106],abs,.47,16)
  black.pod([.308,.829,-.617],[.224,.089,.049],rubber,.3,15)
  stamp(plate,'binnacle',(u,v)=>[.103+.416*u,.774+.125*v,-.557-.011*v])
  stamp(plate,'radio',(u,v)=>[-.074+.147*u,.634+.079*v,-.545-.018*v])
  black.pod([0,.536,-.602],[.103,.154,.054],rubber,.31,10)
  for(let i=0;i<4;i++){
    black.box([-.52,.723+i*.019,-.572],[.167,.009,.026],rubber)
    trim.box([-.012,.737+i*.014,-.57],[.16,.006,.021],iron)
  }
  const hub:P=[.31,.871,-.523]
  const point=(a:number,r:number):P=>[hub[0]+Math.cos(a)*r,hub[1]+.89*Math.sin(a)*r,hub[2]-.451*Math.sin(a)*r]
  black.rod([.31,.74,-.736],hub,.035,rubber,12)
  black.rail(36,t=>point(t*tau,.162),.015,abs,7)
  black.box([0,.375,-.197],[.143,.134,.535],rubber)
  black.pod([0,.45,-.234],[.06,.051,.07],abs,.58,10)
  metal.rod([0,.437,-.226],[0,.593,-.207],.012,iron,7)
  trim.pod([0,.606,-.207],[.032,.039,.033],rubber,.86,10)
  black.rod([0,1.268,-.314],[0,1.169,-.33],.011,rubber,7)
  black.pod([0,1.17,-.321],[.12,.034,.018],rubber,.47,13)
  metal.box([0,1.17,-.302],[.217,.049,.003],0x808a91)
}

export function tobiCabin(parts:Parts,cuts:DoorCuts) {
  const {black,trim,metal,plate}=parts
  cuts.mark('omit',()=>{
    black.box([0,.35,.209],[1.31,.068,2.74],rubber)
    // Behind the dash, the footwell closes against the base of the cowl.
    // A high sightline through the hatch passes between the two seats.
    black.quad([-.686,.343,-.666],[.686,.343,-.666],[.699,.759,-.737],[-.699,.759,-.737],edge)
    controls(parts)
  })
  for(const s of sides) {
    cuts.mark('omit',()=>{
      seats(parts,s)
      black.box([s*.691,.579,.288],[.049,.389,2.054],edge)
      black.pod([s*.621,.679,-.08],[.068,.038,.258],abs,.47,10)
      trim.box([s*.612,.71,-.17],[.042,.017,.089],iron)
      black.rail(4,t=>[s*lerp(.611,.541,t),1.122-.62*t,.55-.319*t],.017,rubber,4)
    })
    black.pod([s*.297,.637,.883],[.285,.183,.078],cloth,.52,10)
    stamp(plate,'tartan',(u,v)=>[s*.297+.402*(u-.5),.54+.223*v,.787+.036*v])
    // Slim rear diagonal brace, visible through the upright hatch.
    metal.rod([s*.538,.728,1.351],[s*.548,1.163,.839],.022,0x776b60,7)
    trim.rod([s*.568,.732,1.306],[0,.921,.846],.018,0x924124,7)
    black.pod([s*.364,.786,1.309],[.109,.023,.101],rubber,.77,12)
    for(let i=0;i<6;i++)
      trim.rod([s*.364-.066,.809,1.269+.016*i],[s*.364+.066,.809,1.269+.016*i],.003,iron,4)
  }
  black.box([0,.739,1.219],[1.264,.057,.725],rubber)
  black.rod([-.544,1.157,.839],[.544,1.157,.839],.02,edge,7)
}
