// Studio measurement only. No microphone, system sound or browser output.
// Schedule the production voice in an OfflineAudioContext at a 60 Hz cadence.
import { build } from 'vite';
import { strict as assert } from 'node:assert';
import { mkdir,writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { Drive,newProfile } from '../../../src/prototypes/lowbeam/drive.ts';
import { pilot } from './pilot.mjs';
const dir='lowbeam.local/'+(process.argv[2]||'pursuit');
await mkdir(dir,{recursive:true});
const bundle=await build({configFile:false,publicDir:false,logLevel:'warn',
  build:{write:false,target:'es2022',lib:{entry:'src/prototypes/lowbeam/engine-audio/pursuit.ts',name:'SoundCheck',formats:['iife']}}});
const src=(Array.isArray(bundle)?bundle[0]:bundle).output[0].code;
const frames=[],d=new Drive(newProfile(),0,'duel'),driver=pilot('boost',121);
d.begin();
for(let i=0;i<60*16;i++){
  d.step(driver(d));d.step(driver(d));
  const {mode,id,s,speed,x,rivalS,rivalX,rivalRevs,rivalSpeed,rivalPush,rivalLoad}=d;
  frames.push({mode,id,s,speed,x,rivalS,rivalX,rivalRevs,rivalSpeed,rivalPush,rivalLoad});
}
function pass(t,side,covered){
 const s=(covered?3120:1480)+t*42;
 return {mode:'duel',id:1,s,x:0,speed:42,rivalS:s+28*(t-2.6),rivalX:3.1*side,
   rivalRevs:6530,rivalSpeed:70,rivalLoad:.9,rivalPush:.6};
}
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--disable-gpu']});
try{
 const page=await browser.newPage();
 await page.addScriptTag({content:src});
 const results={};
 for(const [name,input,cab] of [
    ['grid',frames,false],
    ['left',Array.from({length:396},(_,i)=>pass(i/60,-1,false)),false],
    ['underpass',Array.from({length:396},(_,i)=>pass(i/60,1,true)),false],
    ['cabin',Array.from({length:396},(_,i)=>pass(i/60,1,true)),true]
 ]){
  const {b64,level,peak,tail}=await page.evaluate(async({states,cab})=>{
    let seed=22;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const ctx=new OfflineAudioContext(2,(states.length+30)*800,48000);
    const voice=SoundCheck.createPursuit(ctx,ctx.destination);
    for(const [i,v] of states.entries())voice.update(v,cab,.91,true,i/60);
    voice.update(states.at(-1),cab,.9,false,states.length/60);
    const samples=await ctx.startRendering();voice.dispose();voice.dispose();
    const peak=[0,0],level=[0,0],tail=[0,0];
    const pcm=new Int16Array(samples.length*2);
    for(let ch=0;ch<2;ch++){
      const x=samples.getChannelData(ch);
      for(let i=0;i<x.length;i++){
        if(!Number.isFinite(x[i]))throw Error('non-finite audio');
        peak[ch]=Math.max(peak[ch],Math.abs(x[i]));
        level[ch]+=x[i]*x[i]/x.length;
        if(i>x.length-4800)tail[ch]=Math.max(tail[ch],Math.abs(x[i]));
        pcm[i*2+ch]=Math.round(Math.max(-32767,Math.min(32767,32767*x[i])));
      }
      level[ch]=Math.round(100*10*Math.log10(level[ch]))/100;
    }
    const bytes=new Uint8Array(pcm.buffer);
    let bin='';
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {level,peak,tail,b64:btoa(bin)};
  },{states:input,cab});
  const pcm=Buffer.from(b64,'base64'),header=Buffer.alloc(44);
  header.write('RIFF');header.writeUInt32LE(36+pcm.length,4);header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);
  header.writeUInt32LE(48000,24);header.writeUInt32LE(192000,28);header.writeUInt16LE(4,32);
  header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
  await writeFile(dir+'/'+name+'.wav',Buffer.concat([header,pcm]));
  console.log(name,level,peak.map(x=>x.toFixed(3)),tail.map(x=>x.toExponential(1)));
  results[name]={level,peak,tail};
  assert.ok(Math.max(...peak)<.89&&Math.max(...peak)>.025);
  assert.ok(Math.max(...tail)<.00005);
 }
 const l=results.left.level,r=results.underpass.level;
 assert.ok(l[0]>l[1]+2.5&&r[1]>r[0]+2.5);
 assert.ok(r[1]>results.cabin.level[1]+2);
 await writeFile(dir+'/measure.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
