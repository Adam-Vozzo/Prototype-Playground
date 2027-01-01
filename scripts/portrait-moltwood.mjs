// Private fixture checks, kept separate from the real-play evidence.
// An earned run and screenshot sequence can also be recorded with replay-moltwood.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const dir='moltwood.local/prints';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
const errors=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,acceptDownloads:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(8600);
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  sessionStorage.setItem('moltwood:fieldbook:1',JSON.stringify({wins:1,known:['horn','tail'],quiet:true}));
 });
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=137');
 await p.evaluate(()=>document.fonts.ready);
 const log=()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('moltwood:fieldbook:1')).wins);
 const shoot=async label=>p.screenshot({path:dir+'/'+label+'.png'});
 const check=async label=>{
  const shape=await p.evaluate(()=>{
    const panel=document.querySelector('.mw-overlay'),end=document.querySelector('.mw-end');
    const label=document.querySelector('.mw-caption');
    const rect=label.getBoundingClientRect(),r=end.getBoundingClientRect();
    const buttons=[...end.querySelectorAll('button')].map(e=>e.getBoundingClientRect());
    return {width:panel.scrollWidth-panel.clientWidth,spread:end.scrollWidth-end.clientWidth,
      shift:panel.scrollHeight-panel.clientHeight,least:Math.min(...buttons.map(e=>e.height)),
      overlap:rect.width?rect.right-r.left:0,action:Math.round(buttons[0].bottom)};
  });
  console.log(label,JSON.stringify(shape));
  assert(shape.width<=2&&shape.spread<=2&&shape.overlap<=1);
  assert(shape.action<=await p.evaluate(()=>innerHeight));
  await shoot(label);
 };
 for(const name of ['forest','lost','light','tide','echo','winter']){
  await p.setViewportSize({width:1280,height:720});
  await p.evaluate(name=>{
    const m=window.moltwood;
    const bright={...m.game.hero.parts,horn:2,moth:2,tail:2,scale:1,snout:1};
    m.startAgain(137,name==='echo'?bright:null,name==='light',name==='tide');
    const g=m.game,h=g.hero;
    if(name==='lost'){
      h.hp=0;h.hurtBy='a Cinderfox';g.phase='lost';g.score.fruit=2;
      return;
    }
    const late={fin:2,crown:2,scale:2,thread:2,whisker:1,sail:1};
    Object.assign(h.parts,name==='forest'?bright:late);
    h.level=Object.values(h.parts).reduce((s,n)=>s+n,0);
    g.day=3;g.phase='won';
    g.land.sites.forEach(q=>q.awake=true);
    Object.assign(g.score,{fruit:116,hunts:14,parries:23,victories:2});
    g.watches.push({kind:'boar',defeated:true,seconds:4.91},{kind:'owl',defeated:false,seconds:35},
      {kind:'toad',defeated:true,seconds:13.75});
    if(g.refuge)Object.assign(g.refuge,{saved:5,guests:['peep','hare','ray']});
    if(g.wild)g.wild.form='Keeper';
    if(g.tide)Object.assign(g.tide,{turns:3,pearls:4});
    if(g.echo)g.echo.count=7;
    if(g.lantern){
      const original=g.lantern.kits[0];
      const kits=Array.from({length:6},(_,i)=>({...original,coat:i%3,lit:true,gold:true}));
      Object.assign(g.lantern,{lit:6,gold:6,kits});
    }else{
      for(const coat of ['wind','rain'])g.flock.push({...h,coat,nest:1,rest:0});
    }
    if(name==='winter'){
      g.winter=true;g.day=4;
      g.watches.push({kind:'stag',defeated:true,seconds:14.93});
    }
  },name);
  await p.waitForSelector('.mw-vista');
  await check(name);
  const wins=await log();
  await p.locator('.mw-open-print').tap();
  await p.waitForSelector('.mw-print');
  await shoot(name+'-proof');
  const wait=p.waitForEvent('download');
  await p.locator('.mw-download').tap();
  const download=await wait;
  assert.equal(download.suggestedFilename(),'Moltwood-137.png');
  const path=dir+'/'+name+'-download.png';
  await download.saveAs(path);
  const bytes=await readFile(path);
  assert(bytes[0]===137&&bytes.readUInt32BE(16)===2048&&bytes.readUInt32BE(20)===1152);
  await p.keyboard.press('Escape');
  await p.waitForSelector('.mw-end');
  assert.equal(await log(),wins);
  if(name==='light'||name==='forest'){
    for(const [width,height] of [[1024,768],[960,580],[844,390],[320,568],[390,844]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
      await check(name+'-'+width);
      if(width===320||width===844){
        await p.locator('.mw-open-print').tap();
        await p.waitForSelector('.mw-print');
        await shoot(name+'-proof-'+width);
        await p.locator('.mw-back-print').tap();
        await p.waitForSelector('.mw-end');
        assert.equal(await log(),wins);
      }
    }
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
