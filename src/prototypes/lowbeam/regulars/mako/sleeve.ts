import {shoulderY,upper} from '../cut.ts';
import {alloy,cos,ease,knit,lerp,min,mix,nylon,PI,sin,skin,v,
 type Bind,type Pattern,type Side} from '../pattern.ts';
import {print} from '../dye.ts';
import type {Rig,Arm} from '../rig.ts';
import {transfer,trim} from './ink.ts';

// Stations along the arm. Only the upper five are taut. Below the elbow
// three reverse folds stack up against a pushed-up ribbed cuff.
const rows=[
 [0,68.5,85,-27.5,0,.88],[16,66,84,-24,3,.95],[41,69,81,-20,3,1],
 [75,71,81,-11,3,.99],[113,75,81,-2,2,.98],[150,72,78,0,3,.97],
 [172,73,78,1,4,.93],[191,77,80,1,6,1],[209,79,80,2,8,1],
 [222,71,76,2,11,.85],[232,64,65,2,16,.50],[241,62,63,1,16,.55],
 [254,71,73,0,10,.86],[267,76,76,1,8,1],[277,73,76,4,5,.92],
 [287,66,72,2,3,.68],[296,62,66,1,7,.59],[307,69,70,3,12,.78],
 [316,72,71,7,12,.96],[329,65,69,5,11,.94],[342,55,61,0,9,.87],
 [348,52,55,-2,6,.65],[349,47,48,-1,4,.71],[355,46,47,0,3,.94],
 [367,45,44,0,3,.88],[372,42,43,0,3,.79],[371,31,33,0,2,.42],
 [365,25,29,0,1,.34]
];

function panel(s:Side,x:number,ry:number,rz:number,offset:number,wrinkle:number,a:number){
 const wrinkleZone=ease(66,181,x)*ease(349,324,x);
 const seam=sin(a*3+s+.011*x)*cos(4*a-.009*x);
 const turn=wrinkle*(1.12*sin(2*a+s+.027*x)+.81*cos(a-.019*x));
 const dart=sin(a*3+.041*x+s)*sin(.061*x+.8*sin(a)+.38*cos(a));
 const d=(5*seam+12*dart)*wrinkleZone;
 return v(s*(x-20*ease(160,368,x)+turn+143),shoulderY+offset-(ry+d)*cos(a),(rz+d)*sin(a));
}
export function sleeve(m:Pattern,r:Rig,a:Arm,ends:number[][]){
 const {s}=a;
 const weight=(x:number,q:number):Bind=>{
  if(x<100)return mix(a.shoulder,a.arm,lerp(.22*ease(.42,1,q),1,ease(1,93-8*q,x)));
  if(x<upper)return mix(a.arm,a.bend,ease(upper-57,upper,x));
  return mix(a.bend,a.elbow,ease(upper,upper+67,x));
 };
 const grid=m.grid(24,rows.length-1,(i,j)=>{
  const [x,ry,rz,h,d,k]=rows[j],q=min(i,24-i)/12;
  const p=panel(s,x,ry,rz,h,d,i*PI/12);
  return m.put(p,j>=22?0xa5351e:r.cut.shell,weight(x,q),j>=22?knit:13,k*(.84+.16*q),[i*PI/12,x]);
 },s>0,true,'both');
 for(let i=0;i<=12;i++){
  m.join(ends[0][i],grid[0][24-i]);
  m.join(ends[1][i],grid[0][i]);
 }
 const radius=[[314,36,40,.58],[334,33,36,.7],[348,32,35,.78],[358,32,34,1],
  [398,31,33,1],[430,27,29,1],[464,22,26,.96],[491,20,25,1],[514,18,25,.98],[538,13,21,.97]];
 m.grid(16,radius.length-1,(i,j)=>{
  const [x,d,b,k]=radius[j],theta=i*PI/8;
  const p=v(s*(x+143),shoulderY-d*cos(theta),b*sin(theta));
  const bind=mix(a.elbow,a.wrist,ease(502,546,x));
  return m.put(p,r.cut.skin,bind,skin,k*(.93-.07*cos(theta)));
 },s>0,true,'both');
 if(s===1)watch(m,a);
}

function watch(m:Pattern,a:Arm){
 const pivot=637;
 const band=[[-10,-2],[-11,3],[-9,4],[9,4],[11,3],[10,-2]];
 m.grid(24,band.length-1,(i,j)=>{
  const [x,z]=band[j],t=i*PI/12;
  return m.put(v(pivot+x,shoulderY-(19+z)*cos(t),(25+z)*sin(t)),0x221e27,a.elbow,nylon);
 },true,true,'omit');
 const mount=(u:number,w:number,h:number)=>v(pivot-w,shoulderY+h*.77-u*.64,h*.64+u*.77);
 const rim=[[21,18],[27,21],[29,21],[30,19],[30,16],[30.1,.5]];
 m.grid(28,rim.length-1,(i,j)=>{
  const [z,rad]=rim[j],u=cos(i*PI/14),w=sin(i*PI/14);
  return m.put(mount(u*rad,w*rad,z),j===4?0xcab093:j===5?0x39303b:0x4b4141,a.elbow,j>3?trim:alloy);
 },false,true,'omit');
 const dial=(x:number,y:number)=>m.put(mount(x*17.7,y*17.7,30.36),0xffffff,a.elbow,
  transfer,1,print(876+x*123,413-y*123));
 const centre=dial(0,0);
 const edge=Array.from({length:24},(_,i)=>dial(cos(i*PI/12),sin(i*PI/12)));
 for(let i=0;i<edge.length;i++)m.tri(centre,edge[(i+1)%24],edge[i]);
}
