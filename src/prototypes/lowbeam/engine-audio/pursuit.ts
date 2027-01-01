import type { Drive } from '../drive.ts';
import { clamp, route, smooth } from '../route.ts';
import { buffers, referenceRpm } from './buffers.ts';

// Location is relative to the driver's seat, independent of chase framing.
// For signed forward separation z, positive radial velocity points towards
// the front of the player. The two velocities are relative to the air.
export function approach(x:number,z:number,listener:number,source:number){
  const radius=Math.sqrt(2.25+x*x+z*z);
  const bearing=z/radius;
  const ratio=clamp((343+listener*bearing)/(343+source*bearing),.74,1.34);
  const pan=.91*x/Math.sqrt(x*x+3.2+z*z*.08);
  const level=(1-smooth((radius-62)/42))/(1+Math.pow(radius/11,1.36));
  return {radius,bearing,ratio,pan,level};
}

// The Orca has a shorter, brighter exhaust than the Aster. A single source
// drives the two phase-locked collector and induction stems. The bank is
// shared with the player's motor and carries no additional audio files.
export function createPursuit(ctx:BaseAudioContext,output:AudioNode){
  const bank=buffers(ctx,true);
  const crank=new AudioBufferSourceNode(ctx,{buffer:bank.crank,playbackRate:.34,loop:true});
  const split=crank.connect(ctx.createChannelSplitter(2));
  const pipe=new BiquadFilterNode(ctx,{type:'peaking',frequency:260,gain:4,Q:1.14});
  const intake=new BiquadFilterNode(ctx,{type:'bandpass',frequency:1300,Q:.74});
  const gas=new GainNode(ctx,{gain:0});
  const breath=new GainNode(ctx,{gain:0});
  const body=new BiquadFilterNode(ctx,{type:'highpass',frequency:68,Q:-.55});
  split.connect(pipe,0);split.connect(intake,1);
  pipe.connect(gas).connect(body);
  intake.connect(breath).connect(body);
  const road=new AudioBufferSourceNode(ctx,{buffer:bank.noise,playbackRate:1.17,loop:true});
  const side=new BiquadFilterNode(ctx,{type:'bandpass',frequency:1550,Q:.83,channelCountMode:'explicit',channelCount:1});
  const hiss=new GainNode(ctx,{gain:0});
  road.connect(side).connect(hiss).connect(body);
  const distance=new BiquadFilterNode(ctx,{type:'lowpass',frequency:2800,Q:-1});
  const amp=new GainNode(ctx,{gain:0});
  const direct=new StereoPannerNode(ctx);
  body.connect(distance).connect(amp).connect(direct).connect(output);
  // A short return from the opposite wall follows the pass into the covered
  // sections. A delayed mono send costs less than another stereo convolution.
  const slap=new DelayNode(ctx,{delayTime:.064,maxDelayTime:.1});
  const wall=new GainNode(ctx,{gain:0});
  const bounce=new StereoPannerNode(ctx);
  amp.connect(slap).connect(wall).connect(bounce).connect(output);
  crank.start(0,.513);road.start(0,.643);
  let audible=false,done=false;
  function update(d:Drive,cabin:boolean,wet:number,enabled:boolean,t=ctx.currentTime) {
    if(done)return;
    const z=route.distance(d.rivalS,d.s);
    if(!enabled||d.mode!=='duel'||Math.abs(z)>=104){
      if(audible)amp.gain.setTargetAtTime(0,t,.037);
      audible=false;return;
    }
    const {radius,bearing,ratio,pan,level}=approach(d.rivalX-d.x,z,d.signedSpeed,d.rivalSpeed);
    const throttle=d.rivalLoad,push=d.rivalPush,rev=clamp((d.rivalRevs-900)/7000);
    const pass=clamp(Math.abs(d.signedSpeed-d.rivalSpeed)/32);
    const follow=(p:AudioParam,n:number,lag=.032)=>{
      if(!audible&&p!==amp.gain)p.setValueAtTime(n,t);
      else p.setTargetAtTime(n,t,lag);
    };
    const walls=route.enclosure(d.s);
    follow(crank.playbackRate,clamp(d.rivalRevs,800,8500)*ratio/referenceRpm,.019);
    follow(pipe.frequency,221+36*d.id+rev*47,.12);
    follow(intake.frequency,1010+1270*rev+393*push,.06);
    follow(gas.gain,(.105+.114*throttle+.045*push+.02*rev)*(1+.134*bearing),.018);
    follow(breath.gain,(.057+.19*throttle+.06*push)*(1-.22*bearing),.028);
    follow(hiss.gain,(.036+.123*pass+.046*wet)*clamp(d.rivalSpeed/37),.025);
    follow(side.frequency,(850+wet*680+515*pass)*ratio);
    // The windscreen and rear glass attenuate the high-frequency content.
    const high=(cabin?2630:6540)*(1+.21*bearing)/(1+radius*.049);
    follow(distance.frequency,high,.037);
    follow(amp.gain,level*(cabin?.64:.93)*(1+.19*pass),.034);
    follow(direct.pan,pan,.025);
    follow(bounce.pan,-pan*.91,.045);
    follow(wall.gain,walls*.36,.06);
    audible=true;
  }
  function dispose(){
    if(done)return;
    done=true;
    crank.stop();road.stop();
    for(const n of [crank,road,split,pipe,intake,gas,breath,side,hiss,body,distance,amp,direct,slap,wall,bounce])n.disconnect();
  }
  return {update,dispose};
}
