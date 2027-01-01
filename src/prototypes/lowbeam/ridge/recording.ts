import {cloneBuild,models,type Car,type Contents} from '../chassis.ts';
import {Drive,FIXED,newProfile,type Cue} from '../drive.ts';
import {clamp,mod} from '../route.ts';
import {copies,write} from '../storage.ts';
import {summit} from './route.ts';

// Keep a developed print alongside the PB ghost. A print has enough state
// to drive all the real cameras, motor and moving parts without simulating
// another race. It remains playable across tuning or physics changes.
// Six physics steps per frame. A two-minute print is 125 KiB in storage.
const rate=20, step=1/rate, stride=40, maxTime=600;
const frames=rate*maxTime+1,turn=Math.PI*2;
const key=(course:number)=>'lowbeam/nami/print/1/'+course;
const cues:Cue[]=['shift','pass','hit','scrape','boost'];
type Event=[number,number,number,number];
type Trim=Contents&{car:Car};
type Header={course:number;seconds:number;car:Trim;start:number;events:Event[]};
const bytes=['gas','brake','grip','slide','push','flash','shake','scrape','wearLeft','wearRight','wearNose','charge','heat'] as const;
const unit=(v:number)=>Math.round(clamp(v)*255);

export class Recorder {
 private data=new DataView(new ArrayBuffer(frames*stride));
 private count=0;
 private start=0;
 private events:Event[]=[];
 // Tyres can spin more than twice between two exposures. Count turns at
 // physics rate so slow motion never reverses the tread, even on a hit.
 private last=[0,0,0,0];
 private turns=[0,0,0,0];
 cue(time:number,kind:Cue,strength:number,pan:number){
   const id=cues.indexOf(kind);
   if(id>=0&&this.events.length<4096&&time<=maxTime){
     this.events.push([Math.round(time/FIXED),id,unit(strength),Math.round(clamp(pan,-1,1)*127)]);
   }
 }
 sample(d:Drive,final=false){
   if(this.count>=frames||d.time>maxTime)return;
   const angles=d.angles.radians;
   for(let i=0;i<4;i++){
     // A wheel moves less than half a turn in one 120 Hz tick, even
     // in top gear. Count wraps in either direction, including negative
     // remainders from the wheel integrator when backing up.
     const phase=mod(angles[i],turn);
     if(Math.abs(phase-this.last[i])>Math.PI)this.turns[i]++;
     this.last[i]=phase;
   }
   if(!final&&d.time+1e-8<this.count*step)return;
   if(!this.count)this.start=d.clock;
   const k=this.count++*stride,b=this.data;
   b.setUint32(k,Math.round(Math.min(summit,d.s)*1000));
   b.setInt16(k+4,Math.round(d.x*4000));
   b.setInt16(k+6,Math.round(d.yaw*20000));
   b.setInt8(k+8,Math.round(d.roll*2000));
   b.setInt8(k+9,Math.round(d.pitch*2000));
   b.setUint16(k+10,Math.round(d.speed*256));
   b.setInt16(k+12,Math.round(d.lateral*400));
   b.setUint16(k+14,Math.round(d.revs*4));
   b.setInt8(k+16,Math.round(clamp(d.steer,-1,1)*127));
   // The spare gear code zero means reverse. Positive forward gears
   // and the 40-byte frame size stay compatible with earlier recordings.
   b.setUint8(k+17,(d.reverse?0:d.gear)|(d.hot?8:0)|(d.side>0?16:0)|(Math.round((1-d.angles.rearRolling)*7)<<5));
   for(let i=0;i<bytes.length;i++)b.setUint8(k+18+i,unit(d[bytes[i]]));
   b.setUint8(k+31,unit(d.rotors.front.glow));b.setUint8(k+32,unit(d.rotors.rear.glow));
   let spin=0;
   for(let i=0;i<4;i++){
     b.setUint8(k+33+i,unit(this.last[i]/turn));
     spin|=this.turns[i]<<(2*i);
     this.turns[i]=0;
   }
   b.setUint8(k+37,spin);
   b.setUint8(k+38,unit(d.shift/.15));b.setUint8(k+39,unit(d.bump));
 }
 pack(d:Drive){
   if(!d.rally||!this.count||d.time>maxTime)return;
   this.sample(d,true);
   const meta:Header={course:d.id,seconds:d.time,car:{...cloneBuild(d.profile),car:d.car},start:this.start,events:this.events};
   const raw=new Uint8Array(this.data.buffer,0,this.count*stride);
   let text='';
   for(let i=0;i<raw.length;i+=4096)text+=String.fromCharCode(...raw.subarray(i,i+4096));
   return JSON.stringify([meta,btoa(text)]);
 }
 save(d:Drive){
   const text=this.pack(d);
   return text?write(key(d.id),text):'none';
 }
}

const integer=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max;
function validBuild(t:Trim){
 return t&&integer(t.car,2)&&integer(t.wing,3)&&integer(t.rims,2)&&integer(t.paint,0xffffff)&&
   integer(t.livery,2)&&typeof t.plate==='string'&&/^\d{4}$/.test(t.plate)&&
   Array.isArray(t.upgrades)&&t.upgrades.length===3&&t.upgrades.every(x=>integer(x,3));
}

export class PassFilm {
 readonly seconds:number;
 readonly available=true;
 readonly start=0;
 readonly view:Drive;
 position=0;
 private data:DataView;
 private meta:Header;
 private nextCue=0;
 private constructor(meta:Header,data:DataView){
   this.meta=meta;this.seconds=meta.seconds;this.data=data;
   const profile={...newProfile(),...cloneBuild(meta.car),car:meta.car.car};
   const d=this.view=new Drive(profile,meta.course,'ridge');
   d.countdown=0;d.waiting=false;
   this.seek(0);
 }
 static best(seconds:number,course:number){
   if(!seconds)return;
   for(const text of copies(key(course))){
     const reel=PassFilm.unpack(text,seconds,course);
     if(reel)return reel;
   }
 }
 static unpack(text:string,seconds:number,course:number){
   try{
     if(!integer(course,1)||!(seconds>=50&&seconds<=maxTime)||text.length>780000)return;
     const [meta,encoded]=JSON.parse(text) as [Header,string];
     if(meta.seconds!==seconds||meta.course!==course||!validBuild(meta.car))return;
     if(!Number.isFinite(meta.start)||meta.start<0||meta.start>86400*31)return;
     if(!Array.isArray(meta.events)||meta.events.length>4096||typeof encoded!=='string'||encoded.length>640056)return;
     let prior=0;
     for(const [when,id,gain,pan] of meta.events){
       if(!integer(when,seconds/FIXED+1)||when<prior||!integer(id,cues.length-1)||!integer(gain,255)||!integer(pan+127,254))return;
       prior=when;
     }
     const a=atob(encoded);
     const n=a.length/stride;
     if(!Number.isInteger(n)||n>frames||n!==Math.ceil(seconds*rate-1e-7)+1)return;
     const data=new DataView(new ArrayBuffer(a.length));
     for(let i=0;i<a.length;i++)data.setUint8(i,a.charCodeAt(i));
     let distance=0;
     const body=models[meta.car.car];
     for(let i=0;i<a.length;i+=stride){
       const s=data.getUint32(i),gear=data.getUint8(i+17)&7;
       // Allow 12.6 m/s backwards including the maximum inside-line
       // correction. On a gear change the previous frame may still be R.
       const reversing=!gear||i>0&&!(data.getUint8(i-stride+17)&7);
       if((!i&&s!==0)||distance-s>(reversing?850:0)||s>summit*1000||s-distance>5600)return;
       if(Math.abs(data.getInt16(i+4))>3.79*4000||Math.abs(data.getInt16(i+6))>21000)return;
       if(data.getUint16(i+10)>Math.round((gear?body.limit:12.6)*256)||data.getUint16(i+14)>38000||gear>=body.gears.length)return;
       distance=s;
     }
     if(distance!==summit*1000)return;
     return new PassFilm(meta,data);
   }catch{return;}
 }
 seek(time:number,play?:Drive['onCue']){
   const t=clamp(time,0,this.seconds),d=this.view,b=this.data;
   const last=b.byteLength/stride-1;
   const i=Math.min(Math.floor(t*rate),last-1);
   const a=i*stride,h=a+stride;
   const q=clamp((t-i*step)/((i+1===last?this.seconds:(i+1)*step)-i*step));
   const mix=(x:number,y:number)=>x+q*(y-x);
   const byte=(offset:number)=>mix(b.getUint8(a+offset),b.getUint8(h+offset))/255;
   const small=(offset:number)=>mix(b.getInt8(a+offset),b.getInt8(h+offset));
   const signed=(offset:number)=>mix(b.getInt16(a+offset),b.getInt16(h+offset));
   d.time=t;d.clock=this.meta.start+t;
   d.s=mix(b.getUint32(a),b.getUint32(h))/1000;
   d.x=signed(4)/4000;d.yaw=signed(6)/20000;
   d.roll=small(8)/2000;d.pitch=small(9)/2000;
   d.speed=mix(b.getUint16(a+10),b.getUint16(h+10))/256;
   d.lateral=signed(12)/400;d.revs=mix(b.getUint16(a+14),b.getUint16(h+14))/4;
   d.steer=small(16)/127;
   const flags=b.getUint8((q<.5?a:h)+17);
   // Legacy recordings leave the top three bits at zero (rear tyres free).
   d.angles.rearRolling=1-mix(b.getUint8(a+17)>>5,b.getUint8(h+17)>>5)/7;
   d.reverse=!(flags&7);d.gear=(flags&7)||1;d.hot=!!(flags&8);d.side=flags&16?1:-1;
   for(let j=0;j<bytes.length;j++)d[bytes[j]]=byte(18+j);
   d.rotors.front.skin=870*byte(31);d.rotors.rear.skin=870*byte(32);
   const spin=b.getUint8(h+37),sign=(b.getUint8(h+17)&7)?1:-1;
   for(let j=0;j<4;j++){
     const begin=b.getUint8(a+33+j)/255,end=b.getUint8(h+33+j)/255+sign*((spin>>(2*j))&3);
     d.angles.radians[j]=mod(mix(begin,end),1)*turn;
   }
   d.shift=byte(38)*.15;d.bump=byte(39);
   // A seek, even one that skips many corners, never plays old hits.
   const events=this.meta.events;
   const live=play&&t>this.position&&t-this.position<=.24;
   if(t<this.position)this.nextCue=0;
   while(this.nextCue<events.length&&events[this.nextCue][0]*FIXED<=t){
     const [,id,strength,pan]=events[this.nextCue++];
     if(live)play(cues[id],strength/255,pan/127);
   }
   this.position=t;
   return d;
 }
}
