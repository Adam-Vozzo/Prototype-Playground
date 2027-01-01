import { copies,write } from './storage.ts';
import { Drive, FIXED, idle, type Control } from './drive.ts';
import { clamp, route } from './route.ts';

import {summit} from './ridge/route.ts';

const lapKey=(course:number)=>course<0?'lowbeam/best-lap/1':'lowbeam/nami/ghost/1/'+course;
const ticksPerSample=8, sampleSeconds=FIXED*ticksPerSample;
const maxSamples=15*60*10+1;
type Pose={s:number;x:number;yaw:number;roll:number;pitch:number};
const between=(a:number,b:number,k:number)=>a+k*(b-a);

// The longest supported lap uses about 118 KiB on disk. Save the trajectory,
// not input events, so a change to the handling model cannot spoil a record.
export class Lap {
  readonly course:number;
  constructor(course=-1){this.course=course;}
  poses:Pose[]=[];
  duration=0;
  private get finish(){return this.course<0?route.length:summit;}
  // Split times use first arrival, even if a driver later backs up. Only
  // laps with a reversal need a separate monotone distance index.
  private progress?:number[];
  private append(p:Pose){
    if(!this.progress&&p.s<(this.poses.at(-1)?.s??0))this.progress=this.poses.map(v=>v.s);
    if(this.progress)this.progress.push(Math.max(this.progress.at(-1)??0,p.s));
    this.poses.push(p);
  }
  sample(d:Drive){
    if(this.poses.length>=maxSamples || d.time+1e-8<this.poses.length*sampleSeconds)return;
    const {s,x,yaw,roll,pitch}=d;
    this.append({s:Math.max(0,s),x,yaw,roll,pitch});
  }
  at(t:number,out:Pose){
    if(!this.poses.length || t>this.duration || t<0)return false;
    const f=t/sampleSeconds,i=Math.min(Math.floor(f),this.poses.length-1);
    const a=this.poses[i],b=this.poses[i+1]||a,q=f-i;
    // The finish happens inside a physics tick, usually between the last
    // two 15 Hz samples. Interpolate the unsampled tail to the line using
    // the same crossing time as the HUD and retain the final body pose.
    const tail=this.duration-i*sampleSeconds;
    out.s=a===b&&tail>0?between(a.s,this.finish,clamp((t-i*sampleSeconds)/tail)):between(a.s,b.s,q);
    out.x=between(a.x,b.x,q);
    out.yaw=between(a.yaw,b.yaw,q);out.roll=between(a.roll,b.roll,q);out.pitch=between(a.pitch,b.pitch,q);
    return true;
  }
  timeAt(s:number){
    if(!this.poses.length||s<=0)return 0;
    if(s>=this.finish)return this.duration;
    let lo=0,hi=this.poses.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if((this.progress?.[mid]??this.poses[mid].s)<s)lo=mid;else hi=mid;
    }
    const a=this.poses[lo].s,b=this.poses[hi].s;
    if(s>b&&hi===this.poses.length-1)return between(hi*sampleSeconds,this.duration,clamp((s-b)/Math.max(.001,this.finish-b)));
    return (lo+clamp((s-a)/Math.max(.001,b-a)))*sampleSeconds;
  }
  pack(){
    const bytes=new Uint8Array(this.poses.length*10);
    const data=new DataView(bytes.buffer);
    let at=0;
    for(const p of this.poses){
      data.setUint32(at,Math.round(p.s*100));
      data.setInt16(at+4,Math.round(p.x*1000));
      data.setInt16(at+6,Math.round(p.yaw*10000));
      data.setInt8(at+8,Math.round(p.roll*2000));
      data.setInt8(at+9,Math.round(p.pitch*2000));
      at+=10;
    }
    let str='';
    for(let i=0;i<bytes.length;i+=4096)str+=String.fromCharCode(...bytes.subarray(i,i+4096));
    return JSON.stringify([this.duration,btoa(str)]);
  }
  static unpack(str:string,best:number,course=-1){
    const length=course<0?route.length:summit,delta=course<0?6.42:7.25;
    try{
      if(str.length>140000||!(best>0&&best<=600))return;
      const [duration,encoded]=JSON.parse(str);
      if(duration!==best || typeof encoded!=='string')return;
      const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
      const count=bytes.length/10;
      if(!Number.isInteger(count)||count<2||count>maxSamples||Math.abs(count-duration/sampleSeconds)>1.01)return;
      const data=new DataView(bytes.buffer),lap=new Lap(course);
      let last=0;
      for(let i=0;i<bytes.length;i+=10){
        const s=data.getUint32(i)/100,x=data.getInt16(i+4)/1000,yaw=data.getInt16(i+6)/10000;
        // Up to 12.6 m/s in reverse, plus inside-line curvature (4/3)
        // and a centimetre of rounding at either end of a sample.
        if(last-s>1.14||s-last>delta||s>length+1||Math.abs(x)>(course<0?5.54:3.79)||Math.abs(yaw)>1)return;
        last=s;
        lap.append({s,x,yaw,roll:data.getInt8(i+8)/2000,pitch:data.getInt8(i+9)/2000});
      }
      if(last<length-delta||lap.poses[0].s>.01)return;
      lap.duration=duration;
      return lap;
    }catch{ return; }
  }
  static best(time:number,course=-1){
    for(const raw of copies(lapKey(course))){
      const lap=Lap.unpack(raw,time,course);
      if(lap)return lap;
    }
  }
  save(){
    if(this.duration>600)return false;
    return write(lapKey(this.course),this.pack())!=='none';
  }
}

const group=240,maxGroups=90;
type Section={world:Drive;inputs:Control[];edits?:Map<number,Drive>};
// Keep two-second checkpoints and the exact commands between each pair.
// Even a long free drive takes bounded memory and seeks at most 239 steps.
export class Tape {
  private parts:Section[]=[];
  private ticks=0;
  private playhead=-1;
  private copy:Drive|undefined;
  private last=idle();
  private highlight=0;
  private best=0;
  get seconds(){return this.ticks*FIXED;}
  get position(){return Math.max(0,this.playhead*FIXED);}
  get start(){return Math.max(0,this.highlight?this.highlight-4:this.seconds-13);}
  get available(){return this.ticks>120;}
  record(d:Drive,input:Control){
    if(!d.racing)return;
    if(this.ticks%group===0){
      if(this.parts.length===(d.mode==='cruise'?maxGroups:300)){
        this.parts.shift();this.ticks-=group;
        this.highlight=Math.max(0,this.highlight-group*FIXED);
        if(!this.highlight)this.best=0;
      }
      this.parts.push({world:d.snapshot(),inputs:[]});
    }
    const m=this.last;
    if(input.steer!==m.steer||input.gas!==m.gas||input.brake!==m.brake||input.hand!==m.hand||input.boost!==m.boost||input.wet!==m.wet||input.response!==m.response)this.last={...input};
    this.parts[this.parts.length-1].inputs.push(this.last);
    this.ticks++;
    if(d.streak>this.best){this.best=d.streak;this.highlight=this.seconds;}
  }
  // Map choices and workshop visits are not steering commands. Capture
  // their result once at that tick, including the restored traffic state.
  mark(d:Drive){
    const part=this.parts.at(-1);
    if(!part)return;
    (part.edits??=new Map()).set(part.inputs.length,d.snapshot());
    this.copy=undefined;
  }
  seek(time:number,events?:Drive['onCue']){
    if(!this.ticks)throw Error('Replay is empty');
    const end=clamp(Math.round(time/FIXED),0,this.ticks);
    const part=Math.min(Math.floor(end/group),this.parts.length-1);
    // Skip the checkpoint when playing straight through a boundary. This
    // preserves the image history held by the camera and the spray renderer.
    const reset=!this.copy||end<this.playhead||end-this.playhead>group;
    if(reset){
      this.copy=this.parts[part].world.snapshot();this.playhead=part*group;
    }
    let view=this.copy!;
    const cue=(!reset&&events)?events:()=>{};
    view.onCue=cue;
    while(this.playhead<end){
      const i=this.playhead++,part=this.parts[Math.floor(i/group)];
      view.step(part.inputs[i%group]);
      const edit=part.edits?.get(i%group+1);
      if(edit){view=edit.snapshot();view.onCue=cue;}
    }
    this.copy=view;
    return view;
  }
}
