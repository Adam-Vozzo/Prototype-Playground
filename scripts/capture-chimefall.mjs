// Silent headless play, using real inputs and saves made by the game rules.
// Keep candidates separate from approved captures in the local reference library.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { items, price } from '../src/prototypes/chimefall/catalogue.ts';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { KEY, exportSave } from '../src/prototypes/chimefall/save.ts';

const size = {width:1280,height:720};
const url = process.env.CHIMEFALL_URL || new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const out = process.env.CHIMEFALL_CAPTURE || 'chimefall.local/gallery';
const prefs={music:54,effects:73,mute:false,reduced:false,toggle:false};
await mkdir(out+'/raw',{recursive:true});
function startpoint(level, side = 1, before = false, w = new Foundry()) {
  for(let n=0;n<60*2400;n++) {
    if(level<0){
      w.strike();
      if(n>60*26) return w;
    } else {
      w.strike();
      if(w.ready){
        if(before && w.choices.length===level - 1)return w;
        w.choose(side);
        if(w.choices.length===level) return w;
      }
      if(w.charge>=100)w.peal();
      if(n%32===0) {
        const best=items.filter((_,i)=>i<4||w.choices.length)
          .sort((a,b)=>price(w.levels,a)-price(w.levels,b))[0];
        w.buy(best);
      }
    }
    w.step();
  }
  throw Error('Could not reach '+level);
}
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const errors=[];
async function watch(name,saved,video,play) {
  const context=await b.newContext({viewport:size,recordVideo:video?{size,dir:out+'/raw'}:undefined});
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  if(saved)await p.addInitScript(([key,data])=>{
    const w=JSON.parse(data);w.now=Date.now();localStorage.setItem(key,JSON.stringify(w));
  },[KEY,exportSave(saved,prefs)]);
  await p.goto(url);
  await p.waitForSelector('.cf-world',{timeout:8000});
  await p.evaluate(()=>document.fonts.ready);
  const photo=async key=>p.screenshot({path:out+'/'+key+'.jpg',quality:94});
  const hold=async (key,ms)=>{await p.keyboard.down(key);await p.waitForTimeout(ms);await p.keyboard.up(key)};
  await play(p,photo,hold);
  const clip=p.video();
  await context.close();
  if(clip) await clip.saveAs(out+'/'+name+'.webm');
  console.log('Captured '+name);
}
const list=process.argv.slice(2);
const wants=(key)=>!list.length||list.includes(key);
try {
  if(wants('opening'))await watch('opening',null,true,async(p,photo,hold)=>{
    await p.waitForTimeout(430);
    await photo('01-quiet-bridge');
    await p.locator('.cf-bell').hover();
    await p.mouse.down();
    await p.waitForTimeout(676);
    await photo('02-gold-falls');
    await p.waitForTimeout(2840);
    await p.mouse.up();
    await hold('s',860);
    await p.locator('[data-item=ram]').click({timeout:3600});
    await p.waitForTimeout(980);
    await hold('Space',1460);
    await p.waitForTimeout(690);
  });
  if(wants('heap'))await watch('heap',startpoint(-1),false,async(p,photo)=>{
    await p.waitForTimeout(680);
    await photo('03-piled-high');
    await p.keyboard.press('p');await p.waitForTimeout(260);
    await photo('04-bell-wave');
  });
  if(wants('freight')){
    const w=startpoint(3);
    while(w.railTime<4.13||w.railTime>4.15)w.step();
    await watch('freight',w,true,async(p,photo,hold)=>{
      await p.waitForTimeout(610);
      await photo('05-beneath-the-bridge');
      await p.locator('.cf-signal').click({timeout:4700});
      await p.waitForTimeout(430);
      await photo('06-night-freight');
      await hold('Space',820);
      await p.keyboard.press('p');await p.waitForTimeout(480);
      await p.waitForTimeout(2960);
    });
  }
  if(wants('routes')) {
    const lands=[['10-hushwater',3,0],['11-cinder',3,1],['12-northworks',5,0],['13-hanging-city',5,1]];
    for(const [name,level,side] of lands) {
      const w=startpoint(level,side);
      if(side===1)w.toggleGate();
      if(level===5 && side===0) {
        while(w.railTime<3.31||w.railTime>3.34)w.step();
      }
      await watch(name,w,level===5&&side===0,async(p,photo,hold)=>{
        await p.waitForTimeout(805);
        await photo(name);
        if(level===5&&side===0) {
          await p.keyboard.press('p');
          await p.waitForTimeout(432);
          await photo('14-frost-peal');
          await p.locator('.cf-signal').click({timeout:5200});
          await p.waitForTimeout(740);
          await photo('15-lighting-the-train');
          await hold('Space',1350);
          await p.waitForTimeout(2570);
        }
      });
    }
  }
  if(wants('passage')){
    const w=startpoint(3,1,true);
    w.toggleGate();
    await watch('passage',w,true,async(p,photo,hold)=>{
      await p.waitForTimeout(970);
      await p.locator('.cf-peak').click();
      await p.waitForTimeout(560);
      await photo('16-spindle');
      await p.waitForTimeout(650);
      await p.locator('.cf-choice').last().click();
      await p.waitForTimeout(290);
      await photo('17-crossing');
      await p.waitForTimeout(2990);
      await p.keyboard.press('p');await p.waitForTimeout(445);
      await photo('18-cinder-peal');
      await hold('Space',1350);
      await p.waitForTimeout(1610);
    });
  }
  if(wants('daybreak')){
    const w=startpoint(7,1,true);
    await watch('sunrise',w,false,async(p,photo)=>{
      await p.locator('.cf-peak').click();
      await p.getByRole('button',{name:'Call the dawn'}).click();
      await p.waitForTimeout(1430);
      await photo('19-seven-fires');
    });
  }
  if(wants('launch')){
    const w=startpoint(7,1);
    w.openYard();
    let working=false;
    while(!w.yard.ready && w.yard.age<450){
      w.strike(true,w.canSignal);
      if(w.charge>=100)w.peal();
      w.step();
      if(!working && w.yard.part(1)>=.46) {
        await watch('rigging',w,false,async(p,photo)=>{
          await p.waitForTimeout(460);
          await photo('20-rigging');
          await p.keyboard.down('Space');
          await p.waitForTimeout(600);
          await photo('21-canvas');
          await p.keyboard.up('Space');
        });
        working=true;
      }
    }
    if(!w.yard.ready) throw Error('Shipyard failed to finish');
    await watch('launch',w,true,async(p,photo)=>{
      await p.waitForTimeout(550);
      await photo('22-bellship');
      await p.locator('[data-job="3"]').click();
      await p.mouse.move(1280,724);
      await p.waitForTimeout(615);
      await photo('23-cast-off');
      await p.waitForTimeout(1250);
      await photo('24-updraft');
      await p.waitForTimeout(1880);
      await photo('25-crossing');
      await p.waitForTimeout(950);
      await photo('26-high-country');
      await p.waitForTimeout(4980);
    });
  }
  if(wants('companions')){
    const first=startpoint(7,0);
    const w=startpoint(7,1,false,first.recast('ice'));
    await watch('companions',w,true,async(p,photo,hold)=>{
      await p.waitForTimeout(730);
      await p.locator('.cf-peak').click();
      await p.waitForTimeout(790);
      await p.getByRole('button',{name:'Recast the bell'}).click();
      await p.waitForTimeout(470);
      await p.getByRole('button',{name:'Ember drake'}).click();
      await p.waitForTimeout(620);
      await photo('27-four-companions');
      await p.waitForTimeout(1210);
      await p.getByRole('button',{name:'Recast',exact:true}).click();
      await p.mouse.move(1280,724);
      await p.waitForTimeout(710);
      await hold('Space',3400);
      await p.waitForTimeout(1100);
    });
    const drake=w.recast('cinder');
    while(drake.strikes<7){drake.strike();drake.step()}
    while(drake.hand)drake.step();
    await watch('drake',drake,false,async(p,photo)=>{
      await p.waitForTimeout(320);
      await p.keyboard.press('Space');
      await p.waitForTimeout(135);
      await photo('28-drake');
    });
    const tern=w.recast('inlet');
    for(let i=0;i<25;i++){tern.strike();tern.step()}
    await watch('tern',tern,false,async(p,photo)=>{
      await p.waitForTimeout(1880);
      await photo('29-tide-tern');
    });
  }
  if(wants('late'))await watch('late',startpoint(6),false,async(p,photo)=>{
    await p.waitForTimeout(1420);
    await photo('07-the-choir');
    await p.keyboard.press('p');await p.waitForTimeout(185);
    await photo('08-peal');
  });
  if(wants('dawn'))await watch('dawn',startpoint(7),false,async(p,photo)=>{
    await p.waitForTimeout(1340);
    await photo('09-sunrise');
  });
} finally {await b.close();}
if(errors.length)throw Error(errors.join('\n'));
