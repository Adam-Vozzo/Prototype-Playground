import {clamp,randomStream,smooth} from '../../route.ts';
import {apron,ridge,summit} from '../route.ts';
import {ground} from '../land/index.ts';
import {survey} from './prepare.ts';

export type Tree={
  x:number;y:number;z:number;h:number;r:number;skirt:number;
  dx:number;dz:number;seed:number;leaf:number;light:number;foot:number;distance:number;
};
export type Shadow=[x:number,y:number,z:number,radius:number,height:number];

// Project onto every nearby run of road in plan. On the folded sections the
// row of trees above one bend can also be the row below the next one.
const clear=[[-apron,165],[575,1200],[2840,3230],[4900,5120],[5730,summit+apron]];
const ends=clear.flat().map(s=>ridge.frame(s).p);
export function buffer(s:number){
  let gap=Infinity;
  for(const [lo,hi] of clear)gap=Math.min(gap,Math.max(lo-s,s-hi));
  return gap;
}
const band=(s:number,lo:number,hi:number,width:number)=>smooth(1+Math.min(s-lo,hi-s)/width);
export function opening(s:number,side:number){
  if(side<0)return 0;
  return Math.max(band(s,-200,427,73),band(s,1680,1810,92),band(s,2000,2112,84),
    band(s,2750,3295,87),band(s,3950,4058,79),band(s,5070,5205,72),band(s,5570,6200,110));
}
function colour(s:number,side:number,x:number,z:number){
  // Keep most of the forest evergreen. Warmth follows particular gullies
  // and lights the outer ends of a few turns on the way up to the shrine.
  const group=Math.max(
    band(s,362,456,76)*.36,band(s,1502,1580,104)*.53,band(s,2240,2328,105)*.77,
    band(s,2560,2622,86)*.42,band(s,3490,3558,95)*.59,band(s,3810,3870,65)*.75,
    band(s,4130,4240,63)*(side<0?.51:.91),band(s,4615,4830,106),band(s,5300,5405,95)*.7
  );
  return group*(.85+.2*Math.sin(x*.107+z*.041)+.16*Math.sin(z*.141-x*.062));
}

const cellSize=48,step=8,reach=212;
type Span={s:number;x:number;z:number;dx:number;dz:number;inv:number};
function* grid():Generator<void,Map<number,{x:number;z:number;spans:Span[];near:number}>>{
  const cells=new Map<number,{x:number;z:number;spans:Span[];near:number}>();
  const distance=reach+cellSize*.71+step;
  for(let s=-apron;s<summit+apron;s+=step){
    if(!(s%128))yield;
    const a=ridge.frame(s).p,b=ridge.frame(s+step).p;
    const dx=b.x-a.x,dz=b.z-a.z;
    const span={s,x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz)};
    for(let i=Math.floor((a.x-distance)/cellSize);i<=Math.floor((a.x+distance)/cellSize);i++){
      for(let j=Math.floor((a.z-distance)/cellSize);j<=Math.floor((a.z+distance)/cellSize);j++){
        const x=i*cellSize,z=j*cellSize,px=x+cellSize/2-a.x,pz=z+cellSize/2-a.z;
        const d=px*px+pz*pz;
        if(d>distance*distance)continue;
        const key=i+j*1024;
        let cell=cells.get(key);
        if(!cell)cells.set(key,cell={x,z,spans:[],near:Infinity});
        cell.spans.push(span);
        cell.near=Math.min(cell.near,d);
      }
    }
  }
  return cells;
}

function* plant():Generator<void,Tree[]>{
  const trees:Tree[]=[];
  const cells=yield* grid();
  for(const [key,{x:x0,z:z0,spans,near}] of cells){
    yield;
    const distance=Math.sqrt(near);
    const random=randomStream(Math.imul(key,1700009)^19323);
    // The farthest point in this square is 34 metres from the centre.
    const local=spans.filter(a=>(a.x-x0-24)**2+(a.z-z0-24)**2<(distance+78)**2);
    const pitch=distance<76?4:distance<129?6:8;
    for(let i=0;i<cellSize;i+=pitch)for(let j=0;j<cellSize;j+=pitch){
      const x=x0+i+pitch*(.08+.84*random()),z=z0+j+pitch*(.08+.84*random());
      let d2=Infinity,s=0,side=0;
      for(const a of local){
        const px=x-a.x,pz=z-a.z,t=clamp((px*a.dx+pz*a.dz)*a.inv);
        const dx=px-t*a.dx,dz=pz-t*a.dz,q=dx*dx+dz*dz;
        if(q<d2){d2=q;s=a.s+t*step;side=dz*a.dx>dx*a.dz?1:-1;}
      }
      const d=Math.sqrt(d2);
      if(d<8.58||d>reach)continue;
      if((s<=-apron||s>=summit+apron)&&d>151)continue;
      const gap=buffer(s);
      if(gap<10&&d<48)continue;
      if(gap<72&&d<55&&ends.some(p=>(x-p.x)**2+(z-p.z)**2<51*51))continue;
      const open=opening(s,side);
      const edge=smooth((gap-10)/23);
      const bay=s<512||s>2740&&s<3300;
      if(d<8+open*((bay?72:42)+random()*34)+(1-edge)*34)continue;
      // Open stands on exposed shoulders and thin out in a broken fringe at
      // the extent of the field. The projection never chooses a new LOD.
      const grove=.48+.22*Math.sin(.046*x+.078*z)+.21*Math.sin(.113*x-.036*z)
        +.09*Math.cos(.171*z+.189*x);
      const density=(.52+.63*grove)*(1-.42*smooth((d-24)/72))*smooth((reach-d)/60);
      if(random()>density*(1-open*.49))continue;
      const y=ground(x,z);
      if(y<2.6)continue;
      if(s>2690&&s<3440&&d>30){
        const gx=ground(x+2,z)-y,gz=ground(x,z+2)-y;
        if(gx*gx+gz*gz>5.8)continue;
      }
      const road=ridge.frame(s);
      const warm=colour(s,side,x,z);
      const tunnel=Math.max(band(s,267,466,57),band(s,1248,1462,69),band(s,2240,2512,88),
        band(s,3305,3650,100),band(s,4245,4420,64),band(s,4690,4800,45),band(s,5320,5450,54));
      // The old timber cuts read as broad, clean shafts. Keep pockets of
      // deciduous growth at the ends, where the road is about to open out.
      const old=Math.max(band(s,1280,1454,63),band(s,2380,2490,87),band(s,3340,3420,62),
        band(s,3550,3695,74),band(s,4310,4460,88),band(s,5415,5510,54));
      const arch=d<12.5&&tunnel>.15&&random()<(.48-.25*old)*tunnel;
      const broad=arch||random()<.08+.16*grove+.36*warm-.16*old+.12*Math.sin(z*.095+x*.021);
      const seed=random();
      const age=broad?0:old*(.64+.36*seed);
      const leaf=broad?1+clamp(warm*1.1+random()*.27-.12):-age;
      let h=(broad?11.8+8*random():15.8+11.7*random())*(.79+.29*grove+.13*random());
      if(arch)h=Math.max(h,17.5+random()*3);
      h*=1+.24*age;
      let r=(broad?.24+.128*random():.105+.062*random()+age*.019)*h;
      if(arch)r=6.3+random()*2.3;
      let dx=(seed-.5)*r*.44,dz=(random()-.5)*r*.44;
      if(arch){
        const lean=side*(2.15+random()*1.8);
        dx-=road.r.x*lean;dz-=road.r.z*lean;
      }
      // Leave a little room for curved boughs, gusts and the rise in the
      // carriageway between the tree's foot and the tip of the branch.
      let skirt=h*(broad?.23+.145*random():.24+.29*random()-.07*age);
      if(d<7+r*1.53+Math.hypot(dx,dz)){
        skirt=Math.max(skirt,road.p.y+8.82+seed*1.06-y);
        if(skirt>h*.65)continue;
      }
      trees.push({x,y,z,h,r,skirt,dx,dz,seed,leaf,light:1,foot:1,distance:d});
    }
  }
  return trees;
}

export const inventory=survey(plant);
export const stands=inventory.get;
export function forestShadows():readonly Shadow[]{
  return stands().map(({x,y,z,r,h})=>[x,y,z,r,h]);
}
