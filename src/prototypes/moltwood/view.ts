import { asking, helping, reply } from './refuge-art.ts';
import { Atlas, Brush, paint } from './ink.ts';
import type { Sheet } from './ink.ts';
import { beeSprite, creature, food, rye, WHITE } from './animal.ts';
import { canopy, meadow } from './forest.ts';
import { shoreProp } from './strand.ts';
import { nextBed } from './tide.ts';
import { drawSaw, sawLine } from './saw-art.ts';
import { pearlChain, pearlShot, shellBed, waveFront } from './tide-art.ts';
import { castFacet, dawnGround, dawnMark, dawnOrbit } from './dawn-art.ts';
import { weather } from './migration.ts';
import { crownLean, fruitPose } from './windfall.ts';
import type { Branch } from './windfall.ts';
import { Fringe } from './fringe.ts';
import { Sky } from './sky.ts';
import { bowWave, reflect, surface, swim } from './stream.ts';
import { paintRoost } from './roosts.ts';
import { clamp, HEIGHT, TAU, wet, WIDTH } from './world.ts';
import { castBill } from './heron-art.ts';
import { shellCrossing } from './crossing-art.ts';
import type { Point, Prop } from './world.ts';
import { readyIn, SNARE_RADIUS, species, tuning } from './game.ts';
import { bramble, flower, gardenMark, petalShot } from './garden-art.ts';
import { actionPose, sporePuff } from './motion-art.ts';
import { flies } from './bestiary.ts';
import { dart, omen, warning } from './omens.ts';
import { strikeRadius } from './guardians.ts';
import { homeRing, paintFlock, season } from './seasons.ts';
import { drawTactic, guardArc } from './tactic-art.ts';
import { drawBorrowed, drawEcho, drawTrace } from './echo-art.ts';
import { drawComet } from './comet-art.ts';
import { carriedLight, kitCamp } from './lantern-art.ts';
import { wildAura, wildGround, wildMark } from './wild-art.ts';
import { CROSSING, nextKit, wickPoint } from './lantern.ts';
import { nextRing } from './comet.ts';
import { drawRoll } from './shell-art.ts';
import { drawCrossing } from './crossings.ts';
import { headland } from './headland.ts';
import type { Beast, Effect, Fruit, Game } from './game.ts';

type Draw = { y: number; render: () => void };
type Particle = Point & { vx: number; vy: number; span: number; life: number; tint: string; size: number; fall: number };
type Cue = Effect & { life: number; span: number };
type Context = CanvasRenderingContext2D;
const round = Math.round;

function oval(c: Context, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, TAU);
}
function path(c: Context, p: Point, q: Point) {
  c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y);
}
function star(c: Context, x: number, y: number, r: number, tone: string) {
  c.fillStyle = tone;
  c.fillRect(round(x) - r, round(y), 2 * r + 1, 1);
  c.fillRect(round(x), round(y) - r, 1, 2 * r + 1);
}
function shade(c: Context, x: number, y: number, w: number, h: number, amount: number) {
  c.globalAlpha = amount;
  c.fillStyle = '#1a2245';
  oval(c, x, y, w, h);
  c.fill();
  c.globalAlpha = 1;
}
function ripple(c: Context, x: number, y: number, w: number, h: number, tint: string) {
  c.strokeStyle = tint;
  c.lineWidth = 1.25;
  oval(c, x, y, w, h);
  c.stroke();
}
function spark(c: Context, x: number, y: number, w: number, tint: string, opacity: number) {
  const glow = c.createRadialGradient(x, y, 1, x, y, w);
  glow.addColorStop(0, tint);
  glow.addColorStop(1, tint + '00');
  c.globalAlpha = opacity;
  c.fillStyle = glow;
  c.fillRect(x - w, y - w, w * 2, w * 2);
  c.globalAlpha = 1;
}
function alpha(c: Context, s: Sheet, x: number, y: number, face: number, shift: number, opacity: number) {
  c.globalAlpha = opacity;
  paint(c, s, x, y, face, shift);
  c.globalAlpha = 1;
}

// A crown can run behind a character's head even with its trunk above
// their feet. Include that overlap on both sides of the depth sort.
function cover(p:Point,q:Point,r:number,tall:boolean,lift=0) {
  const reach=r+(tall?46:26);
  const dx=Math.abs(p.x-q.x);
  if(dx>=reach)return 0;
  const dy=p.y-q.y+lift,top=tall?78:19;
  if(dy< -2*r-13 || dy>=top+r)return 0;
  const k=clamp((reach-dx)/(tall?24:16))
    *clamp((dy+2*r+13)/(r+16))*clamp((top+r-dy)/(tall?26:15));
  return k*k*(3-2*k);
}

function shadowMap(g: Game, base: Sheet) {
  const c = base.getContext('2d')!;
  c.save();
  c.globalCompositeOperation='source-atop';
  for (const p of g.land.props) {
    if (p.type === 'tree' || p.type === 'fungus') {
      shade(c, p.x + 12, p.y + 1, 28, 10, .075);
      shade(c, p.x + 4, p.y + 1, 17, 5, .23);
      shade(c, p.x + 20, p.y + 5, 15, 8, .07);
    } else if (p.type !== 'lily' && p.type !== 'reeds') {
      shade(c, p.x + 3, p.y, p.type === 'stone' ? 9 : 17, 5, .17);
    }
  }
  c.restore();
}

function age<T extends { life: number }>(items: T[], dt: number, apply: (e: T) => void) {
  for (let i = items.length - 1; i >= 0; i--) {
    const e = items[i];
    e.life -= dt;
    if (e.life <= 0) items.splice(i, 1);
    else apply(e);
  }
}

export class View {
  c: Context;
  scene: Sheet;
  floor: Sheet;
  flood: Sheet|null=null;
  game: Game;
  camera: Point;
  atlas = new Atlas();
  sky = new Sky();
  fringe = new Fringe();
  shift = { x: 0, y: 0 };
  w = 0;
  h = 0;
  time = 0;
  kick = 0;
  reduced = false;
  particles: Particle[] = [];
  marks: Cue[] = [];
  private threats: Beast[] = [];
  private clockBox={x:0,y:0,w:0};
  clockClearUntil=0;
  echoes: { img: Sheet; x: number; y: number; face: number; life: number }[] = [];
  lastEcho = 0;
  private lampSide = -1;
  private caughtAt = 0;
  private wind: ReturnType<typeof weather> = 'fair';
  player = new Atlas();
  version = -1;
  constructor(canvas: Sheet, g: Game) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.scene = canvas;
    this.game = g;
    this.camera = { x: g.hero.x, y: g.hero.y };
    this.floor = this.paintLand(g);
    this.resetSize();
  }
  private paintLand(g:Game) {
    const t=g.winter?null:g.tide;
    const base=meadow(t?{...g.land,terrain:t.low}:g.land,g.winter);
    shadowMap(g,base);
    this.flood=t?meadow({...g.land,terrain:t.high},false,true):null;
    if(this.flood)shadowMap(g,this.flood);
    return base;
  }
  restart(g: Game) {
    this.game = g;
    this.floor = this.paintLand(g);
    this.camera = { x: g.hero.x, y: g.hero.y };
    this.marks.length = this.echoes.length = this.particles.length = 0;
    this.atlas = new Atlas();
    this.fringe.strips.clear();
    this.time = this.kick = this.lastEcho = this.clockClearUntil = 0;
    this.lampSide = -g.hero.face;
    this.version = -1;
    this.sky.darkness = this.sky.afternoon = 0;
    this.sky.local.reset();
    this.advance(1 / 60); this.frame();
  }
  resetSize() {
    const rect = this.scene.getBoundingClientRect();
    const a = rect.width / (rect.height || 1);
    const w = clamp(Math.sqrt(142000 * a), 264, 720);
    this.w = this.scene.width = round(w);
    this.h = this.scene.height = round(clamp(w / a, 206, 660));
    const compact=rect.width<=780||rect.height<=510;
    const scale=this.w/Math.max(1,rect.width);
    this.clockBox={
      x:compact?this.w-132*scale:this.w*.5,
      y:(compact?68:82)*scale,
      w:(compact?85:104)*scale
    };
    this.c.imageSmoothingEnabled = false;
  }
  visible(p: Point, margin = 45) {
    return p.x > this.shift.x - margin && p.x < this.shift.x + this.w + margin &&
      p.y > this.shift.y - margin && p.y < this.shift.y + this.h + margin;
  }
  toWorld(px: number, py: number) {
    const rect = this.scene.getBoundingClientRect();
    return { x: (px - rect.x) * this.w / rect.width + this.shift.x, y: (py - rect.y) * this.h / rect.height + this.shift.y };
  }
  cue(e: Effect) {
    if (!this.visible(e, 96) || e.cue==='flood'||e.cue==='ebb') return;
    this.sky.local.cue(e);
    if(e.cue==='catch')this.caughtAt=this.time;
    const count = e.cue === 'step' || e.cue === 'swim' ? e.value * 3 : e.cue === 'upgrade' || e.cue === 'triumph' || e.cue === 'change' ? 29
      : e.cue === 'bite' || e.cue === 'shake' || e.cue==='tear' ? 6 : e.cue === 'counter' || e.cue === 'hurt' || e.cue === 'poof' || e.cue === 'cache' || e.cue==='pearl' ? 13 : e.cue === 'smack' ? 7 : 3;
    const height = ['step', 'swim', 'dash'].includes(e.cue) ? 0 : 7;
    for (let i = 0; i < count * (this.reduced ? .4 : 1) && this.particles.length < 190; i++) {
      const angle = Math.random() * TAU, speed = Math.random() * (count > 10 ? 102 : 54) + 13;
      const span = Math.random() * .18 + (count > 10 ? .32 : .16);
      this.particles.push({ x: e.x, y: e.y - height, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) - 16,
        size: Math.random() * 2 + 1, tint: i % 4 === 1 ? WHITE : e.tint, life: span, span, fall: height ? 98 : 34 });
    }
    if ((e.cue==='spit' && e.actor==='spitter') || ['swim', 'swish', 'counter', 'burst', 'upgrade', 'snap', 'shield', 'heal', 'smack', 'triumph', 'bonk', 'echo', 'whisper', 'ring', 'flight', 'bind', 'briar', 'flare', 'cache', 'bloom','ignite','brace','scatter','surf','tear','dig','spring','spray','fizz','answer'].includes(e.cue)) {
      const span = e.cue === 'snap' ? .16 : e.cue === 'swim' ? .64 : e.cue === 'smack' ? .34 : e.cue === 'counter' ? .88
        : e.cue === 'bind' ? .82 : e.cue === 'briar' ? .54 : e.cue === 'flare' ? .235 : e.cue==='ignite'?.47 : e.cue==='answer'?.58 : .38;
      this.marks.push({ ...e, life: span, span });
    }
    if (e.cue === 'hurt' || e.cue === 'counter') this.kick = 3.1;
    if (e.cue === 'triumph') this.kick = 4.8;
  }
  advance(dt: number) {
    const h = this.game.hero;
    this.time += dt;
    this.sky.advance(this.game, dt);
    this.kick *= Math.exp(-dt * 15);
    if(this.game.lantern)this.lampSide+=(-h.face-this.lampSide)*(1-Math.exp(-dt*12));
    const lead = this.reduced ? 0 : h.leap > 0 ? .04 : .14;
    const t = 1 - Math.exp(-dt / (this.reduced ? .05 : .105));
    // Keep both heads in the shot while closing in. Leave a clear view ahead of a pounce.
    const boss = this.game.boss;
    let lookX = h.x + h.vx * lead, lookY = h.y + h.vy * lead;
    if (boss) {
      const range = Math.hypot(boss.x - h.x, boss.y - h.y);
      const weight = clamp((285 - range) / 115) * (this.reduced ? .18 : .33);
      const top = boss.kind === 'stag' ? 62 : boss.kind === 'owl' ? 43 : 28;
      lookX += clamp((boss.x - lookX) * weight, -this.w * .17, this.w * .17);
      lookY += clamp((boss.y - top - lookY) * weight, -this.h * .22, this.h * .17);
    }
    const visitor=this.game.tide?.saw;
    if(!boss&&visitor&&(visitor.mode==='warn'||visitor.mode==='cut')) {
      // A portrait screen should fit the warning and the head that made it.
      // Follow the fixed start, never the rapid motion of the bill itself.
      const near=visitor.from.x-visitor.face*66-lookX;
      const over=Math.max(0,Math.abs(near)-this.w*.465);
      lookX+=Math.sign(near)*Math.min(over,this.w*.215);
    }
    this.camera.x += (lookX - this.camera.x) * t;
    this.camera.y += (lookY - this.camera.y) * t;
    const jitter = () => this.reduced ? 0 : (Math.random() - .5) * 2 * this.kick;
    const side = Math.max(44, this.w * .094);
    const top = clamp(this.h * .225, 80, 132);
    this.shift.x = round(clamp(this.camera.x - this.w / 2 + jitter(), -side, WIDTH - this.w + side));
    this.shift.y = round(clamp(this.camera.y - this.h / 2 + jitter(), -top, HEIGHT - this.h + top));
    age(this.marks, dt, () => {});
    age(this.echoes, dt, () => {});
    age(this.particles, dt, p => {
      p.vx *= 1 - 3 * dt;
      p.vy += dt * p.fall;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
  }
  private nearClock(p:Point,r:number,lift:number) {
    const box=this.clockBox,y=p.y-this.shift.y;
    return y>=-r && y-lift<=box.y && Math.abs(p.x-this.shift.x-box.x)<box.w+r;
  }
  private lean(p:Prop) {
    return p.type!=='tree'||this.reduced ? 0 : crownLean(p,this.wind,this.time,this.game.orchard.get(p));
  }
  propSprite(p:Prop,lean=this.lean(p)) {
    const coast=!!this.game.tide&&!this.game.winter;
    const mirror=coast&&(p.type==='tree'||p.type==='fungus')&&(p.x*7+p.y*11)%3===0;
    return this.atlas.get('prop'+p.type+p.biome+p.variant+'/'+lean+(mirror?'m':''),
      () => coast ? shoreProp(p,lean,mirror) : canopy(p.type,p.biome,p.variant,this.game.winter,lean));
  }
  private windfall(branch:Branch,lean:number,opacity=1) {
    const c=this.c,pose=fruitPose(branch,lean),x=round(pose.x),y=round(pose.y-pose.height);
    if(branch.elapsed<0) {
      c.globalAlpha=opacity;
      c.fillStyle='#473442';
      c.fillRect(x,y-15,2,8);
      c.fillStyle='#b0c169';
      c.fillRect(x+1,y-15,1,6);
      c.globalAlpha=1;
    } else shade(c,x+1,pose.y,5,2,.22);
    const phase=this.reduced?0:Math.sin(this.time*3+branch.tree.x*.67);
    spark(c,x,y-5,14,'#fff09c',opacity*(.34+.11*phase));
    const art=this.atlas.get('food'+branch.kind,()=>food(branch.kind));
    alpha(c,art,x,y,1,4,opacity);
    if(phase>.59 && opacity>.62)star(c,x-6,y-8,phase>.93?2:1,'#fffedb');
  }
  object(p: Prop) {
    const lean=this.lean(p),sprite = this.propSprite(p,lean);
    const h = this.game.hero;
    // Pull the nearest foliage aside smoothly as the hero passes its shadow.
    const tall = p.type === 'tree' || p.type === 'fungus';
    let fade=0;
    if(tall || p.type==='shrub') {
      fade=cover(p,h,15,tall,h.leap>0?7:0);
      if(fade<.9)for(const b of this.threats){
        const k=cover(p,b,b.r,tall,b.attack==='leap' && b.mode==='rush'?18:0);
        fade=Math.max(fade,k*(b.boss?.98:.81));
      }
      const saw=this.game.tide?.saw;
      if(saw)fade=Math.max(fade,.83*cover(p,saw,24,tall));
      if(this.game.tide&&!this.game.winter)for(const q of this.game.tide.clams) {
        if(!q.opened)fade=Math.max(fade,.89*cover(p,q,15,tall));
      }
      const mound=this.game.dawn.scent;
      if(mound)fade=Math.max(fade,.79*cover(p,mound,12,tall));
      const bobbin=this.game.dawn.knot;
      if(bobbin)fade=Math.max(fade,.63*cover(p,bobbin,9,tall));
    }
    const opacity=1-fade*(tall?.72:.58);
    const y = p.y + (p.type === 'lily' && !this.game.winter && !this.reduced ? round(Math.sin(this.time * 2 + p.x) * .6) : 0);
    if (!this.game.winter && (tall || p.type === 'reeds') && wet(this.game.land, p.x, p.y + 4)) {
      reflect(this.c, sprite, p.x, y, 1, this.reduced ? 0 : this.time, sprite.height - 7, tall ? 16 : 6, .29);
    }
    alpha(this.c, sprite, p.x, y, 1, 7, opacity);
    if(tall)this.sky.local.rim(this.c,sprite,p,opacity);
    const branch=this.game.orchard.get(p);
    if(branch && branch.elapsed<0)this.windfall(branch,lean,1-fade*.75);
  }
  beast(b: Beast) {
    const c = this.c;
    if (b.roll) return drawRoll(c, b, this.atlas, this.reduced);
    const y = b.y;
    const jump = b.attack === 'leap' && b.mode === 'rush' ? Math.sin(b.timer / .36 * Math.PI) * 25 : 0;
    const tactic = b.boss ? this.game.encounter.tactic : null;
    const action = actionPose(b,tactic);
    const flight = b.kind === 'owl' || b.kind === 'bat' ? 7 + Math.sin(this.time * 5 + b.id) * 3
      : b.kind === 'ray' ? 4 + Math.sin(this.time * 4 + b.id) * 2 : 0;
    const lifty = b.kind === 'peep' ? Math.abs(Math.sin(b.stride))*3 :
      b.kind === 'hare' ? [0,0,1,4,6,3,0,0,0][action] : 0;
    const glare = b.mode === 'warn' || b.mode === 'rush' || b.mode === 'guard';
    const pace = b.kind === 'owl' || b.kind === 'bat' ? 9 : b.kind === 'ray' ? 6 : 1;
    const pose = action && b.kind === 'hare' ? action-1 : action && b.kind !== 'newt' ? 0 :
      Math.floor((b.stride + this.time * pace) * 1.3) % 8;
    const sleep = (b.mode === 'rest' && !b.boss) || b.mode === 'dazed';
    const key = b.kind + pose + Number(glare) + Number(sleep) + action;
    const s = this.atlas.get(key, () => creature(b.kind, pose, glare, sleep, action));
    const x = b.x + (b.mode === 'warn' && !this.reduced ? Math.sin(this.time * 70) : 0);
    const push = tactic?.kind === 'gust' ? clamp(tactic.age / .32) : 1;
    const bot = y - jump - (flight + (tactic?.lift || 0)) * push - lifty;
    if (b.mode === 'rush' && b.attack === 'rush' && !this.reduced) {
      c.save();
      const distance = b.boss ? 30 : 17;
      c.strokeStyle = b.boss ? '#fff2b4' : '#fcd98d';
      c.lineWidth = 1.3;
      for (let j=0; j<6; j++) {
        const offset = (j % 2 ? 1 : -1) * b.r * (.67 + j * .071);
        const speed = (this.time * 7 + j * .26) % 1;
        const xx = x - offset * b.dy - b.dx * (8 + speed * distance);
        const yy = y + offset * b.dx - b.dy * (8 + speed * distance) - 6;
        c.globalAlpha = .72 * (1 - speed);
        c.beginPath(); c.moveTo(xx,yy); c.lineTo(xx - b.dx * 11,yy - b.dy * 11); c.stroke();
      }
      c.restore();
    }
    const sprite = b.flash > .025 ? this.atlas.struck(s) : s;
    if (b.swimming && !flies(b.kind) && jump < .001) {
      swim(c, sprite, x, y, b.face, b.r, this.reduced ? 0 : this.time);
    } else {
      if (b.swimming && b.kind === 'ray') reflect(c, s, x, b.y, b.face, this.reduced ? 0 : this.time, s.height - 6, 9, .35);
      paint(c, sprite, x, bot, b.face, 6);
    }
    if(b.kind==='heron' && action===4)castBill(c,b);
    if (tactic) guardArc(c, b, tactic);
    if (b.fed >= 2 && !b.boss) {
      const sprig = this.atlas.get('sprig' + b.peaceful, () => {
        const art = new Brush(14, 16, 7, 13);
        art.stroke('#526c4e', 2, 0, 0, 1, -3, 0, -5);
        art.poly('#a2df71', 0, -3, -2, -5, -4, -5, -3, -3);
        for (let i = 0; i < 4; i++) art.oval(b.peaceful ? '#fffcc5' : '#ff9956', Math.cos(i * 1.57) * 2, -6 + Math.sin(i * 1.57) * 2, 1.6);
        art.oval('#ffd746', 0, -6, 1);
        art.outline('#543247');
        return art.finish();
      });
      paint(c, sprig, x - b.face * 4, bot - b.r - 2, b.face, 3);
    }
    if (b.kind === 'ray' && b.fed && !b.gifted) {
      star(c, x, bot - 23 + Math.sin(this.time * 4), 2, '#fff6bc');
    }
    if (b.mode === 'dazed') {
      for (let j = 0; j < 3; j++) {
        const a = this.time * 6 + j * 2.094;
        star(c, x + 9 * Math.sin(a), bot - b.r * 2 - 6 + Math.cos(a) * 2, 1, '#fff391');
      }
    }
    if (b.mode === 'warn') {
      const top = round(bot - (b.kind === 'stag' ? 90 : b.kind==='heron'?53:b.kind === 'newt' || b.kind === 'spitter' ? 36 : b.r * 2 + 11) - (b.fed >= 2 ? 4 : 0));
      c.fillStyle = '#5b163d';
      c.fillRect(round(x) - 2, top - 2, 5, 10);
      c.fillStyle = '#ffeea4';
      c.fillRect(round(x) - 1, top - 1, 3, 5);
      c.fillRect(round(x) - 1, top + 5, 3, 2);
    }
    if (b.hp < b.max && !b.boss && !b.peaceful) {
      c.fillStyle = '#4b2438';
      c.fillRect(round(x) - 8, round(y + 3), 16, 3);
      c.fillStyle = '#ff7960';
      c.fillRect(round(x) - 7, round(y + 4), Math.ceil(b.hp * 14 / b.max), 1);
    }
  }
  meal(f: Fruit) {
    const c = this.c;
    const sprite = this.atlas.get('food' + f.kind, () => food(f.kind));
    const oscillate = Math.sin(this.time * 3.2 + f.id * 1.7);
    const height = f.y - 2 - (this.reduced ? 0 : oscillate * 1.4);
    shade(c, f.x + 1, f.y, 5.5, 2.1, .22);
    spark(c, f.x, height - 4, 15, f.kind === 'rose' ? '#ffabc7' : '#ffe075', .36 + .07 * oscillate);
    paint(c, sprite, f.x, height, 1, 4);
    if (oscillate > .58) star(c, f.x - 6, height - 8, oscillate > .94 ? 2 : 1, '#fffedc');
  }
  hero() {
    const g = this.game, h = g.hero, c = this.c;
    const running = Math.hypot(h.vx, h.vy) > 16;
    const pose = Math.floor((running ? h.stride * 1.32 : this.time * 3.1) % 8);
    const blink = !running && this.time % 3.55 < .13;
    const eating = h.swipe > 0;
    const jumping = h.leap > 0;
    const version=h.level+(g.wild?.form?100:0);
    if (version !== this.version) {
      this.version = version;
      this.player = new Atlas();
    }
    const aim = running ? h.aim.y : 0;
    const bearing = aim < -.85 ? 'north' : aim < -.36 ? 'uphill'
      : aim > .85 ? 'south' : aim > .36 ? 'downhill' : 'across';
    const landing = !jumping && h.spring > .10 && h.spring < .21;
    const key = bearing + pose + Number(running) + Number(jumping) + Number(blink) + Number(eating) + Number(landing);
    const s = this.player.get(key, () => rye(h.parts, pose, running, jumping, blink, eating, bearing, landing,g.wild?.form));
    if (g.decoy) alpha(c, s, g.decoy.x, g.decoy.y, -h.face, 6, g.decoy.ttl * .58);
    const lift = jumping ? Math.sin(Math.PI * h.leap / tuning.flight) * 10 : (running ? Math.abs(Math.sin(h.stride)) * 1.7 : 0);
    const y = round(h.y - lift + (h.swimming && !jumping ? 3 : 0));
    if (jumping && this.time - this.lastEcho > .024 && !this.reduced) {
      this.echoes.push({ img: s, x: h.x, y, face: h.face, life: .115 });
      this.lastEcho = this.time;
    }
    for (const e of this.echoes) alpha(c, e.img, e.x, e.y, e.face, 6, e.life * 3.5);
    const blinkHit = h.invincible > 0 && h.flash === 0 && !jumping && this.time % .14 < .046;
    const silhouette = this.player.flash(s);
    const halo = this.player.get('glow:' + key, () => {
      const edge = document.createElement('canvas');
      edge.width = s.width; edge.height = s.height;
      const out = edge.getContext('2d')!;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.drawImage(silhouette, dx, dy);
      out.globalCompositeOperation = 'destination-out';
      out.drawImage(silhouette, 0, 0);
      return edge;
    });
    const image = h.flash > .06 ? silhouette : s;
    if (h.swimming && !jumping) {
      bowWave(c, g.land, h, this.reduced ? 0 : h.stride);
      swim(c, image, h.x, h.y, h.face, 12, this.reduced ? 0 : this.time, blinkHit ? .76 : 1, halo);
    } else {
      alpha(c, halo, h.x, y, h.face, 6, g.boss || jumping ? .94 : .70);
      alpha(c, image, h.x, y, h.face, 6, blinkHit ? .76 : 1);
    }
    if (h.shield) {
      c.globalAlpha = .65 + .16 * Math.sin(this.time * 5);
      ripple(c, h.x, y - 11, 22, 21, '#c6ffff');
      c.globalAlpha = 1;
      star(c, h.x + 17, y - 24, 2, WHITE);
    }
    if (h.recharge > 0) {
      c.beginPath(); c.arc(round(h.x), round(h.y - 11), 22, 1, 2.14);
      c.lineWidth = 3; c.strokeStyle = '#302341ba'; c.stroke();
      c.beginPath(); c.arc(round(h.x), round(h.y - 11), 22, 1, 1 + 1.14 * (1 - h.recharge / readyIn(h)));
      c.lineWidth = 1.5; c.strokeStyle = '#fff099'; c.stroke();
    }
  }
  effects() {
    const c = this.c;
    for (const p of this.particles) {
      c.fillStyle = p.tint;
      const size = Math.ceil(p.size * p.life / p.span);
      c.fillRect(round(p.x), round(p.y), size, size);
    }
    for (const mark of this.marks) {
      if (mark.cue === 'bind' || mark.cue === 'briar' || mark.cue==='ignite' || mark.cue==='brace' || mark.cue==='scatter' || mark.cue==='surf' ||
        mark.cue==='tear'||mark.cue==='dig'||mark.cue==='spring'||mark.cue==='answer') continue;
      const a = mark.life / mark.span;
      const x = round(mark.x), y = round(mark.y);
      c.globalAlpha = Math.min(1, 1.4 * a);
      if (mark.cue === 'swim') {
        const r = (1 - a) * 13 * mark.value + 5;
        ripple(c, x, y, r, r * .46, '#b5fffa');
      } else if (mark.cue === 'snap' && mark.target) {
        path(c, { x: this.game.hero.x, y: this.game.hero.y - 8 }, { x: mark.target.x, y: mark.target.y - 6 });
        c.lineWidth = 4; c.strokeStyle = '#762a49'; c.stroke();
        c.lineWidth = 2; c.strokeStyle = '#fc91a6'; c.stroke();
      } else if (mark.cue === 'spit') {
        sporePuff(c,x,y,a);
      } else if (mark.cue === 'flare') {
        const r = this.reduced ? 5 : 3 + round(a * 9);
        star(c, x, y-15, r+2, '#582252');
        star(c, x, y-15, r, '#ff88c1');
        star(c, x, y-15, round(r*.65), WHITE);
      } else if (mark.cue === 'counter' || mark.cue === 'smack' || mark.cue === 'heal') {
        const counter = mark.cue === 'counter';
        const caption = counter ? (mark.value === 2 ? 'Guard broken!' : mark.value === 1.6 ? 'Scattered!' : 'Counter!') : mark.cue === 'heal' ? '+' + mark.value : String(mark.value);
        c.textAlign = 'center';
        c.lineWidth = counter ? 3 : 2; c.strokeStyle = '#351e39'; c.fillStyle = counter ? '#ffed78' : mark.tint;
        c.font = counter ? '17px MWJersey, monospace' : 'bold 9px monospace';
        const top = round(y - (counter ? 37 : 18) - 18 * (1 - a));
        const yy = counter ? clamp(top, this.shift.y + Math.min(this.h * .25, 72), this.shift.y + this.h - 28) : top;
        c.strokeText(caption, x, yy); c.fillText(caption, x, yy);
        if (counter && a > .5) {
          const size = 16 + (1 - a) * 42;
          c.globalAlpha = (a - .5) * 2;
          ripple(c, x, y - 7, size, size * .82, '#fff59a');
          for (let j = 0; j < 5; j++) {
            const angle = j * TAU / 5 + 1 - a;
            star(c, x + Math.cos(angle) * size, y - 7 + Math.sin(angle) * size * .82, 2, WHITE);
          }
        }
      } else {
        const r = (mark.cue === 'burst' ? mark.value : 28) * (1 - a * a) + 3;
        ripple(c, x, y - 5, r, r * .87, mark.tint);
      }
      c.globalAlpha = 1;
    }
  }
  frame() {
    const g = this.game, c = this.c;
    const h = g.hero, x = this.shift.x, y = this.shift.y;
    c.setTransform(1, 0, 0, 1, -x, -y);
    c.drawImage(this.floor, x, y, this.w, this.h, x, y, this.w, this.h);
    const tide=g.winter?null:g.tide;
    if(tide&&this.flood)waveFront(c,tide,this.flood,x,y,this.w,this.h,this.reduced?0:this.time);
    this.fringe.draw(c, g, this.atlas, x, y, this.w, this.h);
    if (!g.winter) surface(c, g.land, this.shift, this.w, this.h, this.reduced ? 0 : this.time, h);
    if(g.crossings.length)shellCrossing(c,g,this.shift,this.w,this.h,this.reduced);
    const wick=g.lantern?.origin?wickPoint(g.lantern,h,this.reduced?0:this.time,this.lampSide):null;
    this.sky.local.gather(g,this.shift,this.w,this.h,this.sky.darkness,this.sky.afternoon,this.reduced,wick);
    const actors: Draw[] = [];
    this.wind=weather(g);
    for (const p of g.land.props) {
      if (p.y > y + this.h + 84) break;
      if((p.type==='tree'||p.type==='fungus') && this.visible(p,92)){
        this.sky.local.cast(c,p,this.propSprite(p));
      }
      if (p.y < y - 8 || p.x < x - 42 || p.x > x + this.w + 42) continue;
      if (p.type === 'lily') this.object(p);
      else actors.push({ y: p.y, render: () => this.object(p) });
    }
    for (const p of g.land.glades) {
      if (this.visible(p, 99)) actors.push({ y: p.y - (p.horizontal ? 30 : 10),
        render: () => tide?headland(c,this.atlas,p,h,g.land,this.reduced?0:this.time):
          drawCrossing(c, this.atlas, p, this.reduced ? 0 : this.time) });
    }
    for (const site of g.land.sites) {
      if (this.visible(site, 99)) actors.push({ y: site.y - 11, render: () => paintRoost(c, this.atlas, site, this.reduced ? 0 : this.time) });
    }
    for (const bloom of g.blooms) if (!bloom.sun && this.visible(bloom,38)) actors.push({ y:bloom.y,
      render: () => flower(c,this.atlas,bloom,this.reduced ? 0 : this.time) });
    for(const branch of g.orchard.values()) {
      if(branch.elapsed>=0 && this.visible(branch.tree,52)) {
        actors.push({ y:fruitPose(branch,0).y,render:()=>this.windfall(branch,0) });
      }
    }
    for (const f of g.fruits) if (this.visible(f, 18)) actors.push({ y: f.y, render: () => this.meal(f) });
    const dangers = this.threats;
    dangers.length = 0;
    for (const b of g.beasts) {
      if (!this.visible(b, 174)) continue;
      if (g.refuge?.call?.animal===b || b.boss || b.roll || b.mode === 'warn' || b.mode === 'rush' || b.mode === 'stalk' || b.mode === 'dazed') {
        dangers.push(b);
        if(b.mode==='warn'||b.mode==='rush'){
          const high=b.kind==='heron'?57:b.kind==='stag'?92:b.r*2+15;
          const ring=b.attack==='jab'||b.attack==='leap';
          if(this.nearClock(b,b.r+10,high)||(ring&&this.nearClock(b.target,strikeRadius(b),strikeRadius(b)))){
            this.clockClearUntil=this.time+.24;
          }
        }
      } else if (this.visible(b, 68)) {
        if (!b.swimming || flies(b.kind)) shade(c, b.x + 2, b.y, b.r * 1.06, b.r * .48, .24);
        actors.push({ y: b.y, render: () => this.beast(b) });
      }
    }
    actors.sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.render();
    this.sky.apply(c, g, x, y, this.w, this.h, this.time, this.reduced);
    season(c, this.atlas, g, this.shift, this.w, this.h, this.time, this.reduced);
    if (g.lantern) {
      for (const k of g.lantern.kits) if(this.visible(k,k.lit?126:72)) {
        kitCamp(c,this.atlas,g.lantern,k,h,this.reduced ? 0 : this.time);
      }
      carriedLight(c,this.atlas,g.lantern,h,this.reduced ? 0 : this.time,wick);
    }
    if(tide)for(const clam of tide.clams)if(this.visible(clam,58))shellBed(c,this.atlas,clam,h,this.reduced?0:this.time);
    if(g.wild?.formsReady || g.kite)wildGround(c,this.atlas,g,this.reduced ? 0 : this.time,(p,pad)=>this.visible(p,pad));
    if (g.flight?.joined) homeRing(c, g.flight.home, this.reduced ? 0 : this.time, g.flight.bird.coat);
    if (!g.day && !g.boss) drawComet(c, this.atlas, g.comet, this.reduced ? 0 : this.time, p => this.visible(p,105), h);
    if (g.echo) drawTrace(c, g.echo, this.reduced ? 0 : this.time);
    for (const p of g.brambles) if (this.visible(p,SNARE_RADIUS + 9)) {
      c.globalAlpha = clamp(p.ttl * 3);
      bramble(c,this.atlas,p,SNARE_RADIUS,this.reduced ? 0 : this.time);
      c.globalAlpha = 1;
    }
    // Route markers yield to forecast strips, darts and every active hunter.
    const trip = g.flight?.tracked ? g.flight : null;
    const ring = !trip && g.marker < 0 ? nextRing(g) : null;
    const kit = g.lantern && g.marker < 0 ? g.lantern.goal ?? nextKit(g.lantern,h) : null;
    const clam=tide&&g.marker<0?nextBed(tide,h):null;
    const mark = clam ?? kit ?? (trip ? trip.joined ? trip.home : trip.bird : ring ?? g.land.sites[g.marker]);
    if (!g.boss && !tide?.saw && mark) {
      const dx = mark.x - h.x, dy = mark.y - h.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 57) {
        // Compact waypoint just beyond the player's silhouette, visible in every aspect ratio.
        const radius = this.reduced ? 44 : 43 + Math.sin(this.time * 5) * 2;
        const xx = h.x + dx / distance * radius, yy = h.y - 11 + dy / distance * radius;
        c.save(); c.translate(xx, yy); c.rotate(Math.atan2(dy, dx));
        c.beginPath(); c.moveTo(8, 0); c.lineTo(-4, -6); c.lineTo(-2, 0); c.lineTo(-4, 6); c.closePath();
        if(kit||clam) {
          c.lineJoin='round';
          c.lineWidth=5;
          c.strokeStyle='#fff7cb';
          c.stroke();
        }
        c.lineWidth = 3; c.strokeStyle = '#37203a'; c.stroke();
        c.fillStyle = clam ? (clam.submerged?'#8bffff':'#ff9baf') : kit && g.lantern ? g.lantern.reach>=CROSSING ? '#ffca45' : '#8bffff'
          : ring ? '#9afff0' : trip ? trip.bird.coat === 'rain' ? '#a5fff5' : '#ffe684' : '#ffdd57';
        c.fill();
        c.restore();
      }
    }
    for(const m of this.marks)if(m.cue==='ignite'||m.cue==='brace'||m.cue==='scatter'||m.cue==='surf'){
      wildMark(c,this.atlas,m,m.cue,m.life/m.span,this.reduced);
    }
    if(g.dawn.scent || g.dawn.thread || g.dawn.knot)dawnGround(c,this.atlas,g,this.reduced?0:this.time);
    for(const m of this.marks)if(m.cue==='dig'||m.cue==='tear'||m.cue==='spring') {
      dawnMark(c,m,m.cue,m.life/m.span,this.reduced,m.target);
    }
    for(const m of this.marks)if(m.cue==='answer')reply(c,m,m.life/m.span,this.reduced);
    // Keep the tide, the player and every active attack visible above foliage.
    const saw=tide?.saw;
    if(saw) {
      if(this.nearClock(saw,72,43)||this.nearClock(saw.to,30,20))this.clockClearUntil=this.time+.16;
      sawLine(c,saw,this.reduced?0:this.time);
      drawSaw(c,this.atlas,saw,this.reduced?0:this.time);
    }
    for (const p of g.encounter.strikes) if (this.visible(p, 64)) omen(c, this.atlas, p, this.reduced);
    if(g.refuge?.call)asking(c,this.atlas,g.refuge.call.animal,this.reduced?0:this.time);
    for (const b of dangers) {
      if (b.mode === 'warn') warning(c, b, this.reduced ? 0 : this.time);
      if ((b.attack === 'leap'||b.attack==='jab') && b.mode === 'rush') {
        c.fillStyle = '#ff67567c';
        oval(c, b.target.x, b.target.y, strikeRadius(b), strikeRadius(b));
        c.fill();
        ripple(c, b.target.x, b.target.y, strikeRadius(b), strikeRadius(b), '#fff2a0');
      }
    }
    for (const mark of this.marks) if (mark.cue === 'bind' || mark.cue === 'briar') {
      const a = mark.life / mark.span;
      c.globalAlpha = clamp(a * 1.7);
      gardenMark(c, this.atlas, mark, a, this.reduced ? 0 : this.time, this.reduced);
      c.globalAlpha = 1;
    }
    if (g.boss && g.encounter.tactic) drawTactic(c, this.atlas, g.boss, g.encounter.tactic, this.reduced);
    dangers.sort((a, b) => a.y - b.y);
    for (const b of dangers) if (this.visible(b, b.kind === 'stag' || b.kind==='heron' ? 107 : 68)) {
      if (!b.swimming || flies(b.kind)) shade(c, b.x + 2, b.y, b.r * 1.06, b.r * .48, b.boss ? .34 : .24);
      this.beast(b);
    }
    if (g.echo && this.visible(g.echo)) drawEcho(c, this.atlas, g.echo, this.reduced ? 0 : this.time);
    if (g.echo) drawBorrowed(c, this.atlas, g.echo, h, this.reduced ? 0 : this.time);
    if (!h.swimming || h.leap > 0) {
      shade(c, h.x + 1, h.y + 1, 12, 5, h.leap > 0 ? .22 : .34);
      if (h.leap <= 0) shade(c, h.x, h.y, 8, 3, .23);
    }
    if (g.flock.length || g.flight) paintFlock(c, this.atlas, g, this.reduced ? 0 : this.time);
    for (const bee of g.bees) {
      const wing = Math.floor(this.time * 34) % 4;
      const image = this.atlas.get('bee' + wing + Number(!!bee.carrying), () => beeSprite(wing, !!bee.carrying));
      shade(c, bee.x, bee.y, 5, 2, .22);
      const hover = Math.sin(this.time * 8);
      if (bee.meal && bee.carrying) {
        const f = bee.meal;
        const berry = this.atlas.get('food' + f.kind, () => food(f.kind));
        paint(c, berry, bee.x - bee.face * 5, bee.y + 1 + hover, 1, 4);
      }
      paint(c, image, bee.x, bee.y - (bee.carrying ? 14 : 9) + hover, bee.face, 7);
    }
    const ally=g.refuge?.escort;
    if(ally)helping(c,this.atlas,ally,()=>this.beast(ally.animal),this.reduced);
    // Companions and friendly fire pass behind Rye. Hostile darts remain visible.
    for (const shot of g.shots) {
      if (!shot.good || !this.visible(shot)) continue;
      if (shot.petal) { petalShot(c, this.atlas, shot); continue; }
      if (shot.pearl) { pearlShot(c,this.atlas,shot); continue; }
      if (shot.facet) { castFacet(c,this.atlas,shot); continue; }
      const sprite = this.atlas.get('shot' + shot.hue, () => {
        const b = new Brush(14, 14, 7, 7);
        b.oval(shot.hue, 0, 0, 4);
        b.oval('#fff7ac', -1, -1, 2);
        b.dot(WHITE, -2, -2);
        b.outline(shot.good ? '#4b5b6d' : '#8a2249');
        return b.finish();
      });
      alpha(c, sprite, shot.x - shot.vx * .04, shot.y - shot.vy * .04, 1, 7, .44);
      paint(c, sprite, shot.x, shot.y, 1, 7);
    }
    if(g.wild?.form || g.kite?.ride)wildAura(c,this.atlas,g.wild,h,this.reduced ? 0 : this.time,g.kite?.ride);
    if(g.dawn.darts || g.dawn.coil)dawnOrbit(c,this.atlas,g,this.reduced?0:this.time-this.caughtAt);
    if(tide?.charge)pearlChain(c,this.atlas,tide,h,this.reduced?0:this.time);
    this.hero();
    for (const shot of g.shots) {
      if (shot.good || !this.visible(shot)) continue;
      const heading = (round(Math.atan2(shot.vy, shot.vx) * 24 / TAU) + 24) % 24;
      const bolt = this.atlas.get('dart' + heading, () => dart(heading));
      paint(c, bolt, shot.x, shot.y, 1, 17);
    }
    this.effects();
    if (!this.reduced) {
      for (let i = 0; i < 23; i++) {
        const ox = (i * 191 + this.time * 3 + Math.sin(this.time + i) * 11 + this.w) % this.w;
        const oy = (i * 83 + Math.sin(this.time * .79 + i) * 6 + this.h) % this.h;
        c.fillStyle = '#fffcab';
        c.globalAlpha = .51 + Math.sin(i * 3 + this.time * 2) * .37;
        c.fillRect(x + round(ox), y + round(oy), 1 + i % 2, 1);
      }
      c.globalAlpha = 1;
    }
    if (g.boss && !this.visible(g.boss, -10)) {
      const b = g.boss;
      const xx = clamp(b.x, x + 14, x + this.w - 14), yy = clamp(b.y, y + 27, y + this.h - 27);
      c.fillStyle = '#632e46'; oval(c, xx, yy, 11, 11); c.fill();
      c.fillStyle = species[b.kind].hue; oval(c, xx, yy, 8, 8); c.fill();
      star(c, xx, yy, 3, WHITE);
    }
    if (h.flash > 0) {
      c.globalAlpha = h.flash;
      c.fillStyle = '#ff584e';
      c.fillRect(x, y, this.w, this.h);
      c.globalAlpha = 1;
    }
  }
}

