import { Atlas, paint, sheet } from './ink.ts';
import type { Sheet } from './ink.ts';
import type { Game } from './game.ts';
import { beeSprite, creature, rye } from './animal.ts';
import { kitSprite, wickSprite } from './lantern-art.ts';
import { chick } from './seasons.ts';
import { palette, panorama, H, W } from './horizon.ts';
import type { Vista } from './horizon.ts';
import { memory, sceneFor, trailName } from './journey.ts';
import { badge } from './badges.ts';
import { allParts } from './traits.ts';
import { TAU } from './world.ts';

type Context=CanvasRenderingContext2D;
const {sin,cos,round,floor}=Math;

function shadow(c:Context,x:number,y:number,w:number,h:number,amount=.32){
  c.fillStyle='rgba(30,14,40,'+amount+')';
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
}

function sparkle(c:Context,x:number,y:number,size:number,tint:string){
  c.fillStyle=tint;x=round(x);y=round(y);
  c.fillRect(x-size,y,2*size+1,1);
  c.fillRect(x,y-size,1,2*size+1);
}

function light(c:Context,x:number,y:number,size:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,size);
  g.addColorStop(0,color+'ab');g.addColorStop(.48,color+'49');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
}

function motes(c:Context,scene:Vista,time:number) {
  const p=palette(scene),ice=scene==='ice',sea=scene==='harbour';
  for(let i=0;i<46;i++) {
    const a=(i*57)%179;
    const dx=.46+.31*Math.abs(sin(a));
    const x=round((i*143.57+sin(time*dx+i)*9)%320);
    const y=round((i*67+time*(ice?8:2.9)+2*sin(time*dx+i*3))%H);
    if(x>69&&x<176&&y>103&&y<186)continue;
    const hot=.5+.5*sin(time*1.91+i*12);
    c.globalAlpha=.41+hot*.5;
    if(!ice&&!sea&&hot>.87)light(c,x,y,4,p[11]);
    sparkle(c,x,y,hot>.91?1:0,ice?p[3]:i%4?p[11]:p[3]);
  }
  c.globalAlpha=1;
  for(let i=0;i<10;i++){
    const x=round(194+((i*32)%41)+6*sin(.42*time+i*.3)),y=round(150+((i*23)%84));
    c.globalAlpha=.52+.46*cos(time*1.9+i*.8);
    sparkle(c,x,y,i%3===0?2:1,p[3]);
  }
  c.globalAlpha=1;
  // A distant flight, well behind the playable-scale visitors.
  for(let i=0;i<4;i++){
    const x=round(164+i*8+16*sin(time*.068)),y=round(66+3*Math.abs(i-2)+sin(time*.48));
    const wing=round(1.8*cos(time*4.4+i));
    c.fillStyle=p[7];
    c.fillRect(x-1,y,3,1);
    for(const side of [-1,1]){
      c.fillRect(x+2*side,y-round(wing*.5),1,1);
      c.fillRect(x+3*side,y-wing,1,1);
    }
  }
}

function drawLarge(c:Context,a:Atlas,art:Sheet,x:number,y:number,scale:number,face=1,outline=true){
  c.save();c.translate(round(x),round(y));c.scale(face*scale,scale);
  const left=-(art.width>>1),top=-art.height+6;
  if(outline){
    const rim=a.flash(art);
    c.globalAlpha=.72;
    for(const [dx,dy] of [[0,-1],[-1,0],[1,0]])c.drawImage(rim,left+dx,top+dy);
    c.globalAlpha=1;
  }
  c.drawImage(art,left,top);
  c.restore();
}

/** The grove keeps the actual coat, party and expedition history of this
 * particular run. Build the landscape once. Only visitors and light move. */
export class Keepsake {
  readonly canvas=sheet(W,H);
  readonly group=sheet(248,146);
  private base:Sheet;
  private paint:Context;
  private game:Game;
  private atlas=new Atlas();
  private scene:Vista;
  private still:boolean;
  private frame=-1;
  readonly memory:string;
  readonly title:string;
  constructor(g:Game,title:string,still:boolean){
    this.game=g;this.title=title;this.still=still;
    this.scene=sceneFor(g);this.memory=memory(g);
    this.base=panorama(g.seed,this.scene);
    this.paint=this.canvas.getContext('2d')!;
    this.paint.imageSmoothingEnabled=false;
    this.group.className='mw-group';
    this.group.setAttribute('role','img');
    this.group.setAttribute('aria-label','Rye and companions. '+this.memory+'.');
    this.canvas.className='mw-vista';
    this.canvas.setAttribute('role','img');
    this.canvas.setAttribute('aria-label',title+'. '+this.memory+'.');
    this.draw(0);
  }

  draw(time:number) {
    const i=this.still?0:floor(time*8);
    if(i===this.frame)return;
    this.frame=i;
    const t=i/8,p=(i+1)%8,c=this.paint,a=this.atlas,g=this.game;
    c.drawImage(this.base,0,0);
    motes(c,this.scene,t);
    if(g.echo){
      const rival=a.get('echo'+p,()=>rye(g.echo!.parts,p));
      c.globalAlpha=.47;
      drawLarge(c,a,rival,52,167,1,1,false);
      c.globalAlpha=1;
    }
    if(g.lantern){
      const awake=g.lantern.kits.filter(k=>k.lit);
      const homes=[[48,179],[209,185],[74,195],[182,195],[29,203],[222,206]];
      awake.forEach((k,j)=>{
        const x=34+j*25,y=48+round(15*(1+sin(j*1.75))*.76+sin(t*1.07+j));
        c.fillStyle='#5b3348';c.fillRect(x,19,1,y-33);
        light(c,x,y-8,20,k.gold?'#ffba3b':'#4ecbf7');
        const w=a.get('wick'+Number(k.gold)+(p%3),()=>wickSprite(k.gold,p%3));
        paint(c,w,x,y,1,6);
        const pose=(p+j)%8,frame=pose===7?3:(pose>>1)%3;
        const kitten=a.get('kit'+k.coat+frame,()=>kitSprite(k.coat,true,frame));
        const [u,v]=homes[j];
        shadow(c,u,v,16,3,.45);
        paint(c,kitten,u,v,j%2?-1:1,6);
      });
    }
    if(g.tide){
      for(let j=0;j<g.tide.pearls;j++){
        const x=round(35+j*27+sin(t+j)*2),y=round(52+13*sin(.72*j)+2*cos(t*2+j));
        c.fillStyle='#705486';c.fillRect(x,20,1,y-18);
        light(c,x,y-12,15,'#f4bbff');
        c.fillStyle='#553065';c.beginPath();c.arc(x,y-12,6,0,TAU);c.fill();
        c.fillStyle='#edb6f4';c.beginPath();c.arc(x,y-12,5,0,TAU);c.fill();
        c.fillStyle='#fffbdf';c.fillRect(x-2,y-15,4,3);
        sparkle(c,x+5,y-17,p%3,'#ffffff');
      }
    }
    for(const [j,b] of g.flock.entries()){
      const pose=(p+3*j)%8;
      const puff=a.get(b.coat+pose,()=>chick(b.coat,pose));
      paint(c,puff,64+j*124+sin(t*2+j)*3,103+cos(t*3+j)*5,j?-1:1,6);
    }
    for(const kind of g.refuge?.guests??[]){
      const pet=a.get(kind+p,()=>creature(kind,p,false,false));
      if(kind==='ray')paint(c,pet,225+sin(t)*7,166+sin(t*2)*5,-1,6);
      else if(kind==='hare'){
        shadow(c,48,177,14,4);
        paint(c,pet,48,177,1,6);
      }else if(kind==='peep')paint(c,pet,70+sin(t)*2,145+sin(t*3.5)*4,1,6);
    }
    const blink=i%41===34;
    const animal=a.get('hero'+p+Number(blink),()=>rye(g.hero.parts,p,false,false,blink,false,'across',false,g.wild?.form));
    for(let j=0;j<g.hero.parts.crown;j++){
      const bee=a.get('bee'+(p%4),()=>beeSprite(p%4));
      paint(c,bee,112+j*42+7*sin(t*2+j),92+j*9+cos(t*3+j)*5,j?-1:1,7);
    }
    shadow(c,131,189,43,7);shadow(c,132,188,26,5,.47);
    drawLarge(c,a,animal,133,188,2);
    // Compact result sheets retain the full party at the same pixel scale.
    // The upper edge stays above the highest point of a chick's flight.
    if(!this.still&&i&& !this.group.isConnected)return;
    const crop=this.group.getContext('2d')!;
    crop.drawImage(this.canvas,6,70,248,146,0,0,248,146);
  }
}

/** Compose only artwork and the record of this run, with the embedded
 * lettering at print resolution. The image never contains a live UI. */
export function print(card:Keepsake,g:Game){
  const scale=4,page=sheet(W*scale,H*scale),c=page.getContext('2d')!;
  c.imageSmoothingEnabled=false;
  c.scale(scale,scale);
  card.draw(.25);
  c.drawImage(card.canvas,0,0);
  const ink='#241930',cream='#fff8d6',gold='#ffdc83';
  const wash=c.createLinearGradient(221,0,W,0);
  wash.addColorStop(0,ink+'00');
  wash.addColorStop(.29,ink+'8e');
  wash.addColorStop(.8,ink+'d4');
  wash.addColorStop(1,ink+'f1');
  c.fillStyle=wash;
  c.fillRect(221,0,W-221,H);
  // The corners sit on a whole-pixel grid even at full resolution.
  c.lineWidth=.5;c.strokeStyle=gold+'ab';
  c.strokeRect(7,7,W-14,H-14);
  for(const x of [7,W-7])for(const y of [7,H-7]){
    c.save();c.translate(x,y);
    c.scale(x>W/2?-1:1,y>H/2?-1:1);
    c.fillStyle=gold;
    c.fillRect(-1,0,11,1);c.fillRect(0,-1,1,11);
    for(let j=0;j<3;j++){c.fillRect(3+j,3+j,1,5-j);c.fillRect(3+j,3+j,5-j,1);}
    c.restore();
  }
  const center=375;
  const words=(text:string,y:number,height:number,color:string,font='MWJersey',w=218)=>{
    const weight=font==='MWJersey'?'400':'800';
    const family=font==='MWJersey'?'MWJersey, monospace':'MWNunito, sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.font=weight+' '+height+'px '+family;
    if(c.measureText(text).width>w){
      height*=w/c.measureText(text).width;
      c.font=weight+' '+height+'px '+family;
    }
    c.fillStyle=ink;
    c.fillText(text,center,y+(height>20?1.5:.7));
    c.fillStyle=color;
    c.fillText(text,center,y);
  };
  words('M O L T W O O D',58,14,gold);
  words(card.title,96,41,cream);
  c.fillStyle=gold;
  for(const s of [-1,1])c.fillRect(center+s*10,121,43*s,.5);
  sparkle(c,center,121,3,gold);
  words(card.memory,143,11.5,cream,'MWNunito');
  const parts=allParts.filter(k=>g.hero.parts[k]);
  const gap=Math.min(25,203/Math.max(1,parts.length)),width=gap*.87;
  for(const [j,key] of parts.entries()){
    const x=center+(j-(parts.length-1)/2)*gap;
    const mark=badge(key);
    c.drawImage(mark,x-width/2,174-width/2,width,width);
    c.fillStyle=gold;
    for(let k=0;k<g.hero.parts[key];k++)c.fillRect(round(x+(k-(g.hero.parts[key]-1)/2)*3)-1,187,2,1);
  }
  words(trailName(g)+'  ·  Grove '+g.seed,226,15,gold);
  const n=g.hero.level,count=g.score.parries;
  words(n+(n===1?' molt':' molts')+'   ·   '+count+(count===1?' counter':' counters'),246,10,cream,'MWNunito');
  page.className='mw-print';
  page.setAttribute('role','img');
  page.setAttribute('aria-label',card.title+'. '+card.memory+'. '+trailName(g)+' in grove '+g.seed+'.');
  return page;
}
export function exportPicture(page:Sheet,seed:number){
  const link=document.createElement('a');
  link.href=page.toDataURL('image/png');
  link.download='Moltwood-'+seed+'.png';
  link.click();
}

