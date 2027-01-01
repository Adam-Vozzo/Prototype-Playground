// Track the physical timber's left edge in rendered gameplay frames.
// No game-specific probes in the shipping build. Space and ordinary
// pointer presses follow exactly the path available to the player.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {exportSave,KEY} from '../src/prototypes/chimefall/save.ts';
const source=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const dir=process.env.CHIMEFALL_QA||'chimefall.local/stroke';
const mode=process.argv[2]||'manual';
const phone=mode==='phone';
const cases=mode==='auto'?['single','pair','fast','relay']:phone?['pointer','release']:mode==='combined'?['crew','shelf','reduced']:['hold','tap','release'];
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const results=[];
try{
  for(const action of cases){
    const w=new Foundry(376);
    const ram=({single:1,pair:2,pointer:2,crew:2,fast:32,shelf:23,relay:2,reduced:2})[action]??0;
    w.levels.ram=ram;
    if(action==='relay')w.choices=[0];
    const settings={music:54,effects:73,reduced:action==='reduced',mute:true,toggle:false};
    const p=await browser.newPage({viewport:phone?{width:320,height:568}:{width:1280,height:720}});
    p.setDefaultTimeout(3350);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const stamp=new Date('2026-12-31T12:00:01Z');
    await p.clock.install({time:new Date(stamp.getTime()-1000)});
    await p.clock.pauseAt(stamp);
    await p.addInitScript(([key,s])=>{
      const state=JSON.parse(s);state.now=Date.now();localStorage.setItem(key,JSON.stringify(state));
      window.trace=[];
      const draw=CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
        if(w===34&&h===13&&x>=255&&x<297&&y>=79&&y<=91&&this.canvas.classList.contains('cf-world')&&this.fillStyle==='#100f24'){
          window.trace.push([performance.now(),x,y+6]);
        }
        return draw.call(this,x,y,w,h);
      };
    },[KEY,exportSave(w,settings)]);
    await p.goto(source);
    await p.locator('button.cf-bell').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await p.clock.runFor(87);
    const shot=async name=>{await p.screenshot({path:dir+'/'+mode+'-'+action+'-'+name+'.png'});};
    const manual=mode!=='auto',release=action==='release',tap=action==='tap';
    const down=await p.evaluate(()=>performance.now());
    if(manual){
      if(phone){
        const b=await p.locator('.cf-bell').boundingBox();
        await p.mouse.move(b.x+b.width*.54,b.y+b.height*.54);await p.mouse.down();
      }else await p.keyboard.down('Space');
    }
    const lift=()=>phone?p.mouse.up():p.keyboard.up('Space');
    if(tap)await lift();
    const shots=action==='hold'||action==='pointer'||action==='crew'||action==='shelf';
    if(shots){
      for(const [delay,name] of [[23,'hit'],[202,'pull'],[128,'return'],[72,'hit-again']]){
        await p.clock.runFor(delay);await shot(name);
      }
      await p.clock.runFor(1050);
    }else if(release){await p.clock.runFor(351);await lift();await p.clock.runFor(680);}
    else if(action==='pair'){await p.clock.runFor(689);await shot('return');await p.clock.runFor(87);await shot('hit');await p.clock.runFor(1120);}
    else await p.clock.runFor(mode==='auto'?2360:1310);
    if(manual&&!tap&&!release)await lift();
    const {trace,saved}=await p.evaluate(key=>{
      window.dispatchEvent(new Event('pagehide'));return {trace:window.trace,saved:JSON.parse(localStorage.getItem(key))};
    },KEY);
    const timed=trace.map(([t,x,y])=>[Math.round(t-down),x,y]).filter(a=>a[0]>0);
    const dx=timed.slice(1).map((a,i)=>[a[0],a[1]-timed[i][1],a[1]]);
    const jumps=dx.filter(([t,x])=>t>45&&Math.abs(x)>5);
    const xs=timed.map(a=>a[1]);
    const metric={action,ram,gold:saved.total,hits:saved.strikes,frames:timed.length,left:Math.min(...xs),right:Math.max(...xs),
      worst:Math.max(...dx.filter(a=>a[0]>45).map(a=>Math.abs(a[1]))),jumps};
    console.log(JSON.stringify(metric));results.push({...metric,trace:timed});
    assert(timed.length>42);assert.deepEqual(errors,[]);await p.close();
  }
  await writeFile(dir+'/'+mode+'.json',JSON.stringify(results,null,1));
}finally{await browser.close();}
