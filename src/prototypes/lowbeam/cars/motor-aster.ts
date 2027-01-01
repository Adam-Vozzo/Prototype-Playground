import { plus, sides, tau } from './loft'
import { battery, crossmember, fuseBox, loom, radiator, reservoir, strutBrace, strutTowers } from './motor-systems'
import { blue, bolt, brass, capGold, caseGrey, cast, coupler, hose, lid, red, rubber, steel, tube, turn } from './motor-tools'
import { charge, filter, turbo } from './motor-boost'
import type { P } from './loft'
import type { Parts } from './finishes'
import type { MotorInk } from './motor-print'
import type { Powerplant } from './driver-hood'

const middle=-1.372
const bores=Array.from({length:6},(_,i)=>middle+(i-2.5)*.103)

function longBlock({black,trim,metal}:Parts,ink:MotorInk){
  // Twin wrinkle-painted covers either side of a recessed coil gallery.
  black.box([0,.416,middle],[.31,.268,.704],0x363a3d)
  metal.box([0,.557,middle],[.349,.091,.685],cast)
  trim.pod([0,.613,middle],[.177,.043,.343],0x292c33,.38,14)
  for(const s of sides){
    const x=s*.105
    trim.pod([x,.646,middle],[.069,.046,.342],red,.377,20)
    for(const k of sides){
      metal.rod([x+k*.031,.691,-1.649],[x+k*.031,.691,-1.095],.0027,0xe6c8b0,5)
      for(const j of [0,1,3,5]){
        const z=bores[j]
        bolt(metal,[x+k*.053,.684,z],.0068,steel,.005)
      }
    }
  }
  black.box([0,.653,middle],[.083,.012,.636],rubber)
  ink.label('word',[0,.661,-1.304],[0,0,-.447],[-.056,0,0])
  ink.label('series',[0,.661,-1.603],[0,0,-.134],[-.041,0,0])
  // Oil cap and cylinder end plate.
  lid(black,[.105,.687,-1.568],.032,.023,caseGrey,14)
  ink.flat('oil',[.105,.711,-1.568],.044,.019)
  trim.pod([0,.609,-1.715],[.174,.069,.048],caseGrey,.377,14)
  ink.flat('induction',[0,.68,-1.715],.27,.024)
  for(const s of sides){
    const centre:P=[s*.086,.568,-1.759]
    turn(metal,centre,2,[[.008,.074],[-.012,.074],[-.017,.067],[-.02,.042],[-.023,0]],cast,20)
    turn(trim,centre,2,[[-.019,.061],[-.022,.047]],0x555b62,18)
    for(let j=0;j<6;j++){
      const p=plus(centre,[.051*Math.cos(tau*j/6),.051*Math.sin(tau*j/6),-.022])
      trim.rod(p,plus(p,[0,0,-.007]),.0065,0x272831,6)
    }
  }
  // The drive belt follows both cam wheels and the crank pulley below.
  turn(trim,[0,.377,-1.769],2,[[.029,.059],[-.003,.065],[-.017,.052],[-.017,0]],rubber,16)
  for(const s of sides){
    metal.rod([s*.165,.57,-1.089],[s*.165,.57,-1.681],.008,steel,6)
    trim.box([s*.16,.548,middle],[.047,.021,.69],hose)
    black.skin(1,1,(u,v)=>[s*(.06+.097*u),.358+.184*u,-1.749-.022*v],rubber)
    metal.box([s*.094,.452,-1.735],[.027,.036,.057],0x565459)
  }
}

function banks({metal,black,trim}:Parts){
  for(const z of bores){
    const stack=tube(metal,[[.139,.515,z],[.206,.523,z],[.244,.577,z],[.307,.595,z]],.035,cast,9,8)
    trim.rod(stack(.236),stack(.311),.041,hose,8)
    const throttle=stack(.455)
    trim.box(plus(throttle,[0,.035,0]),[.037,.042,.027],rubber)
    bolt(metal,plus(throttle,[0,.056,0]),.0058,brass)
    tube(metal,[[-.132,.526,z],[-.199,.52,z],[-.239,.48,z],[-.267,.417,z+.05],
      [-.298,.404,-1.345+(z-middle)*.423]],.023,0x897057,13,7)
  }
  metal.pod([.328,.6,middle],[.069,.056,.304],0x9ba6ab,.56,16)
  tube(trim,[[.178,.602,-1.687],[.2,.616,-1.65],[.205,.613,-1.119],[.216,.559,-1.037]],.012,0x35516a,10,7)
  tube(black,[[.342,.597,-1.113],[.384,.631,-1.074],[.382,.563,-.96],[.521,.596,-.949]],.01,hose,12,6)
  // Two breather take-offs on the cam cover. One reaches the vented
  // oil separator inside the left wing. The other descends to the block.
  lid(trim,[-.081,.685,-1.129],.024,.016,hose,10)
  lid(trim,[-.121,.68,-1.233],.017,.016,hose,10)
  const path=tube(black,[[-.081,.698,-1.129],[-.138,.707,-1.093],[-.261,.676,-1.117],
    [-.266,.642,-1.306],[-.409,.589,-1.424],[-.462,.588,-1.459]],.014,rubber,17,9)
  coupler(black,metal,path,.014,.317,.429,caseGrey)
  tube(black,[[-.121,.694,-1.233],[-.149,.701,-1.236],[-.186,.628,-1.233],
    [-.183,.609,-1.552],[-.152,.478,-1.664]],.008,caseGrey,13,6)
  const can:P=[-.491,.528,-1.459]
  turn(metal,can,1,[[-.084,.041],[-.08,.046],[.067,.046],[.072,.041],[.072,0]],cast,14)
  for(const h of [-.042,.049]){
    turn(trim,can,1,[[h-.007,.044],[h-.006,.049],[h+.006,.049],[h+.007,.044]],hose,12)
    trim.box(plus(can,[-.057,h,0]),[.055,.02,.077],rubber)
  }
  lid(black,plus(can,[0,.071,0]),.026,.017,caseGrey,12)
  for(let i=0;i<4;i++)black.box(plus(can,[.01*(i-1.5),.087,0]),[.004,.006,.029],cast)
  metal.rod(plus(can,[.027,.061,0]),plus(can,[.064,.061,.009]),.019,brass,8)
  tube(black,[plus(can,[0,-.069,0]),[-.487,.411,-1.44],[-.407,.413,-1.408],[-.263,.389,-1.361]],
    .009,rubber,9,6)
  tube(black,[[-.199,.437,-1.683],[-.245,.591,-1.696],[-.24,.625,-1.679]],.005,brass,6,5)
  trim.rail(13,t=>[-.24+.012*Math.cos(t*tau),.636+.014*Math.sin(t*tau),-1.679],.004,capGold,5)
}

function* build(parts:Parts,ink:MotorInk){
  const {metal,trim,black}=parts
  longBlock(parts,ink)
  yield
  banks(parts)
  yield
  strutTowers(parts,.526,.692,-1.281,.106,0x8b3328)
  strutBrace(parts,.463,.71,-1.283,.166)
  trim.box([0,.731,-1.117],[.144,.013,.049],caseGrey)
  ink.flat('shop',[0,.739,-1.117],.131,.027)
  yield
  battery(parts,ink,[.484,.568,-1.676],.24,.179,true)
  fuseBox(parts,[.548,.596,-1.458],.151,.103)
  reservoir(parts,[-.51,.603,-1.034],.078,blue)
  reservoir(parts,[.489,.617,-1.031],.063,capGold)
  ink.flat('wash',[-.51,.633,-1.034],.051,.021)
  yield
  trim.box([0,.474,-.926],[1.213,.427,.033],0x30363d)
  loom(parts,[0,.644,-.963],.622)
  black.box([-.266,.703,-.935],[.229,.018,.089],0x20272e)
  ink.flat('body',[-.266,.713,-.935],.203,.074)
  const line=tube(black,[[.479,.581,-.989],[.358,.594,-.998],[.109,.711,-.985],
    [.094,.681,-1.088]],.009,hose,9,7)
  coupler(black,metal,line,.009,.047,.178,caseGrey)
  yield
  radiator(parts,[0,.562,-1.872],.385,.252)
  crossmember(parts,[0,.605,-1.94],.514)
  const returnHose=tube(black,[[.295,.562,-1.864],[.279,.586,-1.826],[.212,.57,-1.776],
    [.188,.544,-1.709],[.14,.502,-1.665]],.026,0x171f27,11,9)
  for(const k of [.09,.818])metal.rod(returnHose(k),returnHose(k+.049),.028,steel,10)
  ink.flat('heat',[-.227,.609,-1.953],.089,.051)
  yield
}

function tune(parts:Parts,power:number,cooling:number){
  const {black,metal,trim}=parts
  const centre:P=[-.307,.505,-1.481]
  turbo(parts,centre,2,-1,.089,power)
  const cold=tube(power?metal:black,[[-.307,.505,-1.519],[-.31,.504,-1.567],
    [-.394,.549,-1.61],[-.45,.536,-1.672]],.039+.002*power,power?steel:hose,13,10)
  coupler(black,metal,cold,.039+.002*power,.053,.227,power>=2?red:caseGrey)
  if(power){
    // Folded heat shield between the filter and the turbine housing.
    const shield=(u:number,v:number):P=>[-.343+.031*v,.389+.215*v,-1.603-.219*u]
    metal.skin(3,2,shield,0x74777b)
    trim.rail(3,t=>shield(t,1),.004,rubber,5)
    metal.skin(4,1,(u,v)=>plus(shield(u,0),[-v*.209,0,0]),cast)
    for(const x of [-.382,-.523])bolt(metal,[x,.39,-1.797],.007,steel)
    filter(parts,[-.45,.536,-1.663],.079,.131,2,-1,power)
  }else{
    black.pod([-.458,.515,-1.739],[.113,.097,.129],0x252931,.36,14)
    for(let i=0;i<6;i++)black.box([-.461,.613,-1.81+i*.029],[.167,.007,.013],0x353b41)
  }
  const air=charge(parts,[[.316,.57,-1.601],[.314,.599,-1.67],[.329,.578,-1.755],
    [.38,.498,-1.795],[.398,.423,-1.888],[.378,.277,-2.118]],.038,cooling)
  charge(parts,[[-.305,.575,-1.474],[-.227,.59,-1.469],[-.217,.582,-1.638],
    [-.234,.463,-1.774],[-.349,.381,-1.887],[-.376,.269,-2.111]],.031,cooling)
  if(power>1){
    const boss=plus(air(.361),[0,.032,0])
    lid(metal,boss,.027,.035,power===3?0x426697:0xa4673f)
    tube(black,[plus(boss,[0,.033,0]),[.306,.643,-1.69],[.272,.637,-1.556],[.265,.581,-1.403]],
      .005,rubber,11,6)
  }
}

export const asterMotor:Powerplant={build,tune}
