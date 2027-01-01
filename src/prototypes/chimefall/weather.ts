import type { Place } from './places.ts';

// Original field reel. Each loop has 125 ms of its own neighbouring samples
// on both sides so that the codec never blends two different locations.
const loops=[[.125,7],[7.375,6],[13.625,4],[17.875,7]] as const;
type Mix=[number,number,number,number];
// Brook under the bridge, wind through pine needles, engine air, canvas rain.
const valley:Record<Place,Mix>={
  pine:[.115,.045,0,0],
  inlet:[.17,.04,0,0],
  cinder:[.05,.073,0,0],
  ice:[.028,.147,0,0],
  city:[0,.083,.052,0],
  dawn:[.104,.06,0,0],
};
const sky:Mix[]=[
  [.061,0,.143,0],
  [0,0,.109,.137],
  [0,.088,.127,0],
];

export class Weather {
  private ctx:AudioContext;
  private output:GainNode;
  private buffer?:AudioBuffer;
  private mix:Mix;
  private layers=new Map<number,{source:AudioBufferSourceNode,volume:GainNode}>();

  constructor(signal:AbortSignal,ctx:AudioContext,output:GainNode,url:string,place:Place,course:number){
    this.ctx=ctx;this.output=output;this.mix=sky[course]??valley[place];
    if(typeof OfflineAudioContext==='undefined')return;
    void fetch(url,{signal}).then(r=>r.arrayBuffer())
      .then(raw=>new OfflineAudioContext(2,1,32000).decodeAudioData(raw))
      .then(buffer=>{
        if(signal.aborted)return;
        this.buffer=buffer;
        this.tune();
      })
      .catch(()=>{}); // The game and its events work without the field reel.
    signal.addEventListener('abort',()=>{
      for(const {source} of this.layers.values())source.stop();
      this.layers.clear();
    },{once:true});
  }

  change(place:Place,course:number) {
    const next=sky[course]??valley[place];
    if(this.mix===next)return;
    this.mix=next;
    this.tune();
  }

  private tune(){
    if(!this.buffer)return;
    const now=this.ctx.currentTime;
    for(let i=0;i<loops.length;i++) {
      let layer=this.layers.get(i);
      const level=this.mix[i];
      if(!layer){
        if(!level)continue;
        const [start,length]=loops[i];
        const source=this.ctx.createBufferSource(),volume=this.ctx.createGain();
        source.buffer=this.buffer;
        source.loop=true;source.loopStart=start;source.loopEnd=start+length;
        volume.gain.value=0;
        source.connect(volume).connect(this.output);
        // A quick return to the same area meets its outgoing layer in phase.
        source.start(now,start+now%length);
        layer={source,volume};
        this.layers.set(i,layer);
      }
      layer.volume.gain.setTargetAtTime(level,now,.36);
      if(!level){
        layer.source.stop(now+2.25);
        this.layers.delete(i);
      }
    }
  }
}
