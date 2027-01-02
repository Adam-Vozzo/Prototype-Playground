import { Yard, type District, paint, timber, lit, steel, stone, glass, rubber,
  iron, amber, nickel, ash, oak, opal, walnut, black, sides } from '../freeway/waysides/joinery.ts';
import { plaza as a, refuges, skyClub } from './plan.ts';
import { bench } from '../freeway/waysides/terrace.ts';
import { menu, parkingBadge, advert } from './lettering.ts';
import type { Roadside } from '../freeway/service-sites.ts';
import { stairs } from './bridge.ts';

const mint=0x44a587,concrete=0xacada6;
function lamp(f:Yard,x:number,z:number,headX:number,headZ:number,h:number,color:number,thick=.095){
  f.slab(x,.185,z,.36,.37,.36,.05,concrete,stone);
  f.block(x,.41,z,.316,.099,.313,iron,steel);
  f.pipe([[x,.445,z],[x,h+.202,z],[headX,h+.202,headZ]],thick,nickel,steel,1,8);
  f.pipe([[x,h-.85,z],[(x+headX)/2,h+.202,(z+headZ)/2]],thick*.47,iron);
  f.slab(headX,h+.136,headZ,.541,.234,1.215,.08,iron,steel);
  f.slab(headX,h+.026,headZ,.454,.065,1.064,.045,color,lit+2);
  if(f.fine){
    for(const k of sides)f.block(headX+k*.118,h+.016,headZ,.034,.035,1.058,0xb6b4a9,steel);
    for(const k of sides)for(const t of sides)f.pin(x+k*.109,z+t*.109,.46,.515,.029,iron);
    f.block(x,.81,z,.243,.426,.237,iron,steel);
    f.block(x,.818,z+.119,.195,.374,.01,0x636c71,steel);
  }
}

function picnic(f:Yard,style:number){
  for(const k of sides){
    f.block(.536*k,.261,0,.104,.527,1.75,iron,steel);
    f.block(.536*k,.723,0,.081,1.013,.087,iron,steel);
    f.block(.536*k,.476,0,.068,.071,1.92,nickel,steel);
    f.block(.536*k,.88,0,.067,.083,.893,nickel,steel);
    for(const j of [-1,0,1])f.block(0,.527,k*.853+j*.112,1.829,.075,.105,j?ash:oak,timber);
  }
  for(let j=-3;j<=3;j++)f.block(0,.964,j*.139,1.863,.089,.132,((j+style)%3)?ash:oak,timber);
  if(style%3&&!f.fine)return;
  if(f.fine){
    for(const k of sides)for(const end of sides){
      f.block(.536*k,.222,end*.785,.212,.132,.135,black,rubber);
      f.pin(.536*k,end*.398,1.006,1.018,.014,nickel,steel,6);
    }
    if(style%3===0){
      const shell=style%2?0x8e201c:0x1e6958;
      f.turn(-.26,1.01,.11,[[0,.049],[.163,.062],[.17,.062],[.17,0]],shell,paint);
      f.pin(-.26,.11,1.171,1.193,.068,0xfadca4,paint);
      f.pin(-.26,.11,1.054,1.105,.056,0xe2b98c,paint);
      f.set(-.027,1.016,.07,.24,()=>f.block(0,0,0,.134,.008,.225,0xe9cf99,paint));
    }
  }
}

function shelter(f:Yard,k:number,d:District,peer:boolean,atrium:boolean){
  const chroma=d.color;
  // Cantilevered roof with individual light cans and an open timber edge.
  // Shorten one end where the Tern stairs replace two inland uprights.
  const shift=atrium&&k===-1;
  for(let i=0;i<4;i++){
    const x=k*(15+i*6);
    f.block(x,1.92,-39.5,.192,3.67,.254,iron,steel);
    if(!shift||i>0){
      f.block(x,1.885,-32.34,.153,3.53,.143,chroma,paint);
      f.block(x,.342,-32.34,.256,.348,.229,iron,steel);
      f.pipe([[x,2.62,-32.34],[x,3.548,-33.57]],.065,nickel,steel,1,6);
    }
    f.block(x,3.541,shift&&i===0?-36.94:-35.682,.195,.267,shift&&i===0?5.28:8.49,iron,steel);
    f.pipe([[x,2.246,-39.5],[x,3.458,-37.62]],.078,nickel,steel,1,6);
    if(i===3)continue;
    const u=x+k*3;
    const short=shift&&i===0;
    const z=short?-36.78:-35.8;
    const length=short?5.94:7.91;
    f.block(u,3.794,z,6,.345,length,0x888e8d,steel);
    f.block(u,3.638,z,5.75,.041,length-.43,0xa99369,timber);
    for(const dir of sides)f.block(u,3.72,z+dir*length*.5,6,.473,.141,chroma,paint);
    f.block(u,3.526,z+length*.5+.078,5.946,.058,.058,d.accent,lit);
    f.block(u,3.511,-35.24,1.477,.274,.238,iron,steel);
    f.block(u,3.355,-35.24,1.416,.066,.165,opal,lit+1);
    if(f.fine){
      for(let j=-2;j<=2;j++)f.block(u+j,3.581,z,.056,.12,length-.17,walnut,timber);
      for(let j=-2;j<=2;j++)f.block(u+j,3.981,z,.082,.055,length-.1,iron,steel);
      if(i===1){
        f.block(22.4*k,3.386,-32.73,.85,.36,.223,iron,paint);
        f.block(22.4*k,3.166,-32.73,.83,.083,.194,opal,lit+1);
      }
    }
    f.set(k*(18.2+i*5.6),0,-35.25,0,()=>picnic(f,i+d.id+(peer?1:0)+(k<0?2:0)));
    f.block(u,.426,-39.07,5.81,.555,1.335,0x907b64,stone);
    f.block(u,.729,-39.07,5.846,.1,1.405,0xc0bcae,stone);
    f.block(u,.799,-39.096,5.54,.058,1.21,0x312c22,rubber);
    // Tall coastal grasses in clipped beds, with different clumps in each pot.
    for(let j=0;j<9;j++){
      const a=i*33+13*j+d.id;
      const color=[0x283e2d,0x496139,0x3c5b38,0x426e63][a%4];
      const x=u-2.435+.61*j,z=-39.11+Math.cos(a)*.218;
      const span=.715+.21*Math.sin(a);
      f.slab(x,.96+.06*Math.cos(a*3),z,.735,span*.51,.79,.22,color,paint);
      if(f.fine)for(let l=0;l<9;l++){
        const dx=.35*Math.cos(a+l*2.17),dz=.38*Math.sin(a+l*2.17);
        f.quad([x,.91,z],[x+.087,.91,z],[x+dx+.05,1.26+span*l*.1,z+dz],
          [x+dx,1.19+span*l*.1,z+dz],l%2?color:0x637941,paint);
      }
    }
    if(i===1){
      f.block(u,1.962,-39.42,4.955,1.693,.083,0x477172,glass);
      f.block(u,2.863,-39.42,5.94,.073,.133,iron,steel);
      f.block(u,1.207,-39.42,5.94,.125,.156,iron,steel);
      f.panel(u,2.049,-39.36,1.524,1.536,.042,d.id===10?advert:menu,.885);
    }
  }
  const signX=k*24;
  f.block(signX,4.512,-32.295,7.63,1.35,.23,iron,steel);
  f.panel(signX,4.512,-32.16,7.454,1.25,.074,parkingBadge(d.id),1.18);
  // Low seat and litter bins. The two ends of each car park are distinct.
  f.set(36.21*k,.16,-34.17,-k*Math.PI/2,()=>{
    if(f.fine){f.fine=false;bench(f,0,0,0);f.fine=true;}
    bench(f,0,0,0);
    for(let i=0;i<3;i++){
      const x=k*(1.502+.621*i);
      f.slab(x,.488,.05,.582,.911,.565,.055,i===2?d.color:0xb4b8af,paint);
      f.slab(x,.982,.05,.586,.105,.578,.023,[mint,amber,iron][i],paint);
      f.slab(x,1.034,.05,.316,.019,.235,.052,black,rubber);
      f.block(x,.789,.345,.358,.11,.035,iron,steel);
    }
  });
}

export function square(f:Yard,site:Roadside,d:District){
  const crossing=skyClub(site.link);
  // Narrow strips follow the road camber and grade. The kerb has cut-down
  // crossings marked by a double run of ochre tactile paving.
  for(let i=-13;i<13;i++){
    const x=3*i+1.5;
    f.block(x,.043,-35.47,3,.232,10.04,0xb4a895,stone);
    f.block(x,.073,a.kerb-.091,3,.182,.214,0xe3dfca,stone);
    f.block(x,.167,-33.97,3,.014,.318,0xc38832,stone);
    f.block(x,.162,-39.97,3,.017,.126,iron,steel);
    if(Math.abs(x)===4.5)f.block(x,.167,-32.273,.776,.014,3.06,amber,stone);
  }
  for(const {x,z,wide,long} of refuges){
    const t=-z;
    f.slab(t,.086,x,2*long,.18,2*wide,.179,concrete,stone);
    f.slab(t,.181,x,2*long-.122,.018,2*wide-.16,.114,0x485653,stone);
    for(const k of sides){
      f.pin(t,x+k*2.056,.18,.669,.084,amber,paint);
      f.pin(t,x+k*2.056,.61,.682,.088,0xffdfa0,lit);
    }
    lamp(f,t,x,Math.abs(z)<10?Math.sign(t)*7.1:t,-12.65,7.26,Math.abs(z)<10?0xc3e6ff:0xffcb73,.11);
  }
  for(const k of sides){
    lamp(f,14.4*k,crossing&&k===-1?-30.86:-31.26,14.4*k,-28.82,6.55,0xffdbab);
    lamp(f,29.7*k,-31.26,29.7*k,-28.82,6.55,0xa0e2ff);
    shelter(f,k,d,site.id>33,crossing);
  }
  if(crossing)stairs(f);
}
