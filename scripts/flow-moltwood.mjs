// Cold start without a seed or journal. Steer through the first map, optional
// crossing and reward with the real keyboard or touch controls. The stepped RAF
// suppresses drawing between checks so this can share a single CPU slot.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { mkdir,writeFile } from 'node:fs/promises';
import { route } from './route-moltwood.mjs';

const mode=process.argv[2]||'desktop', label=process.argv[3]||'flow';
const [width,height]=({desktop:[1280,720],portrait:[390,844],narrow:[320,568],wide:[844,390]})[mode];
const touch=mode!=='desktop', errors=[], run=[];
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.addInitScript(()=>{
    let frame=0,id=0;
    const queue=new Map();
    window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
    window.cancelAnimationFrame=id=>queue.delete(id);
    window.step=steps=>{
      while(steps-- > 0){
        const next=Array.from(queue.values());queue.clear();
        const t=155+1000/60*++frame;
        for(const f of next)f(t);
      }
    };
  });
  await p.goto(pathToFileURL('moltwood.local/capture.html').href);
  await p.evaluate(()=>document.fonts.ready);
  await p.evaluate('window.walk=('+route.toString()+')');
  const seed=await p.evaluate(()=>{
    const w=window.moltwood;
    window.paint=w.view.frame.bind(w.view);
    w.view.frame=()=>{};
    window.step(1);window.paint();
    return w.game.seed;
  });
  const dir='moltwood.local/'+label+'-'+mode;
  await mkdir(dir,{recursive:true});
  const sink=await p.context().newCDPSession(p);
  const press=(type,touchPoints)=>sink.send('Input.dispatchTouchEvent',{type,touchPoints});
  const find=async(selector,n=0)=>p.evaluate(({selector,n})=>{
    const item=document.querySelectorAll(selector)[n];
    if(!item)throw Error('Missing control '+selector+' '+n);
    item.scrollIntoView({block:'nearest'});
    const r=item.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
  },{selector,n});
  const tap=async(selector,n)=>{
    const pos=await find(selector,n);
    if(touch)await p.touchscreen.tap(...pos);else await p.mouse.click(...pos);
    await p.evaluate(()=>window.step(2));
  };
  let pointer=false,last=[],thumb={x:54,y:Math.round(height*.71),id:1};
  const nudge=async(dx,dy,leap=false)=>{
    const sx=Math.abs(dx)>.37?Math.sign(dx):0,sy=Math.abs(dy)>.37?Math.sign(dy):0;
    if(touch){
      if(!sx && !sy){if(pointer)await press('touchEnd',[]);pointer=false;last=[];return;}
      if(!pointer){await press('touchStart',[thumb]);pointer=true;}
      const hand={x:thumb.x+sx*35,y:thumb.y+sy*35,id:1};
      if(sx!==last[0]||sy!==last[1])await press('touchMove',[hand]);
      last=[sx,sy];
      if(leap){
        const [x,y]=await find('.mw-pounce');
        await press('touchStart',[hand,{x,y,id:2}]);
        const roam=await p.evaluate(()=>{window.step(1);return window.moltwood.game.phase==='roam';});
        await press('touchEnd',[]);
        pointer=false;last=[];
        if(roam)await nudge(dx,dy,false);
      }
    }else{
      const next=[sx>0?'d':sx<0?'a':'',sy>0?'s':sy<0?'w':''].filter(Boolean);
      for(const k of last)if(!next.includes(k))await p.keyboard.up(k);
      for(const k of next)if(!last.includes(k))await p.keyboard.down(k);
      if(leap)await p.keyboard.press('Space');
      last=next;
    }
  };
  const status=(steps=0)=>p.evaluate(steps=>{
    window.step(steps);
    const w=window.moltwood,g=w.game,h=g.hero,f=g.comet;
    const visible=selector=>{
      const el=document.querySelector(selector);
      return el&&el.checkVisibility()?el.textContent||'-':'';
    };
    const dist=q=>Math.hypot(q.x-h.x,q.y-h.y);
    const target=dist(f.from)<dist(f.to)?f.from:f.to;
    return {seed:g.seed,t:+g.time.toFixed(2),phase:g.phase,stage:f.stage,reward:f.reward,count:f.count,
      hp:h.hp,level:h.level,day:g.day,boss:g.boss?.kind,x:Math.round(h.x),y:Math.round(h.y),
      notice:visible('.mw-banner'),tip:visible('.mw-tip')||visible('.mw-quest'),map:visible('.mw-map-button'),
      promise:visible('.mw-pending'),hint:visible('.mw-title'),marker:target.region,
      close:!!g.near,suggest:window.walk(g,'comet'),pause:w.paused};
  },steps);
  const seen=new Set();
  const snap=async(name,menu=false)=>{
    if(seen.has(name))return;
    seen.add(name);
    if(menu)await p.waitForTimeout(250);
    await p.evaluate(()=>window.paint());
    const s=await status();
    run.push({name,...s});
    await p.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94});
  };
  await snap('00-arrival');
  let visited=false,chosen=false,arrival=0;
  for(let frame=0;frame<5900;){
    const s=await status(),g=s.suggest;
    if(s.phase==='molt'){
      await nudge(0,0);
      if(!s.level)await snap('01-first-molt',true);
      if(s.reward==='offered')await snap('15-family-gift',true);
      if(touch)await tap('.mw-card',g.choice-1);
      else {await p.keyboard.press(String(g.choice)); await status(2);}
      if(s.reward==='offered')chosen=true;
      continue;
    }
    if(s.phase!=='roam'){await snap('19-ending',true);break;}
    if(s.level&&s.t<5)await snap('02-first-part');
    if(s.t>7&&s.t<10&&s.tip)await snap('03-hint');
    if(s.t>12&&s.t<15&&s.tip)await snap('04-objective');
    if(!visited&&s.t>=16.55&&(s.tip||s.t>=19.7)){
      await nudge(0,0);
      await snap('05-discovery');
      if(await p.locator('.mw-open-flight').isVisible())await tap('.mw-open-flight');
      else if(touch){await tap('.mw-pause');await snap('06-paused',true);await tap('.mw-pause-page .mw-toolbar:first-of-type button',2);}
      else {await p.keyboard.press('m');await status(2);}
      await snap('07-map',true);
      await tap('.mw-site',s.marker);
      visited=true;
      await snap('08-tracked');
      continue;
    }
    if(visited&&s.close&&s.stage==='perched')await snap('09-roost');
    if(s.stage==='flying'){
      if(s.count===0)await snap('10-launch');
      if(s.count===1)await snap('11-ring');
      if(s.count===3)await snap('12-turn');
      if(s.count===5)await snap('13-final');
    }
    if(s.reward==='pending'){
      if(!arrival)arrival=s.t;
      await snap('14-delivery');
      if(s.t-arrival>3.9)await snap('14-held');
    }
    if(chosen)await snap('16-after');
    if(s.boss)await snap('17-guardian');
    if(s.day>0){await snap('18-migration');break;}
    if(!visited){
      const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][Math.floor(s.t/1.34)%4];
      await nudge(dx,dy);
    }else if(!g.wait)await nudge(g.dx,g.dy,g.leap);
    const batch=s.stage==='flying'||s.boss||s.close?6:visited?10:12;
    await status(batch);frame+=batch;
  }
  await nudge(0,0);
  await writeFile(dir+'/check.json',JSON.stringify({run,errors},null,2));
  console.log(mode,seed,run.map(r=>r.name+'@'+r.t).join(' '));
  console.log('Reward',chosen,'errors',errors);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
