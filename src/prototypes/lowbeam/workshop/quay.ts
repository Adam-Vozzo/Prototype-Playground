import {
  black, blue, concrete, graphic, iron, ivory, light, paint, random, safety, steel, zinc,
  type Finish, type Frame, type V,
} from './model.ts'
import { sweep } from './utilities.ts'
import { carton } from './fittings.ts'
import { drum } from './stock.ts'
import { berthDrum } from './locations.ts'

const night=steel(0x283338)
const bronze=paint(0x93512e)
const orange=0xff9047, cold=0x9ddfff
const running:Finish=[0xff4032,15,3.65]
const stripe:Finish=[0xa97236,3]
const hull=steel(0x263435)
const fence=steel(0x555f5b)
const cream=paint(0xb8a67f)

function bollard(b:Frame) {
  b.box(0,0,0,.319,.059,.287,iron)
  b.tube([0,.059,0],[0,.456,0],.092,stripe,9,.081,false)
  b.tube([0,.213,0],[0,.283,0],.09,black,9,.09,false)
  b.tube([0,.408,0],[0,.481,0],.119,iron,10)
  b.tube([-.125,.379,0],[.125,.379,0],.036,black,7)
}
function yardLamp(b:Frame,h:number,colour:number,power:number) {
  b.box(0,0,0,.421,.176,.44,concrete)
  b.box(0,.173,0,.279,.096,.289,iron)
  b.tube([0,.251,0],[0,h,0],.083,fence,8,.047)
  b.tube([0,.237,0],[0,.729,0],.091,safety,8,.087,false)
  b.tube([0,.491,0],[0,.593,0],.097,black,8,.097,false)
  b.box(.647,h-.057,0,1.38,.079,.073,iron)
  b.beam([.68,h-.046,0],[.024,h-.691,0],.046,.041,fence)
  b.box(1.292,h-.121,0,.657,.139,.31,fence)
  b.box(1.301,h-.167,0,.624,.046,.286,light(colour,16.5))
  b.lamp([1.314,h-.191,0],[.311,0,0],[0,0,.143],[0,-1,-.182],colour,power)
}

function container(b:Frame,tint:number) {
  // Twenty-foot dry container. The corner castings sit proud of the ribs.
  const rib:Finish=[tint,14]
  b.box(0,.071,0,5.997,2.442,2.364,rib)
  for(const side of [-1,1]){
    const x=side*2.965
    for(const z of [-1.172,1.172]){
      b.box(x,0,z,.134,2.574,.113,bronze)
      for(const y of [.036,2.436])b.box(x,y,z,.151,.112,.137,fence)
    }
    for(const y of [.041,2.453])b.box(0,y,1.184*side,5.993,.093,.088,bronze)
    const end=b.at(x+side*.052,0,0,side*Math.PI/2)
    for(const j of [-1,1]){
      end.box(.541*j,.139,0,1.057,2.297,.066,rib)
      for(const h of [.213,.763,1.347,1.971])end.box(.901*j,h,.069,.287,.083,.068,iron)
      for(const k of [.297,.719]){
        end.tube([k*j,.119,.087],[k*j,2.439,.087],.037,iron,6)
        end.box(k*j-.096,1.046,.129,.288,.043,.043,zinc)
      }
    }
    end.front(.598,1.647,.128,.426,.321,graphic(22))
  }
  b.front(.69,.911,1.188,2.841,1.041,graphic(24))
  b.front(-2.248,1.676,1.191,.643,.413,graphic(22))
  b.front(-2.099,.15,1.196,1.32,.179,graphic(15))
}

function wharf(b:Frame) {
  const a=b.part('quay',8)
  // The lowered gate opens onto a working berth below the motorway.
  a.box(6.691,-.918,19.887,30.38,.925,.229,concrete)
  a.box(6.691,.019,19.794,30.38,.071,.185,stripe)
  for(let j=0;j<12;j++){
    const x=-7.63+j*2.57
    bollard(a.at(x,0,19.59))
    const links:V[]=[]
    for(let i=0;i<=8;i++){
      const u=i/8
      links.push([x+u*2.57,.413-.239*4*u*(1-u),19.59])
    }
    sweep(a,links,.018,night,5)
  }
  a.box(6.313,.006,17.953,10.682,.005,.078,ivory)
  a.box(12.304,.006,14.064,.068,.005,7.64,stripe)
  a.box(2.232,.006,14.064,.068,.005,7.64,stripe)
  yardLamp(a.at(8.218,0,12.836,Math.PI),4.546,orange,87)
  yardLamp(a.at(2.281,0,16.97,.183),3.946,cold,101)
  container(a.at(13.228,0,14.636,Math.PI+.168),0xa14125)
  container(a.at(-2.172,0,16.372,Math.PI-.282),0x284756)
  // The outboard hoop now clears the turned pallet deck by 40 mm.
  drum(a.at(berthDrum.x,0,berthDrum.z,2.781),blue)
  for(const z of [12.174,13.317]) {
    const p=a.at(1.091,0,z,3.04)
    for(const x of [-.521,0,.521])p.box(x,0,0,.12,.114,1.032,0x7f583e)
    for(let i=0;i<5;i++)p.box(0,.11,.222*i-.422,1.223,.036,.178,0xb7a480)
    for(const x of [-.28,.28])carton(p,x,.146,0,.522,.68,.961)
    carton(p,.214,.827,.011,.681,.316,.511,-.139)
  }
  // A guard post and a lit direction blade are below the line of the shutter.
  const sign=a.at(10.329,0,18.784,Math.PI-.32)
  sign.box(0,0,0,.094,2.46,.081,iron)
  sign.box(0,1.661,.04,2.118,.791,.137,fence)
  sign.front(0,1.713,.113,2.023,.699,graphic(21,0xffffff,.437))
  sign.box(0,2.472,.144,2.031,.091,.307,iron)
  sign.box(0,2.442,.263,1.871,.04,.043,light(0xccf2ff,1.96))
  sign.lamp([0,2.414,.241],[.83,0,0],[0,0,.058],[0,-1,-.25],cold,1.54)
}

function ship(b:Frame) {
  // A small coastal freighter moored parallel to the basin. The running lights
  // and mast stay close to the horizon even through the half-raised shutter.
  b.box(-.9,-1.46,0,22.252,2.224,4.609,hull)
  b.box(-.9,.541,0,22.161,.298,4.626,bronze)
  b.box(-.9,.819,0,22.264,.107,4.775,night)
  b.box(-.906,.216,2.311,22.192,.081,.069,iron)
  b.front(-7.096,-.157,2.319,3.908,.636,graphic(24,0xffffff,.172))
  for(const x of [-9.41,-6.719,1.042,8.733]){
    b.box(x,.811,2.557,.226,.099,.159,light(0xfbcb92,1.06))
    b.lamp([x,.76,2.553],[.121,0,0],[0,0,.083],[0,-1,-.37],0xffba79,3.47)
  }
  b.face([10.226,-1.46,2.304],[13.48,-1.46,.239],[14.338,1.31,.124],[10.226,.911,2.304],hull)
  b.face([10.226,.906,2.304],[14.338,1.31,.124],[14.338,1.31,-.124],[10.226,.906,-2.304],iron)
  for(let i=0;i<23;i++)b.box(-11.849+i*1.019,.908,2.31,.039,.72,.041,iron)
  for(const y of [1.194,1.611])b.box(-.693,y,2.312,22.38,.031,.034,iron)
  b.box(-7.502,.899,.079,4.739,2.068,3.933,cream)
  b.box(-7.568,2.824,.083,5.194,.171,4.228,bronze)
  b.box(-7.212,2.913,.214,4.47,1.08,3.603,cream)
  b.box(-7.212,3.961,.246,4.95,.143,3.822,iron)
  b.box(-9.502,1.821,-.948,1.103,3.137,1.152,night)
  b.box(-9.502,4.097,-.948,1.145,.459,1.194,bronze)
  for(let i=0;i<7;i++)b.front(-9.051+i*.621,3.18,2.023,.506,.495,i===4?black:light(i===0?0xbce5ff:0xffce8a,.39+i%3*.69))
  for(let i=0;i<4;i++){
    const x=-9.111+i*1.021
    b.front(x,1.938,2.058,.312,.332,light(0xffc57a,i===2?.13:1.262))
  }
  b.lamp([-7.673,3.908,2.272],[.649,0,0],[0,0,.063],[0,-1,-.24],0xffbd5f,9.2)
  for(const x of [-6.827,6.913]){
    const h=x<0?7.871:6.57
    b.box(x,.912,0,.136,h-.912,.14,iron)
    for(let j=0;j<3;j++)b.box(x,h-1.536+j*.439,0,2.354-j*.429,.058,.083,iron)
    b.box(x,h,0,.241,.207,.241,running)
    for(const s of [-1,1])b.box(x+s*.992,h-1.391,0,.105,.097,.103,light(s>0?0xffae62:0x68f2e0,2.89))
    b.beam([x,3.99,0],[x+2.341,.956,0],.059,.044,fence)
  }
  b.beam([-6.827,7.29,0],[6.913,6.081,0],.021,.026,iron)
  for(const x of [-3.721,1.106,5.922]){
    b.box(x,.94,.101,4.617,1.187,2.961,paint(x>2?0x5f665b:0x6a331f))
    b.box(x,2.092,.091,4.629,.072,3.018,iron)
  }
  for(let j=0;j<10;j++){
    const x=-10.48+j*2.249
    b.box(x,1.417,2.293,.152,.206,.177,light(j===8?0x64f0d6:orange,j%3===0?.55:1.95))
  }
}

function crane(b:Frame) {
  const beam=paint(0x83402d)
  for(const s of [-1,1]){
    b.beam([5.422*s,-.073,.099],[2.524*s,6.354,.102],.416,.861,beam)
    b.box(5.416*s,-.116,.084,2.51,.629,1.01,black)
    b.box(2.49*s,5.727,.131,.701,1.31,1.138,cream)
    b.beam([4.625*s,1.673,.109],[1.633*s,6.242,.096],.14,.132,iron)
    for(const y of [2.363,4.725])b.box((5.4-.46*y)*s,y,.108,1.614,.111,.666,iron)
  }
  b.box(0,3.224,.051,8.517,.214,.467,beam)
  b.box(0,5.998,.041,10.31,.643,1.252,beam)
  b.box(-2.486,6.601,-.078,3.364,1.547,1.293,night)
  for(let i=0;i<4;i++)b.front(-3.696+i*.784,7.316,.58,.501,.384,light(0xffcc88,.9))
  for(const s of [-1,1])b.beam([s*2.37,6.548,0],[-.497,11.946,0],.194,.304,beam)
  b.box(-.5,11.737,0,.646,.289,.541,iron)
  b.box(-.5,12.011,0,.229,.269,.281,running)
  for(const y of [6.209,7.087])b.box(7.034,y,0,20.32,.137,.552,beam)
  for(let j=0;j<14;j++){
    const x=3.745+j*.946
    b.beam([x,6.301,0],[x+.916,7.093,0],.082,.119,iron)
  }
  for(const x of [-4.934,5.367,11.273,16.92])b.beam([-.496,11.832,0],[x,7.117,0],.048,.083,iron)
  for(const x of [12.687,13.882])b.box(x,2.112,0,.041,4.151,.064,night)
  b.box(13.279,1.966,0,1.994,.423,.966,stripe)
  for(const x of [-3.196,1.254,6.78,13.326])b.box(x,6.043,.304,.36,.126,.194,light(0xd9edff,4.68))
  b.box(16.996,7.22,0,.22,.257,.214,running)
}

export function port(b:Frame) {
  wharf(b)
  const g=b.part('quay',1)
  g.horizontal(17,-1.17,47,103,55,[0x172432,16])
  ship(g.at(19.954,0,41.365,Math.PI+.162))
  const far=g.part('quay',0)
  far.box(17,-1.377,69.711,136,1.578,5.619,night)
  crane(far.at(31.461,0,68.669,Math.PI+.181))
  crane(far.at(-3.426,0,71.532,.341))
  for(let i=0;i<56;i++){
    const x=-49.836+i*2.339
    far.front(x,.509,66.862,.17,.103,light(i%5===1?cold:orange,1.26+(i%7)*.587))
  }
  const rng=random(1947)
  for(let j=0;j<23;j++){
    const x=-50.533+j*6.83,z=79+rng()*11,h=1.84+rng()*7
    far.box(x,0,z,6.384,h,5.123,[0x1c2730,17])
    if(j%3===0){
      far.box(x,h,z,.148,1.951,.182,night)
      far.box(x,h+1.951,z,.271,.326,.269,running)
    }
  }
  far.at(21,0,96,Math.PI).front(0,-4.723,0,158,26.519,[0x1c2c38,18])
}
