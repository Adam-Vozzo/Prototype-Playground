import {phoneFoley,type PhoneCue} from './identity/foley.ts';
import {serviceCue} from './freeway/foley.ts';
import {oncoming} from './freeway/road-sound.ts';
import {createPassSound} from './ridge/sound/index.ts';
import {createReceiver} from './receiver.ts';
import {createMeetAudio,type MeetCue,type MeetSoundState} from './meet-audio/index.ts';
import {local,van} from './meet/layout.ts';
import {createBayAudio,type BayAudioState,type BayCue} from './bay-audio/index.ts';
import { createAudio } from '../../lib/audio.ts';
import { createPursuit } from './engine-audio/pursuit.ts';
import { createMotor } from './engine-audio/index.ts';
import { clamp, route, smooth } from './route.ts';
import type { Drive, Cue } from './drive.ts';
import type { Options } from './world.ts';
import ferry from './last-ferry.mp3?url';
import signalSong from './glass-signal.mp3?url';
import openSong from './open-channel.mp3?url';
import sunward from './sunward.mp3?url';
import highWater from './high-water.mp3?url';

const sources=[ferry,signalSong,openSong,highWater,sunward];
export const stations=['Last Ferry','Glass Signal','Open Channel','High Water','Sunward'];
const rack=local(van,0,2.09);
type Rooftop=MeetSoundState&{station:number};

function radio(ctx:AudioContext,out:AudioNode){
 // Media elements stream the compressed tracks on demand. Keeping the
 // station faders independent allows retuning while holding open throttle.
 const band=new BiquadFilterNode(ctx,{type:'lowpass',frequency:2200,Q:.54});
 const bass=new BiquadFilterNode(ctx,{type:'lowshelf',frequency:120,gain:0});
 const air=new BiquadFilterNode(ctx,{type:'highshelf',frequency:5200,gain:0});
 const amp=new GainNode(ctx,{gain:0});
 const pan=new StereoPannerNode(ctx,{pan:0});
 const meter=new AnalyserNode(ctx,{fftSize:1024,smoothingTimeConstant:.34,minDecibels:-85,maxDecibels:-9});
 const bins=new Float32Array(meter.frequencyBinCount);
 const lamps={power:0,bass:0,mid:0,air:0};
 band.connect(bass).connect(air).connect(amp).connect(pan).connect(out);
 // Measure before the distance filter. A listener walking away from the
 // speaker shouldn't make its lights dim or change the woofer excursion.
 function level(lo:number,hi:number,threshold:number){
   const scale=meter.fftSize/ctx.sampleRate;
   let peak=-120;
   for(let k=Math.max(1,Math.round(lo*scale));k<=Math.min(bins.length-1,Math.round(hi*scale));k++)peak=Math.max(peak,bins[k]);
   return clamp((peak+threshold)/28);
 }
 function read(dt:number,audible:boolean){
   meter.getFloatFrequencyData(bins);
   const fall=1-Math.exp(-dt*9),rise=1-Math.exp(-dt*48);
   const step=(x:number,y:number)=>x+((audible?y:0)-x)*(y>x?rise:fall);
   lamps.bass=step(lamps.bass,level(38,145,47)**2);
   lamps.mid=step(lamps.mid,level(214,2000,54)**2);
   lamps.air=step(lamps.air,level(4100,13000,65)**2);
   lamps.power=step(lamps.power,1);
   return lamps;
 }
 const decks=sources.map(src=>{
   const sound=new Audio();
   sound.preload='none';sound.loop=true;sound.src=src;
   const gain=new GainNode(ctx,{gain:0});
   const node=ctx.createMediaElementSource(sound);
   node.connect(gain).connect(band);gain.connect(meter);
   return {sound,gain,node,muted:0};
 });
 let current=-1;
 function play(station:number,volume:number){
   const t=ctx.currentTime;
   if(current!==station){
     for(const [i,deck] of decks.entries()){
       const fader=deck.gain.gain;
       fader.cancelScheduledValues(t);
       fader.setTargetAtTime(i===station?1:0,t,.071);
       deck.muted=i===station?0:t+.45;
     }
     current=station;
   }
   const deck=decks[current];
   if(deck.sound.paused&&volume>0)void deck.sound.play().catch(()=>{});
 }
 function update(t:number,menu:boolean,d:Drive,opt:Options,tunnel:number,onFoot:boolean,roof:Rooftop|null,dt:number){
   const preset=roof?.station??(d.rally?.broadcast?4:opt.station);
   if(current!==preset)play(preset,opt.music);
   for(const deck of decks)if(!deck.sound.paused&&((deck.muted&&deck.muted<t)||opt.music===0))deck.sound.pause();
   if(roof){
     const dx=rack.x-roof.x,dz=rack.z-roof.z;
     const dist=Math.max(1,Math.hypot(dx,dz,roof.height-1.12));
     const cone=clamp((.58-(dx*Math.sin(van.yaw)+dz*Math.cos(van.yaw))/dist)*.72);
     const near=1/(1+.31*Math.max(0,dist-2.45));
     const right=(dx*Math.cos(roof.yaw)+dz*Math.sin(roof.yaw))/dist;
     const facing=(dx*Math.sin(roof.yaw)-dz*Math.cos(roof.yaw))/dist;
     pan.pan.setTargetAtTime(right*.91,t,.044);
     amp.gain.setTargetAtTime(opt.music*(.045+1.12*near)*(.74+.26*cone),t,.053);
     band.frequency.setTargetAtTime(800+17600*near*(.14+.86*cone)*(.73+.27*facing),t,.084);
     bass.gain.setTargetAtTime(2.2+1.7*(1-near),t,.12);
     air.gain.setTargetAtTime(-1.6*(1-cone),t,.1);
     return read(dt,!!opt.music);
   }
   pan.pan.setTargetAtTime(0,t,.061);
   const rush=clamp(d.speed/70);
   const rev=menu?0:clamp((d.revs-2200)/5100);
   // The engine is strongest in the middle. Let the bass and hats lift past
   // it as the car accelerates, with a short duck on hard contact.
   amp.gain.setTargetAtTime(opt.music*(onFoot?.37:menu?.86:1.18+.22*rush)*(1-d.flash*.33),t,.095);
   const r=d.relay;
   const fade=r&&r.last>=0&&(r.log[r.last]==='miss'||r.log[r.last]==='slow')?clamp((.89-d.time+r.stamp)*2.1):0;
   band.frequency.setTargetAtTime(menu?2900:(12800+rev*5100-tunnel*1300)*(1-.886*fade),t,.105);
   bass.gain.setTargetAtTime(1.7*rev,t,.12);
   air.gain.setTargetAtTime(1.9*rev,t,.14);
 }
 function pause(){for(const deck of decks)deck.sound.pause();}
 function dispose(){
   pause();
   for(const {sound,node,gain} of decks){
     sound.removeAttribute('src');sound.load();node.disconnect();gain.disconnect();
   }
   band.disconnect();bass.disconnect();air.disconnect();amp.disconnect();pan.disconnect();meter.disconnect();
 }
 return {play,update,pause,dispose};
}

export function soundtrack(opt:Options,signal:AbortSignal){
 let ctx:AudioContext|undefined,motor:ReturnType<typeof createMotor>|undefined,receiver:ReturnType<typeof radio>|undefined;
 let beeps:ReturnType<typeof createReceiver>|undefined;
 let localStation:number|undefined,deck:ReturnType<typeof createMeetAudio>|undefined;
 let sounds:ReturnType<typeof createBayAudio>|undefined,room:GainNode;
 let phone:ReturnType<typeof phoneFoley>|undefined;
 let pass:ReturnType<typeof createPassSound>|undefined;
 const mountain={s:0,down:false,x:0,speed:0,clock:0,wet:0,cabin:false,brake:0,slide:0,car:0};
 let engine:GainNode,other:ReturnType<typeof createPursuit>|undefined;
 let stopped=false,enabled=false,unavailable=false,car=0;
 function wake() {
  if(signal.aborted||unavailable)return;
  try{
   if(!ctx){
     ctx=createAudio(signal);
     const limiter=new DynamicsCompressorNode(ctx,{threshold:-6,knee:6,ratio:5,attack:.003,release:.16});
     limiter.connect(ctx.destination);
     room=new GainNode(ctx,{gain:opt.mix});
     room.connect(limiter);sounds=createBayAudio(ctx,room);deck=createMeetAudio(ctx,room);
     engine=new GainNode(ctx,{gain:0});
     const tone=new BiquadFilterNode(ctx,{type:'peaking',frequency:950,Q:.82,gain:-1.95});
     engine.connect(tone).connect(limiter);
     motor=createMotor(ctx,engine);
     receiver=radio(ctx,limiter);
   }
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
   receiver?.play(localStation??opt.station,opt.music);
   stopped=false;enabled=true;
  }catch{unavailable=true;}
 }
 function suspend() {
   stopped=true;phone?.cancel();receiver?.pause();
   if(ctx&&ctx.state==='running')void ctx.suspend().catch(()=>{});
 }
 function update(dt:number,d:Drive,menu:boolean,rain?:number,menuCar=d.profile.car,bay:BayAudioState|null=null,roof:Rooftop|null=null){
   localStation=roof?.station??(d.rally?.broadcast?4:undefined);
   if(!ctx||!motor||stopped)return;
   const chosen=menu?menuCar:d.car;
   if(chosen!==car){
     motor.dispose();car=chosen;motor=createMotor(ctx,engine,car===2?'tobi':car===1);
   }
   const t=ctx.currentTime;
   const tunnel=(d.road??route).enclosure(d.s);
   engine.gain.setTargetAtTime(opt.mix*(bay||roof?0:menu?.25:.92),t,.067);
   room.gain.setTargetAtTime(opt.mix,t,.029);
   sounds?.update(dt,bay);
   deck?.update(dt,roof);
   if(!menu&&d.rally&&opt.mix>0){
     pass??=createPassSound(ctx,room);
     mountain.s=d.rally.road.world(d.s);mountain.down=d.rally.road.descending;
     mountain.x=d.x;mountain.speed=d.speed;mountain.clock=d.clock;mountain.wet=opt.wet;
     mountain.cabin=opt.cam===2;mountain.brake=d.brake;mountain.slide=d.slide;mountain.car=d.car;
     pass.update(dt,mountain);
   }else pass?.update(dt,null);
   const track=receiver?.update(t,menu,d,opt,tunnel,!!bay,roof,dt);
   if(roof)return track;
   if(!menu&&d.mode==='duel'&&opt.mix>0)other??=createPursuit(ctx,engine);
   other?.update(d,opt.cam===2,opt.wet,!menu&&opt.mix>0);
   if(!menu&&(d.relay||d.pair)&&opt.mix>0)(beeps??=createReceiver(ctx,engine)).update(d);
   motor.update(dt,{rpm:menu?950:d.revs,speed:menu?0:d.speed,throttle:menu?0:d.gas,brake:menu?0:d.brake,
    boost:menu?0:d.push,slip:menu?0:clamp(d.slide+.22*(1-d.grip)),tunnel,gear:d.reverse?-1:d.gear,cockpit:opt.cam===2&&!menu,
    oncoming:!menu&&opt.mix>0&&d.freeway?oncoming(d,tunnel):undefined,
    wet:menu?0:opt.wet,rain:menu?0:rain??smooth((opt.wet-.85)/.15)*(1-tunnel)});
 }
 function cue(kind:Cue,strength:number,pan:number){motor?.cue(kind,strength,pan);}
 function handset(c:PhoneCue){
   if(c.kind==='key'&&(!enabled||stopped))wake();
   if(ctx&&enabled&&!stopped&&opt.mix)(phone??=phoneFoley(ctx,room)).cue(c);
 }
 function service(job:'fuel'|'repair'){
   if(ctx&&enabled&&!stopped&&opt.mix)serviceCue(ctx,room,job);
 }
 function foley(kind:BayCue){if(enabled&&!stopped)sounds?.cue(kind);}
 function meet(kind:MeetCue){if(enabled&&!stopped)deck?.cue(kind);}
 function dispose(){stopped=true;phone?.cancel();pass?.dispose();deck?.dispose();sounds?.dispose();room?.disconnect();receiver?.dispose();motor?.dispose();other?.dispose();beeps?.dispose();}
 return {wake,update,cue,foley,meet,service,handset,dispose,suspend,get active(){return enabled&&!stopped;}};
}
