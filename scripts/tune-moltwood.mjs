// Compare a few deliberately different ways to play the same seeds.
// This driver only supplies movement, pounces, molt choices and the optional winter vote.
// A seeded script can expose scaling problems. It cannot estimate human completion rates.
import { mkdir, writeFile } from 'node:fs/promises';
import { createGame,enterWinter,evolve,tick } from '../src/prototypes/moltwood/game.ts';
import { WIDTH,HEIGHT,sq } from '../src/prototypes/moltwood/world.ts';
import { route } from './route-moltwood.mjs';

const arg=process.argv.slice(2);
const styles=arg.includes('--all') ? ['pouncer','gardener','wanderer'] : ['pouncer'];
const ids=arg.map(Number).filter(Number.isSafeInteger);
const seeds=ids.length ? ids : [25,55,71,96];
const dt=1/60;

function avoid(g, novice) {
  const h=g.hero;
  const priority=['hood','whisker','glow','shell','fin','moth','sail','thorn','crown','tail','horn','tongue'];
  if (g.phase==='molt') {
    const best=priority.find(p=>g.options.includes(p));
    return {choice:novice ? 1 : g.options.indexOf(best)+1};
  }
  const radius=p=>Math.hypot(h.x-p.x,h.y-p.y);
  const nearby=(items, max)=>items.reduce((p,a)=>radius(a)<Math.min(max,p?radius(p):Infinity)?a:p,null);
  const roost=nearby(g.land.sites.filter(p=>!p.awake),190);
  const fruit=nearby(g.fruits,400);
  const foe=nearby(g.beasts.filter(b=>!b.peaceful),novice?58:94);
  const direction=(p,scale=1)=>{
    const factor=scale/(radius(p)||1);
    return [(p.x-h.x)*factor,(p.y-h.y)*factor];
  };
  const goal=roost||fruit||{x:WIDTH/2,y:HEIGHT/2};
  let [x,y]=direction(goal);
  let leap=roost&&radius(roost)<54;
  if (foe) {
    const [dx,dy]=direction(foe,-1);
    const range=radius(foe);
    const pressure=novice?.65:1.45;
    x+=dx*pressure-dy*.78; y+=dy*pressure+dx*.78;
    if (range<43 && !novice && (foe.mode==='rush'||foe.mode==='warn')) leap=true;
    if (range<24 && novice && g.step%4===0) leap=true;
  }
  if (!novice && g.encounter.strikes.some(p=>p.timer<.26 && sq(h,p)<p.radius**2)) leap=true;
  if(h.x<75)x+=1.6;if(h.y<75)y+=1.6;
  if(h.x>WIDTH-75)x-=1.6;if(h.y>HEIGHT-75)y-=1.6;
  const norm=Math.hypot(x,y)||1;
  return {dx:x/norm,dy:y/norm,leap:leap&&h.recharge<.045};
}

function run(seed,style) {
  const g=createGame(seed), moves=[], meals=[], parts=[];
  let recruit=0, arrived=null, dropped=0, hurt=0, shields=0, previousHP=g.hero.hp;
  let quality=0, signal=null;
  for(let frame=0;frame<60*390;frame++) {
    if (g.phase==='lost') break;
    if (g.phase==='won') {
      if (!enterWinter(g)) break;
      signal=null;
    }
    if (g.phase==='molt') {
      const {choice}=style==='pouncer'?route(g):avoid(g,style==='wanderer');
      const key=g.options[choice-1]; parts.push(key);
      meals.push(Math.round(g.time));
      evolve(g,key);signal=null;
    }
    if (!signal || quality<=0) {
      quality=style==='wanderer'?12:5;
      const out=style==='pouncer'?route(g):avoid(g,style==='wanderer');
      signal={x:Math.abs(out.dx)>.37?Math.sign(out.dx):0,y:Math.abs(out.dy)>.37?Math.sign(out.dy):0,pounce:!!out.leap};
    }
    tick(g,signal,dt); quality--;signal.pounce=false;
    if (g.boss && !arrived) {
      arrived={kind:g.boss.kind,start:g.time,seconds:0,guard:false,broken:false};
      moves.push(arrived);
    }
    if (arrived) {
      if (g.encounter.tactic) arrived.guard=true;
      if (g.effects.some(e=>e.cue==='counter' && e.value===2)) arrived.broken=true;
      arrived.seconds=+(g.time-arrived.start).toFixed(2);
      if (!g.boss) arrived=null;
    }
    if (g.hero.hp<previousHP) hurt+=previousHP-g.hero.hp;
    previousHP=g.hero.hp;
    if (g.effects.some(e=>e.cue==='shield'&&e.value===-1)) shields++;
    if (g.effects.some(e=>e.cue==='revive')) dropped++;
    if (g.flock.length>recruit) recruit=g.flock.length;
    g.effects.length=0;
  }
  return {seed,style,parts,meals,moves,hurt,shields,dropped,recruit,roosts:g.land.sites.filter(p=>p.awake).length,
    day:g.day,phase:g.phase,seconds:Math.round(g.time),hp:g.hero.hp,max:g.hero.max,score:g.score};
}
const results=[];
for(const seed of seeds)for(const style of styles)results.push(run(seed,style));
await mkdir('moltwood.local',{recursive:true});
await writeFile('moltwood.local/analysis-'+seeds.join('-')+'.json',JSON.stringify(results,null,2));
for(const r of results) console.log(r.seed,r.style,r.phase,r.day,r.parts.length+' molts',r.hurt+' hits',
  r.score.parries+' counters',r.moves.map(m=>m.kind+' '+m.seconds+(m.broken?'*':m.guard?'+':'')).join(', '));
