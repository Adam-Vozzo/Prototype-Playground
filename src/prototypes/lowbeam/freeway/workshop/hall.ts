import { type Kit, both, metal, stone, tyre, roof, rubber, charcoal, zinc, grey, glow } from '../stations/stock.ts';
import { workshop } from '../visit.ts';
import { roofLights } from '../surface/plan.ts';
import { auto, bay, fascia, hazard, limit, works } from './print.ts';
import { axle, middle, spindle } from './shutter.ts';
import { clock, downspout, extract, lines } from './services.ts';

export const blue=0x17404b, orange=0xc74720, plaster=0xbfb9a6, dark=0x283a40;
const trim=0x758281, wall=(workshop.front-workshop.back)*.5;
const {end}=workshop;
export const waitLamp=11, clearLamp=12;

function signal(f:Kit) {
  f.block(0,2.598,-.142,.303,.66,.112,rubber,tyre);
  for(const a of both){
    const y=2.598+a*.15;
    f.ring(0,y,-.09,.117,-.055,.124,charcoal,metal,1,16);
    f.ring(0,y,-.055,.124,-.05,.1,zinc,metal,1,16);
    const colour=a>0?0xff781c:0x59ffd6,type=a>0?waitLamp:clearLamp;
    f.ring(0,y,-.05,.1,-.032,.078,colour,type,1,16);
    f.ring(0,y,-.032,.078,-.026,0,colour,type,1,16);
    f.block(0,y+.128,-.062,.269,.016,.109,dark);
  }
}

// The motor and journals stay behind the cheek plates. An open throat
// between the guide angles leads the curtain into the coil under the hood.
function portal(f:Kit,detail:boolean) {
  if(!detail){
    f.block(0,5.305,-.026,9.03,1.75,.024,blue);
    f.block(0,6.115,-.16,9.04,.128,.32,trim,metal);
    f.block(0,4.478,-.025,8.37,.076,.034,orange);
    f.panel(0,5.3,-.004,8.32,1.362,.026,fascia,.49,navyEdge);
    f.block(0,5.65,-.516,8.68,.47,.243,dark,metal);
    f.block(0,5.419,-.524,8.72,.061,.39,trim,metal);
  }
  for(const k of both){
    const x=k*4.293;
    if(!detail){
      f.block(x,2.92,-.516,.405,5.86,.665,plaster,stone);
      f.block(x,.777,-.124,.395,1.554,.136,charcoal);
      f.panel(x,.852,-.048,.366,1.35,.034,hazard,0,dark);
      f.block(x,.098,-.414,.433,.212,.797,grey,metal);
      f.block(x,3.738,-.113,.411,1.448,.153,blue);
      f.panel(x,3.345,-.023,.382,.272,.032,limit,0,dark);
      f.block(x,2.282,-.147,.407,1.492,.092,0xe4ddc8);
      f.set(x,0,0,0,()=>signal(f));
      // Slot from 21 to 116 mm behind the outside face.
      f.block(k*4.07,2.243,-.011,.059,4.49,.02,trim,metal);
      f.block(k*4.07,2.243,-.155,.059,4.49,.077,zinc,metal);
      f.block(k*4.095,2.243,-.073,.022,4.49,.128,dark,metal);
      f.block(k*4.108,axle,-spindle,.045,.965,.976,grey,metal);
      f.pipe([[k*4.03,axle,-spindle],[k*4.339,axle,-spindle]],.123,trim,metal,1,12);
      f.panel(x,1.927,-.038,.391,.111,.072,auto,0,blue);
      continue;
    }
    const flare=(base:number,tip:number)=>{
      const a=k*4.04,b=k*4.098;
      f.quad([a,4.484,-base],[b,4.484,-base],[b,4.84,-tip],[a,4.84,-tip],zinc,metal);
    };
    flare(.009,.038);flare(.177,.233);
    for(let i=0;i<7;i++)f.ring(k*4.069,.17+i*.656,-.001,.013,0,0,0x485456,metal);
    for(const z of [-.73,-.255])for(const v of both)
      f.pipe([[k*4.065,axle+v*.355,z],[k*4.089,axle+v*.355,z]],.036,zinc,metal,1,6);
    // An inner strike plate protects the end of the guide at bumper height.
    f.set(x,0,-.842,Math.PI,()=>{
      f.panel(0,.887,.042,.349,1.312,.066,hazard,0,grey);
      f.block(0,1.615,.018,.367,.08,.052,zinc,metal);
      f.block(0,2.449,.013,.231,.495,.1,grey,metal);
      for(const a of both){
        f.ring(0,2.45+a*.096,.059,.082,.074,.064,charcoal,metal);
        f.ring(0,2.45+a*.096,.074,.064,.091,0,a>0?0xff8722:0x54f8d5,a>0?waitLamp:clearLamp);
      }
    });
  }
  if(detail){
    // Folded return behind the fascia covers only the crown of the roll.
    f.block(0,5.325,-.51,8.183,.042,.971,grey,metal);
    f.block(0,5.205,-.969,8.197,.245,.038,blue);
    f.block(0,5.087,-.971,8.202,.037,.056,zinc,metal);
    for(const a of both){
      f.block(0,5.3+a*.71,-.016,8.418,.043,.029,trim,metal);
      f.block(a*4.188,5.3,-.016,.049,1.46,.029,trim,metal);
      for(const k of both)f.ring(a*4.188,5.297+k*.656,-.002,.017,0,0,zinc,metal,1,8);
    }
    f.pipe([[4.242,axle,-.657],[4.242,axle,-1.361]],.164,blue,metal,1,12);
    f.pipe([[4.242,axle,-1.348],[4.242,axle,-1.401]],.149,trim,metal,1,12);
    for(let j=0;j<4;j++){
      const z=-.954-.101*j;
      f.pipe([[4.242,axle,z],[4.242,axle,z-.036]],.18,dark,metal,1,12);
    }
    f.pipe([[4.245,axle,-1.39],[4.245,axle-.113,-1.48],[4.245,4.29,-1.403],
      [4.245,4.18,-1.073],[4.245,4.042,-.923],[4.245,2.68,-.912]],.023,charcoal,tyre,14,6);
  }
}

const navyEdge=0x152729;

// Local +Z points away from the lane. A low solid socket continues
// under the open street-side lights, where the car touches the wall.
function wallBay(f:Kit,road:boolean,x:number,detail:boolean) {
  const open=road&&Math.abs(x)>4;
  const w=4.81;
  if(!detail){
    f.block(0,.517,0,w,1.084,.11,0x647071,stone);
    f.block(0,.153,-.037,w,.31,.143,dark,stone);
    // The bench's steel splashback laps over a recessed bumper rail.
    const bench=!road&&x===-7.5;
    f.block(0,1.089,bench?.009:-.024,w,.083,.19,blue);
    f.block(0,1.168,-.007,w,.079,.154,orange);
    f.block(0,3.936,0,w,.801,.073,plaster,stone);
    if(open){
      f.block(0,3.461,0,w,.158,.159,blue);
      f.block(0,2.803,0,w,.071,.11,grey,metal);
      for(const a of [-1.16,0,1.16])f.block(a,2.3,0,.069,2.302,.11,trim,metal);
    }else{
      f.block(0,2.371,0,w,2.328,.086,plaster,stone);
      if(!road&&x===-2.5)f.set(0,0,0,Math.PI,()=>f.panel(0,2.34,.055,2.89,2.13,.022,bay,0,dark));
    }
    f.block(0,5.015,0,w,1.365,.093,blue,roof);
    f.block(0,4.401,-.003,w,.118,.161,orange);
    f.block(0,5.886,0,w,.381,.101,dark,roof);
    if(road&&Math.abs(x)===12.5)
      f.panel(0,4.994,.104,4.46,.745,.074,fascia,.45,dark);
    if(road&&x===-2.5)
      f.panel(0,2.405,.092,4.118,1.155,.072,works,.229,dark);
    if(!road&&Math.abs(x)===7.5)
      f.panel(0,2.448,.076,3.56,1.017,.044,works,0,dark);
    return;
  }
  f.block(0,.949,-.071,w,.046,.076,trim,metal);
  f.block(0,1.243,-.006,w,.073,.156,trim,metal);
  if(road?x===2.5:Math.abs(x)===12.5)extract(f);
  if(!road&&Math.abs(x)===17.5)downspout(f,Math.sign(x)*1.842);
  if(open){
    // The high blades tip down and hide the bright roof from through traffic.
    for(let i=0;i<4;i++){
      const y=2.868+i*.147;
      f.quad([-2.325,y,.096],[2.325,y,.096],[2.325,y+.126,-.084],[-2.325,y+.126,-.084],trim,metal);
      f.block(0,y,.096,4.65,.029,.018,zinc,metal);
    }
    f.block(0,1.538,-.029,w,.049,.046,grey,metal);
  }else{
    for(const a of both){
      f.block(2.053*a,2.365,.052,.023,2.279,.026,trim,metal);
      f.block(2.053*a,2.365,-.052,.023,2.279,.026,trim,metal);
    }
  }
  for(const a of both){
    f.block(0,5.683,a*.072,w,.067,.072,trim,metal);
    f.block(0,4.533,a*.067,w,.036,.068,0xe5d2a8);
  }
}

function rib(f:Kit,detail:boolean) {
  for(const k of both) {
    const z=4.321*k;
    if(!detail) {
      f.block(0,2.445,z,.259,4.923,.321,0x8b928b,stone);
      f.block(0,.178,k*4.275,.381,.376,.46,grey,stone);
      f.block(0,2.425,k*4.137,.314,4.114,.066,blue,metal);
      f.block(0,4.64,z,.445,.487,.387,trim,metal);
      f.block(0,5.342,k*4.419,.259,1.559,.162,blue,metal);
      f.set(0,0,k*4.111,k>0?Math.PI:0,()=>{
        f.panel(0,.981,.037,.244,1.142,.051,hazard,0,charcoal);
      });
    }else{
      f.block(0,2.441,k*4.512,.209,4.836,.026,grey,metal);
      for(const h of [.381,1.606,4.381])f.block(0,h,k*4.215,.34,.064,.292,trim,metal);
    }
  }
  if(!detail){
    f.block(0,5.173,0,.128,.64,8.731,dark,metal);
    for(const h of [4.84,5.504])f.block(0,h,0,.301,.062,8.782,trim,metal);
  }else{
    for(const z of [-3.881,-2,0,2,3.881])f.block(0,5.171,z,.277,.594,.044,grey,metal);
  }
}

function batten(f:Kit,tint:number,detail:boolean) {
  if(!detail) {
    f.block(0,.098,0,2.331,.103,.189,grey,metal);
    f.block(0,.044,0,2.373,.026,.318,0xc0c6be,metal);
    for(const k of both){
      f.block(.889*k,.566,0,.029,.864,.031,trim,metal);
      f.block(1.13*k,-.006,0,.066,.083,.247,dark);
      f.pipe([[-1.104,0,k*.071],[1.104,0,k*.071]],.026,tint,glow+.46,1,6);
    }
  }else{
    for(const k of both){
      f.block(k*.888,.963,0,.134,.075,.146,zinc,metal);
      f.quad([-1.187,.043,k*.151],[1.187,.043,k*.151],[1.187,-.012,k*.179],[-1.187,-.012,k*.179],zinc,metal);
      f.block(1.136*k,-.032,0,.085,.033,.265,trim,metal);
    }
  }
}

function cap(f:Kit,detail:boolean) {
  if(!detail){
    f.block(0,5.681,0,40.982,.305,8.936,0x647074,roof);
    for(const k of both){
      f.block(0,6.103,k*4.402,40.614,.109,.243,trim,metal);
      f.block(0,5.93,k*4.38,40.739,.26,.117,blue);
    }
    // Raised exhaust monitor. Sloping folds shed rain to both eaves.
    f.block(0,6.038,0,26.93,.447,2.613,dark,roof);
    f.block(0,6.295,0,27.19,.128,2.945,trim,metal);
    for(const k of both){
      const eave=1.48*k;
      f.quad([-13.62,6.516,0],[13.62,6.516,0],[13.62,6.345,eave],[-13.62,6.345,eave],grey,roof);
      for(const a of both){
        const x=a*13.62;
        f.quad([x,6.31,0],[x,6.516,0],[x,6.345,eave],[x,6.31,eave],trim,metal);
      }
      f.block(0,6.305,eave,27.24,.094,.048,trim,metal);
      f.block(k*13.39,6.099,0,.217,.542,2.708,blue);
    }
  }else{
    for(const k of both){
      for(let j=0;j<3;j++)f.block(0,5.91+j*.13,k*1.363,26.668,.04,.186,grey,metal);
      for(let j=-5;j<=5;j++)f.block(j*2.555,6.029,k*1.342,.092,.425,.093,blue,metal);
      f.block(0,5.479,k*3.438,39.421,.168,.147,grey,metal);
    }
    for(let i=-18;i<=18;i+=2)f.block(i,5.847,0,.025,.034,8.563,trim,metal);
  }
}

export function hall(f:Kit,detail:boolean) {
  cap(f,detail);
  if(detail){clock(f);lines(f);}
  for(const side of both)f.set(side*end,0,0,side*Math.PI/2,()=>portal(f,detail));
  for(let x=-15;x<=15;x+=5)f.set(x,0,0,0,()=>rib(f,detail));
  const {pitch,reach,height,inner,outer}=roofLights;
  for(let x=-reach;x<=reach;x+=pitch){
    for(const z of [outer,inner])f.set(x,height,z-middle,0,()=>batten(f,z===outer?0xd3f7ff:0xfff0d6,detail));
    for(const k of both)f.set(x,0,k*(wall-.118),k>0?0:Math.PI,()=>wallBay(f,k>0,k*x,detail));
  }
}
