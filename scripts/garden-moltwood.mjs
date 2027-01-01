// Isolate two defensive combinations with the live renderer and effect graph.
// The controlled scenes are diagnostic only. No speaker playback.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import {strict as assert} from 'node:assert';

const dir='moltwood.local/garden';
const browser=await chromium.launch({args:['--mute-audio']});
try {
  await mkdir(dir,{recursive:true});
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...args){
      if(destination instanceof AudioDestinationNode&&!window.feed){
        const sink=this.context.createMediaStreamDestination();
        connect.call(this,sink);
        const recorder=window.feed=new MediaRecorder(sink.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:144000});
        const data=[];
        recorder.ondataavailable=e=>data.push(e.data);
        window.clip=new Promise(resolve=>{
          recorder.onstop=()=>{
            const f=new FileReader();
            f.onload=()=>resolve(f.result.split(',')[1]);
            f.readAsDataURL(new Blob(data,{type:'audio/webm'}));
          };
        });
        recorder.start();
      }
      return connect.call(this,destination,...args);
    };
  });
  await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=71');
  await p.evaluate(()=>document.fonts.ready);
  const report=await p.evaluate(async()=>{
    const w=window.moltwood,g=w.game,h=g.hero,c=w.view;
    const wait=t=>new Promise(resolve=>setTimeout(resolve,t));
    w.begin();
    const fox=g.beasts.find(b=>b.kind==='fox');
    const peep=g.beasts.find(b=>b.kind==='peep');
    const base={x:h.x,y:h.y};
    g.beasts=[];g.fruits=[];
    g.forage=g.call=1e6;
    g.time=26; h.level=2; h.invincible=0;
    h.parts.thorn=1;h.parts.shell=1;h.shield=true;
    const draw=c.frame.bind(c),audio=w.sound.emit.bind(w.sound);
    const events=[],pics={};
    w.sound.emit=(e,h)=>{
      events.push([+g.time.toFixed(2),e.cue]);
      audio(e,h);
    };
    c.frame=()=>{
      draw();
      for(const kind of ['briar','bind','bloom','cache']){
        const active=c.marks.find(m=>m.cue===kind&&m.life/m.span<.72);
        if(active&&!pics[kind])pics[kind]=c.scene.toDataURL('image/png').split(',')[1];
      }
      if(g.brambles.length&&!pics.snare)pics.snare=c.scene.toDataURL('image/png').split(',')[1];
    };
    await wait(410);
    g.shots.push({id:++g.serial,vx:-110,vy:0,x:h.x+13,y:h.y,life:1,good:false,hue:'#ff6779',damage:1});
    await wait(1290);
    h.parts.hood=1;h.parts.tongue=1;h.level=4;
    g.beasts.push({...fox,mode:'warn',timer:.58,windup:.63,x:base.x+71,y:base.y,attack:'rush',target:{...base},hp:7});
    const until=async(test)=>{
      const deadline=performance.now()+8000;
      while(!test()&&performance.now()<deadline) await wait(65);
      if(!test()) throw new Error('Missing event after '+JSON.stringify(events));
    };
    await until(()=>pics.bloom);
    const patch=g.blooms[0];
    g.beasts.push({...peep,mode:'wander',x:patch.x+41,y:patch.y+7,target:patch});
    await until(()=>pics.cache);
    await wait(690);
    window.feed.stop();
    return {pics,events,sound:await window.clip};
  });
  for(const [name,png] of Object.entries(report.pics))await writeFile(dir+'/'+name+'.png',Buffer.from(png,'base64'));
  await writeFile(dir+'/effects.webm',Buffer.from(report.sound,'base64'));
  console.log(Object.keys(report.pics),report.events);
  assert.deepEqual(errors,[]);
  assert(report.pics.bind&&report.pics.briar&&report.pics.snare&&report.pics.bloom&&report.pics.cache);
} finally {await browser.close();}
