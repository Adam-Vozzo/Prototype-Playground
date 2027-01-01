import {eyeY} from './cut.ts';
import {armPrint,twill} from './dye.ts';
import {alloy,cos,ease,fabric,knit,max,nylon,PI,pow,sin,v,type Pattern,type Strand} from './pattern.ts';
import type {Rig} from './rig.ts';

// Both caps sit low over the occiput. The watch cap has a doubled rib band,
// the courier's six-panel cap has a downturned bill, lining and bound edge.
export function cap(m:Pattern,r:Rig){
 const {cut:c,head}=r;
 const watch=c.id===1,band=watch?c.yoke:0x282a2f;
 const sections=watch?[
  [10,76,104],[9,86,116],[12,89,121],[18,90,121],[49,91,120],
  [53,90,119],[55,85,115],[52,84,114],[77,83,108],[99,78,99],
  [117,65,79],[130,46,53],[137,23,26]
 ]:[
  [11,75,105],[10,83,111],[15,86,114],[20,86,115],[32,86,115],[45,85,114],
  [57,84,109],[74,81,104],[91,78,95],[109,68,78],[123,55,59],[131,35,37],[135,17,19]
 ];
 const point=(a:number,j:number,pad=0)=>{
  const [y,w,d]=sections[j];
  const fullness=watch?1.3*cos(6*a)*ease(6,10,j):1.8*cos(6*a);
  return v((w+pad+fullness)*sin(a)*c.face,
   eyeY+y+(watch?18:15)*cos(a)*(1-ease(5,11,j)),
   4+(d+pad+fullness)*cos(a)-11*ease(6,12,j));
 };
 const n=36;
 const crown=m.grid(n,sections.length-1,(i,j)=>{
  const t=i/n;
  const bright=watch?(.89+.1*cos(t*PI*14)):1-.17*cos(t*PI*12);
  const shade=j<2?.62:j===6?.69:bright;
  const colour=watch&&j>6?0x344369:band;
  return m.put(point(t*2*PI,j),colour,head,watch?knit:fabric,shade,
   watch&&j<6?armPrint(t,.95+j*.009):twill(t,j/12));
 },false,true,'both');
 const tip=m.put(v(0,eyeY+(watch?139:136),-7),band,head,knit,.8,twill(.5,1));
 const last=crown[crown.length-1];
 for(let i=0;i<n;i++)m.tri(last[i],last[i+1],tip);
 if(watch){
  for(const [lo,hi,col] of [[0,4,c.tape],[1,3,c.shell]]){
   m.grid(hi-lo,1,(i,j)=>{
    const p=point(.49+(lo+i)*.077,j+3,lo?3.2:2.3);
    if(lo)p.y+=j?-8:8;
    return m.put(p,col,head,fabric);
   });
  }
  return;
 }
 for(let k=0;k<6;k++){
  const a=k*PI/3;
  const stitch:Strand[]=[];
  for(let j=3;j<13;j++)stitch.push([point(a,j,1),1.28]);
  m.sweep(stitch,v(cos(a),0,-sin(a)),k?0x5d5952:c.shell,head,fabric,4);
 }
 const lip=(u:number,t:number,y=0)=>{
  const a=u*1.22;
  const width=(84+9*t)*c.face;
  return v(width*sin(a),eyeY+18+18*cos(a)-8*t-7*t*u*u+y,
   4+114*cos(a)+(86-13*u*u)*t*pow(max(.01,1-u*u),.36));
 };
 for(const underside of [false,true]){
  m.grid(18,4,(i,j)=>{
   const u=i/9-1;
   return m.put(lip(u,j/4,underside?-5:0),underside?c.yoke:c.shell,head,fabric,.98,twill(i/18,j/4));
  },!underside,false,'both');
 }
 const edging:Strand[]=[];
 for(let i=0;i<=18;i++)edging.push([lip(i/9-1,1,-2.5),2.95]);
 m.sweep(edging,v(0,1),c.lining,head,nylon,5);
 // Centre-front stitched waypoint and the top rivet.
 m.grid(6,3,(i,j)=>{
  const t=(i-3)*.065;
  return m.put(point(t,j+5,2.1),c.shell,head,fabric);
 });
 m.sweep([[v(0,eyeY+133,-7),7],[v(0,eyeY+138,-7),6],[v(0,eyeY+140,-7),2]],v(1),c.accent,head,alloy,8);
}
