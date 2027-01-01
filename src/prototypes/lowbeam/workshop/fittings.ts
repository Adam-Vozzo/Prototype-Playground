import {
  black, blue, brass, BRUSHED, graphic, iron, ivory, light, paint, random, red, rubber, safety, steel, tau, zinc,
  type Frame, type Finish, type V,
} from './model.ts'
import { sweep } from './utilities.ts'
import { rotor } from './equipment.ts'

const gunmetal=steel(0x4b5153)
const battleship=paint(0x62706d)
const enamel=paint(0x296166)
const timber:Finish=[0x9c7751,7]
const rag:Finish=0x446e88
const paper=0xe1d5bb
const sides=[-1,1]

export function carton(b:Frame,x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
  const a=b.at(x,y,z,angle)
  a.box(0,0,0,w,h,d,[0xb08960,7])
  a.box(0,h-.015,0,w+.006,.017,d+.006,timber)
  a.box(0,h-.064,d/2+.002,.054,.065,.004,0x926843)
  a.horizontal(0,h+.003,0,.054,d+.005,0x926843)
  a.front(-.18*w,h*.21,d/2+.004,Math.min(.19,w*.43),Math.min(.099,h*.41),graphic(22))
}
function tin(b:Frame,x:number,y:number,z:number,r:number,h:number,col:Finish,top:Finish) {
  b.tube([x,y,z],[x,y+h,z],r,col,8,r,false)
  b.tube([x,y+h,z],[x,y+h+.019,z],r,top,8)
  b.tube([x,y+h*.2,z],[x,y+h*.61,z],r+.001,ivory,8,r+.001,false)
  b.tube([x,y+h*.5,z],[x,y+h*.62,z],r+.002,red,8,r+.002,false)
}
export function oil(b:Frame,x:number,y:number,z:number,col:Finish) {
  b.box(x,y,z,.193,.264,.125,col)
  b.box(x-.039,y+.264,z,.112,.029,.118,col)
  b.tube([x-.063,y+.287,z],[x-.063,y+.316,z],.028,black,8)
  b.box(x+.071,y+.256,z,.036,.104,.074,col)
  b.box(x+.027,y+.335,z,.121,.029,.074,col)
  b.beam([x-.061,y+.274,z],[x-.024,y+.35,z],.033,.061,col)
  b.front(x,y+.038,z+.065,.167,.17,graphic(13))
}

function spanner(b:Frame,x:number,y:number,h:number) {
  b.box(x,y-h,.167,.023,h-.01,.017,zinc)
  b.box(x,y-h+.04,.177,.01,h-.115,.003,gunmetal)
  b.tube([x,y-h,.163],[x,y-h,.183],.031,zinc,8)
  b.tube([x,y-h,.184],[x,y-h,.186],.019,iron,6)
  for(const s of sides){
    b.beam([x,y-.019,.175],[x+s*.03,y+.008,.175],.015,.019,zinc)
    b.beam([x+s*.03,y+.008,.175],[x+s*.027+.01,y+.043,.175],.016,.019,zinc)
  }
  b.tube([x,y+.013,.13],[x,y+.013,.199],.009,iron,6)
}
function vice(b:Frame) {
  const cast=paint(0x386691)
  b.tube([0,0,0],[0,.035,0],.112,cast,12)
  b.box(0,.035,0,.14,.089,.159,cast)
  b.box(0,.079,-.01,.243,.079,.146,cast)
  b.box(0,.083,.064,.105,.056,.334,iron)
  for(const z of [-.035,.169]){
    b.box(0,.136,z,.162,.057,.077,cast)
    b.box(0,.191,z,.17,.017,.082,zinc)
  }
  b.tube([0,.113,.216],[0,.113,.271],.029,zinc,8)
  b.tube([-.058,.189,.25],[.068,.02,.25],.008,zinc,6)
}
function cloth(b:Frame) {
  // Extend in front of the drawer pull and break the silhouette at the fold.
  const p=(i:number,j:number):V=>{
    const u=i/12,t=j/6
    return [(u-.5)*.36,.022-.29*t*(.71+u*.35)+.016*Math.cos(13*u+t),.093+.021*Math.sin(28*u+t*.6)-.036*t]
  }
  for(let i=0;i<12;i++){
    for(let j=0;j<6;j++)b.face(p(i+1,j),p(i,j),p(i,j+1),p(i+1,j+1),rag)
    const a=p(i,0),c=p(i+1,0)
    b.face(a,c,[c[0],.003,-.22],[a[0],.003,-.22],rag)
  }
}

export function drawers(b:Frame,w:number,col:Finish,open=false) {
  b.box(0,0,0,w,.774,.595,black)
  b.box(0,.774,0,w+.015,.022,.626,iron)
  for(const s of sides)b.box(s*(w/2-.022),.01,.298,.044,.759,.052,col)
  const heights=[.218,.17,.122,.098,.076,.074]
  let y=.009
  for(let j=0;j<heights.length;j++){
    const z=open&&j===4?.18:0
    const h=heights[j]-.008
    if(z) {
      b.box(0,y,.31+z/2,w-.086,.014,z,iron)
      for(const s of sides)b.box(s*(w/2-.047),y,.31+z/2,.016,.056,z,iron)
      for(let i=0;i<7;i++)b.box((i-3)*.081,y+.019,.41,.049,.042,.056,i%3?zinc:blue)
    }
    b.box(0,y,.307+z,w-.091,h,.032,col)
    b.box(0,y+h-.032,.334+z,w-.126,.016,.049,zinc)
    if(j===2||j===5)b.front(.26*w,y+.007,.325+z,.11,.021,graphic(j===2?12:22))
    y+=heights[j]
  }
}

function cupboard(b:Frame,w:number,col:Finish) {
  b.box(0,0,0,w,.794,.61,black)
  for(const s of sides) {
    b.box(w*.249*s,.017,.31,w*.49,.76,.047,col)
    b.box(s*.072,.411,.345,.018,.257,.048,zinc)
  }
  b.front(-.18*w,.525,.335,.216,.108,graphic(12))
}

// A reading lamp on a sprung arm, with a pool of tungsten light on the bench.
export function anglepoise(b:Frame) {
  b.tube([0,0,0],[0,.035,0],.106,iron,12)
  b.tube([0,.025,0],[0,.113,0],.023,zinc,8)
  for(const d of [-.018,.018]){
    b.beam([0,.105+d,0],[.118,.362+d,0],.011,.02,black)
    b.beam([.118,.362+d,0],[-.105,.513+d,0],.011,.02,black)
  }
  b.tube([.118,.362,-.024],[.118,.362,.035],.028,zinc,8)
  b.tube([-.102,.513,0],[-.127,.456,.022],.046,enamel,9,.064)
  b.tube([-.127,.456,.022],[-.208,.366,.06],.064,enamel,12,.119,false)
  b.tube([-.208,.366,.06],[-.214,.359,.064],.107,light(0xffd399,1.45),12)
  b.lamp([-.226,.347,.071],[.072,-.039,0],[0,.018,.067],[-.55,-.82,.21],0xffbe74,17)
}
export function workbench(b:Frame) {
  const rnd=random(197)
  // 2.4 m high casework. Leave the kick space below the drawer banks.
  b.box(0,.006,.326,4.04,.09,.555,black)
  for(const [i,x] of [-1.536,-.512,.512,1.536].entries()){
    const p=b.at(x,.096,.336)
    if(i<2)drawers(p,1.012,red,i===1)
    else cupboard(p,1.019,battleship)
  }
  b.box(0,.89,.35,4.17,.07,.77,timber)
  b.part('detail',68).box(0,.957,.347,4.184,.021,.782,[0x9e9a91,BRUSHED],{side:'top',build:rotor})
  b.part('detail',39).box(0,.978,.079,4.096,1.14,.101,[0x61706d,10])
  b.box(0,2.114,.208,4.188,.317,.422,black)
  for(let j=0;j<5;j++){
    const x=-1.667+j*.834
    b.box(x,2.128,.428,.82,.291,.027,battleship)
    b.box(x,2.143,.446,.698,.023,.034,iron)
    if(j%2===0)b.front(x-.21,2.201,.444,.248,.111,graphic(j===2?12:22))
  }
  b.front(1.46,1.416,.137,.58,.472,graphic(11))
  b.front(-.34,1.588,.137,.267,.299,graphic(14))
  b.front(.981,1.532,.14,.23,.35,paper)
  b.box(.981,1.869,.145,.062,.035,.01,safety)
  for(let i=0;i<10;i++)spanner(b,-1.86+i*.108,1.84,.34-i*.019)
  for(let i=0;i<8;i++){
    const x=-.051+i*.113
    b.tube([x,1.389,.167],[x,1.617,.167],.009,zinc,5,.009,false)
    b.tube([x,1.605,.167],[x,1.769+.036*(i%3),.167],.027,[red,black,safety][i%3],6,.023)
  }
  b.box(.33,1.578,.178,.984,.032,.096,iron)
  for(let i=0;i<3;i++){
    const x=-1.78+i*.264
    if(i===1)oil(b,x,.978,.314,red)
    else tin(b,x,.978,.275,.059,.21+.12*rnd(),i%2?red:blue,black)
  }
  for(let i=0;i<6;i++){
    const a=b.at(1.526+Math.floor(i/3)*.204+rnd()*.064,.978,.245+(i%3)*.123)
    tin(a,0,0,0,.038,.137+rnd()*.108,i%2?red:blue,i%3?zinc:black)
  }
  // Socket rail, torque wrench, rag, tray and an upturned brake rotor.
  b.box(-.335,.978,.56,.626,.019,.096,black)
  for(let i=0;i<10;i++)b.tube([-.59+i*.055,.997,.56],[-.59+i*.055,1.039+i*.002,.56],.012+i*.001,zinc,6)
  b.tube([-.79,.994,.267],[-.28,.987,.437],.009,zinc,6)
  b.tube([-.792,.994,.265],[-.631,.994,.319],.016,red,6)
  // Keep the original disc's low-resolution bake proxy and chart sizes.
  const caster=b.part('caster')
  caster.tube([.469,.978,.401],[.469,1.005,.401],.144,zinc,18)
  caster.tube([.469,1.005,.401],[.469,1.051,.401],.056,iron,12)
  b.box(.973,.978,.397,.382,.045,.231,iron)
  b.box(.973,1.023,.397,.357,.009,.202,black)
  for(let i=0;i<6;i++)b.box(.839+i*.051,1.032,.387,.02,.021,.09,i%3===0?red:zinc)
  vice(b.at(-1.004,.978,.627,-.15))
  cloth(b.at(1.368,.98,.716))
}

export function cylinders(b:Frame) {
  // Paired pressure bottles chained to a wheeled frame. Both valves have
  // reducing heads with dials and a different feed hose.
  b.box(0,.114,0,.584,.061,.406,iron)
  for(const s of sides){
    b.box(s*.234,.089,-.137,.033,1.276,.038,iron)
    b.tube([s*.234,1.354,-.137],[s*.234,1.434,-.279],.022,zinc,7)
    b.tube([s*.244,.12,-.111],[s*.317,.12,-.111],.12,rubber,10)
    b.tube([s*.308,.12,-.111],[s*.322,.12,-.111],.056,zinc,8)
    const a=b.at(s*.123,.174,.011)
    const m=s<0?blue:paint(0x475955)
    const y=s<0?1.182:1.049
    a.tube([0,0,0],[0,y,0],.108,m,12,.108,false)
    a.tube([0,y,0],[0,y+.052,0],.108,m,12,.084,false)
    a.tube([0,y+.052,0],[0,y+.093,0],.084,m,12,.039,false)
    a.tube([0,y+.093,0],[0,y+.168,0],.033,brass,7)
    a.tube([0,y+.168,0],[0,y+.181,0],.052,red,9)
    a.tube([0,y+.124,0],[s*.067,y+.124,0],.017,brass,6)
    a.tube([s*.083,y+.124,-.017],[s*.083,y+.124,.016],.044,iron,8)
    a.tube([s*.083,y+.124,.016],[s*.083,y+.124,.024],.037,ivory,8)
    a.tube([0,y*.7,0],[0,y*.7+.144,0],.109,ivory,10,.109,false)
    a.front(0,y*.7+.031,.112,.121,.077,graphic(12))
    const path:V[]=[[s*.087,y+.12,0],[s*.15,y+.081,.01],[s*.218,y-.081,.017]]
    for(let k=0;k<=21;k++){
      const angle=k*tau/11
      path.push([s*(.154+.101*Math.cos(angle)),.721-.288*Math.sin(angle),.079+k*.006])
    }
    sweep(b,path.map(([x,h,z]):V=>[x+s*.123,h+.176,z]),.011,s<0?black:oxblood,5)
    b.box(s*.174,.012,.14,.035,.11,.036,iron)
  }
  for(const y of [.571,1.041])b.box(0,y,.131,.526,.039,.022,zinc)
  b.box(0,1.307,-.135,.48,.031,.03,iron)
}
const oxblood=paint(0x922a18)

export function hoseReel(b:Frame) {
  b.box(0,-.148,.054,.189,.296,.106,iron)
  b.tube([0,0,.072],[0,0,.216],.234,red,18)
  b.tube([0,0,.216],[0,0,.24],.181,black,16)
  b.tube([0,0,.24],[0,0,.263],.089,red,12)
  b.front(0,-.026,.267,.103,.052,graphic(12))
  for(let i=0;i<2;i++){
    const x=.217+i*.037
    const p:V[]=[[x,0,.159],[x,-.574,.166],[x-.013,-.868,.193]]
    for(let j=0;j<13;j++){
      const a=j*Math.PI/12
      p.push([x-.243+.243*Math.cos(a),-.952-.24*Math.sin(a),.19+i*.026])
    }
    p.push([x-.47,-.47,.164],[-.117,-.314,.162],[-.056,-.258,.139])
    sweep(b,p,.011,i?black:safety,6)
  }
}
