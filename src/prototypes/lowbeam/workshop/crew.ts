import {
  black, blue, brass, graphic, iron, ivory, light, paint, random, red, steel, tau, zinc,
  type Finish, type Frame, type V,
} from './model.ts'
import { anglepoise, carton } from './fittings.ts'
import { sweep } from './utilities.ts'
import { outlet } from './equipment.ts'

const frame=steel(0x485052)
const putty=paint(0xb6af95)
const beige=paint(0xd2c3a2)
const charcoal=paint(0x292e2b)
const fileGreen=paint(0x426768)
const wood:Finish=[0x866345,7]
const paper=0xe6ddc8
const leather:Finish=[0x355352,7]
const pane:Finish=[0x647c7f,9]

function workstation(b:Frame) {
  // Horizontal beige computer with monitor stand, floppy slot and two LEDs.
  b.box(0,0,0,.507,.167,.468,beige)
  b.box(0,.014,.23,.497,.143,.024,putty)
  b.box(.086,.082,.244,.183,.051,.012,beige)
  b.box(.086,.104,.251,.148,.012,.003,charcoal)
  b.box(.154,.085,.252,.026,.007,.007,iron)
  b.box(-.163,.061,.247,.048,.048,.016,black)
  b.front(-.055,.067,.247,.082,.021,graphic(22))
  b.box(-.066,.043,.247,.029,.008,.007,light(0x92ffc9,1.89))
  for(let i=0;i<7;i++)b.box(.011+i*.026,.027,.244,.009,.046,.003,iron)
  b.tube([0,.167,.033],[0,.2,.033],.156,putty,10,.113)
  b.box(0,.197,.106,.473,.384,.201,beige)
  b.box(0,.232,-.083,.374,.307,.228,putty)
  for(let j=0;j<6;j++)b.box(0,.541,-.154+.026*j,.263,.002,.008,charcoal)
  b.box(0,.233,.207,.415,.324,.016,putty)
  b.box(0,.246,.214,.391,.299,.013,black)
  b.front(0,.253,.222,.382,.287,graphic(19,0xffffff,2.48))
  b.box(.165,.216,.208,.023,.009,.008,light(0x73ffab,1.71))
  b.box(.194,.209,.213,.022,.019,.019,putty)
  b.lamp([0,.39,.238],[.189,0,0],[0,.135,0],[0,0,1],0x7decb1,1.15)
  // A compact keyboard, trackball and leads disappearing behind the desk.
  b.box(-.045,0,.384,.446,.027,.158,putty)
  for(let j=0;j<5;j++){
    b.box(-.086,.027,.328+j*.028,.303,.014,.023,beige)
    b.box(.124,.027,.328+j*.028,.079,.014,.023,j===0?charcoal:ivory)
  }
  b.box(.267,0,.348,.078,.037,.128,cream)
  b.tube([.267,.029,.323],[.267,.046,.323],.026,red,7,.022)
  sweep(b,[[.269,.028,.287],[.311,.032,.154],[.325,.038,-.159],[.282,.008,-.279],[.128,.004,-.284]],.006,charcoal,5)
  b.cable([[-.284,.015,.348],[-.302,.023,.054],[-.276,.013,-.196],[-.244,.036,-.223]],.006,iron,5)
}
const cream=paint(0xc5b895)

function chair(b:Frame) {
  b.tube([0,.079,0],[0,.491,0],.039,frame,8)
  for(let j=0;j<5;j++){
    const p=b.at(0,0,0,j*tau/5)
    p.beam([0,.156,0],[.289,.084,0],.037,.041,black)
    p.tube([.273,.058,-.018],[.273,.058,.019],.053,black,7)
  }
  b.box(0,.457,0,.448,.074,.406,leather)
  b.box(0,.53,0,.406,.019,.392,leather)
  b.beam([0,.482,-.202],[0,.947,-.294],.062,.049,frame)
  for(const s of [-1,1]) {
    b.box(s*.212,.476,.017,.023,.222,.036,frame)
    b.box(s*.212,.699,.017,.059,.039,.317,black)
  }
  for(let i=-3;i<=3;i++){
    const x=i*.061
    b.beam([x,.742,-.208+.0028*i*i],[x,1.081-.0061*i*i,-.255+.0028*i*i],.067,.074,leather)
  }
}

function cup(b:Frame) {
  b.tube([0,0,0],[0,.118,0],.041,ivory,10,.047,false)
  b.tube([0,.105,0],[0,.112,0],.046,0x482e1e,10)
  b.tube([0,.026,0],[0,.044,0],.044,blue,10,.044,false)
  sweep(b,[[.046,.091,0],[.074,.089,0],[.079,.063,0],[.074,.036,0],[.041,.033,0]],.007,ivory,5)
}
function clock(b:Frame) {
  b.tube([0,0,.008],[0,0,.051],.212,iron,24)
  b.tube([0,0,.047],[0,0,.059],.186,ivory,24)
  const p=(hour:number,r:number,z:number):V=>[Math.sin(hour*tau/12)*r,Math.cos(hour*tau/12)*r,z]
  for(let i=0;i<12;i++)b.beam(p(i,.144,.061),p(i,.181,.061),i%3?.008:.017,.005,charcoal)
  b.beam([0,0,.065],p(2.07,.112,.065),.014,.007,charcoal)
  b.beam([0,0,.073],p(.8,.161,.073),.009,.006,charcoal)
  b.beam([0,0,.079],p(6.6,.166,.079),.005,.005,red)
  b.tube([0,0,.081],[0,0,.088],.018,brass,8)
}

function archive(b:Frame,w:number,seed:number) {
  const rng=random(seed)
  b.box(0,.073,-.176,w,2.163,.041,frame)
  for(const s of [-1,1])b.box((w/2-.012)*s,.058,0,.031,2.204,.376,fileGreen)
  for(let shelf=0;shelf<6;shelf++){
    const y=shelf*.426+.101
    b.box(0,y-.026,0,w,.027,.384,fileGreen)
    if(shelf===5){
      carton(b,-.209,y,0,.394,.294,.329)
      break
    }
    if(shelf===0||shelf===2){
      for(let j=0;j<2;j++)carton(b,(j-.5)*w*.476,y,.01,w*.431,.292,.319,.053*j)
      continue
    }
    for(let i=0,x=-w*.5+.051;x<w*.36;i++){
      const h=.265+.081*rng(),d=.241+.077*rng()
      const col=[blue,fileGreen,putty,charcoal,red][i%5]
      b.box(x,y,.018,.071,h,d,col)
      b.front(x,y+.104,d*.5+.022,.048,.109,paper)
      b.box(x,y+.071,d*.5+.024,.028,.023,.008,iron)
      x+=.079+.011*rng()
    }
  }
}

function records(b:Frame) {
  const rnd=random(4037)
  b.box(0,.818,0,2.862,.076,.836,wood)
  b.box(0,.891,0,2.868,.013,.827,putty)
  for(const s of [-1,1]){
    b.box(1.154*s,.078,0,.497,.741,.762,frame)
    for(let j=0;j<3;j++){
      b.box(1.154*s,.12+j*.234,.389,.474,.223,.048,fileGreen)
      b.box(1.154*s,.24+j*.234,.421,.182,.035,.026,zinc)
    }
  }
  workstation(b.at(-.396,.905,-.088,-.197))
  anglepoise(b.at(.511,.906,-.03,.162))
  b.lamp([.354,1.225,.11],[.109,0,.031],[0,0,.107],[-.23,-.93,.18],0xffb25f,5.23)
  cup(b.at(.787,.906,.225,-.104))
  for(let i=0;i<7;i++) {
    const p=b.at(.248+.216*rnd(),.906+.002*i,.117+.082*rnd(),rnd()-.5)
    p.horizontal(0,0,0,.248,.286,i===6?graphic(11):paper)
  }
  b.tube([.295,.926,.094],[.447,.927,.162],.008,blue,5)
  for(let i=0;i<5;i++)b.at(1.107,.906+.059*i,.078,rnd()*.106).box(0,0,0,.367,.058,.278,i%2?paper:blue)
  b.box(-1.038,.906,0,.434,.061,.304,black)
  b.box(-1.038,.967,0,.429,.076,.29,fileGreen)
  b.box(-1.038,1.044,.003,.417,.053,.289,ivory)
  b.front(-1.038,.981,.15,.226,.054,graphic(22))
}

function pinboard(b:Frame) {
  b.box(0,0,.019,1.686,.871,.041,wood)
  b.box(0,.026,.043,1.639,.816,.021,0xa77a4d)
  const rng=random(522)
  for(let i=0;i<6;i++) {
    const x=-.54+(i%3)*.516+rng()*.079,y=.044+Math.floor(i/3)*.366+rng()*.082
    b.front(x,y,.058+.003*i,.418,.284,graphic([10,11,14,11,17,12][i]))
    b.box(x,y+.249,.079,.043,.029,.014,i%3?red:blue)
  }
}

function blinds(b:Frame,width:number,rows:number) {
  b.box(0,-.043,0,width,.048,.081,iron)
  for(let i=0;i<rows;i++) {
    const y=-.06-i*.061+.009*Math.sin(i*.67)
    b.face([-width*.5,y-.048,.032],[width*.5,y-.048,.032],[width*.5,y,-.028],[-width*.5,y,-.028],putty)
  }
  b.box(0,-.056-rows*.061,.001,width,.023,.071,iron)
  for(const s of [-1,1]) {
    b.box(width*.321*s,-.05-rows*.061,.038,.019,.052+rows*.061,.005,cream)
    b.box(width*.435+.022*s,-1.137,.053,.005,1.143,.006,cream)
  }
  b.tube([width*.435,-1.122,.055],[width*.435,-1.181,.055],.009,wood,6,.019)
}

export function crewRoom(o:Frame) {
  const b=o.part('crew',19)
  const width=8.288,wall:Finish=[0xb5b1a0,2]
  // The rightmost bay of the eight-part steel sash is an inward-opening door.
  b.box(-.518,0,0,7.252,.921,.161,wall,{side:'front',build:outlet})
  b.box(0,2.82,0,width,1.54,.16,wall)
  b.box(-.518,.874,.079,7.285,.086,.238,frame)
  b.box(0,0,-2.742,width,3.264,.106,wall)
  b.box(0,.026,-2.685,width,.876,.064,fileGreen)
  b.box(0,.914,-2.637,width,.044,.054,wood)
  for(const s of [-1,1]) b.box(s*4.119,0,-1.39,.088,3.32,2.771,wall)
  b.box(0,3.194,-1.39,width,.119,2.766,wall)
  b.box(0,0,-1.39,width,.062,2.766,[0x706d5c,7])
  for(let i=-4;i<=4;i++)b.box(i*1.036,i<3?.92:.012,.006,.055,i<3?1.9:2.814,.144,frame)
  b.box(0,2.264,0,width,.072,.141,frame)
  b.box(0,2.796,0,width,.054,.142,frame)
  b.part('glass',3).front(-.518,.946,-.003,7.255,1.872,pane)
  b.part('glass',3).front(3.626,2.278,-.003,1.036,.522,pane)
  const door=b.at(3.626,0,0)
  door.box(0,.011,0,.977,2.25,.091,fileGreen)
  door.box(0,.034,.064,.952,.346,.038,iron)
  door.box(0,1.164,.052,.763,.869,.032,frame)
  door.box(0,1.193,.063,.71,.814,.021,light(0x613e29,.097))
  door.front(0,1.48,.081,.62,.306,graphic(16,0xffffff,.114))
  door.box(-.419,.91,.072,.076,.19,.051,iron)
  door.box(-.341,1.01,.104,.195,.032,.044,zinc)
  // Slats are grouped by window, with one bay raised by hand.
  blinds(b.at(2.051,2.779,-.171),1.956,19)
  blinds(b.at(.539,2.779,-.171),.954,6)
  blinds(b.at(-3.583,2.779,-.171),.957,10)
  b.box(0,2.869,.16,2.118,.476,.163,frame)
  b.front(0,2.882,.246,2.064,.436,graphic(16,0xffffff,.412))
  for(const s of [-1,1]) b.beam([.791*s,3.297,.168],[.791*s,3.647,.068],.033,.034,iron)
  // A single crew member just stepped away from the late job.
  records(b.at(-1.038,0,-1.436))
  chair(b.at(-1.974,0,-.634,2.739))
  archive(b.at(-3.297,.067,-2.335),1.115,7109)
  archive(b.at(1.359,.067,-2.331),1.272,4221)
  pinboard(b.at(-1.432,1.191,-2.676))
  clock(b.at(.523,2.124,-2.666))
  b.front(.484,1.119,-2.672,.628,.586,graphic(17))
  b.front(3.031,1.271,-2.671,1.185,.868,graphic(10))
  carton(b,2.831,.06,-2.134,.612,.529,.676,-.049)
  carton(b,2.82,.589,-2.142,.534,.392,.438,.141)
  // Brass task light grazing the cork and the old time sheets.
  b.box(-1.285,2.352,-2.503,1.54,.093,.276,wood)
  b.box(-1.285,2.335,-2.379,1.293,.041,.06,light(0xffd599,3.89))
  b.lamp([-1.312,2.305,-2.361],[.68,0,0],[0,0,.045],[0,-1,-.37],0xffbc6c,7.56)
}
