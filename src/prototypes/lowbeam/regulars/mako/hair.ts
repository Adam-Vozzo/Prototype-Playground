import {eyeY} from '../cut.ts';
import {abs,cos,ease,hair,lerp,mix,PI,sin,v,type Pattern,type Point} from '../pattern.ts';
import type {Rig} from '../rig.ts';
import {streak,trim} from './ink.ts';

// [left, up, forward, half width, half depth], relative to the eye plane.
// Each lock is a swept, turning section. The narrow copper catches travel
// along it, so they disappear with the curl when viewed from behind.
type Knot=[number,number,number,number,number];
const deep=0x351922,mid=0x68232a,copper=0x8f322d,lit=0xa84030;

function sample(points:Knot[],t:number){
 const u=(points.length-1)*t,i=Math.min(points.length-2,Math.floor(u)),s=u-i;
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
 const f=(k:number)=>lerp(b[k],c[k],s*s*(3-2*s))+.5*s*(1-s)*((1-s)*(c[k]-a[k])-s*(d[k]-b[k]));
 return {p:v(f(0),f(1)+eyeY,f(2)),w:Math.max(.075,f(3))*(1-.38*ease(.62,1,t)),h:Math.max(.075,f(4))*(.92-.33*ease(.64,1,t))};
}

function curl(m:Pattern,r:Rig,line:Knot[],dye:number,flash=0,swing=.3){
 const len=(line.length-1)*4,section=10;
 const rings:{point:(a:number,exit?:number)=>Point;light:number;weight:number}[]=[];
 const axis=v(),out=v(),width=v();
 for(let j=0;j<=len;j++){
  const t=j/len,{p,w,h}=sample(line,t);
  axis.subVectors(sample(line,Math.min(1,t+.003)).p,sample(line,Math.max(0,t-.003)).p).normalize();
  out.set(p.x*1.19,p.y-eyeY-13,p.z*.81);
  const side=v().crossVectors(axis,out).normalize();
  if(j>0){
   if(width.dot(side)<0)side.negate();
   width.lerp(side,.42);
  }else width.copy(side);
  out.crossVectors(width,axis).normalize();width.crossVectors(axis,out).normalize();
  const u=width.clone().multiplyScalar(w),q=out.clone().multiplyScalar(h);
  const point=(a:number,exit=0)=>p.clone().addScaledVector(u,sin(a))
   .addScaledVector(q,cos(a)*(1+exit)-.08*sin(2*a));
  rings.push({point,weight:ease(.23,5,w),light:.7+.3*ease(0,.28,t)-.24*ease(.72,1,t)});
 }
 const bind=(j:number)=>mix(r.head,r.hair,ease(.37,1,j/len)*swing);
 m.grid(section,len,(i,j)=>{
  const a=2*PI*(i/section-.5),{point,light}=rings[j];
  const occlusion=.33+.67*ease(-.23,.8,cos(a));
  return m.put(point(a),dye,bind(j),hair,light*occlusion,[rings[j].weight,0]);
 },false,true,'both');
 if(!flash)return;
 const stroke=(start:number,end:number,at:number,size:number,colour:number)=>{
  const a=Math.round(len*start),b=Math.round(len*end);
  m.grid(1,b-a,(i,k)=>{
   const j=a+k,t=k/(b-a),angle=at+.19*sin(j*.17)+.13*t;
   const w=.008+size*Math.pow(Math.sin(PI*t),.84);
   const p=rings[j].point(angle+(i*2-1)*w,.025);
   return m.put(p,colour,bind(j),colour===deep?trim:streak,rings[j].light);
  },false,false,'omit');
 };
 stroke(.09,.88,.46,.053,deep);
 if(flash>1){
  stroke(.12,.75,-.47,.104,flash===2?0xbb4832:0xdf6742);
  stroke(.21,.48,-.24,.022,0xf89761);
 }
}

export function hairdo(m:Pattern,r:Rig){
 // Low swept cap behind the individual banks. Leave the helix exposed.
 const base=[
  [-71,31,-41,-69],[-56,56,-17,-87],[-30,70,-10,-105],
  [-3,77,2,-112],[25,79,60,-114],[51,81,98,-108],
  [79,73,94,-98],[100,60,74,-74],[114,40,55,-49],[121,12,18,-13],[122,.2,6.3,5.9]
 ];
 m.grid(36,base.length-1,(i,j)=>{
  const a=i*PI/18,[y,w,f,b]=base[j];
  const front=ease(.1,1,cos(a));
  const volume=1+.021*sin(a*9+y*.028);
  return m.put(v(w*sin(a)*volume,eyeY+y+(j<5?front*(5-j)*4:0),
   (f+b)*.5+(f-b)*.5*cos(a)*volume),deep,r.head,hair,.93-.2*abs(cos(a)));
 },false,true,'both');

 // Tapered nape and a fan of outward kicks. Ends splay independently on
 // each side. The model has a real part, offset to the wearer's left.
 for(const s of [-1,1]){
  const lock=(points:Knot[],tint:number,k=1,flex=.31)=>
   curl(m,r,points.map(([x,y,z,w,d])=>[x*s,y+(s<0?2:0),z,w,d]),tint,k,flex);
  lock([[12,69,-84,8,8],[22,28,-105,36,12],[16,-14,-106,31,13],[24,-52,-87,23,11],[14,-82,-65,.2,.14]],mid);
  lock([[35,52,-85,11,6],[58,14,-80,26,12],[52,-25,-81,22,10],[46,-64,-61,15,9],[67,-83,-44,.16,.1]],mid,1,.59);
  lock([[42,19,-61,13,6],[66,-21,-47,23,12],[63,-54,-26,13,6],[49,-77,-7,.12,.1]],deep,0,.62);
  lock([[76,12,-36,8,6],[80,-17,-49,15,10],[79,-41,-57,13,8],[92,-55,-78,.12,.1]],mid,1,.6);
  lock([[62,58,-44,14,8],[87,21,-40,21,11],[87,-9,-53,19,11],[100,-22,-80,10,7],[112,-16,-101,.1,.1]],mid,1,.58);
  lock([[59,68,-52,19,9],[70,39,-87,24,12],[64,15,-108,23,12],[69,-12,-119,13,9],[67,-32,-136,.1,.1]],copper);
  lock([[20,65,-90,13,6],[36,22,-110,18,11],[36,-18,-108,12,7],[24,-59,-93,4,3],[23,-74,-78,.12,.1]],mid,2);
  lock([[28,45,-95,5,4],[47,16,-98,14,6],[54,-20,-90,11,6],[67,-51,-91,7,3],[78,-59,-98,.1,.1]],copper,1);
  lock([[65,-9,-38,4,3],[69,-36,-42,9,6],[58,-55,-20,4,2],[44,-62,-4,.1,.1]],copper,1,.69);
  lock([[66,28,-10,4,5],[72,3,-23,9,5],[77,-26,-27,7,4],[89,-45,-40,.1,.1]],copper,1,.61);
  lock([[53,65,-79,10,6],[70,21,-99,16,8],[75,-14,-104,9,6],[88,-24,-129,.1,.1]],mid,2);
  lock([[59,48,-49,3.5,1],[85,12,-53,4,3],[100,-14,-74,3,2],[115,-13,-100,.12,.1]],lit,0);
  lock([[9,113,3,13,10],[30,100,-58,22,15],[36,67,-96,25,12],[21,38,-114,16,8],[2,-22,-118,.14,.1]],mid,2);
  lock([[9,112,21,13,11],[47,100,-32,21,13],[66,73,-72,29,11],[59,39,-97,13,7],[37,12,-111,.1,.1]],copper,2);
  lock([[7,111,51,14,11],[56,92,17,28,17],[82,61,-13,24,14],[97,47,-48,14,9],[110,61,-78,.12,.13]],copper,2,.47);
  lock([[58,84,34,10,9],[78,63,44,21,11],[89,34,11,22,10],[107,18,-33,12,7],[116,27,-57,.12,.12]],mid,1,.58);
  lock([[53,89,6,11,9],[86,56,0,14,8],[98,38,-17,9,6],[115,35,-43,3,2],[118,49,-67,.08,.12]],lit,1,.52);
  lock([[63,54,40,10,8],[78,34,30,12,6],[77,20,17,6,5],[72,11,2,.08,.1]],mid);
 }

 // Exposed temple and the short side of the part.
 const strand=(p:Knot[],c=mid,f=1,t=.22)=>curl(m,r,p,c,f,t);
 strand([[15,90,86,7,7],[48,69,82,19,12],[73,33,61,15,8],[76,15,34,8,5],[66,1,39,.08,.12]],mid,1);
 strand([[11,79,85,8,7],[43,57,91,12,10],[65,34,76,9,5],[64,7,63,4.6,3],[53,-20,62,.1,.14]],mid,1,.47);
 strand([[8,80,88,11,6],[42,73,95,22,11],[72,55,71,23,11],[85,31,34,16,8],[98,17,1,.12,.15]],copper,2);
 strand([[15,84,87,8,7],[49,83,86,19,10],[78,65,52,21,12],[90,41,12,14,8],[114,47,-41,.12,.1]],mid,1,.34);
 strand([[12,94,66,7,6],[39,99,72,20,10],[73,83,43,15,9],[91,62,16,6,4],[113,64,-20,.12,.12]],lit,2);
 strand([[14,85,86,4,3],[26,79,96,11,5],[52,65,91,12,7],[80,42,64,7,4],[94,30,30,.1,.12]],mid,1);

 // The long fringe crosses the right eye in the front drawing. Keep the
 // far edge off the cheek so the eye can be glimpsed from a low angle.
 strand([[-5,94,77,12,12],[-48,74,83,23,13],[-74,36,63,16,10],[-81,-7,31,16,8],[-71,-36,6,.1,.1]],deep,1,.5);
 strand([[-29,74,76,5,8],[-65,45,72,16,10],[-75,4,64,12,8],[-69,-43,44,6,4],[-53,-58,32,.1,.1]],copper,1,.64);
 strand([[13,98,76,13,11],[-30,96,78,28,16],[-69,62,59,22,13],[-91,25,28,16,9],[-107,12,6,.1,.1]],copper,2);
 strand([[17,93,86,12,9],[-9,78,109,19,13],[-39,35,105,24,13],[-67,-3,89,15,9],[-92,-22,64,1,.35]],mid,2);
 strand([[19,92,79,9,6],[9,79,104,17,11],[-6,49,112,15,8],[-33,9,113,13,6],[-58,-29,99,6,4],[-62,-75,87,.1,.1]],mid,1,.5);
 strand([[23,100,53,9,10],[5,114,79,22,12],[-28,93,108,24,13],[-54,52,109,24,11],[-78,9,84,17,9],[-99,-13,54,7,4],[-118,-8,36,.1,.1]],copper,3,.52);
 strand([[12,105,74,12,5],[-9,95,105,15,9],[-28,66,118,18,8],[-39,33,117,14,8],[-62,-7,103,8,6],[-71,-36,97,.12,.1]],mid,2,.52);
 strand([[14,90,91,3,4],[11,73,110,7,5],[3,40,117,6,4],[-8,10,116,3,2],[-25,-10,112,.11,.1]],lit,1,.67);
 strand([[-43,66,86,5,4],[-75,25,82,10,8],[-84,-19,73,7,5],[-78,-57,66,4,3],[-65,-75,55,.1,.1]],mid,1,.69);
 strand([[40,64,86,1,1],[61,34,78,3,2],[67,7,61,2,1],[65,-9,52,.6,.45],[55,-16,51,.12,.1]],mid,1);
 strand([[26,76,88,3,2],[50,52,91,5,2],[68,28,67,3,1],[76,17,38,.1,.1]],lit,0);
 strand([[29,80,85,4,3],[63,58,87,7,4],[78,33,53,4,3],[83,21,22,2,1],[97,19,16,.1,.1]],copper,1);
 strand([[7,97,76,2,1],[-1,79,103,3,2],[1,54,120,2,1],[-6,22,122,.88,.55],[-22,1,122,.1,.1]],mid,1);
 strand([[-13,106,79,3,2],[-59,74,103,3,2],[-84,26,103,2.4,1.8],[-91,-22,89,1.4,.8],[-89,-44,83,.1,.1]],mid,1);
 strand([[-52,43,80,5,4],[-65,-8,97,7,4],[-71,-50,92,3,2],[-57,-81,86,.12,.1]],lit,1,.69);
 strand([[25,109,59,4,3],[27,116,32,9,4],[14,117,7,7,4],[9,89,-63,.1,.1]],mid,1);
 strand([[9,82,85,4,3],[20,104,64,8,6],[23,115,39,8,6],[20,119,16,4,3],[11,122,2,.12,.12]],mid,2);
 strand([[3,80,94,2,2],[-2,82,106,5,3],[-18,77,119,2,1],[-41,61,122,.11,.1]],mid,1);
 // Flyaways are shaped tapered hairs, including the exposed crown whorl.
 strand([[14,91,46,8,7],[24,115,48,10,7],[19,126,20,6,4],[5,127,-12,2,1],[-16,119,-31,.1,.1]],copper,2);
 strand([[18,101,55,3,3],[2,123,68,1.45,1.1],[-30,122,68,1.15,.91],[-71,100,58,.97,.74],[-96,70,39,.1,.1]],copper,0,.27);
 strand([[-27,83,90,2.4,1.8],[-68,51,111,2.2,1.45],[-97,-2,90,1.35,1.11],[-102,-45,74,.92,.64],[-92,-65,65,.1,.1]],mid,0,.73);
 strand([[-39,57,101,1.5,1],[-36,19,120,1,1],[-56,-25,116,.82,.62],[-57,-50,117,.76,.69],[-43,-73,113,.1,.1]],mid,0,.68);
 strand([[76,51,-66,2,2],[100,20,-78,1.5,1],[119,16,-91,.86,.72],[132,31,-100,.1,.1]],mid,0,.71);
 strand([[61,29,-73,2,2],[81,-19,-83,2,1],[111,-34,-91,1.1,.87],[125,-25,-107,.1,.1]],mid,0,.58);
 strand([[19,107,43,7,3],[2,116,-30,11,6],[-7,91,-83,13,8],[2,51,-110,13,9],[0,20,-121,5,4],[-6,-22,-117,.1,.1]],mid,1);
 strand([[5,99,68,3,3],[-18,119,73,4,3],[-54,110,68,2,1],[-80,84,51,.17,.14]],lit,0);
 strand([[-15,108,49,1,1],[-62,98,62,1.4,1],[-97,51,34,.9,.7],[-94,10,-5,.1,.1]],lit,0,.54);
 strand([[1,109,30,5,5],[-9,128,26,4,2],[-28,128,38,.11,.1]],lit,0,.55);
}
