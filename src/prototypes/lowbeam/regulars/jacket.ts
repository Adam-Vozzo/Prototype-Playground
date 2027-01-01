import {shoulderY,upper,lower} from './cut.ts';
import {armPrint,jacketPrint,twill} from './dye.ts';
import {alloy,cos,ease,enamel,knit,lerp,max,min,mix,nylon,PI,pow,sides,sin,v,type Bind,type Pattern,type Point,type Side,type Strand} from './pattern.ts';
import type {Rig,Arm} from './rig.ts';

// Half of each front and back is cut from the same profile. The inside
// corner of the yoke becomes the collar, the outside becomes an armhole.
const windbreaker=[
 [936,164,115,104,32,2,.66],[939,172,123,111,32,2,.86],[964,174,126,112,31,3,.92],
 [970,177,128,115,31,4,.65],[978,185,136,120,32,8,.8],
 [993,194,142,125,32,14,1],[1009,189,133,123,33,11,.9],[1023,179,121,112,34,-3,.82],
 [1040,188,128,119,33,-13,1],[1061,182,125,120,32,-9,.89],
 [1105,169,127,116,31,-4,.97],[1166,167,134,119,32,4,.94],
 [1216,178,151,123,35,6,1],[1260,177,159,125,36,3,.98],[1294,171,156,122,38,0,1]
];
const sleeves=[
 [0,90,91,-20,0,.77],[24,89,89,-14,2,.92],[51,89,88,-5,4,1],
 [87,86,86,-2,5,.97],[109,85,84,0,6,.94],[142,82,80,0,5,1],
 [167,80,78,1,6,.88],[193,75,72,0,2,.99],[218,72,70,-1,7,.97],
 [236,75,74,-3,12,.95],[249,67,69,1,14,.76],[262,70,67,-2,11,1],
 [275,78,72,-5,6,.95],[288,78,75,-4,2,.94],[304,74,70,-2,-6,.78],
 [316,68,63,0,-10,.72],[329,76,68,-3,-13,.97],[341,74,69,-1,-12,.9],
 [358,71,67,2,-7,1],[393,68,68,0,5,.98],[427,66,68,1,13,.96],
 [449,69,65,0,10,1],[464,62,60,2,2,.74],[478,67,64,0,-8,.96],
 [493,62,60,0,-7,1],[500,51,50,0,-3,.81],[504,44,44,0,-2,.62],
 [507,42,42,0,0,.8],[533,37,39,0,0,.93],[538,33,37,0,0,.86],[538,14,23,0,0,.52]
];
// Pinch the down between stitched lines. The peaks are wider at the bust
// and the lining is cut a little shorter than the face of the vest.
const quilt=[
 [930,168,117,110,4,2,.65],[934,177,124,115,4,3,.81],[954,178,126,119,4,4,1],
 [962,181,127,120,4,4,.54],[977,193,140,129,4,5,.91],[1002,196,144,132,4,6,1],
 [1031,193,142,128,4,4,.94],[1042,182,128,120,4,4,.59],
 [1057,189,139,127,4,-2,.89],[1088,192,143,130,4,-3,1],[1113,188,139,125,4,-4,.94],
 [1126,174,128,118,4,-4,.57],[1140,183,141,128,4,-3,.88],
 [1168,190,151,135,4,3,1],[1195,188,151,132,4,3,.95],
 [1208,177,140,122,4,3,.59],[1221,186,155,130,4,3,.9],
 [1251,191,164,136,4,4,1],[1281,184,163,129,4,3,.94],[1294,171,156,122,4,0,.63]
];
function line(id:number,k:number,t:number){
 if(k===0||k===8)return k/8;
 if(id===1)return [0,.07,.15,.196,.33,.5,.68,.87,1][k]+.24*t*t*sin(PI*k/8);
 if(id===2)return [0,.06,.12,.17,.32,.5,.68,.85,1][k]+.23*t*t*sin(PI*k/8);
 return k/8;
}

export function jacket(m:Pattern,r:Rig){
 const c=r.cut;
 const rain=c.id===1,courier=c.id===2,vest=c.id===3,race=c.id===4;
 const panels=vest?quilt:windbreaker,mid=panels.length-1;
 const highCollar=[1,1.14,.55,.46,.39][c.id];
 const capEdge=race||rain?c.yoke:c.shell;
 const bands=rain?[[0,2,c.shell],[2,3,c.tape],[3,8,c.shell]]:
  courier?[[0,3,c.shell],[3,5,c.yoke],[5,8,c.shell]]:
  vest?[[0,8,c.shell]]:race?[[0,8,c.shell]]:
  [[0,1,c.shell],[1,2,c.yoke],[2,4,c.tape],[4,8,c.shell]];
 const weight=(y:number)=>mix(r.hips,r.chest,ease(947,1194,y));
 // Ribbed undershirt visible through the open zip. The neckline returns
 // beneath a turned binding, leaving a continuous passage for the neck.
 const tee=[[898,161,107,102],[957,159,107,103],[1082,138,104,100],
  [1201,154,128,104],[1267,163,141,109],[1337,158,121,106],
  [1382,130,102,90],[1419,90,83,75],[1423,88,82,74],[1425,85,80,71],[1422,81,75,67],[1410,78,73,66]];
 m.grid(24,tee.length-1,(i,j)=>{
  const t=i*PI/12,[h,w,f,b]=tee[j],z=cos(t);
  const y=h+max(0,j-5)/max(2,j-5)*(z>0?-32*z:17*-z);
  const size=c.stock*(race?.926:vest?.96:1);
  const p=v(sin(t)*w*size,y,z*(z>0?f:b)*size);
  return m.put(p,j>6&&j<10?0x45424a:c.yoke,weight(y),knit,.88+.12*z,twill(i/24,j/(tee.length-1)));
 },false,true,'both');

 const backs:number[][]=[];
 for(const a of r.arms){
  const s=a.s;
  const lowerPoint=(t:number,j:number,face:Side,offset=0)=>{
   const [h,w,f,b,opening,shift]=panels[j];
   const gap=c.id===0?opening:4.1;
   const angle=lerp(face>0?Math.asin(gap/w):0,PI/2,t);
   const fold=sin(5*angle+.005*h+s)*3.2+sin(13*angle+.012*h+s*.6)*2.1;
   const dart=sin(7*t+.014*h+s)*cos(14*t+.048*h);
   const relief=vest?.22:race?.37:rain?.55:1;
   const bulge=relief*(fold+9*dart)*sin(PI*t)*ease(924,990,h)*(1-ease(1220,1294,h));
   const length=rain?86*ease(1160,936,h):0;
   const y=h-length+shift*(.74*sin(t*PI*2+s*.8)+.27*cos(5*t))*(face<0?ease(0,.28,t):1)*relief;
   const x=w+(c.shoulder-171)*ease(970,1294,h)+(c.stock-1)*w*(1-ease(970,1294,h));
   const dartIn=race?16*ease(1294,1100,h)*ease(935,1017,h):courier?7*ease(1210,995,h):0;
   return v(s*sin(angle)*(x+bulge+offset+length*.24-dartIn),y,
    face*cos(angle)*((face>0?f:b)*c.stock+bulge+offset+length*.31-dartIn*.55));
  };
  const upperPoint=(t:number,q:number,face:Side)=>{
   const p=lowerPoint(t,mid,face);
   const yoke=ease(0,1,min(1,t/.4));
   const rad=lerp(face>0?(race?.056:rain?.28:.47):0,PI/2,min(1,t/.4));
   const across=max(0,(t-.4)/.6);
   const x=t<.4?83*sin(rad)*c.stock:lerp(83*c.stock,c.shoulder,across);
   const z=t<.4?face*cos(rad)*(face>0?111:86)*c.stock:0;
   const y=1474-(face>0?(race?45:rain?57:72):5)*(1-yoke)+5*sin(across*PI);
   const amount=lerp(q,.5-.5*cos(q*PI),t*t);
   const fullness=(91*pow(t,2.2)+6*(1-t))*sin(q*PI)*c.stock;
   return v(lerp(p.x,s*x,q*q),lerp(p.y,y,amount),lerp(p.z,z,amount)+face*fullness);
  };
  const onArmhole=(q:number)=>mix(a.shoulder,a.arm,.07+.29*q);
  const onUpper=(t:number,q:number):Bind=>t>.92?onArmhole(q):mix(r.chest,a.shoulder,ease(.3,1,t)*(.45+.48*q));

  const ends:number[][]=[],seams:number[][]=[];
  for(const face of sides){
   const rib=m.grid(10,3,(i,j)=>{
    const t=i/10,p=lowerPoint(t,j,face);
    return m.put(p,c.yoke,weight(p.y),knit,panels[j][6],twill(t,j/3));
   },s!==face);
   const body=m.grid(10,mid-3,(i,row)=>{
    const j=row+3,t=i/10,p=lowerPoint(t,j,face);
    const shade=panels[j][6]*(1-.2*ease(.68,1,t))*(1-.16*(1-ease(.01,.15,t)));
    return m.put(p,0xffffff,j===mid?onUpper(t,0):weight(p.y),nylon,shade,jacketPrint(s,face,t,rain?panels[j][0]:p.y));
   },s!==face,false,vest?'across':'both');
   const field=rib.slice(0,3).concat(body);
   const endsHere=[field[mid][10]];
   if(face<0)backs.push(field.map(row=>row[0]));
   let prev=field[mid];
   for(const [lo,hi,col] of bands){
    const grid=m.grid(10,hi-lo,(i,j)=>{
     const t=i/10,q=line(c.id,lo+j,t);
     const p=upperPoint(t,q,face);
     const tone=1-.17*ease(.72,1,t)*(1-q);
     return m.put(p,col,onUpper(t,q),nylon,tone,twill(t,q));
    },s!==face,false,'both');
    for(let k=0;k<=10;k++)m.join(prev[k],grid[0][k]);
    for(let j=1;j<grid.length;j++)endsHere.push(grid[j][10]);
    prev=grid[grid.length-1];
   }
   seams.push(prev);ends.push(endsHere);
   m.grid(6,6,(i,j)=>{
    const t=i/10,q=.25+j/8;
    const p=upperPoint(t,q,face);
    p.x-=s*2*t;p.z-=face*2.5;
    return m.put(p,c.lining,onUpper(t,q),nylon,.52);
   },s===face,false,'both');

   // Stand collar. The cut folds inward through the top edge and returns
   // to the inside of the neckline. Its ends follow the open zipper.
   const returns=[[0,0],[6,11],[12,49],[14,55],[12,59],[7,58],[5,53],[-2,9],[0,0]];
   m.grid(6,returns.length-1,(i,j)=>{
    const t=i/6;
    const [off,height]=returns[j];
    const p=upperPoint(.4*t,1,face);
    p.x+=s*off*(face>0?.75+.25*t:t)*min(1,highCollar);
    p.y+=height*(face>0?1.23-.23*t:1)*highCollar;
    p.z+=face*off*(1-t)*min(1,highCollar);
    return m.put(p,j>=4?c.lining:capEdge,r.chest,nylon,j>4?.72:.94,twill(t,j/8));
   },s!==face,false,'across');
   if(face>0){
    const edge:Point[]=panels.map((_,j)=>lowerPoint(0,j,1));
    for(let j=1;j<=8;j++)edge.push(upperPoint(0,j/8,1));
    const tab=edge[edge.length-1].clone();
    edge.push(tab.clone().add(v(s*6,14,6).multiplyScalar(highCollar)),tab.clone().add(v(s*13,66,13).multiplyScalar(highCollar)));
    const zip=(j:number)=>weight(edge[j].y);
    m.strip(edge.map(p=>[p.clone().add(v(-s*4,0,2)),p.clone().add(v(s*6,0,3))]),c.yoke,zip,knit,s<0);
    m.sweep(edge.map(p=>[p.clone().add(v(-s*3,0,4)),2.3]),v(1),race&&s<0?c.yoke:c.tape,zip,enamel,5);
    m.strip(edge.map(p=>[p.clone().add(v(-s*4,0,-21)),p.clone().add(v(-s*4,0,2))]),c.lining,zip,nylon,s<0);

    if(rain){
     // Pleated bellows with an overlapping flap and recessed press stud.
     m.grid(8,8,(i,j)=>{
      const u=max(0,min(6,i-1)),k=max(0,min(6,j-1));
      const edge=!i||i===8||!j||j===8;
      const p=lowerPoint(.18+.1*u,2+k,1,edge?-3:14+4*cos(u*2));
      p.x+=s*(!i?-1:i===8?1:0);
      p.y+=!j?-2:j===8?2:0;
      return m.put(p,c.yoke,weight(p.y),nylon,edge?.6:1.17,twill(i/8,j/8));
     },s<0);
     m.grid(6,3,(i,j)=>{
      const p=lowerPoint(.18+.1*i,6+j,1,j===3?1:23);
      if(!j)p.y-=8*sin(i*PI/6);
      return m.put(p,c.yoke,weight(p.y),nylon,j?1.04:.76);
     },s<0);
     const snap=lowerPoint(.48,7,1,23);
     m.sweep([[snap,6.3],[snap.clone().add(v(s*3,0,3)),6.1],[snap.clone().add(v(s*4,0,4)),1.1]],v(0,1),0x9f9ea6,weight(snap.y),alloy,8);
     continue;
    }
    if(race)continue;
    const pocket:Strand[]=[];
    const end=vest?12:11;
    for(let j=6;j<=end;j++)pocket.push([lowerPoint(.64-(j-6)*.052,j,1,4),5.1,3.2]);
    m.sweep(pocket,v(1),c.yoke,j=>weight(pocket[j][0].y),knit,6);
    const top=pocket.at(-1)![0];
    m.sweep([[top,4.4],[top.clone().add(v(-s*3,-12,8)),4.8],[top.clone().add(v(-s*7,-36,8)),3.2]],v(1),0xaba796,weight(top.y),alloy,5);
   }
  }
  m.join(ends[0][0],ends[1][0]);
  for(let j=4;j<=10;j++)m.join(seams[0][j],seams[1][j]);
  sleeve(m,r,a,ends,onArmhole);
 }
 for(let j=0;j<=mid;j++)m.join(backs[0][j],backs[1][j]);
}

function sleeve(m:Pattern,r:Rig,a:Arm,ends:number[][],armhole:(q:number)=>Bind){
 const c=r.cut,s=a.s;
 const weight=(x:number,q:number):Bind=>{
  if(x<=0)return armhole(q);
  if(x<84)return mix(a.shoulder,a.arm,lerp(.07+.29*q,1,ease(0,76,x)));
  if(x<upper)return mix(a.arm,a.bend,ease(upper-56,upper,x));
  if(x<upper+82)return mix(a.bend,a.elbow,ease(upper,upper+65,x));
  return mix(a.elbow,a.wrist,ease(upper+lower-19,upper+lower+30,x)*.5);
 };
 let prev:number[]|undefined;
 const rain=c.id===1,jersey=c.id===2||c.id===3,race=c.id===4;
 const panels=rain?[[0,3,c.yoke],[3,4,c.tape],[4,6,c.shell],[6,18,c.yoke],[18,19,c.shell],
  [19,20,c.tape],[20,26,c.yoke],[26,30,0x202331]]:
  [[0,4,jersey?c.yoke:c.shell],[4,5,c.tape],[5,6,jersey?0x21212c:c.yoke],
   [6,26,jersey?c.yoke:c.shell],[26,30,jersey?0x21212c:c.yoke]];
 for(const [lo,hi,col] of panels){
  const band=m.grid(16,hi-lo,(i,j)=>{
   const k=j+lo,[x,ry,rz,y,wave,shade]=sleeves[k];
   const step=min(i,16-i),q=lerp(line(c.id,step,1),step/8,ease(0,128,x));
   const a=PI*(i>8?2-q:q);
   const fold=sin(4*a+.011*x+s)*2.5+sin(7*a-.01*x)*1.6;
   const extra=fold*ease(0,60,x)*(1-ease(477,510,x));
   const reach=x+wave*(.6*sin(a+s)+.4*cos(2*a));
   const dart=sin(3*a+.036*x+s*1.8)*sin(.049*x+.6*sin(a)+.2*cos(a));
   const wrinkle=(ease(89,213,x)*(1-ease(330,388,x))+.85*ease(385,438,x)*(1-ease(460,512,x)));
   const size=rain?7:jersey?-8:race?-12:0;
   const ridge=(dart*8*wrinkle+extra)*(race?.53:1)+size*ease(0,90,x)*ease(513,466,x);
   const p=v(s*(c.shoulder+reach),shoulderY+y-(ry+ridge)*cos(a),c.stock*(rz+ridge)*sin(a));
   return m.put(p,col,weight(x,q),lo===26||jersey?knit:nylon,shade*(.87+.13*q),armPrint(i/16,x/538));
  },s>0,true,'both');
  if(prev){
   for(let i=0;i<=16;i++)m.join(prev[i],band[0][i]);
  }else{
   for(let i=0;i<=8;i++){
    m.join(ends[0][i],band[0][16-i]);
    m.join(ends[1][i],band[0][i]);
   }
  }
  prev=band[band.length-1];
 }
}
