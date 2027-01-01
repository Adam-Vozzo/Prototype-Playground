// Exercise both routes and the light meter in a fresh offline tab with an earned
// spring journal. The controls below never write simulation state.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir,writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { route } from './route-moltwood.mjs';
import { CROSSING } from '../src/prototypes/moltwood/lantern.ts';
const seed=Number(process.argv[2])||137;
const width=Number(process.argv[3])||1280;
const height=width<480 ? (width<360?568:844) : width<1000?390:720;
const touch=process.argv.includes('--touch');
const dir='moltwood.local/lamps-'+seed+'-'+width+(touch?'-touch':'');
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(dir,{recursive:true});
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   localStorage.setItem('moltwood:fieldbook:1',JSON.stringify({known:['hood','glow','sail'],pinned:'hood',wins:1,best:9}));
   const frames=new Map();
   let k=0,now=0;
   window.requestAnimationFrame=f=>{frames.set(++k,f);return k;};
   window.cancelAnimationFrame=i=>frames.delete(i);
   window.next=()=>{
     const jobs=[...frames.values()];frames.clear();
     now+=1000/60;
     for(const task of jobs)task(now);
   };
 });
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed='+seed);
 await p.evaluate(()=>document.fonts.ready);
  await p.evaluate(n=>{window.gildDistance=n;},CROSSING);
 await p.evaluate('window.walk=('+route.toString()+')');
 const shot=async name=>{
   await p.evaluate(()=>{for(const a of document.getAnimations())a.finish();});
   await p.screenshot({path:dir+'/'+name+'.png'});
 };
 const click=async cls=>{
   if(touch) {
     const [x,y]=await p.evaluate(cls=>{
       const item=document.querySelector(cls);
       if(!item?.checkVisibility())throw Error('No touch target '+cls);
       item.scrollIntoView({block:'nearest'});
       const r=item.getBoundingClientRect();
       return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
     },cls);
     await p.touchscreen.tap(x,y);
     await p.evaluate(()=>window.next());
   } else await p.evaluate(cls=>{document.querySelector(cls).click();window.next();},cls);
 };
 await click('.mw-trails-button');
 if(width<780)await click('.mw-route-tabs button:last-child');
 await shot('01-trails');
 await click('.mw-light-trail');await shot('02-night');
 const art=await p.evaluate(()=>{
   const w=window.moltwood;
   window.illustrate=w.view.frame.bind(w.view);
   w.view.frame=()=>{};
   window.noises=[];
   const speak=w.sound.emit.bind(w.sound);
   w.sound.emit=(e,h)=>{if(['spark','charge','kit','tend','gild','shield'].includes(e.cue))window.noises.push([+w.game.time.toFixed(2),e.cue]);speak(e,h);};
   const keys=new Set();
   const key=(code,on)=>{
     const evt=new KeyboardEvent(on?'keydown':'keyup',{code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code.slice(5),bubbles:true,cancelable:true});
     document.dispatchEvent(evt);
   };
   window.arrived=target=>{
     const g=w.game,light=g.lantern;
     return g.phase==='lost'||target==='full'&&light.origin&&g.phase==='roam'||target==='visit'&&light.tending>.17||
       target==='wake'&&light.lit||target==='shine'&&(light.reach>=window.gildDistance||light.lit===2)||target==='two'&&light.lit===2;
   };
   window.walkTo=target=>{
     for(let i=0;i<600;i++){
       const g=w.game;
       if(!target||window.arrived(target))break;
       const out=window.walk(g,'lantern');
       const axis=out.choice?[]:[Math.abs(out.dx)>.37?out.dx>0?'KeyD':'KeyA':'',Math.abs(out.dy)>.37?out.dy>0?'KeyS':'KeyW':''].filter(Boolean);
       for(const c of keys)if(!axis.includes(c)){key(c,false);keys.delete(c);}
       for(const c of axis)if(!keys.has(c)){key(c,true);keys.add(c);}
       if(out.choice){const code='Digit'+out.choice;key(code,true);key(code,false);}
       for(let j=0;j<(out.choice?1:3);j++)window.next();
     }
     window.illustrate();
     const g=w.game,l=g.lantern,h=g.hero,q=document.querySelector('.mw-lamp-progress');
     const r=q.getBoundingClientRect(),text=q.checkVisibility()?q.textContent:'';
     return {phase:g.phase,t:+g.time.toFixed(2),lit:l.lit,sparks:l.sparks,gold:l.gold,reach:l.reach,health:h.hp,
       fits:!text||r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,text};
   };
   return w.game.lantern.kits.map(k=>[k.x,k.y]);
 });
 const input=await p.context().newCDPSession(p);
 const point={id:1,x:Math.round(width*.2),y:Math.round(height*.59)};
 const act=(type,touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
 let stick=false;
 const release=async()=>{
   if(stick)await act('touchEnd',[]);
   stick=false;
 };
 const joystick=async target=>{
   for(let i=0;i<340;i++) {
     const out=await p.evaluate(t=>window.arrived(t)?null:window.walk(window.moltwood.game,'lantern'),target);
     if(!out)break;
     if(out.choice){
        await release();await click('.mw-card:nth-child('+out.choice+')');
     }else if(!out.dx&&!out.dy)await release();
     else{
       if(!stick){await act('touchStart',[point]);stick=true;}
       await act('touchMove',[{id:1,x:point.x+out.dx*36,y:point.y+out.dy*36}]);
     }
     await p.evaluate(()=>{for(let j=0;j<6;j++)window.next();});
   }
   await release();
   return p.evaluate(()=>window.walkTo(''));
 };
 const walk=async (name,target)=>{
   const result=touch ? await joystick(target) : await p.evaluate(target=>window.walkTo(target),target);
   console.log(name,JSON.stringify(result));
   await shot(name);
   assert(result.fits&&result.phase!=='lost');
   return result;
 };
 console.log('camps',art);
 await walk('03-charge','full');
 await click('.mw-lamp-progress');
 await shot('04-map');
 await click('.mw-map .mw-primary');
 await walk('05-tend','visit');
 const first=await walk('06-awake','wake');
 assert.equal(first.lit,1);
 await walk('07-golden','shine');
 const both=await walk('08-home','two');
 assert.equal(both.lit,2);
 const events=await p.evaluate(()=>window.noises);
 await writeFile(dir+'/events.json',JSON.stringify(events));
 assert.equal(events.filter(e=>e[1]==='tend').length,2);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
