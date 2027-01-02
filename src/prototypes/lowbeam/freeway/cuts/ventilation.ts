import {Yard,iron,steel,stone,nickel,lit,tar,sides,type Point} from '../waysides/joinery.ts';
import {vent} from './plates.ts';

// The two mouths belong to the same works. Approaching the city, two
// smaller intakes share a single base. The open-sea end has a tall exhaust
// on the left and a wider, low intake on the right.
const ceramic=20,louvre=21,band=22,glass=23,edge=24;
const glaze=0xd7e6e2,blue=0x225471,lip=0xc3d1d7,cyan=0x93e3f6;
type Stack={x:number;z:number;r:number;h:number;hand:number};
const seaward:Stack[]=[
  {x:-28,z:-39,r:9.2,h:44,hand:-1},
  {x:28,z:-68,r:9.75,h:27,hand:1}
];
const inshore:Stack[]=[
  {x:28,z:-34,r:8.1,h:36,hand:1},
  {x:28,z:-60,r:7.9,h:25,hand:1}
];
const stacks=(dir:number)=>dir>0?seaward:inshore;

// A tilted oval opening. Every band uses the same ordinates, so the
// stainless lip and the submerged black throat follow the whole rim.
function skin({x,z,r,h,hand}:Stack,u:number,v:number,t:number,radius:number){
  const y=6.7+h*(.62-.38*v)*t;
  const lean=t*t*(.62-.38*v);
  const a=u*radius*r*(1-.11*lean),b=v*radius*r*1.17;
  const p:Point=[x+a*.94-hand*b*.341+hand*r*.41*lean,
    y,z+hand*a*.341+b*.94-r*.49*lean];
  return p;
}

export function ventSignals(dir:number):Point[]{
  return stacks(dir).map(s=>{
    const p=skin(s,0,-1,1,1.03);p[1]+=1.63;
    return p;
  });
}

function exhaust(f:Yard,s:Stack){
  const {x,z,r,hand}=s,n=f.fine?40:20;
  const shell=(i:number,t:number,k:number):Point=>{
    const a=2*Math.PI*i/n;
    return skin(s,Math.cos(a),Math.sin(a),t,k);
  };
  // Glazed rain screens are stepped off the casing. The collar and drains
  // wrap the foot of the shaft above an annular louvred intake.
  if(f.fine)f.turn(x,0,z,[[.12,r*1.27],[.9,r*1.27],[1.24,r*1.22],[5.8,r*1.22],[6.1,r*1.28],[6.84,r*1.28],[6.84,0]],0x6691a0,louvre,n);
  else f.turn(x,0,z,[[.12,r*1.23],[6.84,r*1.23],[6.84,0]],0x6691a0,louvre,n);
  for(const y of f.fine?[1.1,5.75,6.6]:[6.6])f.turn(x,0,z,[[y,r*1.26],[y+.19,r*1.29],[y+.26,r*1.25]],lip,ceramic,n);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    f.set(x,0,z,a,()=>{
      if(f.fine)f.block(0,3.5,r*1.207,.38,4.4,.39,lip,ceramic);
      if(j%2===0)f.block(0,5.41,r*1.231,1.32,.086,.18,cyan,edge);
    });
  }
  const sections=[
    [0,1.04],[.08,1.04],[.22,1.03],[.295,1.025],[.375,1.019],[.535,1.014],
    [.635,1.009],[.702,1.004],[.78,1],[.9,1],[.982,1],[.982,1.024],
    [1,1.024],[1,.968],[.974,.964],[.92,.935],[.78,.925]
  ];
  // Keep the intake bands, bright rim and silhouette in both tiers.
  const profile=f.fine?[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]:[2,3,5,6,7,9,10,12,13,16];
  for(let i=0;i<n;i++){
    let previous=0;
    for(const j of profile){
      const [a,w]=sections[previous],[b,d]=sections[j];
      previous=j;
      const navy=j===3||j===7,cap=j>=11&&j<=13;
      const paint=navy?blue:cap?lip:j>13?tar:glaze;
      const k=navy?band:j===13?edge:j>13?louvre:ceramic;
      f.quad(shell(i,a,w),shell(i+1,a,w),shell(i+1,b,d),shell(i,b,d),paint,k);
    }
    if(f.fine&&i%2===0){
      // Upright compression joints on the rain screen.
      for(const [a,b] of [[0,.22],[.295,.635],[.702,.982]]){
        const at=(t:number,u:number)=>shell(i+u,t,1.048-.047*t);
        f.quad(at(a,0),at(a,.038),at(b,.038),at(b,0),0x7b949d,steel);
      }
    }
  }
  // Each vane is an actual chord of the opening. Raise its trailing edge
  // to keep the well black when seen from a low road camera.
  const blades=f.fine?26:9;
  for(let i=0;i<blades;i++){
    const a=1.992*i/blades-.996,b=1.992*(i+1)/blades-.996;
    const to=(side:number,v:number,t:number)=>skin(s,side*Math.sqrt(1-v*v),v,t,.956);
    if(f.fine)f.quad(to(-1,a,.88),to(1,a,.88),to(1,b,.88),to(-1,b,.88),0x162631,louvre);
    f.quad(to(-1,a,.93),to(1,a,.93),to(1,b,.97),to(-1,b,.97),0x538096,louvre);
    if(i%3===1)f.quad(to(-1,b,.97),to(1,b,.97),to(1,b,.973),to(-1,b,.973),0x698e9d,ceramic);
  }
  const [px,py,pz]=skin(s,0,-1,1,1.03);
  f.pin(px,pz,py-.42,py+1.63,.121,iron,steel,f.fine?8:4);
  f.pin(px,pz,py+1.45,py+1.81,.224,0xff3722,lit,f.fine?8:4);
  if(f.fine)f.pin(px+hand*.38,pz+.1,py-.83,py+2.87,.036,nickel);
}

function loggia(f:Yard,x:number,z:number,side:number){
  f.set(x,0,z,-side*.21,()=>{
    const w=20.4,d=30;
    f.slab(0,.31,0,w+1,.97,d+1,1.1,0x9b9c9b,stone);
    f.slab(0,4.95,0,w,8.44,d,.84,0x90a1a4,stone);
    for(const k of sides){
      const dx=k*(w*.5+.067);
      f.block(dx,5.2,1.33,.19,5.35,22.7,0x394953,louvre);
      for(let j=-2;j<=2;j++)f.block(dx+k*.2,5.326,1.33+5.54*j,.33,6.38,.36,lip,ceramic);
      f.block(dx,1.632,0,.24,.38,d-1.22,blue,band);
    }
    f.slab(0,9.433,0,w+1,.884,d+1,.83,lip,ceramic);
    f.slab(0,11.23,0,w-1.6,2.98,d-1.8,1.2,0x475760,steel);
    // Recess the blind, workstation and ceiling fixtures separately.
    for(let j=-4;j<=4;j++){
      const u=1.78*j;
      const pane=[0x7da2a5,0xffc680,0x434e52,0x79aebc,0xfbddab,0xffdc90,0xa27f5e,0x3c515e,0xcbdedb][j+4];
      f.block(u,11.43,14.139,1.647,1.577,.094,pane,glass);
      f.block(u,12.06,14.233,1.46,.072,.178,j===-2||j===3?0x4b595e:0xfff4ce,edge);
      if(f.fine)f.block(u+.841,11.455,14.308,.084,1.815,.23,iron,steel);
      if(f.fine&&(j===1||j===-3||j===0||j===4)){
        const dx=j>0?.18:-.24;
        f.block(u+dx,10.869,14.49,.082,.54,.08,tar,steel);
        f.block(u+dx,11.151,14.46,.694,.473,.11,iron,steel);
      }
      if(f.fine){
        f.block(u,11.941,14.318,1.711,.075,.114,iron,steel);
        if(j===2||j===-3||j===-2)for(let i=0;i<j+8;i++){
          f.block(u,11.875-i*.116,14.25,1.691,.069,.107,0x596162,steel);
        }
      }
    }
    f.block(0,10.584,14.21,16.41,.193,.951,nickel,steel);
    f.block(0,12.422,14.406,16.56,.231,1.174,iron,steel);
    for(const k of sides)for(let j=-6;j<=6;j++){
      f.block(k*9.448,11.46,j*1.894,.11,1.642,1.747,(j+6)%4<2?0x42545e:j%2?0xf9bc76:0x91cee4,glass);
    }
    // Folded half-landing with paired outward doors at service level.
    f.slab(0,.69,15.81,8.21,.391,2.517,.321,0x7c8587,stone);
    for(let j=0;j<4;j++)f.block(0,.098*(j+1),18.142-.312*j,4.12,.196*(j+1),.36,0x908e86,stone);
    for(const s of sides){
      f.block(.61*s,1.923,15.045,1.155,2.169,.143,0x276565,steel);
      f.block(.61*s,2.362,15.14,.886,.709,.088,0xfeaf69,glass);
      if(!f.fine)continue;
      f.block(.159*s,1.869,15.226,.063,.431,.153,nickel,steel);
      f.block(3.03*s,1.925,17.07,2.02,.093,.093,nickel,steel);
      for(const dx of [2.05,3.98])f.block(dx*s,1.349,17.07,.102,1.156,.103,iron,steel);
    }
    f.block(0,2.965,15.625,3.05,.116,1.265,iron,steel);
    f.block(0,2.881,15.942,2.291,.073,.236,0xffbd7b,lit);
    f.slab(0,12.988,0,w+1.2,.754,d+1.2,1.26,0xc8d0cb,ceramic);
    f.slab(0,13.512,0,w+.7,.372,d+.55,1.1,blue,band);
    f.slab(0,15.736,-3.1,w-3.8,4.48,d-11.1,.66,0x476373,louvre);
    for(const y of [13.74,15,16.3,17.94])f.slab(0,y,-3.1,w-3.28,.229,d-10.58,.72,lip,ceramic);
    f.slab(0,18.09,-3.1,w-3.71,.142,d-11.05,.63,0x374448,steel);
    for(const k of sides){
      if(f.fine)for(let i=0;i<2;i++){
        const x=k*3.71,z=-6.24+7.2*i;
        f.turn(x,18.12,z,[[0,2.765],[.67,2.765],[.77,2.62],[.77,2.42]],nickel,steel,12);
        f.turn(x,18.12,z,[[.43,0],[.43,2.5]],0x1f3137,louvre,12);
        for(const a of [-.73,.71])f.block(x+a,18.876,z,.116,.082,4.85,iron,steel);
      }
      f.pin(k*5.67,-.72,18.01,22.485,.148,nickel,steel,f.fine?8:4);
      f.pin(k*5.67,-.72,22.29,22.727,.202,0xff321c,lit,f.fine?8:4);
      f.block(k*6.7,5,15.09,3.86,6.47,.27,0x405968,louvre);
      f.block(k*6.7,8.64,15.57,4.35,.26,1.63,iron,steel);
      f.block(k*6.7,8.48,15.99,2.94,.072,.35,0xffd99b,lit);
      if(f.fine)f.pipe([[k*8.64,1.12,15.28],[k*8.64,8.56,15.28]],.145,nickel,steel,1,6);
    }
    f.block(0,5.1,15.31,6.47,4.159,.66,tar,steel);
    f.panel(0,5.12,15.721,6.14,3.664,.091,vent,.675,iron);
  });
}

export function ventilation(f:Yard,dir:number){
  for(const s of stacks(dir)){
    f.slab(s.x,.234,s.z,s.r*2.77,.62,s.r*2.77,2.8,0x96a2a3,stone);
    exhaust(f,s);
  }
  loggia(f,dir>0?27:-27,dir>0?-25:-28,dir>0?1:-1);
}
