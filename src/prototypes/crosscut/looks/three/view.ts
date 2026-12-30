import { distance, type Fight, type Actor, type Projectile } from '../../fight';
import { createSpells } from './spells';
import type { Tuning } from '../../tuning/tuning.js';
import { type Camera, pitch, floorHeight } from './camera';
import type { Point } from '../../fight';
import * as T from 'three';
import { centre } from '../../court';
import { renderer } from './studio3d';
import { makeDuelist } from './duellists';
import { thrownBlade, gesture } from '../gesture';
import { createFog } from '../../fog';
import { courtScene } from './terrain';

const tau = 2 * Math.PI;
const teal = '#46f7df', coral = '#ff806f', gold = '#ffe792', ivory = '#fffbe4', navy = '#071427';
type Ctx = CanvasRenderingContext2D;

function path(ctx: Ctx, coords: number[]) {
  ctx.beginPath();
  ctx.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
}
function poly(ctx: Ctx, color: string, ...coords: number[]) {
  path(ctx, coords);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(ctx: Ctx, color: string, width: number, ...coords: number[]) {
  path(ctx, coords);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function ring(ctx: Ctx, color: string, width: number, x: number, y: number, r: number, progress = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, tau * progress - Math.PI / 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function light(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function label(ctx: Ctx, x: number, y: number, text: string, color: string, size = 17) {
  ctx.textAlign = 'center';
  ctx.font = '800 ' + size + 'px "Segoe UI", sans-serif';
  ctx.strokeStyle = '#091627ea';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function facing(ctx: Ctx, a: Actor, rich: boolean) {
  const color = a.id === 'player' ? teal : coral;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.facing);
  const cast = a.cast;
  const f = cast ? 1 - cast.remaining / Math.max(0.001, cast.duration) : 0;
  const r = (cast?.kind === 'dagger' ? 130 : 90) + f * 16 + Math.max(0,-Math.sin(a.facing))*63;
  poly(ctx, navy, r - 14, -22, r + 30, 0, r - 14, 22, r - 3, 0);
  poly(ctx, cast ? ivory : color, r - 7, -15, r + 22, 0, r - 7, 15, r + 2, 0);
  if (cast) {
    if (rich) light(ctx, r, 0, 92, color + '65');
    if (cast.kind === 'wave') {
      const w = 44 + 52 * f;
      line(ctx, color, 9, r - 20, -w, r + 14, 0, r - 20, w);
      line(ctx, ivory, 4, r - 20, -w, r + 14, 0, r - 20, w);
    } else if (cast.kind === 'dagger') {
      // Open brackets mark a lock. Only the physical dagger has a solid tip.
      for (const side of [-1, 1]) {
        const y = side * (44 - 12 * f);
        line(ctx, navy, 11, r - 9, y, r + 17, y, r + 17, y - side * 11);
        line(ctx, color, 5, r - 9, y, r + 17, y, r + 17, y - side * 11);
      }
    } else if (cast.kind === 'melee') {
      ctx.beginPath();
      ctx.arc(0, 0, 86, -1.3, -1.1 + 1.9 * f);
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 6;
      ctx.stroke();
    } else {
      ring(ctx, color, 7, 0, 0, 100 - 43 * f);
    }
  }
  ctx.restore();
}

// The facing arrows point into the other fighter at sword distance.
// Put the two wind-ups on opposite, unobstructed sides of the exchange.
function swingArc(ctx: Ctx, actor: Actor, side: number) {
  const cast = actor.cast!;
  const progress = 1 - cast.remaining / cast.duration;
  const angle = 1.07 - 2.14 * progress;
  const color = actor.id === 'player' ? teal : coral;
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(side, 1);
  ctx.beginPath();
  ctx.arc(0, 0, 88, -1.07, 1.07);
  ctx.lineCap = 'round';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.strokeStyle = actor.id === 'player' ? '#146674' : '#953a38';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 88, angle, 1.07);
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.stroke();
  ring(ctx, color, 9, 42, 77, 7);
  ctx.rotate(angle);
  poly(ctx, navy, 74, 10, 88, -22, 102, 10, 88, 5);
  poly(ctx, ivory, 80, 5, 88, -13, 96, 5, 88, 0);
  ctx.restore();
}

export function createView(canvas:HTMLCanvasElement,tuning:Tuning,camera:Camera,gpu=renderer()){
  const g=canvas.getContext('2d')!;
  const v=tuning.values;
  const fog=createFog();
  const {scene,fog:sight}=courtScene(fog.mask);
  const spells=createSpells(scene,v);
  const releasePoints=new WeakMap<Projectile,ReturnType<typeof cast.player.throwingTip>>();
  const blades=new Map<Projectile,ReturnType<typeof thrownBlade>>();
  const lens=new T.PerspectiveCamera(35,16/9,50,15000);
  const cast={
    player:makeDuelist(scene,'player'),
    warden:makeDuelist(scene,'warden'),
    hunter:makeDuelist(scene,'hunter')
  };
  // Only the immobile architecture casts into the sun map. Duellists
  // move over a separate contact shadow and a high-contrast team ring.
  gpu.shadowMap.autoUpdate=false;
  gpu.shadowMap.needsUpdate=true;
  const bg=gpu.domElement;
  bg.className='cc-backdrop';
  bg.setAttribute('aria-hidden','true');
  canvas.after(bg);
  let px=1;
  function resize(){
    px=Math.min(1.5,devicePixelRatio);
    canvas.width=Math.round(camera.width*px);
    canvas.height=Math.round(camera.height*px);
    gpu.setPixelRatio(Math.min(px,1.25));
    gpu.setSize(camera.width,camera.height);
  }
  // Derivatives of the pinhole projection keep ground cues foreshortened
  // with the arena. Status lettering always faces the player.
  function at(pt:Point,h=0,flat=true){
    const a=floorHeight(pt)+h;
    const {x,y,k}=camera.project(pt,a);
    const offX=flat?(x-camera.width/2)*Math.cos(pitch)/(camera.scale*camera.distance):0;
    const offY=flat?Math.sin(pitch)+(y-camera.height/2)*Math.cos(pitch)/(camera.scale*camera.distance):1;
    g.setTransform(px*k,0,px*k*offX,px*k*offY,px*(x-pt.x*k-pt.y*k*offX),px*(y-pt.y*k*offY));
  }
  function paint(game:Fight,time:number,reduced:boolean,blinkTarget:Actor|null=null){
    const {player:p,queuedMove}=game;
    const rich=v['fx.enabled']&&!reduced;
    const hovered=blinkTarget??game.attackTargetAt(game.aim);
    const actors=game.actors.filter(a=>a===p||game.canSee(p,a));
    canvas.classList.toggle('cc-target',!!hovered);
    const {width:w,height:h,scale,distance:d}=camera;
    lens.aspect=w/h;lens.fov=360/Math.PI*Math.atan(h/(2*scale*d));
    lens.updateProjectionMatrix();
    const x=camera.focusX-centre.x,z=camera.focusY-centre.y;
    lens.position.set(x,camera.rise+d*Math.sin(pitch),z+d*Math.cos(pitch));
    lens.lookAt(x,camera.rise,z);
    fog.update(game);
    sight.needsUpdate=true;
    for(const unit of Object.values(cast))unit.root.visible=false;
    for(const a of actors){
      const pose=gesture(a,game.effects,rich);
      if((!a.alive && !pose.struck) || pose.seal===1)continue;
      const m=cast[a.id];m.root.visible=true;m.pose(a,rich?time:0,pose);
    }
    blades.clear();
    for(const shot of game.projectiles){
      if(shot.kind!=='dagger'||!game.canSee(p,shot))continue;
      // Freeze the release socket once. A follow-up move or Blink must
      // never pull a dagger that is already in flight back to its owner.
      let origin=releasePoints.get(shot);
      if(!origin){
        const owner=cast[shot.owner];
        origin=owner.root.visible&&shot.age<.08?owner.throwingTip():{x:0,y:0,height:44};
        releasePoints.set(shot,origin);
      }
      blades.set(shot,thrownBlade(shot,game[shot.target!],origin));
    }
    spells.update(game,actors,rich,blades);
    gpu.render(scene,lens);
    g.resetTransform();g.clearRect(0,0,canvas.width,canvas.height);
    if(p.goal){
      at(p.goal);
      ring(g,navy,10,p.goal.x,p.goal.y,20);
      ring(g,teal,6,p.goal.x,p.goal.y,20);
    }
    if(queuedMove){
      at(queuedMove);
      g.setLineDash([17,11]);ring(g,teal,6,queuedMove.x,queuedMove.y,27);g.setLineDash([]);
    }
    for(const f of game.effects){
      if(f.age>=.2 || (f.type!=='order' && f.type!=='stop') || f.owner!=='player')continue;
      const t=f.age/.2;
      at(f,12);
      g.globalAlpha=1-t;
      if(f.type==='stop'){
        ring(g,ivory,6,f.x,f.y,76-23*t);
        line(g,ivory,7,f.x-20,f.y+72,f.x+20,f.y+72);
      } else ring(g,teal,5,f.x,f.y,12+t*43);
      g.globalAlpha=1;
    }
    const rival=game.opponents[0];
    const crowded=p.alive&&rival.alive&&actors.includes(rival)&&distance(p,rival)<156;
    const playerSide=p.x>rival.x+34?1:-1;
    const nearby=[...blades.keys()];
    for(const a of actors){
      if(!a.alive)continue;
      const self=a===p,side=self?playerSide:-playerSide;
      const {x,y}=a;
      // Keep the short flight between the two heads free of status text and arrows.
      const intercept=nearby.some(s=>distance(a,s)<280);
      if(a.stone){
        at(a,46,false);
        ring(g,navy,9,x,y,86);
        ring(g,'#d7e6ff',6,x,y,86,a.stone/v['stone.time']);
      }
      if(game.over)continue;
      if(!a.stone){
        at(a,6);
        if((!crowded&&!intercept)||(a.cast&&a.cast.kind!=='melee'))facing(g,a,rich);
        if(!crowded&&!intercept&&(hovered===a||p.target===a.id||game.queuedTarget===a.id||p.cast?.target===a.id)){
          g.setLineDash([16,15]);
          ring(g,game.queuedTarget===a.id?teal:ivory,4,x,y,72);
          g.setLineDash([]);
        }
        if(a.guard) {
          at(a,54,false);
          ring(g,'#542637',12,x,y,88);
          ring(g,'#ed9424',9,x,y,88,a.guard/v['guard.time']);
          ring(g,'#fff899',5,x,y,90,a.guard/v['guard.time']);
        }else if(!crowded&&a.boost>0)ring(g,self?teal:coral,5,x,y,76,a.boost/v['boost.window']);
        if(crowded&&a.cast?.kind==='melee'){
          at(a,44,false);swingArc(g,a,side);
        }
      }
      const reflected=game.effects.some(f=>f.type==='reflect'&&f.owner===a.id&&f.age<.36);
      const blocked=game.effects.some(f=>f.meleeBlock&&f.owner===a.id&&f.age<.5);
      const waiting=self&&a.target&&a.meleeCooldown>0;
      const text=a.stone?'STONE':blocked?'BLOCKED':reflected?'REFLECT':a.guard?'GUARD':waiting?'Sword '+(Math.ceil(a.meleeCooldown*10)/10).toFixed(1)+'s':self&&game.phase==='ready'?'YOU':'';
      if(!text)continue;
      const anchor=camera.project(a,floorHeight(a)+60);
      const font=Math.max(14,anchor.k*25);
      const beside=crowded||intercept||a.guard>0||reflected||blocked||anchor.y<font+anchor.k*87;
      const offset=font*(a.guard || reflected ? 6.9 : 5.6);
      const dir=anchor.x<offset+62?1:anchor.x>w-offset-62?-1:actors.includes(rival)?side:-1;
      const dx=beside?dir*offset:0;
      const dy=beside?0:-Math.max(34,anchor.k*104);
      g.setTransform(px,0,0,px,0,0);
      label(g,anchor.x+dx,Math.max(font,anchor.y+dy),text,a.stone?ivory:blocked||reflected||a.guard?gold:self?teal:coral,font);
    }
    // The 3D blade and wake respect depth, but its cutting edge must
    // remain readable as it passes through the projected shield timer.
    for (const [blade,pos] of blades) {
      const h=floorHeight(blade)+pos.height;
      const tip=camera.project(pos,h);
      const prev=camera.project({x:pos.x-blade.dir.x*60,y:pos.y-blade.dir.y*60},h);
      const angle=Math.atan2(tip.y-prev.y,tip.x-prev.x);
      const k=tip.k*px*pos.size;
      g.setTransform(k,0,0,k,tip.x*px,tip.y*px);
      g.rotate(angle);
      const tint=blade.owner==='player'?teal:coral;
      poly(g,navy,6,0,-37,-15,-63,-4,-70,0,-63,4,-37,15);
      poly(g,blade.reflected?gold:tint,1,0,-37,-11,-63,0,-37,11);
      poly(g,ivory,1,0,-37,-9,-53,0);
      poly(g,tint,-21,0,-37,8,-53,0);
      if (blade.reflected) {
        line(g,navy,8,-50,-17,-41,0,-50,17);
        line(g,gold,5,-50,-17,-41,0,-50,17);
      }
    }
  }
  function modelTarget(game:Fight,x:number,y:number) {
    const rival=game.opponents[0];
    if(game.over||!rival.alive||rival.stone||!camera.onHelmet(rival,x,y))return null;
    if(camera.onHelmet(game.player,x,y)||distance(game.player,game.aim)<=26)return null;
    // Respect fog and the usual exclusion around the player's own feet.
    return game.attackTargetAt(rival);
  }
  function dispose(){
    spells.dispose();sight.dispose();gpu.dispose();gpu.forceContextLoss();
  }
  return {resize,paint,dispose,modelTarget};
}
