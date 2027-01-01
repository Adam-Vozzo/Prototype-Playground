// Test-only builds expose the simulation, allowing a short controlled check at each result.
// Load the full in-game trail picker and use the same buttons and keyboard events as production.
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { allParts, blankBuild } from '../src/prototypes/moltwood/traits.ts';

const file = pathToFileURL('moltwood.local/capture.html').href;
const key = 'moltwood:fieldbook:1', dir='moltwood.local/trails';
const errors=[];
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  const press=k=>p.keyboard.press(k);
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const shot=async name=>{
    await p.waitForTimeout(230);
    await p.screenshot({path:dir+'/'+name+'.png'});
  };
  const ready=async()=>{await p.waitForSelector('.mw-world');await p.evaluate(()=>document.fonts.ready)};
  const journal=()=>p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key);
  const fit=async(w,h)=>{
    await p.setViewportSize({width:w,height:h});
    const report = await p.evaluate(()=>{
      const frame=document.querySelector('.mw-overlay');
      const buttons=Array.from(frame.querySelectorAll('button')).filter(b=>b.checkVisibility()).map(b=>({name:b.textContent||b.getAttribute('aria-label'),box:b.getBoundingClientRect()}));
      return {overflow:frame.scrollWidth-frame.clientWidth,height:frame.scrollHeight,
        clipped:buttons.filter(({box:b})=>b.left<-.5||b.right>innerWidth+.5||b.width<40||b.height<40).map(b=>b.name)};
    });
    assert.equal(report.overflow,0);
    assert.deepEqual(report.clipped,[]);
    return report.height;
  };
  for (const seed of [19,76]) {
    await p.goto(file+'?seed='+seed);
    await ready();
    await p.keyboard.down('d');
    await p.waitForSelector('.mw-card');
    await p.keyboard.up('d');
    const before=await p.evaluate(()=>window.moltwood.game.options);
    await press('r');
    const after=await p.evaluate(()=>window.moltwood.game.options);
    assert.equal(new Set([...before,...after]).size,6);
    console.log('Redraw',seed,before,after);
  }
  const champion={...blankBuild(),horn:2,tail:2,fin:1,crown:1,whisker:1};
  await p.evaluate(({key,parts})=>{
    const state=JSON.stringify({known:parts,quiet:true,wins:0,runs:0});
    localStorage.setItem(key,state);sessionStorage.setItem(key,state);
  },{key,parts:allParts});
  await p.reload(); await ready();
  await click('First molt');
  await click('Thunder tail');
  await shot('first-molt');
  await press('Escape');
  assert.equal(await p.evaluate(()=>window.moltwood.game.pinned),'tail');
  await p.evaluate(parts=>{
    const w=window.moltwood;
    w.begin();
    Object.assign(w.game.hero,{parts,level:7});
    w.game.phase='won';w.game.day=3;
  },champion);
  await p.waitForSelector('.mw-end');
  await shot('first-spring');
  const first=await journal();
  assert.equal(first.wins,1);
  assert.deepEqual(first.champion,champion);
  await click('Trails');
  await p.waitForSelector('.mw-trails');
  await click('Briar horns');
  await shot('routes');
  await press('Escape');
  await p.waitForSelector('.mw-end');
  assert.equal((await journal()).wins,1);
  assert.equal((await journal()).runs,1);
  await click('Trails');
  for(const size of [[320,568],[390,844],[844,390],[1280,720]]) {
    const tall=await fit(...size);
    console.log('Trail page',size,'height',tall);
    if (size[0]!==1280) await shot('trails-'+size[0]);
  }
  await click('Follow echo');
  await p.waitForSelector('.mw-overlay',{state:'hidden'});
  const initial=await p.evaluate(()=>{
    const w=window.moltwood;
    return [w.game.echo.family,w.game.hero.hp,w.game.pinned,w.started];
  });
  assert.deepEqual(initial,['Hunter',5,'horn',false]);
  await p.keyboard.down('d'); await p.waitForSelector('.mw-card'); await p.keyboard.up('d');
  assert.equal(await p.locator('.mw-description strong').first().textContent(),'Briar horns');
  await press('1');
  await p.waitForSelector('.mw-card',{state:'hidden'});
  await p.waitForFunction(()=>window.moltwood.game.time>3.36,undefined,{timeout:20000});
  await shot('hunter');
  await p.evaluate(()=>{
    const {game:g}=window.moltwood;
    Object.assign(g.hero.parts,{horn:1,tail:1,moth:1,sail:1});
    g.hero.level=4;
    g.options=['fin','hood','thorn'];g.phase='molt';
  });
  await p.waitForSelector('.mw-card');
  const badge=await p.locator('.mw-card').first().innerText();
  assert.match(badge,/Stormwater/);assert.match(badge,/burst of speed/);
  await shot('combined-gifts');
  await fit(320,568);await shot('combined-mobile');
  await fit(1280,720);
  await press('1');
  assert.equal(await p.evaluate(()=>window.moltwood.game.banner),'Stormwater + Skipper unlocked');
  await p.evaluate(()=>{const g=window.moltwood.game;g.day=3;g.phase='won'});
  await p.waitForSelector('.mw-end');
  const second=await journal();
  assert.equal(second.echoWins,1);assert.equal(second.runs,2);
  assert.equal(second.champion.fin,1);
  await click('Same seed');
  assert.equal(await p.evaluate(()=>window.moltwood.game.echo.family),'Hunter');
  await p.reload();await ready();
  await click('Trails');
  assert.equal(await p.locator('.mw-shadow-route .mw-memory strong').textContent(),'Skipper echo');
  await fit(320,568);
  await click('Lantern');
  await shot('small-night');
  await click('Carry light');
  await p.waitForSelector('.mw-overlay',{state:'hidden'});
  assert.deepEqual(await p.evaluate(()=>{
    const w=window.moltwood;
    return [w.game.echo,w.game.lantern.kits.length,w.game.pinned,w.started];
  }),[null,2,'horn',false]);
  await fit(1280,720);
  await p.evaluate(()=>{
    const w=window.moltwood,g=w.game;
    w.begin();g.phase='won';g.day=3;g.lantern.lit=6;g.lantern.gold=4;
    g.lantern.kits=Array.from({length:6},(_,i)=>({
      ...g.lantern.kits[i%2],number:i+1,coat:i%3,lit:true,gold:i<4
    }));
    for(const k of g.land.sites)k.awake=true;
  });
  await p.waitForSelector('.mw-end');
  await shot('six-lights');
  assert.equal((await journal()).lanternWins,1);
  assert.equal((await journal()).bestGold,4);
  await click('Trails');
  assert.equal(await p.locator('.mw-seal-record').textContent(),'1 seal · Best 4/6 gold');
  await press('Escape');
  await click('Follow the winter trail');
  await p.evaluate(()=>{const g=window.moltwood.game;g.day=4;g.phase='won';});
  await p.waitForSelector('.mw-end');
  assert.equal((await journal()).lanternWins,1);
  assert.equal((await journal()).winterWins,1);
  await click('Same seed');
  assert.equal(await p.evaluate(()=>window.moltwood.game.lantern.kits.length),2);
  assert.deepEqual(errors,[]);
  console.log('Echo, Lantern, replay, pinning, dual gifts, winter and save counts passed.');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
