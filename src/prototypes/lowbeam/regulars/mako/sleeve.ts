import {makoBlock} from '../cut.ts';
import {alloy,cos,ease,knit,lerp,min,mix,nylon,PI,sin,skin,v,
 type Bind,type Pattern,type Side} from '../pattern.ts';
import {print} from '../dye.ts';
import type {Rig,Arm} from '../rig.ts';
import {transfer,trim} from './ink.ts';

const {shoulder,shoulderY,upper,lower}=makoBlock;

// Stations along the arm. Only the upper five are taut. Below the elbow
// three reverse folds stack up against a pushed-up ribbed cuff.
const rows=[
 [0,68,78,-22,0,.88],[14,64,77,-22,2,.95],[34,60,75,-18,2,1],
 [60,58,73,-7,2,.99],[88,60,72,-1,2,.98],[111,62,71,2,3,.97],
 [137,67,73,2,4,.93],[155,69,80,2,5,1],[168,74,83,3,6,1],
 [183,65,71,2,9,.85],[191,58,64,1,12,.50],[198,56,60,1,12,.55],
 [208,65,72,0,9,.86],[219,71,77,1,7,1],[229,67,73,4,5,.92],
 [238,63,67,2,3,.68],[244,59,62,1,5,.59],[253,61,71,3,9,.78],
 [261,63,72,6,10,.96],[272,59,66,5,9,.94],[279,52,57,0,7,.87],
 [284,49,51,-2,5,.65],[286,44,46,-1,3,.71],[292,43,44,0,2,.94],
 [304,42,41,0,3,.88],[310,39,40,0,3,.79],[309,29,31,0,2,.42],
 [303,24,27,0,1,.34]
];

function panel(s:Side,x:number,ry:number,rz:number,offset:number,wrinkle:number,a:number){
 const wrinkleZone=ease(55,151,x)*ease(285,267,x);
 const seam=sin(a*3+s+.011*x)*cos(4*a-.009*x);
 const turn=wrinkle*(1.12*sin(2*a+s+.027*x)+.81*cos(a-.019*x));
 const dart=sin(a*3+.041*x+s)*sin(.061*x+.8*sin(a)+.38*cos(a));
 const d=(5*seam+12*dart)*wrinkleZone;
 return v(s*(x-17*ease(130,306,x)+turn+shoulder),shoulderY+offset-(ry+d)*cos(a),(rz+d)*sin(a));
}
export function sleeve(m:Pattern,r:Rig,a:Arm,ends:number[][]){
 const {s}=a;
 const weight=(x:number,q:number):Bind=>{
  if(x<100)return mix(a.shoulder,a.arm,lerp(.22*ease(.42,1,q),1,ease(1,82-8*q,x)));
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
 const radius=[[250,34,37,.58],[270,31,34,.7],[287,29,33,.78],[296,29,32,1],
  [335,28,30,1],[370,25,27,1],[401,22,26,.96],[428,20,25,1],[451,18,25,.98],[475,13,21,.97]];
 m.grid(16,radius.length-1,(i,j)=>{
  const [x,d,b,k]=radius[j],theta=i*PI/8;
  const p=v(s*(x+shoulder),shoulderY-d*cos(theta),b*sin(theta));
  const bind=mix(a.elbow,a.wrist,ease(502,546,x));
  return m.put(p,r.cut.skin,bind,skin,k*(.93-.07*cos(theta)));
 },s>0,true,'both');
 if(s===1)watch(m,a);
}

function watch(m:Pattern,a:Arm){
 const pivot=shoulder+upper+lower-38;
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
