import type {Drive} from './drive.ts';
import type {Reception} from './relay.ts';

// A small FM receiver. The click of the squelch and the two identifying
// chirps come from opposite sides depending on the aerial being approached.
// Precompute one short impulse per signal. Muting effects leaves music alone.
type Signal=Reception|'incoming'|'tow'|'give'|'copy'|'clear';
function impulse(ctx:BaseAudioContext,mark:Signal){
 const soft=mark==='incoming'||mark==='copy',good=mark==='lock'||mark==='centre'||mark==='give'||mark==='clear';
 const sample=ctx.sampleRate,seconds=soft?.14:good?.31:.215;
 const buffer=ctx.createBuffer(1,Math.ceil(seconds*sample),sample);
 const channel=buffer.getChannelData(0);
 let random=331,slow=0,quick=0,moving=0;
 const tau=2*Math.PI;
 for(let i=0;i<channel.length;i++){
   const t=i/sample;
   random=(Math.imul(1664525,random)+1013904223)>>>0;
   const n=random/2147483648-1;
   slow+=(n-slow)*.037;quick+=(n-quick)*.34;
   const noise=(quick-slow)*Math.exp(-t*(good?145:18));
   const ping=(delay:number,frequency:number,length:number,slide:number)=>{
     const u=t-delay;
     if(u<0||u>length)return 0;
     const envelope=Math.min(1,u*360,(length-u)*84);
     return Math.sin(tau*(frequency*u+slide*u*u))*envelope*Math.exp(-u*9.4);
   };
   if(mark==='copy'){
     moving=noise*.24+ping(.009,1310,.053,-2260)*.069;
   }else if(mark==='tow'){
     moving=noise*.19+ping(.005,725,.055,3020)*.094+ping(.071,1170,.083,800)*.106;
   }else if(mark==='give'||mark==='clear'){
     moving=noise*.24+ping(.006,1570,.067,-1710)*.111+ping(.081,896,.125,-327)*.13;
     if(mark==='clear')moving+=ping(.177,1850,.104,519)*.114;
   }else if(soft)moving=ping(.006,1560,.067,827)*.058+noise*.12;
   else if(good){
     moving=noise*.19+ping(.005,960,.061,832)*.088+ping(.081,1470,.18,210)*.081;
     if(mark==='centre')moving+=ping(.113,2276,.145,-192)*.049;
   }else{
     moving=noise*.4+ping(.005,603,.124,-1204)*.10;
   }
   channel[i]=moving*Math.min(1,(seconds-t)*58);
 }
 return buffer;
}
export function createReceiver(ctx:BaseAudioContext,out:AudioNode){
 const store=new Map<string,AudioBuffer>(),voices=new Map<AudioBufferSourceNode,StereoPannerNode>();
 let r:Drive['relay'],count=0,armed=-1;
 let pair:Drive['pair'],links=0,reply=-10;
 function play(mark:Signal,lane:number){
   if(!store.has(mark))store.set(mark,impulse(ctx,mark));
   const source=new AudioBufferSourceNode(ctx,{buffer:store.get(mark)!});
   const pan=new StereoPannerNode(ctx,{pan:lane*(mark==='incoming'?.79:.33)});
   source.connect(pan).connect(out);
   voices.set(source,pan);
   source.onended=()=>{source.disconnect();pan.disconnect();voices.delete(source);};
   source.start();
 }
 function update(d:Drive){
   if(d.pair&&d.racing){
     r=undefined;
     const request=d.pair;
     if(pair!==request){
       pair=request;links=pair.hits;reply=pair.wave;return;
     }
     const side=Math.max(-1,Math.min(1,(d.rivalX-d.x)*.33));
     if(links!==pair.hits){
       if(pair.hits===links+1&&d.time-pair.stamp<.31)
         play(!pair.follow?'tow':pair.sets===pair.need?'clear':'give',side);
       links=pair.hits;
     }
     if(pair.wave!==reply){
       if(d.time-pair.wave<.21)play('copy',side);
       reply=pair.wave;
     }
     return;
   }
   pair=undefined;
   if(!d.relay||!d.racing){r=undefined;return;}
   if(r!==d.relay){
      r=d.relay;count=r.log.length;armed=-1;
   }
   if(count!==r.log.length){
     if(r.log.length===count+1&&d.time-r.stamp<.31)play(r.log[count],r.show.gates[count].lane);
     count=r.log.length;
   }
   const gate=r.next;
   if(gate&&armed!==count){
     const to=gate.at-d.distance;
     if(to>36&&to<Math.max(100,d.speed*2.7)){
       play('incoming',gate.lane);armed=count;
     }
   }
 }
 function dispose(){
   for(const [source,pan] of voices){
     source.onended=null;source.stop();source.disconnect();pan.disconnect();
   }
   voices.clear();store.clear();r=undefined;pair=undefined;
 }
 return {update,dispose};
}
