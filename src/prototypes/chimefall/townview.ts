import {DARK,LIGHT,R,halo,line,oval,poly,rect,rope,star,type Ctx} from './ink.ts';
import {TownField,railY,streetX,streetY,tide} from './townfield.ts';
import {districts,type Town} from './town.ts';
import {bellX,bellY,townHouse} from './townhouse.ts';
import {residents} from './residents.ts';
import {PostOffice,mailCar,catcher} from './postoffice.ts';
import {bagX,bagY,carAt} from './nightpost.ts';
import type {Branch} from './places.ts';

export function trolley(i:number,phase:number){
  const dir=i<2?-1:1,p=Math.min(1,phase/.74);
  const stop=streetX[i]+14;
  const start=224-dir*232;
  const x=R(start+(stop-start)*p*(1.52-.52*p));
  return {x,dir,stop};
}

function wheel(c:Ctx,x:number,y:number,f:number){
  oval(c,DARK,x,y,4);oval(c,'#884947',x,y,3);
  rect(c,'#f0af66',x+Math.cos(f)*1.8,y+Math.sin(f)*1.8,2,2);
}

function carrier(c:Ctx,town:Town,t:number){
  const i=town.bound;
  if(i<0||!town.crates)return;
  const tint=districts[i].color,p=town.phase;
  const {x,dir,stop}=trolley(i,p);
  const height=streetY[i]-19;
  const load=Math.max(0,(p-.74)/.26),lift=load*load*(3-2*load);
  const latch=Math.max(0,Math.min(1,(p-.53)/.21));
  const cargoY=R(railY-8+(height-railY+8)*lift);
  const hook=load?cargoY-12:height-11+latch*(railY-9-height);
  rect(c,DARK,stop-6,height-20,13,6);
  rect(c,tint,stop-5,height-19,10);rect(c,'#7d4b47',stop-5,height-17,11);
  for(const side of [-1,1]){
    line(c,DARK,stop+side*3,height-14,stop+side*3,hook,2,1);
    line(c,'#b77a5f',stop+side*3,height-14,stop+side*3,hook);
  }
  rect(c,DARK,stop-5,hook-2,11,4);rect(c,'#d78243',stop-4,hook-1,9,2);
  rect(c,LIGHT,stop-4,hook,4);
  c.save();c.translate(x,railY);c.scale(dir,1);
  rect(c,DARK,-17,-8,54,6);rect(c,'#bc6751',-15,-7,50,2);
  for(const s of [-11,-4,7,15,24,32])wheel(c,s,-4,x/3);
  rect(c,DARK,11,-23,15,17);rect(c,'#955045',12,-22,13,14);
  rect(c,DARK,8,-24,19,4);rect(c,tint,9,-24,17,2);
  for(const u of [13,19]){
    rect(c,'#4c2b36',u,-20,5,9);rect(c,'#ffc06a',u+1,-19,3,7);rect(c,LIGHT,u+1,-19,2,3);
  }
  rect(c,DARK,23,-15,15,9);rect(c,'#516273',24,-14,12,6);rect(c,tint,25,-13,10);
  rect(c,DARK,30,-21,5,8);rect(c,'#995448',31,-20,3,5);
  rect(c,DARK,28,-22,9,3);rect(c,'#ec9245',29,-22,7);
  const rim=town.doubled?'#ffe26d':town.canRing?'#64ffe2':'#f38248';
  rect(c,rim,36,-12,3,3);halo(c,36,-11,19,rim,.48);
  const pen=R(Math.sin(x/3)*1.8);
  rect(c,'#e19856',14+R(Math.cos(x/3)*1.8),-4+pen,19);
  for(let j=0;j<5;j++){
    const a=(j*.2+t*.92)%1;
    c.globalAlpha=.6*(1-a);
    oval(c,town.doubled?'#ffdc84':'#b1bcbd',32-a*25,-23-a*17,2+a*4,2+a*3);
  }
  c.globalAlpha=1;
  if(town.canRing||town.doubled){
    halo(c,17,-24,21,rim,.5);
    star(c,rim,17,-25,5+Math.sin(t*11)*2);rect(c,LIGHT,16,-26,3,3);
  }
  c.restore();
  const xx=x-dir*3;
  if(load>0){
    line(c,DARK,stop-4,hook,xx-9,cargoY-9);line(c,DARK,stop+4,hook,xx+8,cargoY-9);
  }
  rect(c,DARK,xx-11,cargoY-11,23,12);rect(c,'#944335',xx-10,cargoY-10,21,9);
  for(let j=0;j<town.crates;j++){
    const px=xx-9+4*(j%5),py=cargoY-4-Math.floor(j/5)*4;
    rect(c,town.doubled?'#ffbd51':tint,px,py,3,3);rect(c,LIGHT,px,py,2);
  }
  for(const q of [-10,0,9])rect(c,'#552e3d',xx+q,cargoY-10,2,9);
  rect(c,'#ffbc63',xx-10,cargoY-11,20);
  if(town.doubled)halo(c,xx,cargoY-9,21,'#f6a83f',.49);
}

function fireworks(c:Ctx,time:number,tx:number,ty:number,ward:number,round:number){
  if(time<0||time>2.1)return;
  const colour=districts[ward].color;
  const f=Math.min(1,time/.75),height=Math.max(31,Math.min(67,ty-27+round*4));
  const cx=tx+round*16-16,cy=ty-height;
  if(f<1){
    const x=tx+(cx-tx)*f,y=ty-height*f*(2-f);
    star(c,LIGHT,x,y,2);
    halo(c,x,y,11,colour,.48);
    for(let k=1;k<6;k++)rect(c,k===1?LIGHT:colour,x+(k%3)-1,y+k*3,1,k<3?2:1);
    return;
  }
  const u=(time-.75)/1.35,p=u*(2-u),alpha=1-u**2.3;
  const radius=[35,30,32,34][ward]*(1+round*.085);
  const burst=Math.max(0,1-u*7);
  c.save();
  c.globalAlpha=alpha;
  halo(c,cx,cy,16+p*29,colour,.2+.49*burst);
  if(burst>0)star(c,LIGHT,cx,cy,2+burst*7);
  // Four signatures. A falling willow, a kiln sun, an ice crystal, and
  // two concentric rings with the bright hour marks of the town clock.
  const rays=[17,14,6,36][ward];
  for(let j=0;j<rays;j++){
    const a=j*Math.PI*2/rays-Math.PI/2+(ward===3?0:round*.18);
    const dx=Math.cos(a),dy=Math.sin(a);
    const far=radius*p;
    const x=cx+dx*far,y=cy+dy*far+8*u*u;
    if(ward===0){
      // Embers spread and fall in individual strings.
      for(let k=0;k<7;k++){
        const v=Math.max(0,u-k*.026),d=radius*v*(2-v);
        const bend=(23+(j*19)%17)*v*v;
        const xx=cx+dx*d,yy=cy+dy*d*.72+bend;
        if(k===0)rect(c,j%3?colour:LIGHT,xx,yy,2,2);
        else if((j+k)%3)rect(c,k%2?colour:LIGHT,xx,yy);
      }
    }else if(ward===1){
      const r=far*(.41+.47*u);
      line(c,'#ff7650',cx+dx*r,cy+dy*r+3*u*u,x,y);
      rect(c,colour,x-1,y-1,3,3);rect(c,LIGHT,x,y,2,2);
      const dx2=Math.cos(a+.22),dy2=Math.sin(a+.22);
      rect(c,LIGHT,cx+dx2*far*.67,cy+dy2*far*.67+5*u*u,2,2);
      if(j%3===0)star(c,LIGHT,x,y,2);
    }else if(ward===2){
      const root=far*(.16+.35*u);
      line(c,colour,cx+dx*root,cy+dy*root+5*u*u,x,y);
      for(const v of [-1,1]){
        const bx=cx+dx*far*.58,by=cy+dy*far*.58+6*u*u;
        const ex=bx+(dx-dy*v)*far*.22,ey=by+(dy+dx*v)*far*.22;
        line(c,'#a0ddff',bx,by,ex,ey);rect(c,LIGHT,ex,ey,2,2);
      }
      star(c,LIGHT,x,y,2);
    }else{
      if(j%3===0){
        const inner=far*.8;
        line(c,colour,cx+dx*inner,cy+dy*inner+7*u*u,x,y);
        star(c,LIGHT,x,y,j%9?1:2);
      }else rect(c,colour,x,y,2,2);
      if(j%2===0)rect(c,'#ff9561',cx+dx*far*.57,cy+dy*far*.57+11*u*u,2,2);
    }
  }
  c.restore();
}

export class TownView {
  private field=new TownField();
  private office=new PostOffice();
  private houses:({key:number,image:HTMLCanvasElement}|undefined)[]=[];
  private c:Ctx;
  private left=0;
  private top=0;
  private focus=-1;
  private screenTop=0;
  private festivalAt=-100;
  private landed=-100;
  private street=-1;
  constructor(c:Ctx){this.c=c;}
  reset(){
    this.festivalAt=this.landed=-100;
    this.street=-1;
    this.setFocus(-1);
  }
  audioX(x:number){
    return 207+((x-this.left)/this.c.canvas.width-.5)*338;
  }
  setFocus(i:number){
    this.focus=i;
    this.size();
  }
  size(){
    const c=this.c,canvas=c.canvas,x=canvas.clientWidth,y=canvas.clientHeight;
    if(!x||!y)return;
    const close=this.focus>=0;
    const scale=close?Math.max(x/784,y/460,Math.min(x/155,y/151)):
      Math.max(x/1450,y/628,Math.min(x/448,y/(y<334?270:246)));
    const width=canvas.width=R(x/scale),height=canvas.height=R(y/scale);
    c.imageSmoothingEnabled=false;
    this.left=R((close?streetX[this.focus]:224)-width/2);
    this.top=R((close?streetY[this.focus]-25:117)-height/2);
  }
  pouch(){
    const canvas=this.c.canvas;
    return {x:(bagX-this.left)/canvas.width,y:(bagY-this.screenTop)/canvas.height,shown:this.focus===-1||this.focus===3};
  }
  pick(clientX:number,clientY:number,w:Town){
    const box=this.c.canvas.getBoundingClientRect();
    const x=this.left+(clientX-box.left)*this.c.canvas.width/box.width;
    const y=this.screenTop+(clientY-box.top)*this.c.canvas.height/box.height;
    if(w.canRing&&y>=railY-34&&y<=railY+20&&Math.abs(x-trolley(w.bound,w.phase).x)<48)return -2;
    const i=R((x-streetX[0])/102);
    return i>=0&&i<4&&y>=streetY[i]-94&&y<=streetY[i]+20?i:-1;
  }
  celebrate(t:number){this.festivalAt=t;}
  unload(i:number,t:number){this.street=i;this.landed=t;}
  draw(w:Town,reduced:boolean,colors?:Branch){
    const c=this.c,t=reduced?0:w.age;
    const fest=w.age-this.festivalAt;
    const lift=!reduced&&this.focus<0&&fest>=0&&fest<8?
      Math.min(1,fest*.73,(8-fest)*.92):0;
    const festive=fest>=0&&fest<8;
    const onPost=w.hasMail&&!reduced&&this.focus<0?this.office.lift(w.post,reduced,festive):0;
    const top=Math.max(-235,this.top-R((3-2*lift)*lift*lift*24)-onPost);
    this.screenTop=top;
    c.setTransform(1,0,0,1,-this.left,-top);
    this.field.paint(c,t);
    if(!reduced&&fest>=0&&fest<8)for(let i=0;i<4;i++){
      const x=streetX[i]+bellX[i],y=streetY[i]+bellY[i]-2;
      for(let k=0;k<3;k++)fireworks(c,fest-i*.46-k*1.86,x,y,i,k);
    }
    for(let i=0;i<4;i++){
      const x=streetX[i],y=streetY[i],k=w.level(i),visits=w.visits[i],key=k*10+visits;
      if(this.houses[i]?.key!==key)this.houses[i]={key,image:townHouse(i,k,visits)};
      c.drawImage(this.houses[i]!.image,x-58,y-115);
      const glow=Math.max(0,1-(w.age-this.landed)*.8)*Number(i===this.street);
      const pulse=fest-i*.46;
      const chime=Math.max(glow,pulse>=0?Math.max(0,1-pulse*.57):0);
      residents(c,w,i,t,chime);
      if(glow>.05){
        halo(c,x+15,y-14,34,'#ffbb5d',glow*.68);
        if(!reduced)for(let j=0;j<12;j++)rect(c,j%2?'#ffcb50':LIGHT,x+14+Math.sin(3.8*j)*18*(1-glow),y-14-35*glow*(1-glow)*(1+j%3),1,2);
      }
      if(w.next===i){
        const xx=x+39,yy=y-10-R(2*Math.sin(t*5)),colour=districts[i].color;
        halo(c,xx,yy-3,12,colour,.47);
        poly(c,DARK,[[xx-6,yy-8],[xx+6,yy-8],[xx,yy+1]]);
        poly(c,colour,[[xx-4,yy-7],[xx+4,yy-7],[xx,yy-1]]);
      }
      if(k===5&&i>0&&w.level(i-1)===5){
        const ax=x-102,ay=streetY[i-1]-17;
        rope(c,DARK,[ax,ay],[x,y-17],7);
        for(let j=0;j<11;j++){
          const f=(j+.5)/11,bx=ax+102*f,by=ay*(1-f)+(y-17)*f+28*f*(1-f);
          rect(c,j%2?districts[i].color:LIGHT,bx,by,2,3);
          if(j%3===1)halo(c,bx,by,6,'#ffbf4b',.4);
        }
      }
    }
    if(w.hasMail)this.office.draw(c,w.post,t,reduced,festive,colors);
    if(w.complete)passenger(c,t,fest,reduced,w);
    else carrier(c,w,t);
    if(w.hasMail)catcher(c,w.post,w.age,reduced);
    tide(c,this.left,top,t);
  }
}


// Once construction is over the work train carries people between the
// streets. The festival service has four extra strings of running lights.
function passenger(c:Ctx,t:number,fest:number,reduced:boolean,w:Town){
  const parade=fest>=0&&fest<8;
  const x=reduced?307:carAt(t,w.hasMail);
  const y=railY;
  c.save();c.beginPath();c.rect(-12,railY-47,472,48);c.clip();
  c.translate(x,y);
  if(w.hasMail)mailCar(c,w.post,t);
  const brightness=parade?1:.48;
  const f=x/2.8;
  rect(c,DARK,-170,-9,206,7);rect(c,'#bf6f45',-169,-8,204,3);
  rect(c,'#ffdb77',-165,-8,194);
  // Brass cab, sunburst boiler and moving coupling rod.
  rect(c,DARK,-10,-28,21,20);rect(c,'#b85c32',-8,-26,17,17);
  rect(c,DARK,-12,-29,25,5);rect(c,'#ec9946',-11,-29,23,3);
  rect(c,LIGHT,-10,-29,17);
  for(const u of [-6,1]){
    rect(c,DARK,u,-23,6,11);rect(c,'#ffe28b',u+1,-22,4,9);rect(c,LIGHT,u+1,-22,3,4);
  }
  rect(c,DARK,10,-18,24,11);rect(c,'#785054',11,-17,22,9);
  rect(c,'#ef9546',11,-17,21,5);rect(c,LIGHT,12,-16,17);
  for(const u of [11,20,28])rect(c,'#613237',u,-18,2,10);
  rect(c,DARK,22,-29,7,14);rect(c,'#c87d38',23,-27,5,10);
  rect(c,DARK,20,-30,11,4);rect(c,'#ffd26f',21,-30,9,2);
  rect(c,'#ffc546',19,-26,13);
  poly(c,'#965341',[[32,-10],[38,-3],[32,-2]]);
  rect(c,LIGHT,32,-15,3,4);halo(c,34,-14,15,'#ffdb58',.55);
  for(let i=0;i<4;i++)wheel(c,-6+10*i,-4,f);
  rect(c,'#ffbc5e',-6+Math.cos(f)*2,-4+Math.sin(f)*2,31);
  for(let car=0;car<4;car++){
    const d=districts[car],u=-51-car*39;
    rect(c,DARK,u,-23,38,19);rect(c,'#854435',u+1,-22,36,15);
    rect(c,DARK,u+1,-21,36,10);
    rect(c,'#bd7441',u-1,-24,40,3);
    rect(c,d.color,u,-24,38,2);
    rect(c,d.color,u+1,-10,36,2);
    for(let j=0;j<5;j++){
      const fx=u+2+7*j;
      rect(c,'#e8a354',fx,-20,5,8);
      rect(c,'#fff29c',fx,-20,5,3);
      if((j+car)%3!==0){
        const high=R(Math.sin(t*5+j+car));
        rect(c,DARK,fx+1,-15-high,4,4+high);
        rect(c,d.color,fx,-15-high,5);
        rect(c,LIGHT,fx+2,-14-high);rect(c,LIGHT,fx+4,-14-high);
        if(parade)line(c,LIGHT,fx+3,-12,fx+5,-14+high);
      }
      if(parade){
        rect(c,LIGHT,fx,-26,2,2);
        halo(c,fx,-25,6,d.color,.58);
      }
    }
    wheel(c,u+6,-4,f);wheel(c,u+31,-4,f);
    halo(c,u+19,-17,21,'#ffb73d',.18*brightness);
  }
  for(let i=0;i<8;i++){
    const u=(i*.125+t*.54)%1;
    c.globalAlpha=.54*(1-u);
    oval(c,parade?districts[i%4].color:'#fee5b0',25-u*60,-31-u*14,2+6*u,2+4*u);
  }
  c.restore();
}
