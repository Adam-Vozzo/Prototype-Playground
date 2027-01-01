import { sheet } from './ink.ts';
import { CROSSING } from './lantern.ts';
import type { Sheet } from './ink.ts';
import { clamp } from './world.ts';
import type { Point } from './world.ts';
import type { Effect, Game } from './game.ts';

type Ctx=CanvasRenderingContext2D;
type Hue='fire'|'ice'|'bloom'|'leaf';
interface Spot extends Point { radius:number; power:number; hue:Hue; cast:boolean; glow:boolean }
interface Pulse extends Spot {life:number;span:number}
interface Material { silhouette:Sheet; rims:Map<string,Sheet> }
const colours={fire:'#ffdb81',ice:'#adf8ff',leaf:'#d7fa85',bloom:'#ffbdcd'};
const impacts:Partial<Record<Effect['cue'],[Hue,number,number,number]>>={
  dig:['fire',62,.52,.33],tear:['bloom',55,.73,.23],spring:['leaf',53,.51,.24],catch:['ice',38,.43,.21],
  ignite:['fire',104,1,.48],scatter:['fire',68,.75,.40],brace:['leaf',65,.75,.32],
  change:['bloom',88,.65,.72],counter:['fire',84,.92,.36],shield:['ice',57,.63,.34],
  briar:['bloom',86,.86,.52],echo:['bloom',76,.78,.4],steal:['ice',92,.82,.49],
  bonk:['fire',39,.52,.16],heal:['leaf',51,.60,.51],ring:['ice',61,.70,.26],
  bloom:['fire',44,.48,.44],awaken:['fire',105,.84,.58],triumph:['fire',148,.91,.71],
};

/** A lamp casts a directional tree silhouette and illuminates the opposite
 * edge of the crown. Short impacts colour the ground underneath attack art. */
export class LocalLight {
  private materials=new WeakMap<Sheet,Material>();
  private pulses:Pulse[]=[];
  private sources:Spot[]=[];
  private count=0;
  private dusk=0;
  private dark=0;
  private shift:Point={x:0,y:0};
  private right=0;
  private bottom=0;
  reset(){
    this.pulses.length=this.count=0;
    this.materials=new WeakMap();
  }
  cue(e:Effect) {
    const spec=impacts[e.cue];if(!spec)return;
    const [hue,radius,power,span]=spec;
    if(this.pulses.length>=10)this.pulses.shift();
    this.pulses.push({x:e.x,y:e.y-6,hue,radius,power,life:span,span,cast:false,glow:true});
  }
  age(dt:number){
    for(let i=this.pulses.length-1;i>=0;i--)if((this.pulses[i].life-=dt)<=0)this.pulses.splice(i,1);
  }
  private spot(x:number,y:number,radius:number,power:number,hue:Hue,cast:boolean,glow:boolean) {
    if(x+radius<this.shift.x||x-radius>this.right||y+radius<this.shift.y||y-radius>this.bottom||power<.014)return;
    let s=this.sources[this.count];
    if(!s){s={x,y,radius,power,hue,cast,glow};this.sources.push(s);}
    else {s.x=x;s.y=y;s.radius=radius;s.power=power;s.hue=hue;s.cast=cast;s.glow=glow;}
    this.count++;
  }
  gather(g:Game,shift:Point,width:number,height:number,night:number,dusk:number,calm:boolean,wick:Point|null) {
    this.count=0;this.dark=night;this.dusk=dusk;
    this.shift=shift;this.right=shift.x+width;this.bottom=shift.y+height;
    const h=g.hero,f=g.wild;
    if(night>.07){
      const warm=g.lantern && g.lantern.reach>=CROSSING;
      this.spot(h.x,h.y-5,128+h.parts.glow*22,night*(wick?.48:.72),warm?'fire':h.parts.glow||g.lantern?'ice':'fire',true,false);
      if(wick)this.spot(wick.x,wick.y-8,55,.77,warm?'fire':'ice',true,true);
      for(const p of g.land.sites)if(p.awake)this.spot(p.x,p.y-12,104,night*.66,p.region%2?'ice':'fire',true,false);
      if(g.lantern)for(const k of g.lantern.kits) {
        this.spot(k.x+(k.number%2?20:-20),k.y-10,k.lit?k.gold?183:152:81,
          k.lit?1.32:.64,k.lit?'fire':'ice',true,false);
      }
    }
    if(f?.print)this.spot(f.print.x,f.print.y,62,.76*clamp(f.print.ttl*2),'fire',true,true);
    if(f?.ride)this.spot(h.x,h.y,63,.59*clamp(f.ride*3),'ice',false,true);
    if(f?.feather)this.spot(f.feather.x,f.feather.y,51,.55*clamp(f.feather.ttl*2),'ice',false,true);
    if(f?.root)this.spot(h.x,h.y,56,.38,'leaf',false,true);
    for(const p of g.blooms)this.spot(p.x,p.y,39,p.sun?.63:.31,'fire',false,true);
    for(const p of this.pulses) {
      const u=p.life/p.span;
      this.spot(p.x,p.y,p.radius*(.61+.39*Math.sin((1-u)*Math.PI*.75)),
        (calm?.25:1)*p.power*u,p.hue,false,true);
    }
  }
  shine(c:Ctx,halo:Record<Hue,Sheet>|Sheet) {
    const cut=!('fire' in halo);
    for(let i=0;i<this.count;i++) {
      const p=this.sources[i];if(!p.glow)continue;
      c.globalAlpha=p.power*(cut?.68:.09+.24*this.dark);
      const r=Math.round(p.radius*(cut?1:.84));
      const sprite=cut?halo:halo[p.hue];
      c.drawImage(sprite,Math.round(p.x-this.shift.x)-r,Math.round(p.y-this.shift.y)-r,2*r,2*r);
    }
  }
  private material(sprite:Sheet) {
    let m=this.materials.get(sprite);
    if(!m){
      const s=sheet(sprite.width,sprite.height),mask=s.getContext('2d')!;
      mask.drawImage(sprite,0,0);
      mask.globalCompositeOperation='source-in';
      mask.fillStyle='#151842';mask.fillRect(0,0,s.width,s.height);
      m={silhouette:s,rims:new Map()};
      this.materials.set(sprite,m);
    }
    return m;
  }
  private project(c:Ctx,p:Point,sprite:Sheet,ux:number,uy:number,length:number,alpha:number) {
    if(alpha<.018)return;
    c.save();
    c.globalAlpha=alpha;
    c.translate(p.x,p.y);
    c.transform(-uy*.75,ux*.44,-ux*length,-uy*.59*length,0,0);
    c.drawImage(this.material(sprite).silhouette,-(sprite.width>>1),7-sprite.height);
    c.restore();
  }
  cast(c:Ctx,p:Point,sprite:Sheet) {
    // Sun and point sources fade independently. Switching to the nearest
    // alone would flip a shadow on the line between two camp lights.
    this.project(c,p,sprite,.78,.626,.62+.57*this.dusk,(1-this.dark)*.132);
    for(let i=0;i<this.count;i++) {
      const s=this.sources[i];
      if(!s.cast)continue;
      const dx=p.x-s.x,dy=p.y-s.y,d2=dx*dx+dy*dy;
      if(d2>=s.radius*s.radius||d2<4)continue;
      const d=Math.sqrt(d2),power=clamp(s.power*(1-d/s.radius));
      this.project(c,p,sprite,dx/d,dy/d,.43+.64*power,.25*power*clamp(d/25));
    }
  }
  rim(c:Ctx,sprite:Sheet,p:Point,alpha:number) {
    if(this.dark<.15||alpha<.5)return;
    for(let i=0;i<this.count;i++) {
      const s=this.sources[i];if(!s.cast)continue;
      const dx=p.x-s.x,dy=p.y-s.y,d2=dx*dx+dy*dy;
      if(d2>=s.radius*s.radius)continue;
      const strength=(1-Math.sqrt(d2)/s.radius)*s.power;
      if(strength<.10)continue;
      const m=this.material(sprite);
      const sign=s.x<p.x?1:-1;
      const id=s.hue+sign;
      let rim=m.rims.get(id);
      if(!rim){
        rim=sheet(sprite.width,sprite.height);
        const ctx=rim.getContext('2d')!;
        ctx.drawImage(sprite,0,0);
        ctx.globalCompositeOperation='source-in';
        ctx.fillStyle=colours[s.hue];ctx.fillRect(0,0,rim.width,rim.height);
        ctx.globalCompositeOperation='destination-out';
        ctx.drawImage(sprite,sign*2,1);
        m.rims.set(id,rim);
      }
      c.globalAlpha=clamp((strength-.1)*.96)*alpha*clamp(Math.abs(dx)/18);
      c.drawImage(rim,Math.round(p.x)-(sprite.width>>1),Math.round(p.y)+7-sprite.height);
    }
    c.globalAlpha=1;
  }
}
