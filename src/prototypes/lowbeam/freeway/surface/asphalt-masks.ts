import { randomStream } from '../../route.ts';
import { plaza, refuges } from '../../parking-area/plan.ts';

// Layers 1 and 2 cover the two banks of stalls. Layers 3 and 4 cover
// the workshop and pump slab. R = rubber, G = oil, B = grit, A = shade.
// Only the broad footprints are fixed. Fine wear is evaluated against
// the actual exposed stone, paint and wetness at the receiving pixel.
const tyre=0,oil=1,grit=2,shade=3;

function bed(data:Uint8Array,n:number,slice:number,x0:number,z0:number,width:number,length:number){
  const sx=width/n,sz=length/n,base=slice*n*n;
  function stamp(channel:number,x:number,z:number,rx:number,rz:number,fall:number,weight:number,round=0){
    const a=Math.max(0,Math.floor((x-x0-rx-fall)/sx)),b=Math.min(n,Math.ceil((x-x0+rx+fall)/sx));
    const c=Math.max(0,Math.floor((z-z0-rz-fall)/sz)),d=Math.min(n,Math.ceil((z-z0+rz+fall)/sz));
    for(let j=c;j<d;j++){
      const dy=Math.abs(z0+(j+.5)*sz-z)-rz;
      for(let i=a;i<b;i++){
        const dx=Math.abs(x0+(i+.5)*sx-x)-rx;
        const distance=Math.max(dx,dy,.7071*(dx+dy+round));
        const v=Math.min(1,Math.max(0,1-distance/fall));
        const p=(base+j*n+i)*4+channel;
        data[p]=Math.max(data[p],255*weight*v*v*(3-2*v));
      }
    }
  }
  function footing(x:number,z:number,rx:number,rz:number,corner=.055){
    stamp(shade,x,z,rx,rz,.53,.34,corner);
    stamp(shade,x,z,rx,rz,.17,.81,corner);
    stamp(grit,x,z,rx,rz,.64,.93,corner);
  }
  return {stamp,footing};
}

export function siteMasks(data:Uint8Array,n:number){
  const rand=randomStream(1989);
  for(const side of [-1,1]){
    const {stamp,footing}=bed(data,n,side<0?1:2,-32,-1,20,42);
    // Dust washes into the kerb channel. Allow the zebra to pass between
    // the chamfered islands. The lamps stand on top of those islands.
    stamp(shade,plaza.kerb,19.5,.024,19.44,.231,.86);
    stamp(grit,plaza.kerb,19.5,.17,19.32,.53,.87);
    for(const island of refuges)if(island.z>0)footing(island.x,island.z,island.wide,island.long,.179);
    for(const lane of [-1,1])for(const wheel of [-1,1]){
      const x=plaza.aisle+lane*2.04+wheel*.767;
      stamp(tyre,x,19.2,.086,18.88,.297,.63);
      stamp(tyre,x+.072*lane,8.91,.061,7.19,.13,.86);
      stamp(tyre,x-.22*lane,29.3,.058,4.38,.27,.41);
    }
    for(let i=0;i<plaza.count;i++){
      const z=plaza.first+i*plaza.step+.176*(rand()-.5);
      const nose=rand()<.42?-1:1;
      const used=.4+.5*rand();
      for(const wheel of [-1,1]){
        const t=z+.774*wheel;
        stamp(tyre,plaza.row,t,1.58,.081,.253,used);
        // A wheel describing a short arc as the driver unwinds the lock.
        const bend=(rand()-.5)*.73;
        for(let j=0;j<21;j++){
          const v=j/20;
          stamp(tyre,plaza.row+nose*(1.41+3.23*v),t+bend*v*v,.093,.07,.23,used*(1-v*v));
        }
      }
      for(let j=0;j<7;j++){
        const dx=nose*(1.22+.75*(rand()-.5)),dz=.43*(rand()-.5);
        stamp(oil,plaza.row+dx,z+dz,.057,.044,.113+.31*rand(),used*(.36+.61*rand()),.055);
      }
    }
  }

  for(const garage of [true,false]){
    const {stamp,footing}=bed(data,n,garage?3:4,-16,-28,11,56);
    const x=garage?-10.55:-9.2;
    for(const side of [-1,1]){
      const path=x+.776*side;
      stamp(tyre,path,0,.109,21,.196,.58);
      stamp(tyre,path-.057,0,.036,17.2,.064,.81);
      stamp(tyre,path+.119,-6.19,.03,10,.103,.71);
      stamp(grit,x+side*(garage?4.23:2.38),0,.167,20,.42,.73);
    }
    for(const z of (garage?[-12.1,-6.27,1.19,8.51,15.43]:[1.3,-1.78])){
      for(let i=0;i<11;i++)stamp(oil,x+rand()-.5,z+.61*(rand()-.5),.046,.064,.11+.24*rand(),.27+.61*rand());
    }
    if(garage){
      // Keep the open spaces under the tyre rack, shelves and bench.
      // The locker's five plinths and the parts drawers are opposite.
      for(let i=-2;i<=2;i++)footing(-6.62,-2.53+i*.709,.159,.306);
      for(const side of [-1,1]){
        const wall=-10.675+side*4.355;
        stamp(shade,wall,0,.078,20.19,.29,.66);
        for(let i=-3;i<=3;i++)footing(wall-.159*side,i*5,.155,.146);
        for(const end of [-1,1])footing(-10.675+side*4.293,19.984*end,.205,.327);
        footing(-6.62,2.52+side*.762,.157,.696);
        footing(-14.73,7.49+side*1.394,.166,.394);
        footing(-14.73,-12.52+side*1.646,.166,.1);
        footing(-14.73,12.49+side*1.71,.137,.05);
        footing(-14.73,side*15.88,.146,.424);
      }
      for(const z of [-12.52,7.49,12.49])stamp(shade,-14.76,z,.174,1.68,.44,.35);
      for(const side of [-1,1])stamp(grit,x,20.48*side,4.42,.057,.42,.77);
    }
  }
}

// The flush fittings need millimetre detail. Give each its own close
// tile, with mipmaps through the lifting sockets and the grating slots.
// GBA encode sealed joint, iron, recess. The remaining red channel
// holds fine fractures next to a cover and beside the corner of a cut.
export function fittingMasks(data:Uint8Array,n:number){
  const lid=5*n*n*4,grate=6*n*n*4,joint=7*n*n*4;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=(j*n+i)*4;
    const x=Math.abs((i+.5)/n-.5),z=Math.abs((j+.5)/n-.5);
    const r=Math.sqrt(x*x+z*z);
    if(r<.366){
      const socket=Math.max(Math.abs(x-.209)-.008,0)**2+z*z;
      const rib=Math.min(Math.abs((x+z)%.064-.032),Math.abs((x-z+.512)%.064-.032));
      // Cast checker, two recessed lifting eyes and a raised boss. The
      // sloping shoulder also supplies the reflected edge on the rim.
      const hollow=Math.max(0,Math.min(1,(rib-.004)*150));
      const inside=r<.063?(Math.abs(r-.054)<.006||Math.abs(z-.019)<.005?163:39):129*hollow;
      data[lid+k+1]=r>.321?217:0;
      data[lid+k+2]=r<.328?255:0;
      data[lid+k+3]=Math.abs(r-.29)<.008||socket<.016**2?248:socket<.026**2?76:
        Math.abs(r-.252)<.004?109:r<.243?inside:r<.281?33:6;
    }
    if(x<.156&&z<.38){
      const frame=x<.143&&z<.364;
      const hole=x<.118&&z<.336&&Math.abs(z%.042-.021)<.013&&Math.abs(x-.057)>.008;
      data[grate+k+1]=frame?0:255;
      data[grate+k+2]=frame?255:0;
      data[grate+k+3]=hole?255:0;
    }
    // Longitudinal section across a bridge joint. Alternate fingers
    // around the rubber throat. Countersinks sit behind both steel lips.
    const u=x*.162,v=((j+.5)/n-.5)*.42;
    const cut=Math.abs(v+(u<.041?.046:-.046))<.015||(Math.abs(u-.041)<.009&&Math.abs(v)<.049);
    const screw=(u-.042)**2+(Math.abs(v)-.086)**2;
    data[joint+k+1]=Math.abs(v)<.167&&Math.abs(v)>.116?223:0;
    data[joint+k+2]=Math.abs(v)<=.116?255:0;
    data[joint+k+3]=cut?248:screw<.009**2?68:screw<.014**2?193:screw<.018**2?37:0;
  }
  const rand=randomStream(718);
  function fissure(base:number,x:number,y:number,angle:number,length:number,r:number){
    let dir=angle;
    for(let i=0;i<length;i++){
      if(i%5===0)dir=angle+1.37*(rand()-.5);
      x+=Math.cos(dir);y+=Math.sin(dir);
      if(x<3||x>n-4||y<3||y>n-4)return;
      const width=r*(1-.82*i/length);
      for(let j=(y|0)-2;j<=(y|0)+2;j++)for(let k=(x|0)-2;k<=(x|0)+2;k++){
        const dist=Math.sqrt((x-k)**2+(y-j)**2);
        const p=base+4*(j*n+k);
        data[p]=Math.max(data[p],238*Math.min(1,width+.61-dist));
      }
      if(r>.82&&i===Math.floor(length*.43)){
        fissure(base,x,y,dir-1.03,length*.37,r*.54);
      }
    }
  }
  for(const angle of [.42,2.24,2.59,4.66]){
    fissure(lid,n*(.5+.35*Math.cos(angle)),n*(.5+.35*Math.sin(angle)),angle,24,1.24);
  }
  fissure(joint,n*.5,n*.5,.48,102,1.21);
  fissure(joint,n*.51,n*.48,-1.34,51,.79);
}
