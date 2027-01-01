import {clamp} from '../route.ts';
import type {Drive} from '../drive.ts';
import {descent, ridge, summit, type RidgeRoad, type Turn} from './route.ts';

export type PassRecord={time:number;line:number;best:number;seal:number;splits:number[]};
export const emptyPass=():PassRecord=>({time:0,line:0,best:0,seal:0,splits:[]});
export const stages=[
 {name:'First light',depart:'Breakwater',arrive:'Sunrise Point',clock:'05:01',road:ridge,par:255,silver:225,gold:204,fee:950},
 {name:'Down the wire',depart:'Sunrise Point',arrive:'Breakwater',clock:'05:24',road:descent,par:250,silver:222,gold:200,fee:1100}
] as const;
export type Stage=typeof stages[number];
export type Corner=Turn&{side:number;entry:number;apex:number;pace:number;floor:number;label:string};
export type Verdict='wide'|'scuffed'|'slow'|'apex'|'perfect';
export const sectorPosts=[1500,3000,4500,summit];
export const marks=[0,7,12,16];
export const rank=(stage:Stage,time:number,count:number)=>!time?0:
  time<=stage.gold&&count>=marks[3]?3:time<=stage.silver&&count>=marks[2]?2:time<=stage.par&&count>=marks[1]?1:0;
export const seals=['Open','Bronze','Silver','Gold'];
function note(t:Turn):Corner{
 const side=Math.sign(t.arc),hairpin=Math.abs(t.arc)>=130;
 // The board is an entry speed for a wet, stock Aster. Keep some tyre
 // force in reserve for tightening the line and getting back on the gas.
 const pace=Math.sqrt(t.radius*(hairpin?6:6.4));
 return {...t,side,entry:t.start+.35*t.ease,apex:(t.start+t.end)*.5,pace,floor:pace*.72,
   label:hairpin?'Hairpin':t.radius<100?'Tight':t.radius<135?'Bend':'Sweep'};
}
// Each of the two directions has its own lines, split times and finish. The
// bonus is a driving decision: dive to the inside for more boost or set up
// wide for the next corner. It never changes a recorded time.
export class Rally {
 readonly stage:Stage;
 readonly road:RidgeRoad;
 readonly corners:Corner[];
 splits:number[]=[];
 log:Verdict[]=[];
 inside:Verdict='wide';
 spoiled=false;
 links=0;
 best=0;
 line=0;
 perfect=0;
 stamp=-10;
 tempo=0;
 broadcast=true;
 beat=-10;
 constructor(id:number){
   this.stage=stages[id===1?1:0];
   this.road=this.stage.road;
   this.corners=this.road.turns.map(note);
 }
 copy():Rally{
   return Object.assign(Object.create(Rally.prototype),this,{splits:this.splits.slice(),log:this.log.slice()});
 }
 get next():Corner|undefined{return this.corners[this.log.length];}
 // The next bend is announced separately so an exit never points the
 // wrong way. Avoid hiding a braking call in tightly linked bends.
 following(s:number,v:number){
   const c=this.next,n=this.corners[this.log.length+1];
   if(!c||!n||s<c.apex||n.start-s>Math.max(118,v*3.35))return;
   return n;
 }
 get clean(){return this.line===this.corners.length;}
 get reward(){return this.stage.fee+this.line*34+this.best*28+this.perfect*16;}
 // Aim to finish braking a third of the way into the entry transition.
 // Reserve 8 m/s² on level wet pavement, corrected for the grade ahead.
 // The HUD lights at .22 on this ramp, about .58 s before braking is due.
 warning(s:number,v:number,c=this.next){
   if(!c||s>c.apex||v<c.pace+1.2)return 0;
   const grade=this.road.frame((s+c.entry)*.5).f.y;
   const braking=(v*v-c.pace*c.pace)/(2*(8+9.81*grade));
   return clamp((braking+v*.65-(c.entry-s))/Math.max(5,v*.3));
 }
 step(d:Drive,prev:number,dt:number){
   const split=sectorPosts[this.splits.length];
   if(d.s>=split){
     const t=d.time-dt*clamp((d.s-split)/Math.max(1e-5,d.s-prev));
     this.splits.push(t);
   }
   const c=this.next;
   if(!c||d.s<c.start-12)return;
   if(d.scrape>.01||d.bump>.035)this.spoiled=true;
   if(prev<c.apex&&d.s>=c.apex){
     const u=clamp((d.s-c.apex)/Math.max(1e-5,d.s-prev));
     const x=(d.x-u*d.lateral*dt)*c.side;
     this.inside=d.speed<c.floor?'slow':x<.7?'wide':Math.abs(x-2.5)<.77?'perfect':'apex';
     this.beat=d.time-u*dt;
   }
   if(d.s<c.end-4)return;
   const result=this.spoiled?'scuffed':this.inside;
   this.log.push(result);
   this.stamp=d.time;
   if(result==='perfect'||result==='apex'){
     this.line++;this.links++;
     this.best=Math.max(this.best,this.links);
     if(result==='perfect')this.perfect++;
     const energy=result==='perfect'?.23:.12;
     this.tempo=Math.min(1-d.charge,energy);
     d.charge=clamp(d.charge+energy);
     d.onCue('pass',result==='perfect'?.87:.49,c.side*.5);
   }else{
     this.links=0;this.tempo=0;
   }
   this.spoiled=false;this.inside='wide';
 }
 finish(d:Drive){
   const p=d.profile,old=p.runs[d.id]||emptyPass();
   d.record=!old.time||d.time<old.time;
   const seal=rank(this.stage,d.time,this.line);
   d.won=seal>0;
   d.unlocked=d.won&&!p.runs.some(run=>run.seal>0);
   p.runs[d.id]={
     time:d.record?d.time:old.time, line:Math.max(this.line,old.line),best:Math.max(this.best,old.best),
     seal:Math.max(seal,old.seal),splits:d.record?this.splits.slice():old.splits.slice()
   };
   return d.won?this.reward+240*(seal-1):this.line*34;
 }
}
