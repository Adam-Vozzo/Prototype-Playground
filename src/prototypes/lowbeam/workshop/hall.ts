import {
  Frame, SLAB, WALL, PANEL, CEMENT, concrete, steel, iron, zinc, black, red,
  safety, blue, ivory, light, graphic, pack,
} from './model.ts'
import type { Finish } from './model.ts'
import { signalBox, utilities } from './utilities.ts'
import { cylinders, hoseReel, workbench } from './fittings.ts'
import { chest, drum, fabrication, racks } from './stock.ts'
import { eastWall } from './air.ts'
import { crewRoom } from './crew.ts'
import { port } from './quay.ts'
import { vending, lockers } from './shift.ts'
import { service } from './service.ts'
import { dispenser } from './locations.ts'

const mint=0xd0fff2, daylight=0xabdbff, warm=0xffd39d, sodium=0xff8737
const wall:Finish=[0xaca99a,WALL], tar:Finish=[0x525858, CEMENT]
const floor:Finish=[0xa19d96,SLAB], rolled:Finish=[0x475661,PANEL]
const dark=steel(0x303639)
const underside=4.36

// Radiant gain on axis and cosine exponent of each folded reflector.
// Shallow shades leave a wash on the wall. Deep hoods isolate successive
// pools on the ramp, even when the next fitting is a cooler colour.
type Reflector=readonly [gain:number,focus:number]
const open:Reflector=[1,1], wash:Reflector=[1.49,2.91]
const serviceBay:Reflector=[1.884,5.71], loading:Reflector=[4.17,8.62], laneHood:Reflector=[4.6,11.7]

// A pair of 38 mm tubes sits below the folded reflector. The light baker
// samples the area between their ends, not a bright point in the middle.
function batten(b:Frame,x:number,y:number,z:number,w:number,tint:number,gain:number,turn=0,hood:Reflector=open) {
  const t=b.at(x,y,z,turn)
  t.box(0,.063,0,w,.065,.17,iron)
  t.box(0,.038,0,w+.045,.028,.237,ivory)
  for(const s of [-1,1]) {
    t.box(s*(w/2-.014),-.021,0,.041,.075,.193,black)
    t.tube([-w/2+.03,0,s*.059],[w/2-.03,0,s*.059],.021,
      gain ? light(tint,gain) : 0x9e9d90,8,.021,false)
    if(y<3.76 && b.zone==='top') {
      t.tube([w*.365*s,.11,0],[w*.365*s,underside-y,0],.013,zinc,5,.013,false)
    }
  }
  if(gain) {
    t.lamp([0,-.029,0],[w*.49,0,0],[0,0,.103],[0,-1,0],tint,gain*.59*hood[0],hood[1])
    // Open ends and slots above the reflector spill onto conduits and joists.
    if(y>2.8)t.lamp([0,.155,0],[w*.416,0,0],[0,0,.153],[0,1,0],tint,gain*.074)
  }
}

function pier(b:Frame,x:number,w=.62) {
  const p=b.at(x,0,.28)
  p.box(0,0,0,w,4.36,.56,concrete)
  p.box(0,0,0,w+.14,.21,.66,tar)
  p.box(0,3.61,.02,w+.29,.75,.78,concrete)
  for(const s of [-1,1]) {
    p.box(s*(w/2-.046),.21,.294,.098,1.04,.036,safety)
    p.box(s*(w/2+.015),.21,.241,.032,1.04,.107,safety)
  }
}
function roller(b:Frame,x:number,w:number,clear:number) {
  const r=b.at(x,0,.1)
  r.box(0,clear+.06,0,w,3.19-clear,.075,rolled)
  r.box(0,clear,0,w,.068,.117,iron)
  r.box(0,3.21,.014,w+.24,.31,.382,dark)
  for(const side of [-1,1]){
    r.box(side*(w/2+.047),0,.04,.125,3.26,.21,zinc)
    r.box(side*(w/2+.017),0,.16,.041,3.22,.044,dark)
  }
  r.box(-w/2-.265,1.05,.063,.174,.383,.188,ivory)
  for(let i=0;i<3;i++) r.tube([-w/2-.265,1.13+i*.11,.15],[-w/2-.265,1.13+i*.11,.19],.025,[red,black,blue][i])
}

function loadColumn(p:Frame,tint:number,power:number,id=7) {
  const base:Finish=[0x858681,CEMENT]
  const shaft:Finish=[0xbcb9ac,CEMENT]
  p.box(0,0,0,1.16,.112,1.54,base)
  p.box(0,.078,0,1.184,.039,1.564,safety)
  p.box(0,.116,0,1.11,.015,1.49,base)
  p.box(0,.13,0,.716,3.4,.668,shaft)
  p.box(0,3.5,0,.91,.314,.936,concrete)
  // The inspection camera can rise through the normal roof line. Carry a
  // dark return up behind each bearing so a raised beam still meets its post.
  p.part('shell',1).box(0,3.801,0,.392,7,.391,iron)
  for(const s of [-1,1]) {
    p.box(s*.317,.131,.346,.071,1.313,.039,black)
    p.box(s*.364,.131,.293,.029,1.313,.091,black)
    p.box(s*.325,.174,.365,.067,1.224,.007,safety)
    p.box(s*.377,.174,.298,.01,1.224,.083,safety)
    for(const y of [.242,1.33])p.tube([s*.323,y,.367],[s*.323,y,.378],.013,iron,6)
    p.box(s*.363,.131,-.312,.021,1.21,.055,safety)
  }
  p.box(0,1.687,.339,.375,.424,.027,[0x47545a,CEMENT])
  p.front(0,1.71,.355,.35,.369,graphic(id))
  p.box(0,2.828,.461,.147,.14,.31,iron)
  p.box(0,2.964,.962,.092,.067,1.151,iron)
  p.box(0,2.965,1.29,.036,.834,.052,iron)
  batten(p,0,2.891,1.201,1.576,tint,power,Math.PI/2,loading)
  p.lamp([0,2.831,.72],[.094,0,0],[0,.054,0],[0,-.28,-1],tint,power*.93)
}

function shell(b:Frame) {
  const n=b.at(0,0,-10),e=b.at(10,0,0,-Math.PI/2),s=b.at(0,0,10,Math.PI),w=b.at(-10,0,0,Math.PI/2)
  b.part('floor',35).horizontal(0,0,0,20,20,floor)
  // A second receiver for the shorter Ibis. It occupies the same world
  // space as the pad and contributes only a lightmap chart, no geometry.
  b.part('contact',35).horizontal(0,0,0,4.4,7.6,floor)
  // Extend the apron below the camera-side cutaway on narrow landscape layouts.
  b.part('floor',0).horizontal(0,-.03,-2,48,44,floor)
  const roof=b.part('top',8)
  roof.horizontal(0,underside,0,20,20,concrete,true)
  // A narrow landscape panel can raise the eye past the underside of the
  // roof. Continue the dark return above the camera cut through the slab.
  for(const f of [n,e,s,w])f.part('shell',4).front(0,underside-.01,.018,20,8,[0x50595d,CEMENT])
  // North ramp and south quay are real openings with jambs and returns.
  n.front(2.88,0,0,14.24,4.36,wall)
  n.front(-9.7,0,0,.6,4.36,wall)
  n.box(-6.82,3.32,-.13,5.16,1.04,.32,concrete)
  s.front(-9.21,0,0,1.58,4.36,wall)
  s.front(-1.7,0,0,1.72,4.36,wall)
  s.front(8.75,0,0,2.5,4.36,wall)
  s.box(-5.49,3.28,-.1,5.86,1.08,.23,concrete)
  e.front(0,0,0,20,4.36,wall)
  w.front(0,0,0,20,4.36,wall)
  for(const x of [-9.61,-4.32,3.85,9.61]) pier(n,x)
  for(const x of [-8.55,-2.2,7.48]) pier(s,x)
  for(const side of [e,w]) for(const x of [-6.15,0,6.15]) pier(side,x)
  for(const z of [-6.15,0,6.15]) roof.box(0,3.79,z,20,.57,.48,concrete)
  loadColumn(b.at(-7.42,0,-6.15,Math.PI/2).part('shell',28),0x93d4ff,64)
  loadColumn(b.at(7.42,0,-6.15,-Math.PI/2).part('shell',23),mint,37,23)
  loadColumn(b.at(7.42,0,6.15,-Math.PI/2).part('shell',23),daylight,58)
  loadColumn(b.at(-7.42,0,6.15,Math.PI/2).part('shell',23),0xffcca1,29,23)
  for(const x of [-4.3,3.84]) roof.box(x,3.86,0,.48,.5,20,concrete)
  // Two longitudinal rows show the paint's shoulder and rear glass.
  for(const z of [-1.47,1.47]) {
    batten(roof,-1.91,3.19,z,2.47,0xb5f3f9,36,Math.PI/2,serviceBay)
    batten(roof,1.91,3.19,z,2.47,0x92ceff,45,Math.PI/2,serviceBay)
  }
  for(const z of [-4.42,4.42]) batten(roof,.15,3.43,z,2.48,z<0?daylight:warm,z<0?19:38,0,wash)
  batten(roof,-6.65,3.38,-5.27,2.21,mint,8)
  batten(roof,-6.65,3.38,3.42,2.21,0xffffff,0)
  batten(roof,6.5,3.3,4.75,1.87,daylight,10,Math.PI/2)

  roller(e,3.05,4.69,0)
  roller(s,-5.49,5.86,2.48)
  // Original port workshop number is painted into the wall, above the kick line.
  n.front(-2.55,1.1,.006,2.44,1.87,graphic(0))
  n.front(6.85,1.79,.006,3.78,1.09,graphic(1))
  for(const [f,x,col,power] of [
    [n,-2.49,daylight,31],[n,5.95,warm,22],[w,2.94,mint,21],
    [e,3.08,daylight,31],[e,-3.27,warm,21],[s,-.92,daylight,18],
  ] as const) {
    batten(f,x,3.05,.83,1.84,col,power,0,wash)
    for(const k of [-.67,.67]) f.box(x+k,3.17,.42,.048,.048,.91,iron)
  }
  mainStation(n.at(1.37,0,.093).part('detail',23))
  cylinders(n.at(-1.265,0,1.054,-.172).part('detail',16))
  hoseReel(n.at(3.85,2.363,.571).part('detail',18))
  signalBox(n.at(-1.069,0,.02).part('detail',18))
  signalBox(w.at(5.376,0,.02).part('detail',18))
  signalBox(s.at(-1.419,0,.02).part('detail',18))
  eastWall(e)
  e.front(3.051,1.213,.142,3.244,1.139,graphic(26,0xe2ddc5))
  lockers(n.at(6.761,0,.029))
  vending(b.at(dispenser.x,0,dispenser.z,dispenser.yaw).part('crew',19))
  batten(e,-3.697,2.783,1.7,1.978,0xffd8a5,11,0,wash)
  for(const u of [-4.479,-2.935])e.box(u,2.894,.856,.051,.035,1.821,iron)
  batten(e,7.53,3.086,1.183,1.11,warm,14,0,wash)
  for(const u of [7.116,7.922])e.box(u,3.195,.591,.041,.036,1.31,iron)
  fabrication(w.at(2.93,0,.073).part('detail',16))
  batten(w,2.045,2.263,.524,2.099,mint,10.7,0,wash)
  chest(w.at(3.668,0,1.693,.165).part('detail',14))
  drum(w.at(.966,0,1.374,-.06).part('detail',14),red)
  drum(w.at(.497,0,1.967,.41).part('detail',14),blue)
  racks(w.at(-2.982,0,.053).part('detail',12))
  batten(w,-3.936,2.941,1.387,1.93,daylight,18,0,wash)
  for(const x of [-4.729,-3.143]) w.box(x,3.037,.747,.062,.065,1.508,iron)
}

function mainStation(b:Frame) {
  workbench(b)
  batten(b,.054,2.011,.401,2.545,mint,12)
}
function ramp(b:Frame) {
  // The original loading lane cuts diagonally through this later concrete slab.
  // Keep the jamb flush with the workshop, and carry the same offset to the back.
  const f=b.part('shell',15)
  const angle=.674, depth=19.6, turn=Math.tan(angle)
  const end=depth*turn
  const l=-9.4,r=-4.24,z0=-10,z1=z0-depth,h=3.78
  f.part('floor',16).face([l,0,z0],[r,0,z0],[r-end,0,z1],[l-end,0,z1],floor)
  f.face([r,h,z0],[l,h,z0],[l-end,h,z1],[r-end,h,z1],tar)
  f.face([l,0,z0],[l-end,0,z1],[l-end,h,z1],[l,h,z0],wall)
  f.face([r-end,0,z1],[r,0,z0],[r,h,z0],[r-end,h,z1],wall)
  f.front(-6.82-end,0,z1,5.16,h,rolled)
  const lane=f.at(-6.82,0,-10,angle)
  const half=2.58*Math.cos(angle)
  for(let i=0;i<6;i++){
    const z=-2.39-i*4.04
    lane.box(0,3.21,z,half*2,.57,.35,concrete)
    batten(lane,i%2===0?.42:-.41,3.07,z,1.5,[warm,sodium,daylight,sodium,warm,daylight][i],[23,42,0,58,11,47][i],0,laneHood)
    for(const s of [-1,1]){
      const x=s*(half-.12)
      lane.box(x,0,z,.245,3.25,.376,concrete)
      lane.box(x,.21,z+.2,.23,1.1,.041,safety)
      lane.box(x-s*.113,.21,z,.034,1.1,.42,safety)
      for(const y of [.51,.92])lane.box(x,y,z+.225,.23,.137,.019,black)
    }
    if(i===1||i===4) {
      const s=i===1?-1:1
      lane.box(1.788*s,1.63,z-.54,.166,.361,.193,iron)
      lane.box(1.694*s,1.66,z-.54,.06,.29,.156,light(sodium,2.46))
      lane.lamp([1.636*s,1.8,z-.54],[0,.14,0],[0,0,.112],[-s,-.4,0],sodium,16)
    }
  }
  for(const s of [-1,1]){
    const x=half*s
    lane.box(x-s*.19,0,-12.32,.41,.156,21.68,tar)
    lane.box(x-s*.4,.108,-12.32,.024,.043,21.68,safety)
    for(let j=0;j<3;j++)lane.tube([x-s*.42,2.57+j*.128,-1.59],[x-s*.42,2.57+j*.128,-23.37],.042,j===1?red:iron)
  }
  const endWall=f.at(-6.82-end,0,z1)
  endWall.box(-.43,1.15,.065,2.23,.761,.132,iron)
  endWall.front(-.43,1.18,.136,2.141,.697,graphic(21,0xffffff,.39))
  batten(endWall,-.47,2.45,.85,2.12,daylight,23)
  f.box(-7.01,2.49,-9.97,1.74,.425,.134,black)
  f.front(-7.01,2.515,-9.895,1.69,.375,graphic(2,0xffffff,.54))
  for(const x of [-7.71,-6.31])f.box(x,2.84,-9.96,.034,.51,.064,zinc)
  f.box(-4.85,2.87,-9.96,1.09,.362,.11,safety)
  f.front(-4.85,2.89,-9.899,1.049,.324,graphic(4))
}
function quay(b:Frame) {
  const o=b.at(-3.33,0,10,Math.PI)
  crewRoom(o)
  batten(o.part('crew',14),-1.571,3.016,-1.375,2.021,0xffd39c,13)
  batten(o.part('crew',14),1.576,3.016,-1.375,1.891,0xd4fff1,2.45)
  b.part('floor',12).horizontal(6.691,0,15,30.38,10,floor)
  port(b)
}

export function model() {
  const b=new Frame()
  shell(b)
  utilities(b)
  ramp(b)
  quay(b)
  service(b)
  return {...b.model,height:pack(b.model.faces,b.model.fixtures)}
}
