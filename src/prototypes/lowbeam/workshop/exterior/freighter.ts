import {graphic,tau,type Frame,type V} from '../model.ts'
import {bulb,cast,ribs} from './fabric.ts'
import {aerial,berth,freighter,ice,iron,jade,Layout,mooring,red,seam,shuttle,sodium,steel} from './layout.ts'

function fender(b:Frame,x:number){
  const ring=(i:number,r:number,z:number):V=>[x+Math.cos(i*tau/12)*r,-.021+Math.sin(i*tau/12)*r,z]
  for(let i=0;i<12;i++){
    b.face(ring(i,.344,2.56),ring(i+1,.344,2.56),ring(i+1,.174,2.56),ring(i,.174,2.56),0x10151a)
    b.face(ring(i,.344,2.56),ring(i,.344,2.34),ring(i+1,.344,2.34),ring(i+1,.344,2.56),i<6?iron:seam)
  }
  for(const s of [-1,1])b.beam([x+s*.23,.185,2.58],[x+s*.31,.89,2.38],.029,.031,0x61503a)
}

function dolphins(layout:Layout){
  const pier=layout.frame().at(...berth)
  const line=layout.frame(mooring).at(...berth)
  for(const bow of [false,true]){
    const x=bow?17.39:-15.63,z=bow?1.85:3.02
    const post=pier.at(x,0,z)
    for(const side of [-1,1]){
      post.box(.5*side,-1.41,0,.49,1.39,.94,steel)
      post.box(.5*side,-.64,.521,.27,.828,.137,seam)
    }
    post.box(0,-.019,0,1.83,.37,1.46,cast(0x56524a))
    post.box(0,.351,0,.42,.28,.38,0x785439)
    post.box(0,.584,0,.59,.112,.399,steel)
    post.box(0,.102,.755,1.62,.135,.089,0x936939)
    const mast=bow?.63:-.63
    post.box(mast,.351,0,.127,.793,.152,iron)
    post.box(mast,1.144,0,.192,.174,.187,bulb(bow?jade:sodium,1.56))
    layout.lamp(post.point(mast,1.248,.107),bow?jade:sodium,1.49,1.03,.84)
    for(const height of [.44,.58]){
      const ax=bow?13.43:-11.76,az=bow?.667:2.41,ay=bow?1.193:.856
      const at=(t:number):V=>[ax+(x-ax)*t,ay+(height-ay)*t-1.38*t*(1.-t),az+(z-az)*t]
      for(let i=0;i<7;i++)line.beam(at(i/7),at((i+1)/7),.039,.046,0x443b2e)
    }
  }
}

/** Small fittings, tied to the motion of the existing hull. */
export function rig(layout:Layout){
  dolphins(layout)
  const b=layout.frame(freighter).at(...berth)
  const cream=0x777569
  const brass=0x695540
  b.front(-.9,-1.29,2.317,22.252,.49,0x54241a)
  b.front(-.9,-.8,2.317,22.25,.045,brass)
  b.front(-.9,.692,2.32,22.2,.052,0x886039)
  // Follow the diagonal of the two non-coplanar triangles at the bow.
  const chine=(y:number,outer:boolean):V=>{
    const t=(y+1.46)/2.77
    return outer?[13.48+.858*t,y,.256-.115*t]:[10.226+4.112*t,y,2.321-2.18*t]
  }
  b.face([10.226,-1.29,2.317],chine(-1.29,false),chine(-.8,false),[10.226,-.8,2.317],0x522419)
  b.face(chine(-1.29,false),chine(-1.29,true),chine(-.8,true),chine(-.8,false),0x522419)
  b.beam([10.226,.918,2.307],[14.338,1.31,.124],.093,.12,brass)
  b.beam([10.226,1.61,2.307],[14.338,1.98,.124],.049,.044,iron)
  for(let j=1;j<=5;j++){
    const x=10.226+j*.822,z=2.307-j*.437
    b.box(x,.912+j*.076,z,.047,.701,.045,iron)
  }
  for(const x of [-10.859,-4.86,-.41,5.69,9.7])fender(b,x)
  for(const x of [-11.72,9.27]){
    for(let j=0;j<9;j++)b.front(x,-.94+j*.117,2.325,j%2?.094:.19,.041,cream)
  }
  for(const x of [-3.721,1.106,5.922]){
    b.box(x,2.169,.136,4.43,.059,2.66,0x343b3b)
    b.box(x,2.089,1.64,4.59,.073,.036,brass)
    for(let j=0;j<6;j++)b.box(x-2.12+j*.85,1.116,1.619,.057,.966,.056,0x503f36)
  }
  // A narrow service ladder in the clearance between the bridge and holds.
  for(const x of [-4.961,-4.54])b.box(x,.935,2.074,.044,2.42,.052,cream)
  for(let i=0;i<8;i++)b.box(-4.749,1.172+i*.282,2.082,.43,.039,.047,iron)
  b.box(-7.568,2.843,2.212,5.167,.113,.092,cream)
  b.box(-7.212,3.964,2.186,4.91,.093,.058,0x7d7564)
  for(let j=0;j<7;j++){
    b.box(-9.351+j*.621,3.098,2.042,.046,.683,.043,0x5d5040)
    if(j!==4)layout.lamp(b.point(-9.051+j*.621,3.44,2.089),j===0?ice:sodium,.189,.92,.73,0,freighter)
  }
  b.front(-7.724,2.372,2.063,1.414,.385,graphic(24,0xd7b88d,.266))
  for(const x of [-9.41,-6.719,1.042,8.733]){
    b.box(x,.913,2.46,.393,.061,.492,iron)
    layout.lamp(b.point(x,.865,2.643),sodium,.692,.66,.64,0,freighter)
  }
  for(let j=0;j<10;j++){
    const x=-10.48+j*2.249
    layout.lamp(b.point(x,1.51,2.424),j===8?jade:0xff903a,j%3===0?.247:.783,.588,j%2?.47:0,0,freighter)
  }
  for(const [x,h] of [[-6.827,7.871],[6.913,6.57]]){
    layout.lamp(b.point(x,h+.103,.144),red,1.94,.94,.17,6.28+b.point(x,0,0)[0]*.032,freighter)
    for(const s of [-1,1]){
      layout.lamp(b.point(x+s*.992,h-1.342,.093),s>0?sodium:jade,.94,.553,0,0,freighter)
      b.beam([x,h-.936,.16],[x+s*2.61,x<0?4.11:.959,1.78],.026,.026,0x313739)
    }
  }
  // Exhaust shroud, roof radio and slow turning open-array scanner.
  b.box(-9.502,4.557,-.948,1.19,.126,1.211,seam)
  b.box(-9.502,4.684,-.948,.742,.26,.92,steel)
  b.box(-8.94,4.12,1.29,.061,1.68,.063,iron)
  b.box(-7.73,4.104,.82,.149,.743,.159,cream)
  b.box(-7.73,4.742,.82,.393,.097,.281,steel)
  const scanner=layout.frame(aerial).at(...berth)
  scanner.box(-7.73,4.838,.82,1.48,.163,.152,0x9eaba6)
  b.box(7.138,2.183,.58,.11,1.094,.109,iron)
  b.box(7.138,3.216,1.27,.097,.085,1.48,iron)
  b.box(7.138,3.168,1.979,.412,.151,.326,steel)
  b.box(7.138,3.131,1.989,.361,.047,.273,bulb(ice,1.56))
  layout.lamp(b.point(7.138,3.153,2.136),ice,1.46,1.178,.52,0,freighter)
}

// A service road in the narrow gap between the crane feet and the existing
// warehouses. The van's return to the start happens inside a covered bay.
function dispatch(b:Frame,layout:Layout){
  b.box(-2,-1.31,74.85,101,1.309,4.64,steel)
  for(const x of [-46,42]){
    const gate=b.at(x,0,75.54)
    gate.box(0,0,-1.32,11.56,3.96,.25,ribs(0x303f42))
    gate.box(0,3.96,0,11.72,.31,3.14,iron)
    gate.box(0,.61,-1.464,11.56,.31,.062,0x6f5031)
    gate.box(0,2.37,-1.464,9.71,.693,.06,0x592e21)
    for(let j=-3;j<=3;j++)gate.box(j*1.379,2.461,-1.512,1.26,.43,.051,bulb(0xffc271,j%3?.179:.031))
    layout.lamp(gate.point(0,3.56,-1.65),ice,1.71,2.6,.18)
  }
  const van=layout.frame(shuttle).at(0,0,75.54)
  van.box(-.12,.311,0,5.32,.503,1.63,0x243039)
  van.box(-1.89,.664,0,1.71,1.07,1.71,0x956234)
  van.box(-1.83,1.517,0,1.54,.681,1.67,0x182932)
  van.box(-1.83,2.174,0,1.69,.133,1.71,0x896746)
  van.box(.861,.758,0,3.59,1.757,1.75,0x62625c)
  van.box(.861,.976,-.891,3.52,.24,.053,0x295667)
  van.at(.861,0,-.89,Math.PI).front(0,1.433,.021,1.93,.796,graphic(24,0xe0dac6,.31))
  for(const x of [-1.79,1.844])van.tube([x,.321,-.89],[x,.321,.89],.319,seam,7)
  for(const [x,y,tint] of [[-2.83,.716,ice],[2.73,.876,red],[-1.91,2.39,sodium]])
    layout.lamp(van.point(x,y,-.771),tint,2.23,1.41,.37,y>2?1.63:0,shuttle)
}

export function opposite(layout:Layout){
  const b=layout.frame()
  dispatch(b,layout)
  for(const [x,z,angle] of [[31.461,68.669,Math.PI+.181],[-3.426,71.532,.341]]){
    const crane=b.at(x,0,z,angle)
    const dir=x>0?1:-1
    for(const u of [-3.196,1.254,6.78,13.326]){
      const p=crane.point(u,6.08,.48*dir)
      layout.lamp(p,ice,1.47,1.89,u<4?.19:.38)
    }
    for(const [u,y] of [[-.5,12.166],[16.996,7.36]]){
      const p=crane.point(u,y,.18*dir)
      layout.lamp(p,red,2.19,1.88,0,6.28+p[0]*.032)
    }
    for(const side of [-1,1]){
      crane.box(side*4.39,2.483,.573*dir,.52,.21,.41,bulb(sodium,1.32))
      layout.lamp(crane.point(side*4.39,2.539,.811*dir),sodium,1.573,1.56,.36)
    }
  }
  for(let i=0;i<56;i++){
    const x=-49.836+i*2.339
    b.box(x,.199,66.97,.116,.371,.136,iron)
    if(i%2===0){
      b.box(x,-1.207,66.674,.586,1.26,.411,0x111721)
      b.box(x,-.109,66.441,.586,.151,.061,0x846238)
    }
    if(i%3===0)layout.lamp([x,.572,66.768],i%5===1?ice:sodium,1.38,1.5,x<6||x>58?.254:0)
  }
}
