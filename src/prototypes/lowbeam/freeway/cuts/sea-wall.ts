import {Vector3} from 'three';
import {Yard,iron,steel,paint,nickel,lit,tar,sides,type Point} from '../waysides/joinery.ts';
import {courses,lamps} from './landfall.ts';
import {deckLevel,bulkhead,serviceDeck,islandWidth,shellEdge,type Cut} from './survey.ts';
import {ventilation} from './ventilation.ts';

const concrete=19,opal=24;
const grey=0xa0aaa7,cream=0xe4dec2,azure=0x2c6e89,ochre=0xffad43,dawn=0xb5eef8;
const rail=[.24,.62,1.18];

// Quay fittings are in metres above the surveyed deck, even after the
// road disappears below sea level. Positive z points out of the portal.
function quay(f:Yard,side:number,run:number){
  const align=(d:number,h:number,offset=0):Point=>[
    side*(islandWidth(d,run)+offset),h+serviceDeck(d,run)-deckLevel,-d
  ];
  const ticks=courses(run);
  for(let i=1;i<ticks.length;i++){
    const a=ticks[i-1],b=ticks[i];
    const edge=(inner:number,low:number,outer:number,high:number,tint:number,kind:number)=>{
      f.quad(align(a,low,inner),align(b,low,inner),align(b,high,outer),align(a,high,outer),tint,kind);
    };
    // Cast lip, the dark undercut below it and a blue waterstop along
    // the splash zone. Sloping armour avoids a shimmer at the tide line.
    edge(.141,-.42,.141,.21,grey,concrete);
    edge(.141,.21,-.91,.21,cream,concrete);
    if(f.fine)edge(-.91,.21,-.91,-.05,0x707978,concrete);
    edge(.054,-.61,.147,-.43,iron,steel);
    edge(.221,-1.9,.153,-1.04,azure,paint);
    if(f.fine){
      edge(-1.39,.021,-1.56,.021,cream,paint);
      if(i%2===0)edge(-2.17,.028,-2.37,.028,0xf2b667,paint);
    }
    for(const y of f.fine?rail:[1.18]){
      edge(-.383,y,-.383,y+.076,nickel,steel);
      if(f.fine)edge(-.383,y+.076,-.457,y+.076,nickel,steel);
    }
    const post=(d:number)=>{
      const [x,h,z]=align(d,.725,-.42);
      if(f.fine)f.block(x,h,z,.101,1.137,.105,iron,steel);
      else f.quad([x,h-.56,z-.06],[x,h-.56,z+.06],[x,h+.56,z+.06],[x,h+.56,z-.06],iron,steel);
    };
    if(a===-54)post(a);
    post(b);
    if(f.fine)post((a+b)*.5);
    if(i%3===0){
      // Black hanging fenders, stainless clamps, white tide marks.
      const [x,y,z]=align((a+b)*.5,0,.289);
      f.block(x,y-2.777,z,.56,4.862,1.22,tar,steel);
      if(f.fine)for(const h of [1.11,3.98])f.block(x+side*.048,y-h,z,.61,.143,1.37,grey,steel);
      if(f.fine)for(let j=1;j<6;j++)f.block(x+side*.29,y-1.49-.42*j,z,.032,.123,j%2?.32:.69,cream,paint);
    }
  }
  for(const d of lamps(run)){
    const [x,h,z]=align(d,0,-.58);
    if(f.fine){
      f.block(x,h+.45,z,.57,.82,.571,0x778487,concrete);
      f.block(x,h+1.393,z,.245,1.12,.245,iron,steel);
      f.block(x,h+1.93,z,.481,.127,.481,nickel,steel);
      f.block(x,h+2.399,z,.484,.116,.484,iron,steel);
    }else f.block(x,h+.993,z,.343,1.98,.343,iron,steel);
    f.block(x,h+2.16,z,.331,.383,.331,side<0?ochre:dawn,lit);
  }
  if(!f.fine)return;
  // A recessed utility ladder on each sea face.
  for(const d of [14,67,129,run-26]){
    const [x,h,z]=align(d,0,.54);
    for(const k of sides){
      f.block(x,h-2.33,z+.441*k,.108,7.09,.134,ochre,paint);
      f.block(x-.31*side,h+.874,z+.443*k,.674,.102,.128,ochre,paint);
    }
    for(let j=0;j<=16;j++)f.block(x,h+.762-j*.38,z,.078,.059,.896,nickel,steel);
  }
}

function lane(f:Yard,side:number){
  // Header carried continuously from the bridge into the open cut. The
  // white inner return and the orange studs remain above the side barrier.
  const w=shellEdge;
  for(const [y,dx,b,h,d,t,k] of [
    [.16,.426,.882,.43,54,grey,concrete],
    [-.121,-.023,.128,.107,54,iron,steel],
    [-.72,-.031,.103,.24,54,azure,paint],
    [.37,.405,.797,.055,54,cream,concrete],
    [1.14,.342,.069,.092,53.6,nickel,steel],
    [.769,.342,.061,.054,53.6,iron,steel]
  ])f.block(side*(w+dx),y,27,b,h,d,t,k);
  for(let j=0;j<18;j++){
    const z=.336+j*3.117;
    if(f.fine||j%2===0)f.block(side*(w+.342),.754,z,.073,.951,.09,iron,steel);
    if(j%3===0){
      f.block(side*(w-.079),-1.36,z+1.55,.179,3.37,.265,grey,concrete);
      f.block(side*(w-.17),.153,z+1.55,.091,.133,.427,ochre,opal);
    }
  }
  for(const z of [7,19,31,43]){
    f.block(side*(w-.134),.241,z,.29,.338,4.12,iron,steel);
    f.block(side*(w-.276),.209,z,.044,.099,3.72,dawn,lit);
    if(f.fine){
      f.block(side*(w-.313),.398,z,.321,.068,4.169,grey,steel);
      for(const k of sides)f.block(side*(w-.214),.174,z+1.9*k,.187,.355,.093,nickel);
    }
  }
  // Raised cable tray, its service road and the boxed strip at the heel.
  f.block(side*13.817,.37,-94,.8,.747,110,0x647480,concrete);
  for(const h of [.66,.98])f.block(side*13.812,h,-94,1.13,.144,110,nickel,steel);
  if(f.fine)for(const k of sides)f.block(side*(17.52+2.441*k),.031,-113,.118,.038,65,cream,paint);
  if(f.fine)for(let j=0;j<8;j++)f.block(side*17.47,.044,-83-j*8,.131,.038,3.54,0xeeae48,paint);
  if(f.fine)for(let j=0;j<14;j++)f.block(side*13.82,.9,-43-j*8,1.21,.415,.187,iron);
  if(f.fine)for(const z of [-80.7,-145.5])f.block(side*17.52,.037,z,4.92,.041,.197,cream,paint);
  for(const z of [-84,-113,-145]){
    f.block(side*20.48,2.438,z,.165,4.9,.165,iron);
    f.block(side*19.58,4.92,z,2.12,.155,.173,nickel);
    f.block(side*18.74,4.879,z,.677,.227,1.318,iron);
    f.block(side*18.74,4.753,z,.49,.105,1.09,0xffd698,lit);
  }
}

function pipes(f:Yard,side:number){
  // Crane gantry and pipe bends at the back of the ventilation plant.
  const off=side*29;
  for(const sign of sides){
    const x=off+sign*6.37;
    f.block(x,4.431,-91,.74,8.862,1.48,0x5a8183,steel);
    f.block(x,.36,-91,1.6,.751,2.35,grey,concrete);
    f.block(x,8.321,-91,1.52,1.41,2.71,ochre,paint);
    f.block(x,7.44,-90.47,1.21,.139,.327,0xffc776,lit);
    if(f.fine)f.pipe([[x,5.32,-91],[x-sign*2.7,8.47,-91]],.205,ochre,paint,1,5);
  }
  for(const sign of sides)f.block(off,8.768,-91+sign*.72,14.155,.944,.371,0xe79649,paint);
  f.block(off-2,8.277,-91,2.882,1.061,2.56,0x818883,steel);
  if(!f.fine){
    f.block(off,1.233,-104.4,7.9,2.48,36.7,grey,concrete);
    for(let i=-1;i<=1;i++)f.block(off+i*2.2,3.083,-104.4,1.32,1.39,36.7,i===0?azure:0x8c9498,steel);
    return;
  }
  for(let i=0;i<3;i++){
    const x=off+side*(2.3-i*2.2),z=-112-i*6;
    const path:Point[]=[[x,.7,-86],[x,2.791,-88],[x,3.156,-94],[x,3.156,z+3],
      [x-side*1.01,3.14,z],[side*22,2.16,z],[side*21.79,.4,z]];
    f.pipe(path,i===1?.551:.72,i===1?azure:0x8c9498,steel,21,8);
  }
  for(let j=0;j<=7;j++){
    f.block(off,1.057,-87-j*5,7.97,2.103,1.53,grey,concrete);
    f.block(off,2.177,-87-j*5,8.39,.331,1.53,iron);
  }
}

function threshold(f:Yard,side:number){
  // The line of elevated cabinets at the abutment is the pump control
  // run. Its task lamps face the aisle, lower than the road's mast heads.
  const n=side*19.04;
  f.slab(n,.167,7.14,7.11,.459,4.16,.49,0x858889,concrete);
  f.slab(n,.568,7.14,6.78,.469,3.871,.277,0x667483,concrete);
  for(const k of [-1,0,1]){
    const x=n+k*2.04;
    f.block(x,1.809,7.224,1.973,2.206,2.82,0x798789,concrete);
    f.block(x,1.954,8.723,1.705,1.411,.204,0x485565,21);
    f.block(x,2.977,7.233,2.013,.193,3.241,iron,steel);
    if(f.fine){
      f.block(x,1.38,8.876,.735,.46,.137,iron,steel);
      f.block(x,1.382,8.957,.533,.353,.04,ochre,paint);
      f.block(x-.68,1.38,8.844,.067,.694,.07,nickel,steel);
    }
  }
  f.block(n,3.32,7.46,7.66,.132,4.61,iron,steel);
  f.block(n,3.41,7.46,7.835,.141,4.537,nickel,steel);
  for(const k of sides){
    f.block(n+k*3.1,1.818,8.779,.168,3.181,.162,azure,steel);
    f.block(n+k*1.8,3.181,9.191,2.4,.123,.293,0xffcf82,lit);
    if(f.fine)f.pipe([[n+k*2.4,1.061,6.08],[n+k*2.4,1.061,4.16],[n+k*2.4,.06,3.96]],.197,nickel,steel,6,6);
  }
  const x=17.34*side;
  f.block(x,1.711,17.68,.345,.472,.327,0xf7bf57,opal);
  if(!f.fine){
    f.block(x,.491,18.43,1.782,.982,3.35,ochre,paint);
    f.block(x,1.24,17.78,1.414,.61,1.764,0xb9612e,paint);
    return;
  }
  for(let j=0;j<6;j++){
    const x=n+(j-2.5)*1.418;
    f.block(x,.068,10.66,.314,.136,.323,iron,steel);
    f.pin(x,10.66,.09,1.01,.096,ochre,paint,6);
    f.pin(x,10.66,.614,.826,.104,tar,steel,6);
  }
  for(const dx of [0,3.53]){
    f.block(side*(15.79+dx),.054,23.08,.156,.052,18.16,cream,paint);
  }
  for(const z of [14.08,20.42,26.77,32.14]){
    f.block(17.563*side,.059,z,3.622,.048,.168,cream,paint);
    f.block(18.992*side,.133,z+.614,.323,.263,1.028,0xc6a357,concrete);
  }
  // Individual runs of hose and a wheeled maintenance cart.
  f.slab(x,.59,18.43,1.782,.687,3.35,.13,ochre,paint);
  f.slab(x,.911,18.43,1.684,.18,3.471,.092,iron,steel);
  f.slab(x,1.24,17.78,1.414,.61,1.764,.12,0xb9612e,paint);
  for(const k of sides){
    for(const z of [17.5,19.5])f.set(x+side*k*.77,.326,z,Math.PI*.5*k*side,()=>{
      f.disc(0,0,.15,.326,.29,tar,steel,8);
      f.disc(0,0,.184,.17,.04,nickel,steel,8);
    });
    f.pipe([[x+k*.58,.99,19.122],[x+k*.58,1.39,19.412],[x+k*.58,1.35,19.916],[x+k*.58,1.011,20.012]],.034,nickel,steel,6,6);
  }
}

function shaft(f:Yard,dir:number,run:number){
  // Access lid on the service side of the end wall. Keep it clear of
  // the Channel Spur supports and the narrow strip where the deck falls.
  const z=10-run;
  f.set(0,serviceDeck(run,run)-deckLevel,z,0,()=>{
    f.turn(0,0,0,[[-.41,7.66],[.35,7.66],[.43,7.49],[.43,0]],0x7b8283,concrete,f.fine?24:12);
    f.turn(0,0,0,[[.42,6.21],[.84,6.21],[.84,0]],0x4a6873,steel,f.fine?24:12);
    for(let i=0;i<14;i+=f.fine?1:7){
      const a=Math.PI*i/7;
      f.set(0,0,0,a,()=>{
        const red=i%7===0;
        f.block(0,.635,6.857,2.54,.198,.37,red?ochre:cream,paint);
        if(red){
          f.block(0,1.152,6.863,.287,1.13,.282,iron);
          f.block(0,1.814,6.863,.331,.37,.331,0xff9934,lit);
        }
      });
    }
    if(f.fine)for(const q of [-2.95,0,2.95]){
      f.block(q,.939,0,.235,.237,10.9,nickel,steel);
    }
    f.block(dir*10.7,1.89,0,.253,3.937,.269,nickel,steel);
    f.block(dir*10.7,4.14,0,.59,.744,.577,0xf44822,lit);
  });
}

export function buildIsland(f:Yard,c:Cut,dir:number){
  const at=dir>0?c.start:c.end,run=bulkhead(c,dir);
  const first=f.xyz.length;
  for(const side of sides){
    quay(f,side,run);
    lane(f,side);
    threshold(f,side);
    pipes(f,side);
  }
  const width=islandWidth(run,run)*2;
  f.block(0,serviceDeck(run,run)-deckLevel-.147,-run,width,.712,.44,grey,concrete);
  ventilation(f,dir);
  shaft(f,dir,run);
  // Convert once at construction. A lighting or traffic update never
  // resamples the slope and the ventilation galleries stay level.
  const p=new Vector3();
  const levels=new Map<number,number>();
  for(let i=first;i<f.xyz.length;i+=3){
    const z=f.xyz[i+2];
    let delta=levels.get(z);
    if(delta===undefined){
      delta=deckLevel-c.link.at(at-z*dir,0,0,p).y;
      levels.set(z,delta);
    }
    f.xyz[i+1]+=delta;
  }
}
