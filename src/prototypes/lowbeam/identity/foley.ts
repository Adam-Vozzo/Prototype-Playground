import bank from './handset.wav?url';

// Four equal cuts of the same recording. The hinge has a little free play
// before the spring stops it. Time each contact to that frame.
const voices={
 open:{start:0,attack:.097,gain:.98},
 shut:{start:.2,attack:.031,gain:.79},
 up:{start:.4,attack:.021,gain:1},
 down:{start:.6,attack:.021,gain:1}
};
export type PhoneCue={kind:'key'|'open'|'shut',delay:number};
export function phoneFoley(ctx:AudioContext,room:GainNode){
 const recording=fetch(bank).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).catch(()=>null);
 let version=0,last=-1,alternate=false,hinge:AudioBufferSourceNode|undefined;
 function cancel(){
  ++version;
  if(hinge){hinge.stop();hinge=undefined;}
 }
 function cue({kind,delay}:PhoneCue){
  const key=kind==='key',time=ctx.currentTime;
  if(key){
   // A physical key can also activate its matching LCD button.
   if(time-last<.044)return;
   last=time;alternate=!alternate;
  }else cancel();
  const seq=version;
  const cut=voices[key?alternate?'up':'down':kind];
  const at=time+delay/1000-cut.attack;
  void recording.then(buffer=>{
    if(!buffer||ctx.state==='closed'||ctx.currentTime>time+delay/1000+.09||(!key&&seq!==version))return;
    const source=new AudioBufferSourceNode(ctx,{buffer}),level=new GainNode(ctx,{gain:cut.gain});
    source.connect(level).connect(room);
    if(!key)hinge=source;
    source.onended=()=>{
     if(hinge===source)hinge=undefined;
     source.disconnect();level.disconnect();
    };
    source.start(Math.max(at,ctx.currentTime),cut.start,.2);
  });
 }
 return {cue,cancel};
}
