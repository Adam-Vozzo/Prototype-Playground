// Test actual touch chords, keyboard activation, the initial menu and
// swipe crossings. The only state injection is the player's starting save.
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {KEY,exportSave,importSave} from '../src/prototypes/chimefall/save.ts';
import {castings} from '../src/prototypes/chimefall/beacons.ts';
import {recordDeck} from './film-chimefall.mjs';
const src=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const out=process.env.CHIMEFALL_QA||'chimefall.local/carillon';
const mode=process.argv[2]||'wide',first=mode==='first',film=mode==='film',inlet=mode==='inlet';
const quiet=mode==='quiet'||inlet,phone=mode==='phone'||first;
const size=phone?{width:320,height:568}:inlet?{width:667,height:375}:{width:1280,height:film?858:720};
const settings={effects:73,music:54,mute:quiet,reduced:quiet,toggle:false};
const w=first||inlet?new Foundry(281):importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),{}).world;
if(first||inlet){
  if(inlet){w.levels.ram=7;w.levels.porter=11;w.levels.basket=3;w.levels.alloy=2;w.fillCrew();}
  for(let i=0;i<18000&&w.choices.length<(first?1:3);i++){
    w.strike();w.step();
    if(w.canPeal)w.peal();
    if(w.ready)w.choose(0);
  }
  assert.equal(w.choices.length,first?1:3);
  for(let i=0;i<90;i++)w.step();
}else{
  assert(w.launch());
  for(let i=0;i<1020;i++)w.step();
}
const n=w.choices.length;
const data={mode,errors:[],chords:[],notes:[]};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await b.newPage({viewport:size,hasTouch:phone});
  p.setDefaultTimeout(3200);
  await mkdir(out+'/raw',{recursive:true});
  p.on('pageerror',e=>data.errors.push(e.message));
  await p.addInitScript(([key,raw,castings])=>{
    const s=JSON.parse(raw);s.now=Date.now();
    localStorage.setItem(key,JSON.stringify(s));
    window.filmDeck='light';
    window.notes=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const i=castings.findIndex(f=>Math.abs(f-this.playbackRate.value)<.00001);
      if(args[1]===0&&i>=0)window.notes.push([i+1,+args[0].toFixed(4)]);
      return start.apply(this,args);
    };
  },[KEY,exportSave(w,settings),castings]);
  if(film)await p.addInitScript(recordDeck);
  await p.goto(src);await p.locator('.cf-bell').waitFor();await p.evaluate(()=>document.fonts.ready);
  const glass=p.locator('.cf-glass'),frame=glass.locator('canvas').last(),keys=glass.locator('.cf-carillon button');
  const press=q=>phone?q.tap():q.click();
  const picture=async label=>{if(!film)await p.screenshot({path:out+'/'+mode+'-'+label+'.png'});};
  if(first||inlet){
    await press(p.locator('.cf-peak'));await picture('list');
    assert(await p.locator('.cf-modal').evaluate(el=>el.scrollHeight-el.clientHeight<3),'Peak actions must fit at a glance');
    await press(p.getByRole('button',{name:'Play the lights'}));
  }else if(phone){
    await press(p.locator('.cf-hud .cf-menu'));await picture('menu');
    await press(p.locator('.cf-lens'));await press(glass.getByRole('button',{name:'Previous view'}));
  }else{
    await p.keyboard.press('z');await p.keyboard.press('ArrowLeft');
  }
  assert.equal(await glass.locator('strong').textContent(),'Seven peaks');
  await p.waitForTimeout(film?660:175);
  assert.equal(await keys.count(),n);
  const boxes=await keys.evaluateAll(els=>els.map(el=>{const {x,y,width,height}=el.getBoundingClientRect();return{x,y,width,height}}));
  data.width=+boxes[0].width.toFixed(1);
  for(const {x,y,width,height} of boxes){
    assert(x>=0&&x+width<=size.width+1);
    assert(y>=0&&y+height<=size.height);
    assert(width>=32&&height>=35);
  }
  await picture('ready');
  if(film){await frame.evaluate(c=>window.startDeck(c));await p.waitForTimeout(335);}
  const spot=i=>({x:boxes[i].x+boxes[i].width/2,y:boxes[i].y+(boxes[i].height-23)*.45});
  if(n===7&&phone){
    const d=await p.context().newCDPSession(p);
    const touch=(type,points)=>d.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await touch('touchStart',[{id:17,...spot(0)},{id:19,...spot(3)},{id:21,...spot(6)}]);
    await p.waitForTimeout(65);await picture('chord');
    await touch('touchEnd',[]);
    data.chords.push(await p.evaluate(()=>window.notes.splice(0)));
    assert.deepEqual(data.chords[0].map(a=>a[0]).sort(),[1,4,7]);
    await p.waitForTimeout(190);
  }
  const from=spot(0),to=spot(n-1);
  if(n===1)await press(keys.first());
  else{
    await p.mouse.move(from.x,from.y);await p.mouse.down();
    await p.mouse.move(to.x,to.y,{steps:film?48:1});
    await p.mouse.up();
  }
  await p.waitForTimeout(70);await picture('answer');
  const sweep=await p.evaluate(()=>window.notes.splice(0));
  data.notes=sweep;
  assert.deepEqual(sweep.map(a=>a[0]),quiet?[]:Array.from({length:n},(_,i)=>i+1));
  await p.waitForTimeout(film?1130:170);
  if(n===7){
    await p.keyboard.down('1');await p.keyboard.down('4');await p.keyboard.down('7');
    await p.keyboard.up('7');await p.keyboard.up('4');await p.keyboard.up('1');
    await p.waitForTimeout(68);await picture('ring');
    const keyboard=await p.evaluate(()=>window.notes.splice(0));
    data.chords.push(keyboard);
    assert.deepEqual(keyboard.map(a=>a[0]),quiet?[]:[1,4,7]);
  }
  if(film){
    await p.waitForTimeout(2020);
    const raw=await p.evaluate(()=>{window.stopDeck();return window.deckMix;});
    await writeFile(out+'/raw/carillon-film.webm',Buffer.from(raw,'base64'));
  }else{
    await press(glass.getByRole('button',{name:'Change magnification'}));await p.waitForTimeout(120);
    await picture('closer');
    assert((await keys.first().boundingBox()).width>boxes[0].width+1,'Magnification should change the scale');
    await keys.first().focus();await p.keyboard.press('Enter');await p.waitForTimeout(90);
    const tab=await p.evaluate(()=>window.notes.splice(0));
    assert.equal(tab.length,quiet?0:1);
  }
  await p.keyboard.press('Escape');await p.waitForTimeout(180);assert(!await glass.isVisible());
  const saved=await p.evaluate(key=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem(key));},KEY);
  const before=importSave(exportSave(w,settings),{}).world;
  data.frames=Math.round((saved.age-before.age)*60);
  for(let k=0;k<data.frames;k++)before.step();
  assert.equal(saved.strikes,before.strikes);assert.equal(saved.total,before.total);
  assert.deepEqual(saved.checkpoint,before.checkpoint());assert.deepEqual(saved.crew,before.crew);
  assert.deepEqual(data.errors,[]);
  await writeFile(out+'/'+mode+'-notes.json',JSON.stringify(data,null,2));
  console.log(JSON.stringify(data));
}finally{await b.close();}
