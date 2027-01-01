import {cos,ease,lerp,max,min,mix,PI,sin,skin,v,type Pattern,type Bind} from './pattern.ts';
import type {Rig,Arm} from './rig.ts';

// Measured from the wrist crease. Each digit starts on a curved knuckle
// line. The two palm surfaces share four webs and the root of the thumb.
const bases=[77,87,91,87], lengths=[56,72,79,73], spread=[-9,-3,1,6];
const lanes=[-35,-18,1,21,41];
export function hand(m:Pattern,r:Rig,a:Arm){
 const {s,wrist}=a,c=r.cut;
 const root=r.rest[wrist];
 const point=(x:number,y:number,z:number)=>v(root.x+s*x,root.y+y,root.z+z);
 const tint=c.skin;
 const varnish=[0xf4b59b,0xd69c7a,0xedb794,0x824865,0xdda689][c.id];
 const digits=lengths.map((len,k)=>{
  const z=(lanes[k]+lanes[k+1])*.5;
  const at=(t:number)=>point(bases[k]+len*t,0,z+spread[k]*t);
  const joints:number[]=[];
  for(const t of [0,.48,.765]){
   joints.push(r.hinge('finger.'+s+'.'+k+'.'+t,at(t),joints.at(-1)??wrist));
  }
  return joints;
 });
 a.digits=digits;
 const palmRows=[-31,-8,19,39,57,70,76,85];
 const across=palmRows.length-1;
 const side=(top:boolean)=>m.grid(12,across,(i,j)=>{
  const k=min(3,Math.floor(i/3)),f=i/3-k;
  const u=i/12;
  const flare=[26,27,31,35,37,38,38,38][j];
  const lobe=[0,0,4,10,8,3,0,0][j];
  const z=lerp((2*u-1)*flare+lobe*u**4,lerp(lanes[k],lanes[k+1],f),ease(4,7,j));
  const knuckle=lerp(bases[k],bases[min(3,k+1)],max(0,f-.5));
  const start=lerp(knuckle,bases[max(k-1,0)],max(0,.5-f));
  const x=lerp(palmRows[j],start-(across-j)*9,ease(4,7,j));
  const raised=(j===3||j===4)&&i===12;
  const fullness=Math.sqrt(max(0,1-(u*2-1)**2));
  const edge=raised?11:0;
  const y=lerp((top?1:-1)*max(edge,(top?13:15)*fullness)-lobe*u**3*.6,
   (top?1:-1)*(lanes[k+1]-lanes[k])*.495*sin(f*PI),j===across?1:j===across-1?.27:0);
  const b:Bind=x<18?mix(a.elbow,wrist,ease(-30,14,x)):wrist;
  return m.put(point(x,y,z),tint,b,skin,(top?1:.85)*(.88+.12*fullness));
 },top?s<0:s>0,false,'both');
 const dorsal=side(true),palm=side(false);
 for(let j=0;j<=across;j++){
  m.join(dorsal[j][0],palm[j][0]);
  if(j!==3&&j!==4)m.join(dorsal[j][12],palm[j][12]);
 }
 for(let k=1;k<4;k++)m.join(dorsal[across][k*3],palm[across][k*3]);
 for(let k=0;k<4;k++){
  const [one,two,three]=digits[k];
  const wide=(lanes[k+1]-lanes[k])*.5;
  const center=(lanes[k+1]+lanes[k])*.5;
  const steps=[0,.13,.40,.48,.56,.7,.765,.84,.935,.984];
  const radii=[1,.924,.875,.89,.82,.76,.78,.75,.694,.45];
  const rings=m.grid(6,steps.length-1,(i,j)=>{
   if(!j)return i<=3?dorsal[across][k*3+i]:palm[across][k*3+6-i];
   const t=steps[j],angle=i*PI/3;
   const b=t<.2?mix(wrist,one,ease(0,.13,t)):
    t<.63?mix(one,two,ease(.39,.57,t)):mix(two,three,ease(.68,.85,t));
   const y=wide*radii[j]*sin(angle)*1.09-2*t*t;
   const z=center+spread[k]*t-wide*radii[j]*cos(angle);
   const nail=j>=7&&i>0&&i<3;
   return m.put(point(bases[k]+t*lengths[k],y,z),nail?varnish:tint,b,skin,.91+.09*sin(angle));
  },s<0,true,'both');
  const cap=m.put(point(bases[k]+lengths[k],-2,center+spread[k]),tint,three,skin);
  const last=rings[rings.length-1];
  for(let i=0;i<6;i++){
   if(s>0)m.tri(last[i],last[i+1],cap);
   else m.tri(last[i+1],last[i],cap);
  }
 }
 const socket=[dorsal[2][12],dorsal[3][12],dorsal[4][12],dorsal[5][12],palm[4][12],palm[3][12],palm[2][12]];
 const thumb=r.hinge('thumb.'+s,point(41,-5,32),wrist);
 const tip=r.hinge('thumb tip.'+s,point(78,-10,58),thumb);
 digits.push([thumb,tip]);
 const thumbRows=[
  [44,-4,36,22,14],[53,-7,45,17,13],[63,-9,52,12,11],
  [73,-10,57,10.5,10.5],[78,-10,58,10.4,10],[85,-10,61,9.5,9.3],
  [95,-9,63,8.7,8],[100,-8,64,6.3,6]
 ];
 const rings=m.grid(6,thumbRows.length-1,(i,j)=>{
  if(!j)return socket[i];
  const [x,y,z,l,d]=thumbRows[j],t=i*PI/3;
  const slope=lerp(.67,.19,ease(1,6,j));
  const q=point(x-cos(t)*l*slope,y+sin(t)*d,z+cos(t)*l*Math.sqrt(1-slope*slope));
  const b=j===1?mix(wrist,thumb,.62):mix(thumb,tip,ease(3,5,j));
  return m.put(q,j>=5&&i>0&&i<3?varnish:tint,b,skin,.9+.1*sin(t));
 },s>0,true,'both');
 const end=m.put(point(103,-8,65),tint,tip,skin);
 const last=rings[rings.length-1];
 for(let i=0;i<6;i++){
  if(s<0)m.tri(last[i],last[i+1],end);
  else m.tri(last[i+1],last[i],end);
 }
}
