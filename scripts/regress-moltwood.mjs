// Recheck the blind playtest's orchard approach. Keep the constructed views outside the play library.
// First build scripts/build-moltwood.mjs --capture-only. Run a single muted headless browser.
import { strict as assert } from 'node:assert';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const dir = 'moltwood.local/regression';
const seed = 1143083303;
const journal = 'moltwood:fieldbook:1';
await mkdir(dir, {recursive:true});
const reference = await readFile('three-nights.local/cold-01/critique/Moltwood/weakest.png').catch(() => null);
const browser = await chromium.launch({args:['--mute-audio']});
try {
  const p = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  const shot = name => p.screenshot({path:dir+'/'+name+'.png'});
  const ready = async () => {
    await p.waitForSelector('.mw-world');
    await p.evaluate(()=>document.fonts.ready);
  };
  await p.goto(pathToFileURL('moltwood.local/capture.html').href + '?seed=' + seed);
  await ready();
  // Restore a pinned Sticky tongue from session storage, leaving local storage unreadable.
  await p.evaluate(key => {
    localStorage.setItem(key, '{');
    sessionStorage.setItem(key, JSON.stringify({ known:['tongue'], pinned:'tongue', revision:Date.now() }));
  },journal);
  await p.reload(); await ready();
  await p.keyboard.down('d');
  await p.waitForSelector('.mw-card');
  assert.equal(await p.locator('.mw-description strong').first().textContent(), 'Sticky tongue');
  await p.keyboard.press('Space');
  await p.waitForTimeout(80);
  assert(await p.locator('.mw-card').first().isVisible());
  assert.equal(await p.evaluate(()=>window.moltwood.game.hero.level),0);
  await p.keyboard.up('d');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.mw-overlay',{state:'hidden'});
  assert.equal(await p.evaluate(()=>window.moltwood.game.hero.parts.tongue),1);
  const elapsed = () => p.evaluate(()=>window.moltwood.game.time);
  const until = async end => {
    for (let j=0;j<6;j++) {
      await p.waitForFunction(t=>window.moltwood.game.time>=t || window.moltwood.game.phase!=='roam',end,{timeout:5000});
      const state=await p.evaluate(()=>window.moltwood.game.phase);
      if (state==='roam') return;
      if (state==='molt') { await p.keyboard.press('1'); return; }
      throw Error('Unexpected stage '+state);
    }
  };
  const start = await elapsed();
  await p.keyboard.down('d'); await p.keyboard.press('Space');
  await until(start+1.2);
  await p.keyboard.up('d'); await p.keyboard.down('d');
  await p.keyboard.press('Space'); await until(start+2.4);
  await p.keyboard.up('d'); await p.keyboard.down('w'); await p.keyboard.press('Space');
  await until(start+3.25); await p.keyboard.up('w');
  const actual = await p.evaluate(()=>({x:window.moltwood.game.hero.x,y:window.moltwood.game.hero.y}));
  console.log('Natural approach',actual);
  await p.waitForFunction(()=>{
    const {game,view}=window.moltwood;
    return game.beasts.some(b=>b.mode==='warn' && view.visible(b,-18));
  },null,{timeout:1500}).catch(()=>{});
  await shot('orchard-input');
  // Recover the old camera by correlating bare turf and lake colours with this seed.
  const match = reference ? await p.evaluate(async bytes=>{
    const img = new Image();
    img.src='data:image/png;base64,'+bytes;
    await img.decode();
    const c=document.createElement('canvas');
    c.width=img.width; c.height=img.height;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    const px=ctx.getImageData(0,0,c.width,c.height).data;
    const {view,game:g}=window.moltwood;
    const samples=[];
    for(let y=80;y<c.height-64;y+=12)for(let x=4;x<c.width-10;x+=12) {
      const k=(y*c.width+x)*4;
      const r=px[k],green=px[k+1],b=px[k+2];
      const zone=green-r>42&&green>150?0:r-green>42&&r>195&&green>110?2:b>135&&green>140&&r<108?1:-1;
      if(zone>=0)samples.push([Math.floor(x*view.w/c.width),Math.floor(y*view.h/c.height),zone]);
    }
    const land=g.land;
    const fit=(x,y)=>{
      let score=0;
      for(const [xx,yy,zone] of samples){
        const i=(((yy+y)>>2)*420)+((xx+x)>>2);
        const key=land.terrain[i]<0?1:land.zones[i];
        if(key===zone)score+=zone===1?2:1;
      }
      return score;
    };
    let best=-1,point;
    for(let y=285;y<=520;y+=3)for(let x=864;x<=1116;x+=3){
      const score=fit(x,y);
      if(score>best){best=score;point={x,y}}
    }
    const anchor=point;
    for(let y=anchor.y-3;y<=anchor.y+3;y++)for(let x=anchor.x-3;x<=anchor.x+3;x++) {
      const score=fit(x,y); if(score>best){best=score;point={x,y}}
    }
    return { x:point.x+view.w/2,y:point.y+view.h/2 };
  },reference.toString('base64')) : actual;
  console.log('Matched camera',match);
  await p.evaluate(({match,seed})=>{
    const w=window.moltwood;
    w.startAgain(seed);
    const {game:g,view:v}=w,h=g.hero;
    g.timer=50;
    Object.assign(h,match); h.level=1;h.parts.tongue=1;
    const foxes=g.beasts.filter(b=>b.kind==='fox').slice(0,2);
    g.beasts=foxes;
    const [upper,lower]=foxes;
    const d=Math.hypot(36,31);
    Object.assign(upper,{x:h.x-36,y:h.y-31,mode:'warn',windup:.52,timer:.40,dx:36/d,dy:31/d,
      target:{x:h.x-36+94*36/d,y:h.y-31+94*31/d},attack:'rush',face:1});
    Object.assign(lower,{x:h.x-34,y:h.y+45,mode:'stalk',flash:.05,face:1});
    v.camera={x:h.x,y:h.y};v.advance(.016);v.frame();
  },{match,seed});
  await p.waitForTimeout(75); await shot('weakest-after');
  await p.evaluate(()=>{
    const {game:g}=window.moltwood,h=g.hero;
    g.beasts[0].timer=.20;
    const rose = {kind:'rose',value:1,x:h.x+59,y:h.y-51,age:3,id:777};
    g.fruits.push(rose);
    for(let i=0;i<5;i++)g.shots.push({x:h.x+71+i*22,y:h.y-57+i*13,vx:-151,vy:-(i-2)*58,life:1,good:false,hue:'#ff695a',damage:1,id:i+4000});
  });
  await p.waitForTimeout(45); await shot('barbs-and-heart');
  await p.evaluate(()=>{
    const {game:g}=window.moltwood;
    g.phase='molt';g.options=['crown','sail','glow'];g.hero.parts.crown=1;
  });
  await p.waitForSelector('.mw-card');await p.waitForTimeout(310);await shot('second-bee');
  await p.keyboard.press('Space');assert(await p.locator('.mw-card').first().isVisible());
  await p.evaluate(()=>{window.moltwood.game.phase='lost'});
  await p.waitForSelector('.mw-end');
  await p.keyboard.press('Space');
  assert(await p.locator('.mw-end').isVisible());
  await p.keyboard.press('Enter');
  await p.waitForSelector('.mw-overlay',{state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('Space safe on molt and loss. Enter still works. Session copy restored.');
} finally {await browser.close();}
