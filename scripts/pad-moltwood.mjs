// Chromium, synthetic standard controller. Hardware mapping, audio activation and
// wireless reconnection still benefit from a pass with physical controllers.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
const dir='moltwood.local/pad';
await mkdir(dir,{recursive:true});
const errors=[];
const browser=await chromium.launch({args:['--mute-audio']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const pad=window.testPad={connected:true,index:0,mapping:'standard',axes:[0,0],
      buttons:Array.from({length:17},()=>({pressed:false}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    let frame=0,id=0;
    const queue=new Map();
    window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
    window.cancelAnimationFrame=id=>queue.delete(id);
    window.padStep=(ticks=1,buttons=[],axes=[0,0])=>{
      pad.axes=axes;
      for(let i=0;i<pad.buttons.length;i++)pad.buttons[i].pressed=buttons.includes(i);
      while(ticks--){
        const next=Array.from(queue.values());queue.clear();
        const t=155+1000/60*++frame;
        for(const f of next)f(t);
      }
      const w=window.moltwood,g=w.game,e=document.activeElement;
      return {phase:g.phase,live:w.started,paused:w.paused,level:g.hero.level,rerolls:g.rerolls,
        x:g.hero.x,y:g.hero.y,leap:g.hero.leap,options:g.options.join(','),focus:e?.textContent?.slice(0,22),
        card:[...document.querySelectorAll('.mw-card')].indexOf(e),slider:e?.valueAsNumber,
        active:document.querySelector('.mw-paper')?.className};
    };
  });
  await page.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=137');
  await page.evaluate(()=>{const v=window.moltwood.view;window.redraw=v.frame.bind(v);v.frame=()=>{};});
  const step=(...args)=>page.evaluate(args=>window.padStep(...args),args);
  const press=async i=>{await step(1,[i]);return step(2);};
  const snap=async name=>{
    await page.evaluate(()=>{window.redraw();return document.fonts.ready;});
    await page.screenshot({path:dir+'/'+name+'.png'});
  };
  const idle=await step(16,[],[.12,-.13]);
  assert.equal(idle.live,false);
  const moving=await step(20,[],[.91,.1]);
  assert(moving.live&&moving.x>idle.x+20);
  // Hold the pounce and a direction across a molt; neither may move the cursor or buy a card.
  const molt=await step(110,[0],[1,0]);
  assert.equal(molt.phase,'molt');assert.equal(molt.card,0);
  await step(2);
  const held=await press(0);
  assert.equal(held.phase,'molt');assert.equal(held.level,0);
  const card=await press(15);
  assert.equal(card.card,1);
  await snap('molt');
  const redraw=await press(3);
  assert(redraw.rerolls<molt.rerolls&&redraw.options!==molt.options);
  const pick=await press(2);
  assert.equal(pick.level,1);assert.equal(pick.phase,'roam');
  const map=await press(3);
  assert(map.paused&&map.active.includes('mw-map'));
  assert.equal((await press(1)).paused,false);
  const menu=await press(9);
  assert(menu.paused&&menu.focus.includes('Resume'));
  await snap('pause');
  const volume=await press(13);
  assert(Number.isFinite(volume.slider));
  const gain=await press(15);
  assert.equal(gain.slider,Math.min(100,volume.slider+5));
  await press(1);
  const book=await press(4);
  assert(book.paused&&book.active.includes('mw-book'));
  await press(1);await press(1);
  const dash=await step(2,[5],[0,-.89]);
  assert(dash.leap>0);
  await page.evaluate(()=>{
    const p=window.testPad;p.connected=false;
    window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:p}));
  });
  const unplug=await step(3);
  assert(unplug.paused);
  await page.keyboard.press('Escape');
  const keyboard=await step(3);
  assert.equal(keyboard.paused,false);
  console.log('Standard gamepad',JSON.stringify({idle:idle.x,moved:moving.x,molt:molt.options,redraw:redraw.options,
    volume:[volume.slider,gain.slider],book:book.active,unplug:unplug.paused,keyboard:!keyboard.paused}));
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
