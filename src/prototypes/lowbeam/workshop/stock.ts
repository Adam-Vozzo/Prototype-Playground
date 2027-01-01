import {
  black, blue, brass, BRUSHED, graphic, iron, ivory, light, paint, red, rubber, safety, steel, tau, zinc,
  type Finish, type Frame, type V,
} from './model.ts'
import { anglepoise, carton, drawers, oil } from './fittings.ts'
import { sweep } from './utilities.ts'
import { paintKit } from './equipment.ts'

const grey=paint(0x66736f)
const tyreWall:Finish=[0x303234,5], tread:Finish=[0x3b3c3c,11]
const enamel=paint(0x992b1c)
const lead=steel(0x2f3539)
const alloy=steel(0xb3aca1)
const brassWheel=steel(0xa68559)
const wood:Finish=[0x96714f,7]

/** A chamfered tyre profile swept about the local Z axle. Loose tyres can
 * be stacked flat. The open bead and the inner wall remain visible. */
export function tyre(b:Frame,flat=false,display=false) {
  const count=display?24:16
  const profile=[[-.104,.208],[-.113,.291],[-.088,.327],[.088,.327],
    [.113,.291],[.104,.208],[-.104,.208]] as const
  const point=(index:number,i:number):V=>{
    const [z,r]=profile[index]
    const x=r*Math.cos(i*tau/count),y=r*Math.sin(i*tau/count)
    return flat?[x,z,-y]:[x,y,z]
  }
  for(let j=0;j<profile.length-1;j++){
    const m=j===2?tread:j===5?rubber:tyreWall
    for(let i=0;i<count;i++)b.face(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),m)
  }
}

function wheel(b:Frame,bronze=false) {
  const colour=bronze?brassWheel:alloy
  tyre(b,false,true)
  // Recessed barrel, milled lip, hub and five cast spokes.
  b.tube([0,0,.082],[0,0,-.093],.194,lead,20,.194,false)
  b.tube([0,0,.098],[0,0,.084],.211,zinc,24,.194,false)
  b.tube([0,0,-.092],[0,0,-.084],.194,lead,16)
  b.tube([0,0,-.045],[0,0,.056],.064,colour,12)
  b.tube([0,0,.056],[0,0,.064],.025,zinc,10)
  for(let j=0;j<5;j++){
    const a=j*tau/5+.094
    const p=(r:number,z:number,offset=0):V=>[Math.cos(a+offset)*r,Math.sin(a+offset)*r,z]
    b.beam(p(.043,.038),p(.128,.071,.06),.042,.033,colour)
    b.beam(p(.127,.071,.06),p(.204,.067,.133),.034,.029,colour)
    b.tube(p(.043,.053,.612),p(.043,.063,.612),.009,lead,5,.009,false)
  }
}

export function racks(b:Frame) {
  // A service rack with one empty bay. Fresh stock stands on paired rails.
  for(const x of [-2.02,-.319,2.02]){
    for(const z of [.157,.824]) {
      b.box(x,0,z,.146,.038,.141,iron)
      b.box(x,.038,z,.069,2.437,.059,blue)
      b.box(x-.027,.038,z+.039,.014,2.437,.043,blue)
    }
    for(const y of [.064,.884,1.695,2.399])b.box(x,y,.49,.048,.066,.683,blue)
    b.beam([x,.139,.821],[x,1.651,.148],.039,.024,iron)
    b.beam([x,1.659,.148],[x,2.381,.821],.039,.024,iron)
  }
  for(const level of [0,.808,1.616]){
    for(const z of [.279,.692]) b.box(0,.094+level,z,4.048,.072,.062,safety)
    b.box(-1.181,.156+level,.487,1.62,.05,.582,wood)
    for(const x of [-1.181,.123,1.231])b.front(x,.107+level,.724,.152,.047,graphic(22))
  }
  b.beam([-.28,.134,.174],[1.968,2.401,.174],.043,.031,iron)
  b.beam([1.968,.134,.171],[-.28,2.401,.171],.043,.031,iron)
  for(let j=0;j<3;j++){
    const y=.412+.808*j
    const count=[6,8,4][j]
    for(let i=0;i<count;i++){
      const x=-.143+i*.246+(i>3?.175:0)+(j===2?.75:0)
      tyre(b.at(x,y,.488,Math.PI/2))
      if((i+j)%4===1)b.front(x,y+.031,.814,.133,.072,graphic(22))
    }
  }
  wheel(b.at(-1.555,.535,.493,.128),true)
  wheel(b.at(-.829,.535,.539,-.092),true)
  wheel(b.at(-1.572,1.343,.47,.016))
  wheel(b.at(-.826,1.343,.49,-.11))
  carton(b,-1.54,1.825,.487,.664,.436,.523,-.034)
  carton(b,-.828,1.825,.487,.616,.334,.55,.105)
  b.box(.617,2.346,.868,1.39,.202,.055,black)
  b.front(.617,2.354,.901,1.343,.181,graphic(12))
  // An opened bundle beside the trolley.
  for(let i=0;i<3;i++)tyre(b.at(-1.957+i*.022,.113+i*.226,1.22+i*.04,i*.26),true)
  wheel(b.at(-1.325,.327,1.488,.427))
  carton(b,1.53,0,1.164,.669,.418,.483,-.215)
  carton(b,1.543,.418,1.19,.533,.301,.404,.042)
}

export function castors(b:Frame,width:number,depth:number) {
  for(const side of [-1,1])for(const end of [-1,1]){
    const t=b.at((width*.5-.079)*side,0,(depth*.5-.061)*end,.161*side+.286*end)
    t.tube([-.026,.052,.023],[.026,.052,.023],.052,rubber,8)
    t.box(0,.089,0,.056,.044,.082,iron)
    t.box(.031*side,.042,.016,.01,.062,.041,zinc)
  }
}
export function chest(b:Frame) {
  castors(b,.83,.589)
  drawers(b.at(0,.133,0),.829,enamel,true)
  b.box(0,.925,0,.86,.042,.629,black)
  for(const s of [-1,1])b.box(.418*s,.966,0,.022,.04,.623,red)
  b.box(0,.965,-.309,.827,.041,.021,red)
  for(const z of [-.23,.227])b.box(-.451,.828,z,.097,.028,.031,iron)
  b.tube([-.494,.844,-.237],[-.494,.844,.247],.018,zinc,7)
  b.front(.097,.364,.326,.293,.077,graphic(3))
  // A ratchet and small tray of sockets left above the open top drawer.
  b.box(.151,.969,-.044,.403,.022,.199,blue)
  for(let i=0;i<6;i++)b.tube([.018+i*.051,.991,-.021],[.018+i*.051,1.037+i*.004,-.021],.016,zinc,6)
  b.tube([-.31,.977,-.21],[-.097,.977,.137],.012,zinc,6)
  b.tube([-.31,.979,-.21],[-.257,.979,-.123],.019,red,6)
  b.tube([-.1,.972,.139],[-.1,.996,.139],.031,iron,8)
}

export function drum(b:Frame,colour:Finish) {
  b.tube([0,0,0],[0,.871,0],.291,colour,18,.291,false)
  for(const y of [.013,.29,.564,.853]) b.tube([0,y,0],[0,y+.024,0],.302,colour,18,.302,false)
  b.tube([0,.854,0],[0,.865,0],.291,iron,18)
  b.tube([-.129,.865,.087],[-.129,.896,.087],.036,zinc,7)
  b.front(0,.606,.297,.219,.169,graphic(13))
}

function muffler(b:Frame,h:number,colour:Finish) {
  b.tube([0,-.11,0],[0,.137,0],.043,zinc,8)
  b.tube([0,.031,0],[0,.084,0],.061,colour,12,.117,false)
  b.tube([0,.084,0],[0,h,0],.117,colour,12,.117,false)
  b.tube([0,h,0],[0,h+.045,0],.117,colour,12,.053,false)
  for(const y of [.114,h-.045])b.tube([0,y,0],[0,y+.028,0],.12,iron,12,.12,false)
  sweep(b,[[0,h+.037,0],[.002,h+.109,0],[.066,h+.161,.02],[.108,h+.231,.046],[.11,h+.288,.05]],.046,zinc)
  b.box(0,.234,-.153,.104,.104,.114,iron)
  b.box(0,h-.063,-.144,.104,.065,.119,iron)
}

function extractor(b:Frame) {
  b.box(0,0,0,.581,.073,.167,iron)
  for(const x of [-.179,.179])b.box(x,.016,-.117,.048,.06,.171,zinc)
  b.box(0,.582,-.039,.076,.071,.244,iron)
  // Four curved pipes join two intermediate collectors and a common outlet.
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.153,s=Math.sign(x)
    const p:V[]=[[x,.05,.014],[x,.221,.011],[x,.277,.031],[x*.86,.329,.066],
      [.084*s,.381,.092+(i%2)*.071],[.079*s,.46,.11+(i%2)*.057]]
    sweep(b,p,.031,i%2?alloy:brass,7)
  }
  for(const s of [-1,1]){
    b.tube([s*.078,.418,.126],[s*.054,.559,.113],.064,zinc,9,.051,false)
    b.tube([s*.054,.554,.113],[s*.023,.649,.098],.051,alloy,9,.044,false)
  }
  b.tube([0,.613,.097],[0,.804,.097],.073,iron,10)
  b.tube([0,.782,.097],[0,.815,.097],.089,zinc,9)
}

export function fabrication(b:Frame) {
  const mat:Finish=[0x535e5c,10]
  b.part('detail',36).box(0,1.046,.064,4.44,1.286,.11,mat)
  for(const y of [1.12,1.871,2.305])b.box(0,y,.152,4.475,.042,.067,iron)
  for(const x of [-2.21,.16,2.21])b.box(x,.056,.133,.048,2.26,.068,iron)
  for(const x of [-2.146,-.466,1.1,2.146]){
    for(const z of [.164,.772])b.box(x,0,z,.071,.896,.071,grey)
    b.box(x,.052,.474,.071,.067,.65,grey)
  }
  b.box(0,.838,.473,4.39,.07,.706,iron)
  b.box(0,.908,.473,4.49,.058,.739,wood)
  b.part('detail',63).box(0,.966,.473,4.514,.015,.747,[0x85847c,BRUSHED],{side:'top',build:paintKit})
  b.box(0,.06,.473,4.405,.052,.669,grey)
  b.box(0,2.325,.311,4.506,.067,.539,iron)
  for(let i=0;i<3;i++)muffler(b.at(-1.907+i*.349,1.243,.331),[.649,.547,.691][i],i===1?brass:alloy)
  extractor(b.at(-.598,1.208,.245))
  b.box(1.191,1.415,.196,1.842,.852,.068,enamel)
  b.front(1.191,1.421,.234,1.807,.833,graphic(3))
  b.front(-.132,1.498,.163,.239,.351,graphic(14))
  for(let j=0;j<3;j++){
    const a=b.at(-1.871+.474*j,.112,.478)
    carton(a,0,0,0,.45,.339,.434,.014-j*.037)
    if(j!==1)carton(a,0,.34,0,.394,.248,.356,.046-j*.039)
  }
  b.box(.291,.119,.514,1.23,.481,.529,black)
  b.box(.291,.61,.512,1.23,.132,.542,blue)
  for(const x of [-.109,.711]){
    b.box(x,.536,.781,.069,.136,.013,zinc)
    b.box(x,.594,.791,.053,.049,.027,black)
  }
  for(let i=0;i<3;i++)oil(b,1.445+i*.236,.112,.562,i?red:blue)
  anglepoise(b.at(1.43,.982,.483,-.286))
  carton(b,1.799,.981,.441,.296,.231,.319,-.101)
  // Stubby radio and dials, a portable welding supply and coiled leads.
  b.box(-1.811,.981,.509,.491,.261,.214,black)
  b.front(-1.892,1.019,.62,.241,.16,graphic(19,0xffffff,.54))
  for(const x of [-1.705,-1.623])b.tube([x,1.106,.609],[x,1.106,.657],.026,iron,7)
  b.box(.134,.981,.49,.476,.332,.359,safety)
  b.box(.134,1,.678,.424,.297,.019,black)
  b.front(.075,1.174,.692,.231,.081,graphic(12))
  for(const x of [.024,.217]){
    b.tube([x,1.058,.691],[x,1.058,.738],.041,brass,7)
    b.box(x,1.311,.499,.031,.077,.047,iron)
    const p:V[]=[[x,1.071,.739],[x+.06,.998,.82],[x+.082,.939,.925],[x+.082,.63,.945]]
    for(let k=0;k<=30;k++){
      const t=k*tau/20
      p.push([x-.123+.208*Math.cos(t),.525-.261*Math.sin(t),.946+k*.0018])
    }
    p.push([x-.327,.871,.933],[x-.381,.993,.85],[x-.41,1,.513])
    sweep(b,p,.014,x<.11?black:enamel,5)
  }
  b.box(.119,1.375,.501,.227,.029,.05,rubber)
  b.tube([1.002,.996,.722],[1.491,.996,.594],.018,iron,7)
  b.tube([1.318,1,.637],[1.479,1,.599],.024,red,7)
  b.box(.874,.983,.621,.208,.016,.154,ivory)
  b.box(.232,1.232,.695,.045,.026,.014,light(0x93ee83,1.3))
}
