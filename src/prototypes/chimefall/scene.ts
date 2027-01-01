import { BELL, LIP, X, Y, random, type Effect, type Foundry } from './world.ts';
import { DARK, LIGHT, R, halo, line, rect, star, type Ctx } from './ink.ts';
import { ORIGIN_Y } from './valley.ts';
import { comet, firework, relaySparks } from './festival.ts';
import { reply, skyline, skylineWire } from './beacons.ts';
import { Swift } from './swift.ts';
import { Dock } from './dock.ts';
import { MailFlight } from './mailflight.ts';
import { sections } from './yard.ts';
import { companionFlight } from './flights.ts';
import { Vista } from './vista.ts';
import { knobs } from './settings.ts';
import { animateMill, GROUND_X, workshop } from './foundry.ts';
import { bellImage, ringBell } from './bronze.ts';
import {Striker} from './striker.ts';
import { viaduct } from './traffic.ts';
import { workers } from './actors.ts';
import { Scoop } from './scoop.ts';
import { Heap, metal } from './heap.ts';
import { waters } from './gorge.ts';
import { fare, locomotive } from './locomotive.ts';
import { items } from './catalogue.ts';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  col: string;
}


export class Scene {
  readonly canvas: HTMLCanvasElement;
  private ctx: Ctx;
  readonly vista = new Vista();
  readonly swift = new Swift();
  readonly scoop=new Scoop();
  readonly post=new MailFlight();
  sounding?:Float64Array;
  private heap=new Heap();
  private dock = new Dock();
  private ground = workshop();
  private bronze = bellImage();
  readonly striker=new Striker();
  private motes: Particle[] = [];
  private rng = random(300);
  private frame = 0;
  private kick = 0;
  reduced: boolean;
  left = 0;
  top = 0;
  width = 0;
  frameWidth = 0;
  height = 0;
  private xScale = 1;
  private yScale = 1;

  constructor(canvas: HTMLCanvasElement, reduced: boolean) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  resize(w: number, h: number, expanded = false, yard = false, observing=false) {
    if (!w || !h) return;
    const base = expanded ? 348 : w / h < .92 ? 258 : w / h < 1.33 ? 296 : 350;
    const frameHeight = yard ? (h < 360 ? 348 : 318) : 202;
    const zoom = Math.max(w / (yard ? 1460 : 790), h / 560, Math.min(w / base, h / frameHeight));
    // A phone normally crops the outlying piers. Paint a little past
    // both edges while watching so the right tower can be framed in full.
    this.frameWidth=R(w/zoom);
    this.width = this.canvas.width = observing?Math.max(520,this.frameWidth):this.frameWidth;
    this.height = this.canvas.height = R(h / zoom);
    this.xScale = w / this.width;
    this.yScale = h / this.height;
    this.left = R(X + (yard ? 0 : expanded ? 11 : 0) - this.width / 2);
    const top = Y - this.height / 2;
    this.top = R(yard ? Math.max(-174,207-this.height) : top);
    if(observing&&this.top>-54){
      this.height=this.canvas.height=this.height+this.top+54;
      this.top=-54;
      this.yScale=h/this.height;
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  public x(x: number) { return R((x - this.left) * this.xScale); }
  public y(y: number) { return R((y - this.top) * this.yScale); }
  public world(clientX: number, clientY: number) {
    const b = this.canvas.getBoundingClientRect();
    return { x: (clientX - b.left) / this.xScale + this.left, y: (clientY - b.top) / this.yScale + this.top };
  }

  effect(event: Effect, x: number, y: number, power: number) {
    if(event==='sweep')this.scoop.take(x,y,power);
    if((event==='peal'||event==='echo')&&power>0)this.heap.release();
    if (this.reduced) return;
    let count = 0, force = 50, gravity = 115, tint = '#ffae40', life = .52;
    switch (event) {
      case 'gild': count=22+power*2; force=67; tint='#ffcf49'; life=.85; break;
      case 'hire': count=18; force=65; tint=sections[power].tint; break;
      case 'stitch': count = power===2?51:8; force=55; tint='#fff09e'; life=.76; break;
      case 'yard': count = 28; force = 84; tint = '#ffbe63'; break;
      case 'section': count = power === 4 ? 78 : 38; force = 68; tint = '#83f7ea'; life = .98; break;
      case 'launch': count = 168; force = 182; tint = '#ffcb62'; this.kick = .15; life = 2.46; break;
      case 'tern': count = 14; force = 67; tint = '#87ede0'; break;
      case 'drake': count = 15; force = 89; tint = '#ff7522'; life = .36; break;
      case 'echo': count = 97; force = 165; tint = '#a8eeff'; break;
      case 'owl': count = 11; force = 40; tint = '#fcce6d'; break;
      case 'peal': count = 125; force = 180; tint = '#fff1a2'; this.kick = .12; break;
      case 'wake': count = 31; force = 87; tint = '#ffc171'; life = .53; this.kick = .08; break;
      case 'finale': count = 120; force = 195; tint = '#ffe0a5'; life = 2.1; this.kick = .18; break;
      case 'whistle': count = 27; force = 64; tint = '#7effef'; life = .86; break;
      case 'gate': count = 14; force = 43; tint = '#99f0e3'; life = .48; break;
      case 'freight': count = 26; force = 86; tint = '#fff7a2'; life = .7; break;
      case 'ring': count = 19; force = 92 * power; gravity = 230; break;
      case 'knock': count = 4; force = 63; gravity = 220; break;
      case 'sweep': count = 3; force = 51; life=.25; tint = '#8effe9'; break;
      case 'pipe': count = 11; force = 75; break;
      case 'buy': {
        count=12;force=60;life=.62;
        const item=items[power-1];
        tint=item==='moth'||item==='magnet'?'#8df4de':item==='flue'?'#ff8749':'#ffcb71';
        break;
      }
      case 'take': count = 2; force = 37; break;
      case 'bank': count = this.rng() > .4 ? 3 : 1; force = 67; life = .32; tint = y < 120 ? '#88f5ce' : '#ffc262'; break;
      case 'land': count = 1; force = 34; life = .25; break;
    }
    count = R(count * knobs['fx.sparks']);
    for (let i = 0; i < count && this.motes.length < 550; i++) {
      const a = this.rng() * Math.PI * 2, v = this.rng() * force;
      this.motes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * .6,
        age: 0, life: (.43 + this.rng() * .75) * life, gravity, col: this.rng() > .48 ? tint : LIGHT });
    }
  }

  private sparks(c: Ctx, dt: number) {
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const a = this.motes[i];
      a.age += dt;
      if (a.age >= a.life) {
        this.motes[i] = this.motes[this.motes.length - 1]; this.motes.pop();
        continue;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy += a.gravity * dt;
      if (a.age > .7 * a.life && this.frame % 3 === 0) continue;
      if (i % 16 === 0 && a.age < a.life * .6) star(c, a.col, a.x, a.y, 1);
      else rect(c, a.col, a.x, a.y);
    }
  }

  reset(){
    this.striker.reset();
    this.scoop.reset();
    this.post.reset();
    this.heap.reset();
    this.motes.length=0;
    this.kick=0;
  }

  // Bonus drops arrive from the back of the bell. Let the lit front of
  // the shell mask them until they have risen clear of its silhouette.
  private fountain(c:Ctx,w:Foundry){
    const echo=w.journey.answering;
    for(const d of w.drops){
      if(d.kind!=='peal'||d.flight<=1)continue;
      if(!this.reduced)comet(c,d);
      rect(c,echo?'#286988':'#ec7036',d.x-1,d.y-1,3,3);
      rect(c,echo?'#8afcff':'#ffde51',d.x-1,d.y-1,2,2);
      star(c,echo?'#e2ffff':LIGHT,d.x,d.y,1);
    }
  }

  private ore(c: Ctx, w: Foundry, t: number, dt:number) {
    const shades = metal[w.choices.length % metal.length];
    this.heap.draw(c,w,t,dt,this.reduced);
    const busy = w.drops.length > 240;
    for (const d of w.drops) {
      if(d.kind==='peal'&&d.flight>1&&w.wave>0)continue;
      const resting=d.release!==undefined&&d.age<d.release;
      if(resting&&this.heap.releasing)continue;
      const cool = d.kind==='peal' && d.hot===0;
      const tint = d.kind === 'peal' ? (cool ? '#afc8e6' : w.journey.answering ? '#8afcff' : '#fff794') : d.kind === 'magnet' ? '#56ffce' : shades[2];
      const x = R(d.x), y = R(d.y);
      if(d.kind==='sweep'&&!this.reduced){
        line(c,'#306779',x,y,x-d.vx*.046,y-d.vy*.046);
        line(c,'#76e9db',x,y,x-d.vx*.021,y-d.vy*.021);
      }else if (!resting&&(d.kind !== 'rain' || d.vy > 50)){
        const tail=d.release===undefined?.027:Math.min(.025,d.age-d.release);
        line(c, cool ? '#5e6e98' : d.kind === 'magnet' ? '#4297a1' : shades[0], x, y, x - d.vx * tail, y - d.vy * tail);
      }
      if (busy && d.kind === 'rain') {
        rect(c,shades[1],x-1,y-1,2,2);
        rect(c,d.vy>75?shades[3]:shades[2],x-1,y-1);
      } else {
        rect(c, cool?'#314064':d.kind==='magnet'?'#246578':shades[0], x - 1, y - 1, 3, 3);
        rect(c, tint, x - 1, y - 1, 2, 2);
        rect(c, shades[3], x - 1, y - 1);
      }
      if (d.kind === 'peal' && !cool) star(c, LIGHT, x, y, 1);
    }
  }

  draw(w: Foundry, dt: number, sweepAt?:number, held=false) {
    const c = this.ctx;
    const t = this.reduced ? 0 : w.age;
    this.frame++;
    this.kick = Math.max(0, this.kick - dt);
    const wobble = this.kick > 0 ? R(Math.sin(82 * this.kick) * this.kick * 10 * knobs['fx.shake']) : 0;
    c.setTransform(1,0,0,1,-this.left, -this.top + wobble);
    this.vista.paint(c, w, t, this.reduced);
    if (!this.reduced) firework(c,w);
    if(w.choices.length)skylineWire(c);
    waters(c, t, w, this.top + this.height);
    c.drawImage(this.ground, GROUND_X, ORIGIN_Y);
    // The suspension wire runs behind the crane. The lanterns hang in
    // front of the guy ropes, which would hide Dawnspire's face.
    skyline(c,w,t,this.reduced,this.sounding);
    animateMill(c, w, t);
    this.dock.paint(c,w,t,this.reduced,this.post.flying,this.sounding);
    if (!w.journey.active) this.swift.paint(c, w, t, this.reduced);
    relaySparks(c,w,this.reduced);
    if(w.wave>0)this.fountain(c,w);
    const beam=this.striker.at(w,held,this.reduced);
    ringBell(c,this.bronze,w,t,this.reduced,beam);
    if (w.railway) locomotive(c,w,t,this.reduced);
    if(!this.reduced)c.globalAlpha = 1 - .56 * Math.max(0,(w.flare-.57)/.43);
    this.ore(c, w, t, dt);
    c.globalAlpha = 1;
    viaduct(c,w,t);
    workers(c, w, t, beam, this.reduced);
    if (w.journey.active) companionFlight(c,w,t,this.reduced);
    this.scoop.draw(c,w,dt,sweepAt,this.reduced);
    this.sparks(c, dt);
    this.post.draw(c,w,dt,this.reduced,this.left+R((this.width-this.frameWidth)/2),this.frameWidth);
    if(w.railway)fare(c,w);
    if (!this.reduced) reply(c,w);
    if (!this.reduced && (w.wave > 0 || w.flare > 0)) {
      const wave = Math.max(w.wave, w.flare);
      const frozen = w.journey.answering && w.wave > w.flare;
      const radius = R(16 + (1 - wave) * 230);
      c.globalAlpha = wave * (w.flare>w.wave ? .3 : .85);
      for (let i = 0; i < radius * 6.28; i++) {
        const a = i / radius;
        if (Math.sin(a * 7 + t * 4) > .78) continue;
        rect(c, frozen ? '#97edff' : LIGHT, BELL + Math.cos(a) * radius, LIP + Math.sin(a) * radius * .62);
      }
      c.globalAlpha = 1;
      halo(c, BELL, LIP, 85, frozen ? '#68b9ee' : '#ffd066', wave * .33);
    }
    if (this.height < 140) {
      rect(c, DARK, this.left, this.top, this.width, 1);
    }
  }
}
