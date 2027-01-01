// Short mechanical transients generated only when the driver uses a pump.
// Low-passed air in the hose, a sprung valve and two impact wrench bursts.
export function serviceCue(ctx:BaseAudioContext,bus:AudioNode,job:'fuel'|'repair'){
  const fuel=job==='fuel',rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.floor(rate*(fuel?1:.68)),rate);
  const out=buffer.getChannelData(0);
  let seed=0x6456,low=0,mid=0;
  for(let i=0;i<out.length;i++){
    seed=(1664525*seed+1013904223)>>>0;
    const white=seed/2147483648-1;
    low+=(white-low)*(1170/rate);
    mid+=(white-mid)*(12000/rate);
    const t=i/rate;
    const attack=(time:number)=>time>=0&&time<.12?
       (.09*white+.05*Math.sin(time*14280))*Math.exp(-time*181)+
       (.055*Math.sin(time*1930)+.034*Math.sin(time*3760))*Math.exp(-time*57):0;
    if(fuel){
      const pressure=Math.max(0,Math.min(1,(t-.045)*12,(.86-t)*22));
      const bubble=Math.sin(t*61+Math.sin(t*24)*2)*.19;
      out[i]=attack(t)+attack(t-.86)*.85+pressure*((.14+bubble*.23)*low+.011*mid);
    }else{
      const a=t<.3?t:t-.325;
      const spin=Math.max(0,Math.min(1,a*55,(.23-a)*16));
      out[i]=spin*(.018*mid+.005*Math.sin(4200*a-3450*a*a))+
        (a>=.045&&a<.23?attack((a-.045)%.032)*.63:0)+attack(t-.567);
    }
  }
  const source=ctx.createBufferSource();
  source.buffer=buffer;
  source.connect(bus);
  source.onended=()=>source.disconnect();
  source.start();
}
