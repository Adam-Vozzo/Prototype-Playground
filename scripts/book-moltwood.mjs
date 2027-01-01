
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { allParts,blankBuild } from '../src/prototypes/moltwood/traits.ts';
const dir='moltwood.local/book',file=pathToFileURL('moltwood.local/capture.html').href+'?seed=55';
const browser=await chromium.launch({args:['--mute-audio']});
const errors=[];
try{
  await mkdir(dir,{recursive:true});
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(parts=>{
    const key='moltwood:fieldbook:1';
    const content=JSON.stringify({known:parts,pinned:'shell',runs:8,wins:4});
    localStorage.setItem(key,content);sessionStorage.setItem(key,content);
  },allParts);
  await p.goto(file);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForSelector('.mw-world');
  const shot=async name=>{
    await p.waitForTimeout(250);
    await p.screenshot({path:dir+'/'+name+'.png'});
  };
  await p.evaluate(parts=>{
    const w=window.moltwood;
    w.begin();
    const g=w.game;
    g.comet.stage='home'; g.comet.reward='pending';
    g.time=27;g.hero.level=Object.values(parts).reduce((a,b)=>a+b);
    g.hero.parts=parts;
    g.hero.invincible=40;
  },{...blankBuild(),horn:2,fin:1,tail:1,crown:1,whisker:2,shell:1,thorn:2});
  const pending=p.locator('.mw-pending');
  await pending.waitFor();
  assert.match(await pending.textContent(),/◆ (Keeper|Skipper|Hunter|Gatherer)/);
  await p.waitForSelector('.mw-ribbon');
  assert.equal(await p.locator('.mw-ribbon .mw-paired').count(),6);
  await shot('hunter-ribbon');
  await p.locator('.mw-ribbon').click();
  await p.waitForSelector('.mw-book');
  await p.locator('.mw-known').last().hover();
  assert.equal(await p.locator('.mw-known').count(),allParts.length);
  assert.equal(await p.locator('.mw-chapter.mw-unlocked').count(),2);
  const issues=[];
  for (const [width,height] of [[1280,720],[844,390],[390,844],[320,568]]) {
    await p.setViewportSize({width,height});
    await shot('traits-'+width);
    const report=await p.evaluate(()=>{
      const buttons=Array.from(document.querySelectorAll('.mw-book button'));
      const overlay=document.querySelector('.mw-overlay');
      const rects=buttons.map(b=>b.getBoundingClientRect());
      return {row:Math.min(...rects.map(b=>b.width)),h:Math.min(...rects.map(b=>b.height)),
        right:Math.max(...rects.map(b=>b.right)),frame:overlay.scrollHeight,overflow:overlay.scrollWidth-innerWidth};
    });
    console.log(width,report);
    if(report.row<40 || report.h<40 || report.right>width+.1 || report.overflow>0) issues.push(width);
  }
  assert.deepEqual(issues,[]);
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
