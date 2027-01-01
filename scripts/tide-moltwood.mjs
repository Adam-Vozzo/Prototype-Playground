// Frozen input and camera fixtures for comparing the same shelf at each tide.
// These diagnostic frames stay out of the gameplay library.
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {allParts} from '../src/prototypes/moltwood/traits.ts';
import {createGame} from '../src/prototypes/moltwood/game.ts';
import {advanceTide} from '../src/prototypes/moltwood/tide.ts';
import {fishingLane} from '../src/prototypes/moltwood/sawfish.ts';

const dir='moltwood.local/tide',file=pathToFileURL('moltwood.local/capture.html').href;
const errors=[],key='moltwood:fieldbook:1',seed=Number(process.argv[2])||137;
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  p.setDefaultTimeout(4700);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({key,known})=>{
    if(!sessionStorage.getItem(key))sessionStorage.setItem(key,JSON.stringify({known,wins:1,champion:{horn:2,moth:1},pinned:'fin'}));
    const next=new Map();
    let id=0,frame=0;
    window.requestAnimationFrame=cb=>{next.set(++id,cb);return id;};
    window.cancelAnimationFrame=id=>next.delete(id);
    window.walk=n=>{
      for(let i=0;i<n;i++){
        const work=[...next.values()];next.clear();
        const time=1000+ ++frame*1000/60;
        for(const fn of work)fn(time);
      }
    };
  },{key,known:allParts});
  const ready=()=>p.evaluate(async()=>{await document.fonts.ready;window.walk(6);});
  const click=css=>p.evaluate(css=>{const button=document.querySelector(css);if(!button?.checkVisibility())throw Error(css+' hidden');button.click();window.walk(4);},css);
  const size=async([width,height])=>{await p.setViewportSize({width,height});await p.waitForTimeout(45);await p.evaluate(()=>window.walk(5));};
  const picture=async name=>{
    await p.waitForTimeout(94);await p.screenshot({path:dir+'/'+name+'.png'});
    const report=await p.evaluate(()=>{
      const panel=document.querySelector('.mw-overlay');
      const buttons=Array.from(document.querySelectorAll('.mw button')).filter(b=>b.checkVisibility());
      return {dx:panel.scrollWidth-panel.clientWidth,height:panel.scrollHeight,clipped:buttons.filter(b=>{
        const r=b.getBoundingClientRect();
        return r.left<-.51||r.right>innerWidth+.51||r.height<39.99||r.width<39.99;
      }).map(b=>b.textContent||b.getAttribute('aria-label'))};
    });
    if(report.dx>0||report.clipped.length)errors.push([name,report]);
    if(report.height)console.log(name,report.height);
  };
  const native=async name=>{
    const art=await p.evaluate(()=>document.querySelector('.mw-world').toDataURL().split(',')[1]);
    await writeFile(dir+'/'+name+'.png',Buffer.from(art,'base64'));
  };
  await p.goto(file+'?seed='+seed);await ready();
  await click('.mw-trails-button');
  await picture('choose');
  await size([320,568]); await click('.mw-route-tabs button:nth-child(4)');
  for(const s of [[320,568],[390,844],[844,390],[1024,768]]){
    await size(s);await picture('choose-'+s[0]);
  }
  await size([1280,720]);
  await click('.mw-tide-trail');
  assert.equal(await p.evaluate(()=>window.moltwood.game.tide?.stage),'low');
  await picture('start');await native('start-native');
  const set=async(n,time,dx=-49,dy=26)=>p.evaluate(({n,time,dx,dy})=>{
    const w=window.moltwood,g=w.game,t=g.tide,h=g.hero,q=t.clams[n];
    g.time=time;g.fruits=g.fruits.filter(p=>(p.x-q.x)**2+(p.y-q.y)**2>40**2);
    g.hero.x=q.x+dx;g.hero.y=q.y+dy;
    Object.assign(w.view.camera,{x:h.x,y:h.y});
    w.begin();window.walk(4);
    return [t.stage,q.submerged,t.edge,h.swimming];
  },{n,time,dx,dy});
  const near=await p.evaluate(()=>{const q=window.moltwood.game.tide.clams[0];return(q.x+85)/185+6;});
  console.log(await set(0,1));await picture('bed');await native('low');
  console.log(await set(0,near-.25));await native('crest');await picture('wave');
  console.log(await set(0,17));await native('high');
  for(const j of [1,2,3]){await set(j,35);await native('shore-'+j);}
  await set(0,near-.25);
  for(const s of [[320,568],[844,390],[1280,720]]){
    await size(s);
    await picture('action-'+s[0]);
    await click('.mw-tide-progress');await picture('map-'+s[0]);await click('.mw-escort');
  }
  const sample=createGame(seed,null,null,false,true,true);
  let site;
  sample.day=1;
  for(const n of [9,10.7,12,14]){
    if(site)break;
    advanceTide(sample.tide,sample.land,n,1/60);
    for(let y=200;y<1100;y+=18){
      sample.hero.x=sample.tide.edge-110;sample.hero.y=y;
      const s=fishingLane(sample);
      if(s&&Math.abs(s.from.x-s.to.x)>118&&Math.abs(s.y-y)<20){
        site={time:n,x:sample.hero.x,y};
        break;
      }
    }
  }
  assert(site);
  await size([844,390]);
  const sight=await p.evaluate(({x,y,time})=>{
    const {game:g,view:v}=window.moltwood;
    g.time=time;g.day=1;g.beasts=[];g.fruits=[];
    g.step=5;g.tide.visited=false;
    Object.assign(g.hero,{x,y,vx:0,vy:0});
    Object.assign(v.camera,{x,y});
    window.walk(16);
    return g.tide.saw?.mode;
  },site);
  assert.equal(sight,'warn');
  await picture('saw-844');await native('saw-horizon');
  await size([320,568]);
  await p.evaluate(()=>window.walk(27));
  await picture('saw-320');await native('saw-gold');
  await size([1280,720]);
  await p.evaluate(()=>{
    const g=window.moltwood.game;g.tide.pearls=4;g.phase='won';g.day=3;
    g.land.sites.forEach(p=>p.awake=true);window.walk(4);
  });
  await picture('spring');
  const journal=()=>p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key);
  assert.equal((await journal()).tideWins,1);assert.equal((await journal()).bestPearls,4);
  await click('.mw-ice');
  await p.evaluate(()=>{const g=window.moltwood.game;g.phase='won';g.day=4;window.walk(5);});
  assert.equal((await journal()).tideWins,1);
  await p.evaluate(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent==='Same seed').click();window.walk(5);});
  assert.equal(await p.evaluate(()=>window.moltwood.game.tide.pearls),0);
  await p.reload();await ready();await click('.mw-trails-button');
  assert.match(await p.locator('.mw-sea-route').textContent(),/1 seal.+4\/4/);
  assert.deepEqual(errors,[]);
  console.log('Tide layout, unlock, map, winter, same seed and reload passed.');
} finally {await browser.close();}
