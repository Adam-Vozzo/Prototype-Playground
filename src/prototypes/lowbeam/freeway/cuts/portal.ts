import {industrial} from '../surface/plan.ts';
import {Yard,steel,paint,stone,nickel,tar,iron,lit,milk,sides} from '../waysides/joinery.ts';
import {grade,rim,centre,position,type Cut} from './survey.ts';
import {serial,title,vent} from './plates.ts';
import {sideFront} from './earth.ts';
import {buildIsland} from './sea-wall.ts';
import {pumpHouse} from './revetment.ts';

// +x right on the approach, +z out of the hill. Both collars remain visible
// in front of the cast wall. The two approach grades can differ by a metre.
const grey=0x838584,pale=0xa3a49d,blue=0x3d625e,seal=0x353832;
const basalt=14,tiles=15,flood=16,signal=17,brick=18;
const orange=0xe89948;
type Point=[number,number,number];

function soffit(f:Yard,c:Cut,side:number,lift:number,cap:number){
  const arch=industrial(c.link)||c.kind==='forest';
  const shape=arch?[[5.297,-2.1],[5.297,4.093],[5.086,4.93],[4.51,5.72],
    [3.414,6.32],[1.74,6.728],[0,6.884]]:
    [[5.326,-2.1],[5.326,4.48],[3.51,6.475],[0,6.475]];
  const rock=c.kind==='forest'||c.kind==='marsh';
  const shade=rock?0x777b73:c.kind==='kiln'?0x8d7c67:grey;
  const mid=side*centre;
  for(const sign of sides){
    const to=(i:number):Point=>[mid+sign*shape[i][0],lift+shape[i][1],.21];
    for(let i=1;i<shape.length;i++){
      const a=to(i-1),b=to(i);
      if(i===1)continue;
      f.quad(a,b,[b[0],cap,.21],[a[0],cap,.21],shade,rock?basalt:stone);
    }
    const edge=mid+sign*shape[0][0];
    const bound=side===sign?side*12.53:0;
    f.block((bound+edge)/2,cap*.5-1,0,Math.abs(bound-edge),cap+2,.42,shade,rock?basalt:stone);
  }
  // Ribbed eyebrow and the service cable chase sit behind the sign frame.
  const y=lift+8.865;
  const span=7.88,skin=c.kind==='forest'?0x455048:0x343f47;
  f.block(mid,y,.283,span+.166,1.295,.164,iron,steel);
  f.block(mid,y,.404,span+.061,1.188,.154,skin,steel);
  f.panel(mid,y,.559,span,.998,.094,title(c),.543,iron);
  f.block(mid,y+.641,.54,span+.375,.096,.819,0x47535a,steel);
  for(const k of sides){
    const d=mid+k*4.618;
    // Vented exhaust cabinets outside the swept profile of the portal.
    f.slab(d,y,.379,.976,1.468,.336,.067,0x434743,steel);
    f.block(d,y,.574,.826,1.276,.068,tar,steel);
    for(let j=-4;j<=4;j++)f.block(d,y+.131*j,.618,.804,.045,.17,0x687471,steel);
    if(f.fine){
      f.block(d-.308,y,.687,.032,1.278,.026,nickel);
      for(const h of [-.492,.492])f.disc(mid+3.916*k,y+h,.58,.027,.041,nickel,steel,6);
    }
  }
  for(const k of sides){
    const x=mid+k*2.38;
    f.block(x,y+.593,.683,2.59,.097,.293,blue,steel);
    f.block(x,y+.548,.691,2.351,.036,.156,0xf1d4a8,lit);
  }
  // A short array of green jewels gives the approach lane its clearance.
  f.block(mid,lift+7.79,.548,1.38,.488,.312,0x222a29,steel);
  for(let j=-5;j<=5;j++){
    const y=lift+7.723+.043*Math.abs(j);
    f.block(mid+.073*j,y,.718,.071,.064,.03,0x40fa9c,signal);
  }
}

function buttress(f:Yard,c:Cut,sign:number,cap:number){
  const marine=c.kind==='bay';
  const stonework=c.kind==='kiln'||c.kind==='freight';
  const x=sign*11.874;
  const base=c.kind==='forest'?0x625f52:stonework?0x807066:0x989d94;
  f.block(x,cap*.5-.66,.53,1.47,cap+1.32,1.12,base,stone);
  f.block(x,cap-.078,.547,1.64,.313,1.411,pale,stone);
  for(const side of sides){
    f.block(x+side*.561,cap*.5+.1,1.13,.067,cap-.604,.132,iron,steel);
  }
  f.block(x,cap*.47,.986,.986,cap*.88,.28,0x433d38,steel);
  f.block(x,cap*.47,1.155,.751,cap*.85,.118,marine?0x38564e:0x62675c,tiles);
  f.panel(x,5.552,1.27,1.021,.397,.068,serial(c),.32,iron);
  f.pin(x+.467*sign,1.328,-.6,cap-.614,.07,0x92a19c,steel,8);
  if(f.fine||c.kind!=='bay')for(let j=1;j<=6;j++)f.pin(x+.467*sign,1.328,1.435*j,1.435*j+.064,.091,iron);
  const tint=stonework?0xffae58:marine?0x5ce8ea:0xf7e1a2;
  for(const h of [1.924,4.268]){
    f.slab(x,h,1.282,.396,1.08,.136,.068,iron,steel);
    f.block(x,h,1.367,.189,.913,.056,tint,lit);
    if(f.fine)for(let j=-2;j<=2;j++)f.block(x,h+.175*j,1.401,.27,.024,.021,tar);
  }
  if(!f.fine)return;
  for(const j of [2.72,3.01,3.3,3.59]){
    f.block(x,j,1.291,.912,.141,.065,orange,paint);
    for(let k=-1;k<=1;k++)f.block(x+.313*k,j,1.333,.115,.142,.023,0x343633,paint);
  }
  f.pipe([[x+.46*sign,cap-.673,1.326],[x+.46*sign,cap-.504,1.23],
    [x+.46*sign,cap-.48,.391]],.069,nickel,steel,5,8);
}

function head(f:Yard,c:Cut,dir:number,at:number,cap:number){
  const lift=c.lift(at);
  for(const side of sides){
    soffit(f,c,side,side===dir?lift:0,cap);
    buttress(f,c,side,cap);
  }
  f.block(0,(cap-1)*.5,.292,.662,cap+1,.3,grey,stone);
  f.block(0,cap,.161,25.32,.37,1.18,pale,stone);
  f.block(0,cap-.226,.474,25.172,.081,.315,iron,steel);
  f.block(0,cap+.206,.091,25.6,.072,1.244,0x5f7168,steel);
  f.block(0,cap+.095,.786,25.6,.236,.147,0x727d72,steel);
  // Cable balustrade and toe board above the headwall.
  for(const y of [.399,.765,1.239])f.block(0,cap+y,0,24.902,.051,.061,nickel,steel);
  for(let i=-9;i<=9;i++)f.pin(i*1.38,0,cap+.196,cap+1.284,.039,iron,steel,f.fine?8:4);
  if(f.fine){
    for(let j=-8;j<=8;j++){
      f.block(1.446*j,cap+.098,.868,.03,.197,.03,seal,paint);
      for(const x of [-.062,.062])f.disc(1.446*j+x,cap+.098,.882,.014,.019,nickel,steel,6);
    }
  }
}

// Bank revetments are a continuation of the casting, flaring away from
// the deck. Every seam and coping follows the same grade as the ground.
function cheek(f:Yard,c:Cut,dir:number,at:number,side:number){
  const steps=c.kind==='forest'?30:c.kind==='marsh'?20:10;
  const section=(i:number,offset:number,cap:number):Point=>{
    const z=i*1.5,s=at-dir*z,x=sideFront(c,s);
    const y=grade(c,s,x,rim(c,s)).height;
    return [side*(x+offset),Math.max(-1.1,y)+cap,z];
  };
  for(let i=0;i<steps;i++){
    const a=section(i,-.05,.06),b=section(i+1,-.05,.06);
    if(a[1]+b[1]<-2)break;
    f.quad(a,b,[b[0],-2,b[2]],[a[0],-2,a[2]],0x7b7a70,c.kind==='kiln'?brick:stone);
    const start=section(i,-.19,.32),end=section(i+1,-.19,.32);
    f.quad(start,end,section(i+1,.34,.32),section(i,.34,.32),pale,stone);
    f.quad(start,end,section(i+1,-.19,.013),section(i,-.19,.013),0x53595b,steel);
    if(i%2===0){
      f.block(a[0]-.084*side,a[1]*.5-1,a[2],.183,a[1]+2,.24,0x595b57,stone);
      if(a[1]>1.37)f.block(a[0]-.208*side,1.191,a[2],.112,.236,.122,orange,flood);
    }
  }
}

function tower(f:Yard,side:number,cap:number){
  const width=4.06,dist=side*8.98;
  // Twin exhaust shafts at the offshore portals. Keep the buildings on
  // the flat concrete plinth, with a gap for the roof maintenance walk.
  f.set(dist,cap,-10.9,0,()=>{
    f.block(0,.51,0,5.58,4.19,7.68,0x979287,stone);
    f.block(0,6.628,0,width,10.5,5.88,0x717a7e,stone);
    for(const k of sides){
      f.block(k*2.086,6.977,0,.194,10.031,6.156,pale,stone);
      f.block(0,9.793,k*2.981,3.89,2.976,.139,tar,steel);
      for(let j=-7;j<8;j+=f.fine?1:3)f.block(0,9.795+.187*j,k*3.108,3.82,f.fine?.072:.214,.216,0x626963,steel);
      f.block(k*1.662,6.426,3.014,.241,10.138,.223,0x8b9d9b,steel);
    }
    f.panel(0,5.337,3.037,2.456,1.47,.053,vent,.352,iron);
    f.block(0,6.49,3.254,2.72,.135,.927,iron,steel);
    f.block(0,6.389,3.38,2.381,.063,.337,milk,lit);
    for(const y of [2.207,7.734,11.626]){
      f.block(0,y,0,4.535,.44,6.52,blue,steel);
      f.block(0,y+.19,0,4.61,.076,6.61,nickel,steel);
    }
    f.pin(0,-1,11.774,13.676,.081,iron,steel,f.fine?8:4);
    f.pin(0,-1,13.61,13.93,.172,0xff311a,lit,f.fine?8:4);
    if(f.fine){
      for(const k of [-1,1])f.pin(1.601*k,3.256,2.762,7.87,.041,nickel);
      f.block(0,7.687,3.292,3.735,.113,.818,iron,steel);
    }
  });
}

export function portal(f:Yard,c:Cut,dir:number){
  const at=dir>0?c.start:c.end;
  const cap=rim(c,at);
  head(f,c,dir,at,cap);
  if(c.kind==='bay'){
    pumpHouse(f,cap,dir<0);
    if(dir<0)for(const k of sides)tower(f,k,cap);
    buildIsland(f,c,dir);
  }else for(const k of sides)cheek(f,c,dir,at,k);
}

// Each bank uses its own stationing, so the far door reads correctly
// approaching along the return carriageway as well as in mirrors.
export function surveyPoint(c:Cut,dir:number,x:number,y:number,z:number){
  return position(c,(dir>0?c.start:c.end)-z*dir,x*dir,y);
}
