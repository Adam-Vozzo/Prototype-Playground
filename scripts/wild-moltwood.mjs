// A past-spring journal in a clean browser. No simulation state is assigned.
// Read the compass and use ordinary WASD, Space, map clicks, redrawing and meals.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir,writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { route } from './route-moltwood.mjs';
import { wildRoute } from './wild-route-moltwood.mjs';
const seed=Number(process.argv[2])||137;
const family=process.argv[3]||'Hunter';
const width=Number(process.argv[4])||1280;
const height=width<360?568:width<480?844:width<1000?390:720;
const journal='moltwood:fieldbook:1';
const pin={Hunter:'horn',Gatherer:'whisker',Keeper:'shell',Skipper:'moth'}[family];
assert(pin);
const dir='moltwood.local/form-'+family+'-'+seed+'-'+width;
const browser=await chromium.launch({args:['--mute-audio']});
try{
  await mkdir(dir,{recursive:true});
  const p=await browser.newPage({viewport:{width,height}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({journal,pin})=>{
    if(!sessionStorage.getItem(journal))localStorage.setItem(journal,JSON.stringify({known:[pin],pinned:pin,wins:1}));
    const raf=new Map();
    let now=0,k=0;
    window.requestAnimationFrame=fn=>{raf.set(++k,fn);return k;};
    window.cancelAnimationFrame=n=>raf.delete(n);
    window.next=()=>{
      const jobs=[...raf.values()];raf.clear();
      now+=1000/60;
      for(const fn of jobs)fn(now);
    };
  },{journal,pin});
  const ready=()=>p.evaluate(()=>document.fonts.ready);
  await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed='+seed);
  await ready();
  await p.evaluate('window.route = (' + route.toString() + ')');
  await p.evaluate('window.wildRoute = (' + wildRoute.toString() + ')');
  await p.evaluate(family=>{
    const w=window.moltwood,keys=new Set();
    window.draw=w.view.frame.bind(w.view);
    w.view.frame=()=>{};
    const sound=w.sound.emit.bind(w.sound);
    window.events=[];
    w.sound.emit=(e,h)=>{
      if(['change','ignite','scatter','brace','surf','root','share'].includes(e.cue))
        window.events.push([e.cue,+w.game.time.toFixed(2),e.x,e.y]);
      sound(e,h);
    };
    const key=(code,down)=>{
      const key=code.startsWith('Key')?code.slice(3).toLowerCase():code==='Space'?' ':code.slice(5);
      document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,cancelable:true,bubbles:true}));
    };
    const tap=code=>{ key(code,true);key(code,false); };
    window.go=goal=>{
      const g=w.game,h=g.hero,mark=g.wild;
      for(let i=0;i<(goal==='spring'?5000:1400);i++) {
        const done=goal==='ready'&&document.querySelector('.mw-wild-site')||
          goal==='call'&&document.querySelector('.mw-call-home').checkVisibility()||
          goal==='offer'&&mark.formsReady||goal==='ring'&&mark.rest>.4||
          goal==='form'&&!!mark.form||goal==='respond'&&mark.count;
        if(g.phase==='lost'||g.phase==='won'||goal==='ring'&&mark.form||done||!goal)break;
        const out=goal==='call'?window.route(g):window.wildRoute(g,family,window.route);
        const axis=out.choice||out.redraw?[]:[Math.abs(out.dx)>.37?out.dx>0?'KeyD':'KeyA':'',
          Math.abs(out.dy)>.37?out.dy>0?'KeyS':'KeyW':''].filter(Boolean);
        for(const k of keys)if(!axis.includes(k)){key(k,false);keys.delete(k);}
        for(const k of axis)if(!keys.has(k)){key(k,true);keys.add(k);}
        if(out.choice)tap('Digit'+out.choice);
        else if(out.redraw)tap('KeyR');
        else if(out.leap)tap('Space');
        for(let j=0;j<(out.choice||out.redraw?1:4);j++)window.next();
      }
      for(const c of keys)key(c,false);keys.clear();
      window.draw();
      return {time:+g.time.toFixed(2),phase:g.phase,form:mark.form,pass:mark.count,waiting:mark.rest,ready:mark.formsReady,n:h.level,hp:h.hp};
    };
  },family);
  const shot=async name=>{
    const report=await p.evaluate(()=>{
      for(const a of document.getAnimations())a.finish();
      const panel=document.querySelector('.mw-overlay');
      const clips=Array.from(panel.querySelectorAll('button')).filter(b=>b.checkVisibility()).filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width<40||r.height<40||r.x<-.5||r.right>innerWidth+.5;
      }).map(b=>b.textContent);
      return {wide:panel.scrollWidth-panel.clientWidth,clips};
    });
    await p.screenshot({path:dir+'/'+name+'.png'});
    assert.deepEqual(report,{wide:0,clips:[]});
  };
  const press=async k=>{await p.keyboard.press(k);await p.evaluate(()=>window.next());};
  const click=async selector=>p.evaluate(s=>{const b=document.querySelector(s);b.click();window.next();},selector);
  const walk=async(name,goal)=>{
    const info=await p.evaluate(goal=>window.go(goal),goal);
    console.log(name,JSON.stringify(info));
    await shot(name);
    return info;
  };
  assert((await walk('01-offer','offer')).ready);
  if(process.argv.includes('--invite')){
    await walk('01-invite','call');
    assert(await p.locator('.mw-call-home').isVisible());
    await click('.mw-call-home');
  }else await press('m');
  await shot('02-map');
  const offered=await p.locator('.mw-wild-site').count();assert(offered>0);
  await click('.mw-wild-site');
  await walk('03-enter','ring');
  assert.equal((await walk('04-form','form')).form,family);
  assert(await p.locator('.mw-banner').isVisible());
  assert((await walk('05-answer','respond')).pass>0);
  await press('Escape');
  await p.evaluate(()=>{
    const btn=Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Field notes'&&b.checkVisibility());
    if(!btn)throw Error('Missing Field notes button');
    btn.click();window.next();
  });
  assert.equal(await p.locator('.mw-wild-ledger').count(),1);
  await shot('06-book');
  const events=await p.evaluate(()=>window.events);
  await writeFile(dir+'/events.json',JSON.stringify(events));
  console.log('Wild audio',JSON.stringify(events.slice(0,6)));
  assert.equal(events.filter(e=>e[0]==='change').length,1);
  const stored=await p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),journal);
  assert(stored.wildForms.includes(family));
  if(process.argv.includes('--spring')){
    await press('Escape');
    await press('Escape');
    const result=await walk('07-spring','spring');
    assert.equal(result.phase,'won');
    const stored=await p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),journal);
    assert(stored.wildWins.includes(family));
    await p.reload();await ready();
    await press('Escape');
    await p.evaluate(()=>{
      const btn=Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Field notes'&&b.checkVisibility());
      btn.click();window.next();
    });
    assert((await p.locator('.mw-wild-ledger small').textContent()).includes('1/4'));
    await shot('08-journal');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
