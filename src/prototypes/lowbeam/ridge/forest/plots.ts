import * as T from 'three';
import {clamp,randomStream,smooth} from '../../route.ts';
import {ridge,summit} from '../route.ts';
import {ground} from '../land/index.ts';
import {buffer,opening,stands} from './stands.ts';
import {shadeSampler} from './shade.ts';
import {survey} from './prepare.ts';

export const stride=12;
export type Batch={x:number;z:number;rows:number[]};
type Plot={x:number;z:number;rows:Float32Array;box:T.Box3};
export type Plots={trees:Plot[];grass:Plot[]};
export function append(cells:Map<number,Batch>,x:number,z:number){
  const i=Math.floor(x/32),j=Math.floor(z/32),key=i+1024*j;
  let cell=cells.get(key);
  if(!cell)cells.set(key,cell={x:32*i+16,z:32*j+16,rows:[]});
  return cell.rows;
}
export function pack(cells:Map<number,Batch>){
  const plots:Plot[]=[];
  const point=new T.Vector3();
  for(const {x,z,rows} of cells.values()){
    const box=new T.Box3();
    for(let j=0;j<rows.length;j+=stride){
      box.expandByPoint(point.set(rows[j],rows[j+1],rows[j+2]));
      box.expandByPoint(point.set(rows[j],rows[j+1]+rows[j+3],rows[j+2]));
    }
    plots.push({x,z,rows:new Float32Array(rows),box:box.expandByScalar(14)});
  }
  return plots;
}

// All offsets are from the centreline in the uphill frame.
// Short grasses knit the gravel to the first silver plumes. Fern and sasa
// colonies thicken on the bank, with a second age of trees beyond them.
const rows=[
  [6.16,.45,.39],[6.65,.81,.43],[7.3,1.03,.56],
  [8.1,1.44,.64],[9.4,1.97,.85],[11.5,3.62,1.38],
  [10.3,4.28,2.3],[14.6,6.81,2.86],[21,12,3.97]
];
function* populate():Generator<void,Plots>{
  const trees=new Map<number,Batch>(),grass=new Map<number,Batch>();
  const series=stands();
  const twig=randomStream(83597);
  const shadow=shadeSampler();
  for(let i=0;i<series.length;i++){
    if(!(i%2048))yield;
    const {x,y,z,h,r,skirt,dx,dz,seed,leaf,light,foot,distance}=series[i];
    append(trees,x,z).push(x,y,z,h,r,skirt,dx,dz,seed,leaf,light,foot);
    // A few wiry, half-bare branches stay visible below the living
    // crown after the fine geometry has faded. They share the two
    // folded fans and the distance selection of the ground plants.
    if(leaf<=0&&distance<48&&skirt>4.6&&twig()<.39-.43*leaf){
      const n=1+Math.floor(twig()*(1.67-leaf));
      for(let j=0;j<n;j++){
        const level=.29+.63*(j+twig())/n;
        const span=.81+.89*twig();
        append(grass,x,z).push(x,y+level*skirt,z,span*.76,span,9,
          .64*foot+.36*light,-leaf,twig(),twig(),level*skirt,0);
      }
    }
  }
  const random=randomStream(370721),point=new T.Vector3();
  let k=0;
  for(const side of [-1,1]){
    for(let row=0;row<rows.length;row++){
      const [start,depth,spacing]=rows[row];
      for(let s=random();s<summit;s+=spacing*(.57+.86*random())){
        if(!(k++%384))yield;
        const gap=buffer(s);
        if(gap<43)continue;
        const open=opening(s,side);
        const wave=Math.sin(.071*s+side*3.2)+.56*Math.sin(.197*s+.91*side)+.33*Math.cos(s*.51);
        const crop=.64+.18*wave+.19*Math.cos(.62*s+side*row);
        const sapling=row>=6;
        if(random()>(sapling?crop*(1-open):.41+crop*.85)*smooth((gap-43)/11))continue;
        const d=start+random()*depth;
        ridge.at(s,d*side,0,point);
        const {x,z}=point,y=ground(x,z);
        if(y<2.6)continue;
        const shade=shadow(x,z);
        const silk=wave+open+.52*Math.sin(s*.031+side*5.1)-.66*shade;
        const tile=sapling?Math.floor(random()*6+2)
          :row>1&&random()<.65+shade*.32?(random()<.58?12:13)
          :row>0&&silk>.26+random()*.74?15:14;
        const size=sapling?(tile<4?5.8:2.8):tile===15?1.76:tile===14?.88:tile===12?.81:1.39;
        const h=size*(.66+.66*random())*(row===0?.52:row===1?.84:1);
        const r=sapling?Math.min(d-7.68,h*(tile<4?.27:.79))
          :Math.min(d-5.68-h*.174,h*(tile<14?1.18:.68)*(.81+.4*random()));
        const direct=(1-.69*shade)*(1-.75*shadow(x+8.1,z-.91));
        const light=(.1+.9*direct)*(.55+.49*random());
        const frame=ridge.frame(s);
        const slope=clamp((y-frame.p.y+.14)/Math.max(d-6,.37),-.86,1.18)*side;
        append(grass,x,z).push(x,y,z,h,r,tile,light,shade,random(),random(),frame.r.x*slope,frame.r.z*slope);
      }
    }
  }
  yield;
  const canopy=pack(trees);
  yield;
  return {trees:canopy,grass:pack(grass)};
}
export const plots=survey(populate);

