// The valley and deck share one music control. Only the audible player
// decodes a track outside a change of scene. Returning resumes its last bar.
interface Part { audio:HTMLAudioElement; gain:GainNode }
const fadeSeconds=1.42;
const coeff = (side:number,blend:number) => Math.sin((side?blend:1-blend)*Math.PI*.5);

export class Score {
  private parts:(Part|undefined)[]=[];
  private ctx:AudioContext;
  private output:GainNode;
  private urls:string[];
  private revision=0;
  private running=false;
  private wanted=0;
  private start=0;
  private span=0;
  private from=0;
  private to=0;
  private timer?:number;
  private disposed=false;

  constructor(signal:AbortSignal,ctx:AudioContext,output:GainNode,night:string,deck?:string){
    this.ctx=ctx;this.output=output;
    this.urls=deck?[night,deck]:[night];
    signal.addEventListener('abort',()=>{
      this.disposed=true;
      this.pause();
      for(const part of this.parts)if(part){
        part.audio.removeAttribute('src');
        part.audio.load();
        part.gain.disconnect();
      }
    },{once:true});
  }

  private part(i:number) {
    const part=this.parts[i];
    if(part)return part;
    const audio=new Audio(this.urls[i]);
    audio.loop=true;
    const gain=this.ctx.createGain();
    gain.gain.value=coeff(i,this.position());
    this.ctx.createMediaElementSource(audio).connect(gain).connect(this.output);
    return this.parts[i]={audio,gain};
  }

  private position(){
    const f=this.span?Math.min(1,Math.max(0,(this.ctx.currentTime-this.start)/this.span)):1;
    return this.from+(this.to-this.from)*f;
  }

  private mix(next:number,fade:boolean) {
    const now=this.ctx.currentTime;
    const current=fade?this.position():next;
    this.from=current;this.to=next;this.start=now;
    this.span=Math.abs(next-current)*fadeSeconds;
    this.parts.forEach((part,i)=>{
      if(!part)return;
      const param=part.gain.gain;
      param.cancelScheduledValues(now);
      param.setValueAtTime(coeff(i,current),now);
      if(!this.span)return;
      for(let j=1;j<=20;j++){
        const f=j/20;
        param.linearRampToValueAtTime(coeff(i,current+(next-current)*f),now+this.span*f);
      }
    });
  }

  play(deck:boolean) {
    if(this.disposed)return;
    const next=deck&&this.urls[1]?1:0;
    const incoming=this.part(next);
    if(this.running&&this.wanted===next&&!incoming.audio.paused)return;
    const ticket=++this.revision;
    window.clearTimeout(this.timer);
    if(!this.running)this.mix(next,false);
    this.running=true;this.wanted=next;
    // Keep the outgoing track up until the incoming player has samples.
    // A quick reversal or muting during decode invalidates the old request.
    void incoming.audio.play().then(()=>{
      if(ticket!==this.revision)return;
      this.mix(next,true);
      const retiring=this.parts[1-next];
      if(retiring)this.timer=window.setTimeout(()=>{
        if(ticket===this.revision)retiring.audio.pause();
      },this.span*1000+40);
    }).catch(()=>{
      if(ticket!==this.revision)return;
      if(next===1){
        if(incoming.audio.error)this.urls.length=1;
        this.play(false);
      }
    });
  }

  pause() {
    this.revision++;
    this.running=false;
    window.clearTimeout(this.timer);
    for(const part of this.parts)part?.audio.pause();
    this.mix(this.wanted,false);
  }
}
