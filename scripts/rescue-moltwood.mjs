// Real two-finger control check in the offline capture build. A virtual RAF
// steps the game at 60 Hz. The test only reads game state and sends touches.
import {strict as assert} from 'node:assert';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir, writeFile} from 'node:fs/promises';
const dir='moltwood.local/rescue';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
const file=pathToFileURL('moltwood.local/capture.html').href;
const errors=[],shots=[];
try{
 for(const [width,height] of [[320,568],[844,390],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    let n=0,k=0;
    const next=new Map();
    window.requestAnimationFrame=fn=>{next.set(++n,fn);return n};
    window.cancelAnimationFrame=id=>next.delete(id);
    window.stepN=count=>{
      for(let i=0;i<count;i++){
        const now=1000+ (++k)*1000/60;
        const frames=[...next.values()];
        next.clear();for(const fn of frames)fn(now);
      }
      const m=window.moltwood,g=m.game,h=g.hero;
      const q=g.refuge?.call?.animal,ally=g.refuge?.escort;
      const visible=sel=>[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().width>0);
      const labels=visible('.mw-tip,.mw-banner').map(e=>e.innerText);
      const el=document.querySelector('.mw-pounce'),btn=el.getBoundingClientRect();
      return {
        time:+g.time.toFixed(2),phase:g.phase,serial:h.serial,saved:g.refuge.saved,
        guest:ally?.animal.kind,stage:ally?.stage,voice:q?.kind,
        ux:q?.x-h.x,uy:q?.y-h.y,locked:h.leap>0||h.recharge>.04,
        overflow:document.documentElement.scrollWidth-innerWidth,
        tap:{x:btn.x+btn.width/2,y:btn.y+btn.height/2,id:2},
        size:btn.width,labels,
      };
    };
  });
  await p.goto(file+'?seed=19');
  await p.evaluate(async()=>{await document.fonts.ready;window.stepN(2)});
  const input=await p.context().newCDPSession(p);
  const press=(type,touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
  const step=n=>p.evaluate(n=>window.stepN(n),n);
  const photo=async(tag,data)=>{
    shots.push({width,height,tag,...data});assert(data.overflow<=0);
    assert(data.labels.length<=1);assert(data.size>=44);
    await p.screenshot({path:dir+'/'+tag+'-'+width+'.png'});
  };
  const stick={x:48,y:height-94,id:1};
  await press('touchStart',[stick]);
  let state=await step(9);
  assert.equal(state.voice,'peep');
  await photo('plea',state);
  const aim=()=>{
    const len=Math.hypot(state.ux,state.uy)||1;
    return {x:stick.x+38*state.ux/len,y:stick.y+38*state.uy/len,id:1};
  };
  for(let i=0;i<16&&state.voice&&!state.saved;i++){
    const left=aim();
    await press('touchMove',[left]);
    if(!state.locked&&Math.hypot(state.ux,state.uy)<60){
      await press('touchStart',[left,state.tap]);
      await step(1);
      await press('touchEnd',[]);
      await press('touchStart',[stick]);
      await press('touchMove',[left]);
    }
    state=await step(5);
  }
  await press('touchEnd',[]);
  assert.equal(state.saved,1);assert.equal(state.guest,'peep');
  state=await step(13);
  if(state.phase==='molt'){
    await p.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).map(a=>a.finished))});
    await photo('choice',state);
    const b=await p.locator('.mw-card').first().boundingBox();
    const card={x:b.x+b.width/2,y:b.y+b.height/2,id:9};
    if(width===320){
      await press('touchStart',[{...card,id:8}]);
      await press('touchMove',[{...card,id:8,y:card.y+67}]);
      await press('touchEnd',[]);
      assert.equal((await step(4)).phase,'molt','a drag must leave the choice open');
    }
    await p.evaluate(()=>{window.choiceLog=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click']){
      addEventListener(type,e=>window.choiceLog.push([type,e.target.tagName,e.target.className,e.cancelable,e.touches?.length]),{capture:true,once:true});
    }});
    await press('touchStart',[card]);
    await press('touchEnd',[]);
    try{
      await p.waitForFunction(()=>window.moltwood.game.phase==='roam',null,{polling:35,timeout:1450});
    }catch(e){console.log('Touch log',width,card,await p.evaluate(()=>window.choiceLog));throw e;}
    state=await step(12);
  }
  assert.equal(state.phase,'roam');
  const level=await p.evaluate(()=>window.moltwood.game.hero.level);
  assert.equal(level,1,'one fresh tap pays for just one molt');
  await photo('catch',state);
  assert.equal(state.stage,'follow');
  console.log(width,state.time,state.guest,state.stage,state.labels);
  await p.close();
 }
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/checks.json',JSON.stringify({shots,errors},null,2));
}finally{await browser.close()}
