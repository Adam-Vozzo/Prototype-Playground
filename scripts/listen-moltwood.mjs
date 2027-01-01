// Browser-only meter taps for deterministic Web Audio mix checks.
// Each tap copies a stereo node into its own pair of offline channels.
export function wireMeter(sound,main,ctx,layer) {
  const g=sound.graph;
  const selectors=window.replay.isolates??[];
  const merge=ctx.createChannelMerger(12+selectors.length*2);
  merge.channelInterpretation='discrete';
  merge.connect(ctx.destination);
  const tap=(source,index)=>{
    const node=ctx.createChannelSplitter(2);
    source.connect(node);
    node.connect(merge,0,index*2);node.connect(merge,1,index*2+1);
  };
  main.disconnect();
  tap(main,0);tap(g.music,1);tap(g.effects,2);
  const groups=['signals','contacts','details'];
  for(const [index,name] of groups.entries()){
    const bus=ctx.createGain();
    bus.gain.value=g.effects.gain.value;
    g[name].connect(bus);
    tap(bus,index+3);
  }
  // Optional solo taps on the original spatial voices. Match the configured
  // effects and master levels. These taps bypass the final mix compressor.
  const solo=selectors.map((name,i)=>{
    const amp=ctx.createGain();
    amp.gain.value=g.effects.gain.value*g.main.gain.value;
    tap(amp,6+i);
    return {name,amp};
  });
  const emit=sound.emit.bind(sound),pan=ctx.createStereoPanner.bind(ctx);
  const events=[];
  let event=null;
  ctx.createStereoPanner=()=>{
    const p=pan();
    if(event){
      event.played=true;
      for(const item of solo)if(item.name===event.kind||item.name===event.actor)p.connect(item.amp);
    }
    return p;
  };
  sound.emit=(e,h)=>{
    const group=groups.indexOf(layer(e.cue));
    if(group<0)throw Error('Unmetered cue '+e.cue);
    const game=window.moltwood.game;
    const target=e.cue==='ready'?g.breath.root:null;
    event={time:ctx.currentTime,kind:e.cue,actor:e.actor??target?.kind,group,target:target?.id,
      x:Math.round(e.x),y:Math.round(e.y),distance:Math.round(Math.hypot(e.x-h.x,e.y-h.y)),
      played:false,boss:game.boss?.kind};
    events.push(event);emit(e,h);event=null;
  };
  window.replay.events=events;
}

export async function listenToFight(duration) {
  const {step,mixer,events,isolates=[]}=window.replay;
  const g=window.moltwood.game;
  for(let i=0;i<duration*60;i++){
    if(g.phase==='won'||g.phase==='lost')break;
    step();
  }
  const rendered=await mixer.startRendering();
  const frames=Math.min(rendered.length,Math.round(window.replay.seconds*rendered.sampleRate));
  const channels=Array.from({length:rendered.numberOfChannels},(_,i)=>rendered.getChannelData(i));
  const db=x=>Math.round(100*Math.log10(Math.max(1e-10,x)))/10;
  const energy=(index,from,to)=>{
    if(to<=from)return -100;
    let sum=0;
    for(let i=from;i<to;i++)sum+=channels[index*2][i]**2+channels[index*2+1][i]**2;
    return db(sum/((to-from)*2));
  };
  const n=rendered.sampleRate;
  const totals=Array.from({length:6},(_,i)=>energy(i,0,frames));
  const clips=[];
  for(const e of events){
    if(!e.played)continue;
    const from=Math.floor(e.time*n),to=Math.min(frames,from+Math.round(n*.075));
    const bands=Array.from({length:6},(_,i)=>energy(i,from,to));
    const [master,music,effects,signal,contact,detail]=bands;
    const ref=[music,signal,contact,detail].filter((_,i)=>i!==e.group+1);
    const margin=bands[3+e.group]-db(ref.reduce((s,k)=>s+10**(k/10),0));
    clips.push({...e,time:+e.time.toFixed(3),margin:+margin.toFixed(1),master,music,effects,signal,contact,detail});
  }
  const peak=channels.slice(0,2).reduce((m,c)=>{
    for(let i=0;i<frames;i++)m=Math.max(m,Math.abs(c[i]));
    return m;
  },0);
  const summary={seconds:+window.replay.seconds.toFixed(2),db:totals,peak:db(peak*peak),phase:g.phase,
    parries:g.score.parries,hp:g.hero.hp,level:g.hero.level};
  const rejected=events.filter(e=>!e.played&&e.distance<=150&&e.group===0);
  const encode=async pair=>{
    const pcm=new Int16Array(frames*2);
    for(let i=0;i<frames;i++)for(let j=0;j<2;j++)pcm[i*2+j]=Math.round(Math.max(-1,Math.min(1,channels[pair*2+j][i]))*32767);
    return new Promise(resolve=>{
      const file=new FileReader();
      file.onload=()=>resolve(file.result.split(',')[1]);
      file.readAsDataURL(new Blob([pcm.buffer]));
    });
  };
  const data=await encode(0),stems={};
  if(isolates.length){
    summary.solo={};
    for(const [j,name] of isolates.entries()){
      stems[name]=await encode(6+j);
      summary.solo[name]=energy(6+j,0,frames);
    }
  }
  return {summary,clips,rejected,data,stems};
}

export function packWav(data,sampleRate=48000,channels=2) {
  const pcm=Buffer.from(data,'base64');
  const h=Buffer.alloc(44);
  h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);
  h.writeUInt16LE(1,20);h.writeUInt16LE(channels,22);h.writeUInt32LE(sampleRate,24);
  h.writeUInt32LE(sampleRate*channels*2,28);h.writeUInt16LE(channels*2,32);h.writeUInt16LE(16,34);
  h.write('data',36);h.writeUInt32LE(pcm.length,40);
  return Buffer.concat([h,pcm]);
}

export function reportMix({summary,clips,rejected}) {
  console.log('RMS dB for master, music, effects, threats, hits and details',summary);
  console.log('Skipped prompts',rejected.length);
  for(const key of new Set(clips.map(e=>e.kind))){
    const group=clips.filter(e=>e.kind===key),levels=group.map(e=>e.margin).sort((a,b)=>a-b);
    const close=group.filter(e=>e.distance<=140&&e.margin< -8).length;
    console.log(key,group.length,'median margin',levels[Math.floor(levels.length/2)],'below -8 at 140px',close);
  }
}

export function listeningCopy(base64) {
  // Small mono WAV for the in-chat listening check. Keep stereo for the meter.
  const pcm=Buffer.from(base64,'base64');
  const mono=Buffer.alloc(Math.floor(pcm.length/8)*2);
  for(let i=0,k=0;i+7<pcm.length;i+=8,k+=2){
    const n=pcm.readInt16LE(i)+pcm.readInt16LE(i+2)+pcm.readInt16LE(i+4)+pcm.readInt16LE(i+6);
    mono.writeInt16LE(Math.round(n*.25),k);
  }
  return packWav(mono,24000,1);
}

