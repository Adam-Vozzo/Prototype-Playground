// Browser checks use the ordinary game and its saved voyage states. The
// starting ship is the same earned five-climb file as parade-chimefall.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {KEY,exportSave,importSave} from '../src/prototypes/chimefall/save.ts';
import {STEP} from '../src/prototypes/chimefall/world.ts';
import {courses} from '../src/prototypes/chimefall/voyage.ts';
const mode=process.argv[2]||'pictures';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/lantern';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const data=await readFile(file,'utf8');
await mkdir(dir+'/raw',{recursive:true});
const video=mode==='capture';
const film=mode==='film';
const album=mode==='album';
const size={width:1280,height:720};
function prior(route,near=false) {
  const settings={};
  const {world:w}=importSave(data,settings);
  if(mode==='access')settings.reduced=true;
  assert(w.yard.ready&&w.launch());
  assert(w.journey.commissions.wear(['inlet','ice','cinder'][route]));
  for(let n=0;n<960;n++)w.step();
  for(let i=0;i<=route;i++){
    const a=w.journey.atlas,v=a.board(i);
    for(let f=0;f<60*330&&!v.done;f++){
      if(i===route && (near?v.lit===v.target-1&&v.fitting&&v.work[1]>.56:v.time>=(mode==='first'?0:12)))break;
      if(f%15===0){
        v.ring();
        const q=v.index===1 && v.untilBolt<1.5?v.nextBolt:v.slowest;
        v.send(q);
      }
      v.step(STEP);
    }
    if(i<route){assert(v.done);assert(a.finish(v));}else assert(!v.done);
  }
  return exportSave(w,settings);
}
import {recordDeck} from './film-chimefall.mjs';
const errors=[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const bounds=[];
async function exercise(i,near=false){
  const state=prior(i,near);
  const ctx=await browser.newContext({viewport:film?{width:1280,height:851}:size,recordVideo:video?{dir:dir+'/raw',size}:undefined});
  const p=await ctx.newPage();
  p.setDefaultTimeout(7100);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  if(film)await p.addInitScript(()=>window.filmDeck=true);
  if(video||film)await p.addInitScript(recordDeck);
  await p.addInitScript(([key,s])=>{
    if(localStorage.getItem(key)||sessionStorage.getItem(key))return;
    const data=JSON.parse(s);
    data.now=Date.now();
    localStorage.setItem(key,JSON.stringify(data));
  },[KEY,state]);
  const saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  const wait=ms=>p.waitForTimeout(ms);
  const prefix=i===0?'shoals':i===1?'storm':'orchard';
  const shot=async n=>{
    const tag=prefix+'-'+n;
    const boxes=await p.locator('button:visible').evaluateAll(els=>els.filter(el=>{
      const b=el.getBoundingClientRect();
      return b.left<-.5||b.right>innerWidth+.5||el.scrollWidth-el.clientWidth>1;
    }).map(el=>el.textContent.slice(0,43)));
    if(boxes.length)bounds.push({tag,boxes});
    await p.screenshot(video||album?{path:dir+'/'+tag+'.jpg',quality:95}:{path:dir+'/'+tag+'.png'});
  };
  const deck=p.locator('.cf-nav');
  await p.goto(url);
  await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await wait(260);
  if(i===0&&!near&&!video)await shot('valley');
  const board=async()=>{
    await p.locator('[data-job="0"]').click();
    const row=p.locator('[data-course="'+i+'"]');
    await row.waitFor();
    if(!near&&!video&&!album&&!film)await shot('chart');
    await row.click();
    await deck.waitFor();
  };
  await board();
  if(film){
    const [width,height]=await p.locator('.cf-nav canvas.cf-world').evaluate(canvas=>{
      window.startDeck(canvas);return [canvas.width,canvas.height];
    });
    console.log({width,height});
    await p.keyboard.press('1');
    await wait(2390);
    await p.keyboard.press('2');
    await wait(1630);
    await p.keyboard.press('3');
    await wait(1350);
    await p.keyboard.press('Space');
    await wait(770);
    await p.keyboard.press('2');
    await wait(1920);
  }else if(video||album){
    await p.mouse.move(1266,620);
    // Keep the signal visible and direct the apprentices through an actual
    // catch. Watching an island light and hearing the bell take precedence.
    await p.keyboard.press(i===2?'2':'1');
    await wait(795);
    await shot('crew');
    if(i===1) {
      await p.locator('.cf-bolt[data-station="1"]').waitFor();
      await shot('strike');
      await wait(520);
    }
    await p.keyboard.press('2');
    await wait(625);
    await shot('harbor');
    if(video){
      await wait(1250);await p.keyboard.press('3');
      await wait(1230);await p.keyboard.press('Space');
      await wait(880);await p.keyboard.press('2');
      await wait(2090);
    }
  }else if(near){
    await p.locator('.cf-arrival').waitFor({timeout:19000});
    await shot('arrival');
    const a=(await saved()).journey.atlas;
    assert(a.best[i]>0);
    await p.locator('.cf-arrival .cf-main').click();
    await p.locator('[data-course="0"]').waitFor();
    if(i<2)assert(await p.locator('[data-course="'+(i+1)+'"]').isEnabled());
    await shot('next');
    await p.keyboard.press('Escape');
    await p.locator('.cf-nav').waitFor({state:'hidden'});
    await wait(220);
    await shot('souvenir');
    await p.locator('.cf-peak').click();
    await p.getByRole('button',{name:'Recast the bell'}).click();
    await p.getByRole('button',{name:'Recast',exact:true}).click();
    await wait(650);
    await shot('home');
    const fresh=await saved();
    assert.equal(fresh.journey.atlas.best[i],a.best[i]);
  }else{
    await wait(270);
    await shot('deck');
    await p.keyboard.press('3');
    assert.equal(await p.locator('[data-station="2"]').getAttribute('aria-pressed'),'true');
    await wait(video?2070:880);await p.keyboard.press('Space');
    if(video)await wait(1460);
    await p.keyboard.press('2');
    await wait(video?1410:270);
    await shot('wind');
    if(video){
      for(const k of ['1','3','2','1','2','3']){
        await p.keyboard.press(k);
        await wait(1540);
      }
      await shot('pass');
    }else if(mode==='pictures'||mode==='access'){
      const sizes=i===0?[[320,568],[390,844],[667,375],[1024,768],[2560,1080]]:[[390,844]];
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        await wait(180);await shot(width);
      }
      await p.setViewportSize(size);
      await p.locator('[data-station="0"]').click();
      assert.equal(await p.locator('[data-station="0"]').getAttribute('aria-pressed'),'true');
      await p.locator('.cf-nav .cf-hud button').first().click();
      await p.keyboard.press('Escape');
      await deck.waitFor({state:'hidden'});
      const exit=await saved();
      assert(exit.journey.atlas.runs[i].time>12);
      assert(exit.age>JSON.parse(state).age);
      assert.equal(exit.journey.launches,JSON.parse(state).journey.launches);
      await p.reload();
      await p.locator('.cf-world').first().waitFor();
      await p.locator('.cf-game > .cf-stage .cf-menu').click();
      await p.locator('.cf-modal').getByRole('button',{name:/Lantern Run/}).click();
      await p.locator('[data-course="'+i+'"]').click();
      await deck.waitFor();
      await wait(310);
      await p.locator('.cf-nav .cf-hud button').last().click();
      const after=await saved();
      const before=exit.journey.atlas.runs[i].time;
      const resumed=after.journey.atlas.runs[i].time;
      assert(resumed>before,JSON.stringify({i,before,resumed,exitAge:exit.age,afterAge:after.age,errors}));
      await writeFile(dir+'/'+prefix+'.json',JSON.stringify(after));
    }
  }
  const clip=p.video();
  const mix=video||film?await p.evaluate(()=>{window.stopDeck();return window.deckMix}):undefined;
  await ctx.close();
  if(film)assert(mix.length>32000,'Canvas recorder returned no frames');
  if(film)await writeFile(dir+'/raw/'+prefix+'-film.webm',Buffer.from(mix,'base64'));
  if(clip){
    await clip.saveAs(dir+'/raw/'+prefix+'-video.webm');
    await writeFile(dir+'/raw/'+prefix+'-audio.webm',Buffer.from(mix,'base64'));
  }
}
try{
  for(let i=0;i<courses.length;i++){
    if(process.env.CHIMEFALL_COURSE && Number(process.env.CHIMEFALL_COURSE)!==i)continue;
    if(mode!=='finish')await exercise(i);
    if(mode==='finish'||mode==='access')await exercise(i,true);
  }
}finally{await browser.close()}
await writeFile(dir+'/results.json',JSON.stringify({errors,bounds},null,2));
console.log(JSON.stringify({errors,bounds}));
assert.deepEqual(errors,[]);
