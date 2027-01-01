// Observe normal browser frames. Only the busiest fixture is preloaded.
import { chromium } from 'playwright';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items,tools } from '../src/prototypes/chimefall/catalogue.ts';
import { KEY,exportSave,importSave,sleepShift } from '../src/prototypes/chimefall/save.ts';
import { writeFile } from 'node:fs/promises';
const url=process.env.CHIMEFALL_URL || new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const stats=[];
const w=new Foundry();
for(const key of items) w.levels[key]=tools[key].limit;
w.fillCrew();
w.choices=[1,0,0,1,1,1]; w.total=5e6;
for(let j=0;j<60*4;j++)w.step();
const prefs={music:54,effects:73,mute:false,reduced:false,toggle:false};
const flights=['shoals','storm','orchard','mast'];
function scene(name){
  const game=importSave(exportSave(w,prefs),prefs).world;
  if(name==='yard'||name==='flight'||name==='town'||flights.includes(name)){
    game.total=2e8+game.gold;
    game.choose(0);
    game.dawns=1;game.journey.launches=1;game.journey.active='city';
    game.journey.stitch('city',5);game.journey.commissions.wear('city');
    game.openYard();
    const limit=name==='yard'?.52:1;
    for(let i=0;i<30000&&game.yard.progress<limit;i++)game.step();
    if(game.yard.progress<limit)throw Error('Shipyard did not reach the target state.');
    if(name==='town'){
      game.launch();
      game.journey.seen=['inlet','cinder','ice','city'];
      const town=game.journey.town;
      for(const id of game.journey.seen)town.visit(id);
      town.send(0);
      sleepShift(game,3600);
      if(!town.complete)throw Error('Town did not finish all four streets');
    }
    if(flights.includes(name)){
      game.launch();
      for(let i=0;i<3;i++){
        const a=game.journey.atlas,v=a.board(i);
        for(let n=0;n<60*300&&!v.done;n++)v.step(1/60);
        if(!a.finish(v))throw Error('Failed to unlock '+i);
      }
      for(let i=0;i<60*16;i++)game.step();
    }
  }
  return exportSave(game,prefs);
}
try{
  for(const name of process.argv.length>2 ? process.argv.slice(2) : ['arrive','late','phone','yard','flight']){
    const p=await b.newPage({viewport:name==='phone'||name==='mast'?{width:390,height:844}:{width:1920,height:1080}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    if(name!=='arrive') await p.addInitScript(([key,value])=>localStorage.setItem(key,value),[KEY,scene(name)]);
    await p.goto(url);
    await p.waitForSelector('.cf-bell');
    if(name==='town')await p.locator('[data-job="2"]').click();
    if(name==='flight')await p.locator('[data-job="3"]').click();
    if(flights.includes(name)){
      const i=name==='mast'?1:flights.indexOf(name);
      await p.locator('[data-job="0"]').click();
      await p.locator('[data-course="'+i+'"]').click();
      await p.locator('.cf-nav').waitFor();
    }
    await p.keyboard.down('Space');
    await p.waitForTimeout(640);
    const report=await p.evaluate(async()=>{
      const world=document.querySelector('.cf-nav .cf-world')||document.querySelector('.cf-world');
      const time=[];
      const start=performance.now();
      let prev=0;
      for(let i=0;i<310;i++){
        const now=await new Promise(resolve=>requestAnimationFrame(resolve));
        if(prev) time.push(now-prev);
        prev=now;
        if(now-start>9200) break;
      }
      const elapsed=performance.now()-start;
      time.sort((a,b)=>a-b);
      const p=(v)=>Math.round(time[Math.floor(time.length*v)]*10)/10;
      const gl=document.createElement('canvas').getContext('webgl');
      const ext=gl?.getExtension('WEBGL_debug_renderer_info');
      return {frames:time.length,avgFPS:Math.round(time.length*10000/elapsed)/10,
        median:p(.5),p95:p(.95),p99:p(.99),slowest:+time.at(-1).toFixed(1),over50:time.filter(n=>n>50).length,
        gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
        pixels:[world.width,world.height]};
    });
    await p.keyboard.up('Space');
    stats.push({name,...report,errors});
    console.log(JSON.stringify(stats.at(-1)));
    await p.close();
  }
}finally{
  await b.close();
  await writeFile(process.env.CHIMEFALL_PROFILE || 'chimefall.local/profile.json',JSON.stringify(stats,null,2));
}
