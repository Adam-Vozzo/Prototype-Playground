import * as T from 'three';
import {clamp,smooth} from '../route.ts';
import {ridge,apron,summit} from './route.ts';
import {ground} from './land/index.ts';
import {forestShadows} from './forest/index.ts';

// Bake the local east skyline into the road ribbon once. Express the
// height as a slope so the penumbra can move through the daybreak.
// Coarse buckets prevent the cost from scaling as trees × samples.
export function survey(){
 const trees=forestShadows();
 const grid=new Map<number,number[]>();
 const cell=(x:number,z:number)=>Math.floor(x/32)+Math.floor(z/32)*2048;
 for(let i=0;i<trees.length;i++){
   const [x,,z]=trees[i],key=cell(x,z);
   const bucket=grid.get(key);
   if(bucket)bucket.push(i);else grid.set(key,[i]);
 }
 const len=summit+2*apron,stride=4;
 const field=new Float32Array((len/stride+1)*6);
 for(let s=-apron;s<=summit+apron;s+=stride){
   const f=ridge.frame(s);
   const beams:number[]=[];
   for(let u=-32;u<=32;u+=32)for(let j=-32;j<=160;j+=32){
     const group=grid.get(cell(f.p.x+j,f.p.z+u));
     if(group)beams.push(...group);
   }
   for(let k=0;k<3;k++){
     const a=(k-1)*5;
     const x=f.p.x+a*f.r.x,y=f.p.y,z=f.p.z+a*f.r.z;
     let horizon=-.14,ambient=1;
     for(const q of [6,11,18,32,50,84,132,230,360]){
       const h=(ground(x+q,z-.14*q)-y)/q;
       horizon=Math.max(horizon,h);
       if(horizon>.19)break;
     }
     let crown=-.2;
     for(const i of beams){
       const [u,h,w,r,height]=trees[i];
       const dx=u-x,dz=w-z;
       const side=Math.abs(dz+dx*.14);
       if(Math.abs(dx)<12&&Math.abs(dz)<12){
         const t=(dx*dx+dz*dz)/(r*r*3+9);
         ambient=Math.min(ambient,.32+.68*smooth(t*.39));
       }
       if(dx>0&&side<r&&dx<150)crown=Math.max(crown,(h+height*(1-.47*side/r)-y)/dx);
     }
     const i=(s+apron)/stride*6+2*k;
     field[i]=ambient*(.91-.17*smooth((horizon-.08)*5));
     field[i+1]=clamp(Math.max(horizon,crown),-.15,.23);
   }
 }
 function sample(s:number,x:number):[number,number]{
   const a=clamp((s+apron)/stride,0,len/stride);
   const i=Math.min(Math.floor(a),len/stride-1),u=a-i;
   const side=x<0?-2:2,v=clamp(Math.abs(x)*.2);
   const f=6*i+2;
   const A=(1-v)*(1-u),B=v*(1-u),C=(1-v)*u,D=v*u;
   return [
     field[f]*A+field[f+side]*B+field[f+6]*C+field[f+side+6]*D,
     field[f+1]*A+field[f+side+1]*B+field[f+7]*C+field[f+side+7]*D,
   ];
 }
 return sample;
}

// Shallow depth, never pitch a vehicle into the ground to imitate body
// roll. The illumination and the centre beam share a local road frame.
export function makeSun(scene:T.Scene){
 const dome=new T.HemisphereLight(0xbfd5ff,0x54475a,1.04);
 const sun=new T.DirectionalLight(0xffb678,.6);
 const windows=Array.from({length:4},()=>new T.PointLight(0xffb368,0,16,2));
 scene.add(dome,sun,...windows);
 return {sun,dome,windows};
}
