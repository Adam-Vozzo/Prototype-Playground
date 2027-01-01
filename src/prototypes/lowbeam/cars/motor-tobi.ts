import { plus, sides } from './loft'
import { blue, bolt, brass, capGold, caseGrey, cast, coupler, hose, lid, red, rubber, steel, tube, turn } from './motor-tools'
import { battery, crossmember, fuseBox, loom, radiator, reservoir, strutBrace, strutTowers } from './motor-systems'
import { charge, filter, turbo } from './motor-boost'
import type { P } from './loft'
import type { Parts } from './finishes'
import type { MotorInk } from './motor-print'
import type { Powerplant } from './driver-hood'

function* build(parts:Parts,ink:MotorInk){
  const {black,trim,metal}=parts
  // The compact hatch has its crank across the car and a short gearbox
  // under the left-hand battery. The four primaries exit toward the nose.
  black.box([.054,.399,-1.181],[.526,.232,.274],caseGrey)
  metal.pod([-.297,.412,-1.201],[.161,.122,.148],0x85837f,.49,14)
  for(let i=0;i<5;i++)metal.box([-.318,.499,-1.274+i*.043],[.209,.051,.009],0x626365)
  metal.box([.038,.526,-1.187],[.583,.086,.299],cast)
  // The paired machined flanges continue under the charge cooler.
  trim.pod([.033,.557,-1.183],[.304,.017,.154],rubber,.286,16)
  metal.pod([.033,.573,-1.183],[.297,.012,.147],steel,.286,16)
  trim.pod([.041,.568,-1.188],[.287,.049,.134],red,.373,18)
  black.box([-.081,.612,-1.287],[.231,.017,.059],0x282a2c)
  ink.flat('word',[-.081,.622,-1.287],.224,.039)
  trim.box([-.084,.612,-1.171],[.218,.013,.071],caseGrey)
  ink.flat('series',[-.084,.62,-1.171],.203,.058)
  lid(black,[-.208,.61,-1.099],.028,.023,0x131819,14)
  ink.flat('oil',[-.208,.635,-1.099],.04,.017)
  turn(trim,[.337,.511,-1.163],0,[[-.026,.092],[.02,.093],[.028,.081],[.029,0]],0x22272c,20)
  turn(metal,[.369,.511,-1.163],0,[[0,.058],[.006,.055],[.012,0]],cast,14)
  yield
  for(let i=0;i<4;i++){
    const x=.039+(i-1.5)*.104
    tube(metal,[[x,.491,-1.283],[x,.482,-1.344],[x*.74,.418,-1.384],
      [.109+.33*x,.373,-1.428],[.117,.421,-1.435]],.023,0x8b7460,10,8)
    tube(trim,[[x,.502,-1.067],[x,.573,-1.032],[x,.572,-1.008],[x*.911,.498,-.956]],
      .028,cast,8,8)
    const boot:P=[x,.613,-1.098]
    lid(black,boot,.016,.021,rubber,10)
    tube(black,[plus(boot,[0,.017,0]),[x,.649,-1.063],[-.181,.636-i*.008,-1.017],
      [-.264,.561,-1.101+i*.009]],.0047,i%2?0xa63221:0x642122,10,6)
    for(const d of sides)bolt(metal,[x,.611,-1.187+.107*d],.006,steel)
  }
  // Cable boots plug into a four-way distributor on the gearbox side.
  turn(trim,[-.266,.554,-1.092],0,[[-.044,.036],[-.023,.046],[.012,.046],[.026,.039]],hose,10)
  for(let i=0;i<4;i++){
    lid(black,[-.266,.579,-1.109+i*.012],.007,.013,0x542b25,8)
  }
  trim.pod([.037,.501,-.977],[.268,.065,.066],caseGrey,.557,12)
  const fluid=tube(black,[[-.213,.565,-1.153],[-.287,.556,-1.147],[-.299,.567,-1.003],
    [-.256,.588,-.923],[-.156,.611,-.916]],.011,0x16191e,11,7)
  coupler(black,metal,fluid,.011,.18,.327,caseGrey)
  const transmission=tube(metal,[[-.34,.464,-1.119],[-.318,.529,-1.162],[-.291,.582,-1.283],
    [-.281,.598,-1.339]],.004,brass,8,5)
  const tab=transmission(1)
  trim.pod(tab,[.018,.021,.011],capGold,.712,8)
  black.pod(plus(tab,[0,.007,0]),[.012,.008,.012],rubber,.71,8)
  yield
  strutTowers(parts,.48,.665,-1.015,.096,0x813026)
  strutBrace(parts,.427,.683,-1.013,.064)
  black.box([0,.702,-.954],[.161,.013,.051],rubber)
  ink.flat('shop',[0,.71,-.954],.151,.03)
  yield
  battery(parts,ink,[-.419,.565,-1.382],.184,.147,true)
  reservoir(parts,[.482,.592,-1.373],.064,blue)
  reservoir(parts,[.491,.619,-1.217],.059,capGold)
  ink.flat('wash',[.482,.621,-1.373],.047,.018)
  fuseBox(parts,[-.529,.597,-1.195],.08,.138)
  yield
  trim.box([0,.444,-.871],[1.126,.417,.046],rubber)
  loom(parts,[0,.623,-.913],.53)
  metal.box([-.227,.692,-.874],[.173,.014,.068],0x727578)
  ink.flat('body',[-.227,.7,-.874],.162,.06)
  yield
  radiator(parts,[0,.553,-1.529],.322,.205)
  crossmember(parts,[0,.608,-1.57],.455)
  ink.flat('heat',[-.19,.612,-1.583],.082,.044)
  const line=tube(black,[[-.221,.562,-1.514],[-.237,.579,-1.469],[-.215,.601,-1.396],
    [-.158,.535,-1.322]],.021,hose,10,8)
  coupler(black,metal,line,.021,.074,.225,caseGrey)
  yield
}

function tune(parts:Parts,power:number,cooling:number){
  const {metal,trim,black}=parts
  turbo(parts,[.046,.459,-1.421],0,-1,.069,power)
  const feed=tube(power?metal:black,[[.017,.459,-1.421],[-.089,.473,-1.425],
    [-.209,.475,-1.388],[-.302,.501,-1.305],[-.372,.549,-1.265]],.03,power?steel:hose,15,10)
  coupler(black,metal,feed,.03,.711,.882,power>1?red:rubber)
  if(power){
    filter(parts,[-.372,.549,-1.273],.063,.148,2,1,power)
  }else{
    black.pod([-.373,.56,-1.186],[.082,.081,.108],0x23292f,.368,12)
    for(let i=0;i<5;i++)black.box([-.373,.64,-1.233+i*.027],[.117,.008,.01],caseGrey)
  }
  // The cooler and the offset inlet above it share a centreline. Denser
  // fins and different end tanks correspond to the purchased core.
  const x=.198,y=.661,z=-1.189
  const hue=[caseGrey,steel,brass,0x7198b4][cooling]
  const half=.117+.005*cooling
  black.box([x,y-.014,z],[2*half,.049,.249],0x121519)
  for(const s of sides){
    metal.pod([x+s*half,y-.009,z],[.022,.028,.127],hue,.426,10)
    trim.box([x,y+.012,z+s*.126],[2*half+.033,.016,.017],hue)
    for(const d of sides)bolt(metal,[x+s*half,y+.021,z+d*.097],.006,steel,.004)
  }
  for(const d of sides){
    metal.rod([x+d*half,y-.012,z-.104],[x+d*(half-.016),.595,z-.103],.011,cast,6)
  }
  const n=19+3*cooling
  for(let i=0;i<n;i++){
    const xx=x+(2*(i+.5)/n-1)*(half-.018)
    metal.box([xx,y+.011,z],[.003,.011,.227],cooling?0x97a1a3:0x5f6466)
  }
  for(let i=0;i<6;i++){
    trim.box([x,y+.017,z+(i-2.5)*.033],[2*half-.024,.005,.003],0x292e35)
  }
  charge(parts,[[.048,.517,-1.421],[.066,.548,-1.356],[.12,.625,-1.356],
    [.182,.645,-1.313]],.023,cooling)
  charge(parts,[[.309,.64,-1.148],[.364,.622,-1.129],[.351,.524,-1.024],
    [.277,.509,-.981]],.026,cooling)
}

export const tobiMotor:Powerplant={build,tune}
