import {abs,alloy,cos,ease,knit,lerp,min,mix,nylon,PI,sides,sin,v,
 type Bind,type Pattern,type Point,type Side,type Strand} from '../pattern.ts';
import type {Rig,Arm} from '../rig.ts';
import {makoBlock} from '../cut.ts';
import {trim} from './ink.ts';
import {sleeve} from './sleeve.ts';

// Half-girth controls for the folded shell below the armhole. The bottom
// facing, gathered return and body are one continuous sheet of cloth.
const {shoulder}=makoBlock;
const shape=[
 [979,126,92,99,3,.46],[965,145,109,112,3,.59],[962,152,118,120,3,.78],
 [966,156,120,122,4,.93],[978,155,123,122,3,.94],[982,153,121,120,4,.63],
 [988,159,131,128,9,.78],[1002,162,132,127,13,1],[1029,151,120,118,22,.77],
 [1046,149,121,122,23,.76],[1071,154,133,126,18,1],[1094,151,132,118,9,.97],
 [1118,137,118,112,8,.93],[1143,134,113,105,16,.91],[1164,132,119,109,14,.89],
 [1195,131,130,108,7,1],[1224,126,138,105,8,1],[1248,120,136,99,6,1],
 [1264,117,133,97,4,1],[1277,shoulder,131,95,0,1]
];
const depth=shape.length-1,columns=16,bands=12,divide=.5;
const weight=(r:Rig,y:number)=>mix(r.hips,r.chest,ease(971,1178,y));
const woven=12;
const zipBlack=0x271e27;
const ivory=0xfbe2b9;

function torso(s:Side,face:Side,t:number,j:number){
 const [h,w,f,b,slack]=shape[j],phi=t*PI/2;
 const fold=sin(phi*6+h*.012+.87*s)+.52*sin(phi*13-h*.011+s*.16);
 const angle=h*.032+2.5*t+s*.96,crease=Math.sin(4*phi+s*angle);
 const wave=.9*sin(t*5+h*.012+s*.21)+.31*crease;
 const belly=ease(969,1022,h)*ease(1277,1164,h);
 const ridge=(6.5*fold+10*crease*sin(angle*1.96+t+s))*belly*sin(PI*t);
 const drape=slack*wave*sin(PI*t);
 return v(s*sin(phi)*(w+ridge),h+26*ease(1248,1071,h)+drape,face*cos(phi)*((face===1?f:b)+ridge));
}
function upperPoint(s:Side,face:Side,t:number,q:number){
 const foot=torso(s,face,t,depth),over=t>divide;
 const a=lerp(face===1?.35:0,PI/2,min(1,t/divide)),slope=2*t-1;
 const x=over?lerp(67,shoulder,slope):67*sin(a);
 // Roll the shoulder cap away from the neck before it reaches the sleeve.
 const y=over?1432-19*slope+.9*sin(slope*PI):1432-(face>0?61:2)*(1-ease(0,1,t/divide));
 const z=over?0:cos(a)*(face>0?91:75);
 const lift=lerp(q,.5-.5*cos(PI*q),t*t);
 const fold=sin(PI*q)*sin(t*PI)*sin(12*t+2.2*q+s);
 const start=face<0?0:sin(a)*ease(.53,1,q);
 const open=face>0?.67*start+.33*q*q:q*q;
 const ox=lerp(foot.x,s*x,lerp(open,q*q,ease(.01,.23,t)));
 return v(ox+s*fold*4,lerp(foot.y,y,lift),
   lerp(foot.z,face*z,lift)+face*((74*t**2.8+4)*sin(q*PI)+6*fold));
}

export function pullover(m:Pattern,r:Rig){
 // Inner tee and throat are visible in the little V either side of the zip.
 const under=[[1290,81,83,0],[1354,73,76,4],[1379,66,69,6],[1392,60,61,7],
  [1397,56,55,6],[1395,54,53,5],[1372,51,52,4]];
 m.grid(24,under.length-1,(i,j)=>{
  const [h,w,d,z]=under[j],a=i*PI/12;
  return m.put(v(w*sin(a),h-14*cos(a),d*cos(a)*(cos(a)<0?.66:1)+z),r.cut.yoke,r.chest,knit,.65+.24*ease(1,4,j));
 },false,true,'both');
 const edges:number[][][]=[[],[]];
 for(const arm of r.arms){
  const {s}=arm;
  const seam:number[][]=[];
  const strap:number[][]=[];
  for(const side of sides){
   const base=m.grid(columns,depth,(i,j)=>{
    const t=i/columns,p=torso(s,side,t,j);
    const shade=shape[j][5]*(1-.22*t*t);
    return m.put(p,r.cut.shell,j===depth?topWeight(r,arm,t,0):weight(r,p.y),
     j<6?nylon:woven,shade,[side===1?1:0,0]);
   },s!==side,false,'both');
   const top=m.grid(columns,bands,(i,j)=>{
    const t=i/columns,q=j/bands,p=upperPoint(s,side,t,q);
    return m.put(p,r.cut.shell,topWeight(r,arm,t,q),woven,1-.18*t*t*(1-q),[side===1?1:0,0]);
   },s!==side,false,'both');
   for(let i=0;i<=columns;i++)m.join(base[depth][i],top[0][i]);
   seam.push(top.map(row=>row[columns]));
   strap.push(top[bands].slice(columns/2));
   const edge=base.map(row=>row[0]).concat(top.slice(1).map(row=>row[0]));
   const key=side>0?1:0;
   if(s===-1)edges[key].push(edge);
   else for(let j=0;j<=(side<0?depth+bands:depth+6);j++)m.join(edges[key][0][j],edge[j]);
   collar(m,r,side,s);
  }
  for(let i=0;i<strap[0].length;i++)m.join(strap[0][i],strap[1][i]);
  sleeve(m,r,arm,seam);
 }
 pouch(m,r);
 pull(m,r);
}

function topWeight(r:Rig,a:Arm,t:number,q:number):Bind{
 return t>.961?mix(a.shoulder,a.arm,.22*ease(.42,1,q)):mix(r.chest,a.shoulder,ease(.46,.97,t)*(.57+.4*q));
}

// The dark inside carries on over the lip. Two small discontinuities in
// the cone form the bias-cut folds beneath the peaks of the collar.
const funnel=[[0,0,0],[.09,4,2],[.17,6,5],[.41,2,6],[.56,1,3],
 [.63,7,11],[.87,17,16],[.965,20,18],[1,19,17],[1.016,17,14],[1.01,14,12],
 [.97,12,11],[.58,5,1],[.18,0,-5],[-.07,-5,-9]];
function neck(t:number,j:number,face:Side,s:Side){
 const p=upperPoint(s,face,t*.5,1);
 const [f,d,x]=funnel[j],a=t*PI/2;
 const pitch=50+(face>0?34:1)*cos(a);
 const curve=sin(a*2+s*.42)*cos(a)*(face>0?1.:sin(a));
 p.x+=s*(sin(a)*x+(face===1?33*f*f*(1-t):0));
 p.y+=f*(pitch-9*sin(a)+6*curve);
 p.z+=face*(d*cos(a)+f*3*curve);
 return p;
}
function collar(m:Pattern,r:Rig,face:Side,s:Side){
 const c=r.cut;
 m.grid(8,funnel.length-1,(i,j)=>{
  const p=neck(i/8,j,face,s);
  const col=j>=9?c.yoke:j===8?zipBlack:c.shell;
  const tint=[.8,.86,.95,.86,.61,.73,.94,1.06,.66,.81,1.48,1,.9,.69,.44][j];
  return m.put(p,col,r.chest,nylon,tint);
 },s!==face,false,'across');
 const rim=Array.from({length:9},(_,i):Strand=>[neck(i/8,9,face,s),1.1]);
 m.sweep(rim,v(0,1),0x493139,r.chest,trim,5);
 if(face!==1)return;
 const chain:Point[]=[];
 for(let j=0;j<=bands;j++)chain.push(upperPoint(s,1,0,j/bands));
 for(let j=1;j<=9;j++)chain.push(neck(0,j,1,s));
 const teeth=chain.map((p,i)=>p.clone().add(v(i<=6?2.5*s:0,0,1.7)));
 m.sweep(teeth.map(p=>[p,4.5,3]),v(1),zipBlack,r.chest,nylon,7);
 m.sweep(teeth.map(p=>[p.clone().add(v(-s,.15,3)),1.7,1.4]),v(1),0xd1ab74,r.chest,alloy,6);
 for(let j=1;j<teeth.length;j++){
  const a=teeth[j-1],b=teeth[j],steps=Math.ceil(a.distanceTo(b)/4.8);
  for(let i=0;i<steps;i++){
   const p=a.clone().lerp(b,(i+.5)/steps).add(v(-s,0,4.8));
   m.sweep([[p.clone().add(v(-s*2)),.78],[p.clone().add(v(s*1.8)),.78]],v(0,1),ivory,r.chest,alloy,4);
  }
 }
}

function pull(m:Pattern,r:Rig){
 const head=upperPoint(1,1,0,.47);head.x=0;head.z+=8;
 const tail=upperPoint(1,1,0,.19);tail.x=0;tail.z+=11;
 m.sweep([[tail,6.5,3],[head,7,3]],v(1),zipBlack,r.chest,nylon,8);
 m.sweep([[tail.clone().add(v(0,1,1)),5.5,2.6],[head.clone().add(v(0,0,1)),6,3]],v(1),
  0xc7a375,r.chest,alloy,8);
 for(const t of [.145,.22,.8,.9]){
  const a=tail.clone().lerp(head,t).add(v(0,0,3.8));
  m.sweep([[a,1.3],[a.clone().add(v(0,2)),1.3]],v(1),zipBlack,r.chest,trim,5);
 }
}

function pouch(m:Pattern,r:Rig){
 const rows=[[-4,105,-14],[0,118,7],[7,122,11],[21,121,16],[46,112,18],[87,99,18],
  [128,82,14],[143,76,11],[152,74,4],[157,70,-27]];
 function pt(t:number,j:number){
  const [h,w,d]=rows[j],x=t*w,bulge=1-abs(t)**2;
  const fold=sin(7*t+h*.036)*sin(2*t-h*.042);
  return v(x,1018+h+6*sin(PI*t)*sin(PI*j/9),126-35*(x/122)**2+d+bulge*(14+fold*8));
 }
 m.grid(20,rows.length-1,(i,j)=>{
  const t=(i-10)/10,p=pt(t,j);
  const shade=(1-.38*abs(t)**7)*(.54+.48*ease(0,3,j));
  return m.put(p,0x2f2e40,weight(r,p.y),nylon,shade);
 },false,false,'across');
 for(const s of sides){
  // The top of the pocket is caught to the shell. Roll the outer edges
  // inward to form usable looking openings without a paper-thin side.
  m.grid(3,rows.length-1,(i,j)=>{
   const p=pt(s,j);p.z-=i*11;p.x-=s*i*1.2;
   return m.put(p,0x292737,weight(r,p.y),nylon,.8-i*.2);
  },s<0,false,'along');
  for(const d of [0,1]){
   const path=rows.map((_,i)=>pt(s*(1-d*.1),i));
   m.sweep(path.map((p,i)=>[p,d&&i!==0&&i<8?3.25:1.75,2]),v(1),d?r.cut.shell:zipBlack,i=>weight(r,path[i].y),nylon,6);
  }
 }
}
