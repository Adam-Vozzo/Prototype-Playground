// Layout audit uses the public shop, input shortcuts, and a normal late save.
// Clones live off-screen for one frame so every responsive breakpoint can be
// measured without a separate browser or full-page repaint per sample.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {importSave,exportSave,KEY} from '../src/prototypes/chimefall/save.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/marks';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const mode=process.argv[2]||'deck';
const size=mode==='phone'?{width:320,height:568}:mode==='touch'?{width:390,height:844}:mode==='short'?{width:667,height:375}:{width:1280,height:720};
const prefs={};
const {world:w}=importSave(await readFile(file,'utf8'),prefs);
for(const [k,n] of Object.entries({porter:41,basket:9,moth:16,magnet:6,flue:7}))while(w.levels[k]<n&&w.buy(k)){}
if(mode!=='yard')assert(w.launch());
for(let i=0;i<60*16;i++)w.step();
await mkdir(dir,{recursive:true});
const errors=[],overflows=[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await browser.newPage({viewport:size,hasTouch:size.width<1000});
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(([key,state])=>{
    const data=JSON.parse(state);data.now=Date.now();localStorage.setItem(key,JSON.stringify(data));
  },[KEY,exportSave(w,prefs)]);
  await p.goto(url);
  await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(135);
  async function capture(name,whole=false) {
    const selector=name==='voyage'?'.cf-nav .cf-shop':'.cf-game > .cf-dock .cf-shop';
    const el=p.locator(selector);
    const file=dir+'/'+name+'-'+mode+'.png';
    await p.mouse.move(1,1);
    if(whole)await p.screenshot({path:file});else await el.screenshot({path:file});
    const failed=await el.evaluate((row,test)=>{
      const cases=[...row.querySelectorAll('button:not([hidden])')];
      const probe=[],extra=[],failures={};
      for(const real of cases){
        if(test)for(const width of [125,130,134,135,136,137,140,145,155,157,158,160,168,173,175,185,187,188,190,200,210,212,213,214,220,230,240,252]){
          const copy=real.cloneNode(true);
          copy.style.cssText+=';position:fixed;left:-1000px;top:0;box-sizing:content-box;width:'+width+'px;';
          row.append(copy);probe.push([copy,width]);extra.push(copy);
        }
        probe.push([real,0]);
      }
      for(const [button,width] of probe){
        const price=button.querySelector('.cf-price').getBoundingClientRect();
        const name=button.querySelector('.cf-name').getBoundingClientRect();
        const box=button.getBoundingClientRect();
        const mark=button.querySelector('.cf-mark').getBoundingClientRect();
        const collision=price.top<name.bottom-.2 && price.left<name.right-1;
        const clipped=button.scrollWidth>button.clientWidth+1 || mark.left<box.left || price.right>box.right;
        if(collision||clipped) {
          const key=button.dataset.item||button.dataset.job||button.dataset.station;
          (failures[key]??=[]).push(width||'screen');
        }
      }
      for(const el of extra)el.remove();
      return failures;
    },mode==='deck');
    if(Object.keys(failed).length)overflows.push([name,failed]);
  }
  await capture('yard',mode==='yard');
  if(mode!=='yard'){
    await p.keyboard.press('m');await capture('crew',true);
    await p.keyboard.press('m');await capture('machines');
    await p.keyboard.press('m');await p.keyboard.press('1');
    await p.locator('[data-course="0"]').click();
    await p.keyboard.press('2');await p.keyboard.press('Space');
    await p.waitForTimeout(260);
    await capture('voyage',true);
  }
} finally {await browser.close();}
const result={mode,errors,overflows};
console.log(JSON.stringify(result));
await writeFile(dir+'/layout-'+mode+'.json',JSON.stringify(result,null,2));
assert.deepEqual(errors,[]);
