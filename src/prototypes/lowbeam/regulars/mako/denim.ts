import {alloy,bell,cos,ease,lerp,max,mix,PI,sides,sin,v,type Bind,type Pattern,type Side} from '../pattern.ts';
import type {Leg,Rig} from '../rig.ts';
import {trim} from './ink.ts';

// The lower leg is cut wider than the knee. Alternating peaks on the front
// and back break the outline where heavy denim concertinas against the shoe.
// y, half width, length, centre, peak displacement, twist, shade
const bands=[
 [50,72,102,30,4,.3,.37],[45,92,121,33,5,.3,.52],[47,94,124,34,6,.3,.77],
 [57,95,121,33,7,.35,.99],[68,96,116,33,9,.5,.78],
 [82,98,119,31,11,.65,.97],[102,110,125,28,16,1,1.05],[117,108,120,25,14,1.2,.84],
 [141,91,106,19,16,1.74,.56],[154,89,103,17,17,1.87,.56],[176,111,118,13,22,2.3,.91],
 [195,115,115,9,28,2.5,1],[209,115,112,8,23,2.58,.96],[233,101,98,6,28,2.89,.48],
 [247,94,98,5,23,3.0,.55],[263,105,103,2,28,3.4,.74],[288,115,112,-3,29,3.55,.95],
 [315,114,115,-6,26,3.72,1],[353,105,107,-9,20,4.12,.91],[415,96,102,-6,16,4.82,1],
 [462,93,100,-4,13,5,.98],[494,92,97,-2,13,5.2,1],[537,93,99,-1,12,5.4,1],
 [608,88,106,-5,14,5.6,.94],[689,82,106,-4,11,5.9,.97],[744,79,110,0,7,6.4,.94],
 [784,75,113,1,6,6.6,.95],[817,73,115,-1,5,6.9,.9],[854,72,119,-3,4,7,.96],
 [907,61,113,-2,3,7.3,.82],[960,50,109,-1,3,7.4,.65],[985,39,91,-1,2,7.7,.41],
 [1010,36,80,-1,0,8,.28]
];

export function denim(m:Pattern,r:Rig){
 const centres:number[][][]=[[],[]];
 for(const leg of r.legs){
  const {s,shin,thigh}=leg;
  const centre=r.cut.hip;
  const panel=(face:Side,i:number,j:number)=>{
   const t=i/18,u=t*PI;
   const [y,w,d,z,lean,k]=bands[j];
   const saddle=ease(784,857,y),bridge=ease(752,810,y);
   const fall=ease(213,55,y),sway=.71*cos(u)+face*.86*sin(u*2);
   const peak=Math.cos(3*u+k+s*.55)*Math.sin(PI*t);
   const whirl=sin(6*u-.006*y)*sin(2.6*u+k*2.56+s*1.5)+.59*sin(u*4+.028*y+s);
   const ripple=lean*.43*whirl*sin(u)+3*peak;
   const width=w+ripple-6*ease(80,315,y)*ease(680,447,y);
   const offset=max(0,w-centre+4);
   let x=centre+offset-width*cos(u);
   if(i===0&&y>=810)x=0;
   else x=lerp(x*(1-bridge*(1-ease(0,.4,t))),(centre+width)*sin(u*.5),saddle);
   const height=y+lean*(sway+peak*.5)*(s<0?1:-.95)+fall*
    (face===1?6+72*bell(t,.5,.227)*sin(u):6);
   const dep=z-9*fall+face*(d+(face<0?20:0)*fall+ripple*1.12)*lerp(sin(u),cos(.5*u),saddle);
   return v(s*x,height,dep);
  };
  const bind=(i:number,j:number):Bind=>{
   const y=bands[j][0];
   if(y<=608)return mix(shin,thigh,ease(423,568,y));
   return mix(thigh,r.hips,max(ease(810,955,y),ease(691,810,y)*(1-ease(0,.54,i/18))));
  };
  let other:number[][]=[];
  for(const face of sides){
   const g=m.grid(18,bands.length-1,(i,j)=>{
    const t=i/18,p=panel(face,i,j);
    const core=.77+.23*ease(0,.32,t);
    const k=bands[j][6]*core*(1-.27*ease(.81,1,t));
    return m.put(p,r.cut.pants,bind(i,j),14,k,[t,bands[j][0]]);
   },face!==s,false,'across');
   const centreEdge=g.map(row=>row[0]);
   centres[face>0?1:0].push(centreEdge);
   if(face<0)other=g;
   else for(let j=0;j<g.length;j++){
    m.join(g[j][18],other[j][18]);
    if(j<=26)m.join(g[j][0],other[j][0]);
   }
  }
  boot(m,r,leg);
 }
 for(let j=27;j<bands.length;j++){
  for(const halves of centres)m.join(halves[0][j],halves[1][j]);
 }
 // Close the saddle where the paired inside seams part.
 const [b,f]=centres;
 m.tri(b[0][26],f[0][27],b[0][27]);
 m.tri(f[1][26],b[1][27],f[1][27]);
 token(m,r);
}

// Rubber welt with individual heel and forefoot lugs. Width follows the
// weight-bearing area and narrows in the arch behind the ball of the foot.
const last=[
 [-86,9,8,99],[-84,34,3,121],[-74,50,0,139],[-59,55,0,163],
 [-36,58,0,179],[-7,57,0,193],[22,56,0,184],[47,56,1,172],
 [70,60,0,149],[91,65,0,134],[114,68,0,113],[131,69,0,100],
 [145,69,0,89],[157,66,1,86],[171,59,2,83],[182,48,4,78],
 [190,31,6,71],[194,18,7,62],[195,6,8,54]
];

function boot(m:Pattern,r:Rig,leg:Leg){
 const {s,foot}=leg,x=r.rest[foot].x;
 const rubber=0x3b3030,wheat=0xf3d6a1,laces=0xf5e3b5;
 const count=last.length;
 const outsole=[[1,.93,.57],[1.9,1.017,.8],[23,1.026,.92],[26,1.041,1.02],[31,1.04,.98],
    [33,1.014,.77],[35,1.018,.81],[39,.969,1],[38.2,.925,.59]];
 function centre(z:number){return x-s*ease(29,180,z)*8;}
 m.grid(count*2,outsole.length-1,(i,j)=>{
  const a=i%(count*2),outer=a<count,k=outer?a:count*2-1-a;
  const [z,w,y]=last[k],[h,d,l]=outsole[j];
  const tread=j<2&&k%2===0?2:0;
  return m.put(v(centre(z)+(outer?1:-1)*(w*d-tread),y+h,z),j===6?0x907857:rubber,foot,15,l,[z,h]);
 },true,true,'across');
 m.grid(1,count-1,(i,j)=>{
  const [z,w,y]=last[j];return m.put(v(centre(z)+(i*2-1)*w*.94,y+1,z),rubber,foot,trim,.47);
 },false,false,'omit');
 for(const [z,w,y] of last.slice(2,-2)){
  const p=centre(z);
  m.sweep([[v(p-w,y+4,z),4,5],[v(p+w,y+4,z),4,5]],v(0,1),rubber,foot,1,6);
 }
 function at(t:number,j:number,h=0){
  const [z,w,y,top]=last[j];
  const k=t*PI;
  return v(centre(z)+(w*.984+h)*cos(k),y+35+Math.pow(max(0,sin(k)),.64)*(top-y-35+h),z);
 }
 const upper=m.grid(20,count-1,(i,j)=>{
  const tip=ease(12,17,j);
  return m.put(at(i/20,j),j>=15?0x504038:wheat,foot,1,.71+.29*sin(i*PI/20)-.12*tip);
 },false,false,'both');
 for(const k of [0,count-1]){
  const [z,,h]=last[k],p=m.put(v(centre(z),35+h,z),k?0x60534b:wheat,foot,1);
  for(let i=0;i<20;i++){
   const a=upper[k][i],b=upper[k][i+1];
   if(k)m.tri(p,a,b);else m.tri(p,b,a);
  }
 }
 // Stitched rubber toe guard. The return overlaps the outsole.
 const guard=Array.from({length:16},(_,i)=>at(i/15,15,1.37));
 m.sweep(guard.map(p=>[p,1.54]),v(0,0,1),0xb08f67,foot,trim,5);
 for(const u of [-1,1]){
  const path=Array.from({length:13},(_,j)=>at(.5+u*(j<8?.29:.29-(j-7)*.024),j+5,2));
  m.sweep(path.map(p=>[p,1.56]),v(0,1),0x85573d,foot,trim,6);
  for(let j=7;j<=11;j++){
   const p=at(.5+u*.157,j,2),q=at(.5-u*.157,j+1,2);
   m.sweep([[p,5.2],[p.clone().add(v(0,3,1)),4]],v(1),0x82644b,foot,alloy,8);
   m.sweep([[p,2.9],[at(.5,j,5).lerp(at(.5,j+1,5),.5),3.3],[q,3.1]],
    v(0,0,1),laces,foot,1,6);
  }
 }
}

function token(m:Pattern,r:Rig){
 const red=0xb7401e,bronze=0x9e5d29,glow=0xe6ad58,brass=r.tab;
 const x=-79;
 m.sweep([[v(x,1006,108),6,2],[v(x,941,131),6,2],[v(x,873,139),5.5,2],[v(x,863,140),5,2]],
  v(1),red,brass,1,8);
 const rim=[[134,1],[134,17],[136,21],[141,21],[143,19],[144,17],[144,2]];
 m.grid(24,rim.length-1,(i,j)=>{
  const [z,rad]=rim[j],t=i*PI/12;
  return m.put(v(x+cos(t)*rad,844+sin(t)*rad*1.13,z),j===4?glow:bronze,brass,alloy);
 },false,true,'both');
 const tube=(u:number,y:number,rx:number,ry:number)=>{
  const p=Array.from({length:21},(_,i)=>{
   const t=i*PI/10;return v(x+u+rx*cos(t),y+ry*sin(t),145);
  });
  m.sweep(p.map(a=>[a,1.45]),v(0,0,1),glow,brass,alloy,5);
 };
 tube(0,869,5.5,8.4);tube(0,844,15,16);
 for(const [y,d] of [[848,4],[844,8],[840,11]]){
  m.sweep([[v(x-d,y,145),1.38],[v(x+d,y,145),1.38]],v(0,1),glow,brass,alloy,6);
 }
}
