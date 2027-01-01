// Headless, muted test with real Vite assets. Run from the project root.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const folder='three-nights.local/audio/'+(process.argv[2]||'molt-test');
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--disable-gpu']});
try{
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))});
 const url=(process.env.Q6_VITE||'http://127.0.0.1:5273')+'/score-test.html';
 await p.route(url,r=>r.fulfill({contentType:'text/html',body:'<link rel="icon" href="data:,"><button>Unlock</button>'}));
 await p.goto(url);
 await p.evaluate(async()=>{
  const [{Sound},{createGame,callGuardian}]=await Promise.all([import('/src/prototypes/moltwood/sound.ts'),import('/src/prototypes/moltwood/game.ts')]);
  const game=createGame(25),controller=new AbortController(),levels={music:.55,effects:.7};
  const sound=new Sound(controller.signal,levels);
  document.querySelector('button').onclick=()=>{
    sound.unlock(); const a=sound.graph;
    const ctx=a.ctx,dest=ctx.createMediaStreamDestination();
    const analyser=ctx.createAnalyser(); analyser.fftSize=1024;
    const data=new Float32Array(1024);a.main.connect(analyser);a.main.connect(dest);
    const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
    const levels=[],blocks=[],log=[];
    rec.ondataavailable=e=>blocks.push(e.data);
    const done=new Promise(resolve=>rec.onstop=()=>resolve(new Blob(blocks)));
    rec.start(250);
    const mark=(tag)=>{
      log.push({tag,t:+ctx.currentTime.toFixed(2),playing:[a.song,a.hunt,a.wild].map(x=>!x.paused),
       gain:[a.dayGain,a.huntGain,a.wildGain].map(x=>+x.gain.value.toFixed(2)),status:ctx.state});
    };
    const refresh=setInterval(()=>{
      if(!game.boss&&game.timer<9)game.timer=Math.max(0,9.4-ctx.currentTime);
      game.time=ctx.currentTime;sound.ambience(game);
      analyser.getFloatTimeDomainData(data);
      let peak=0,power=0;for(const s of data){peak=Math.max(peak,Math.abs(s));power+=s*s}
      levels.push([+ctx.currentTime.toFixed(3),+peak.toFixed(4),+Math.sqrt(power/data.length).toFixed(5)]);
    },35);
    const wait=ms=>new Promise(res=>setTimeout(res,ms));
    window.test=(async()=>{
      await wait(2450);mark('meadow');game.timer=6.95;
      await wait(2300);mark('warning');
      await wait(4600);callGuardian(game);for(const e of game.effects)sound.emit(e,game.hero);mark('guardian');
      await wait(1080);game.phase='molt';sound.mix(false,true);await wait(550);mark('molt');
      game.phase='roam';sound.mix(false);await wait(960);game.boss=null;game.timer=56;game.day=1;
      await wait(2760);mark('dawn');sound.mix(true);await wait(410);mark('pause');
      levels.length||mark('silence');sound.mix(false);await wait(410);mark('resume');
      sound.levels.effects=0;sound.mix(false);game.winter=true;
      await wait(440);mark('winter');game.timer=6.4;await wait(2100);mark('music-only hunt');
      sound.levels.music=0;sound.mix(false);await wait(390);mark('muted');
      clearInterval(refresh);rec.stop();const blob=await done;
      controller.abort();await wait(160);mark('disposed');
      const b64=await new Promise(done=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(blob);});
      return {levels,log,b64};
    })();
  };
 });
 await p.locator('button').click();
 const {levels,log,b64}=await p.evaluate(()=>window.test);
 const peak=Math.max(...levels.map(l=>l[1]));
 await writeFile(folder+'/field.webm',Buffer.from(b64,'base64'));
 await writeFile(folder+'/mix.json',JSON.stringify({peak,errors,levels,log},null,2));
 console.log(JSON.stringify({peak,errors,log}));
 const at=name=>log.find(x=>x.tag===name),none=[false,false,false];
 assert.deepEqual(errors,[]);assert.ok(peak>.05&&peak<1);
 assert.deepEqual(at('meadow').playing,[true,false,false]);
 for(const name of ['guardian','warning','music-only hunt','molt'])assert.deepEqual(at(name).playing,[false,true,false]);
 for(const name of ['dawn','resume','winter']) assert.deepEqual(at(name).playing,[false,false,true]);
 for(const name of ['pause','muted','disposed'])assert.deepEqual(at(name).playing,none);
 assert.equal(at('disposed').status,'closed');
}finally{await browser.close()}
