import {DARK,LIGHT,R,halo,line,oval,poly,rect,star,type Ctx} from './ink.ts';
import {addresses,bagX,bagY,carAt,catchAfter,passage,type NightPost} from './nightpost.ts';
import type {Branch} from './places.ts';
import {PostShip} from './mailflight.ts';
import {note} from './postage.ts';

const gold='#ffbf65',brass='#a8583a';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const p=clamp(n);return p*p*(3-2*p);};

// At Clock End one short deck above the post room meets the Bellship.
// Arrival occurs on the same tick that credits the sealed letter. The
// next crate is lifted on a separate wire for its own island.
export class PostOffice {
  private ship=new PostShip();
  private position(p:NightPost){
    if(p.aboard===-1)return 0;
    return p.elapsed>passage-9?p.elapsed-passage:p.elapsed;
  }
  lift(p:NightPost,reduced:boolean,festive:boolean){
    if(reduced||festive||!p.known)return 0;
    const a=this.position(p);
    return R(18*ease((a+9)/2.4)*ease((8-a)/2.4));
  }
  draw(c:Ctx,p:NightPost,t:number,reduced:boolean,festive:boolean,colors?:Branch){
    const a=this.position(p),to=p.aboard<0?p.next:p.aboard;
    const tint=addresses[to].color;
    // A postal clerk stands beside the crank and raises a pennant when
    // there are unopened letters waiting in the sorting room.
    for(let j=0;j<2;j++){
      const x=335+16*j;
      line(c,DARK,x,117,x+2,133,3);
      line(c,brass,x,117,x+2,129);
    }
    rect(c,DARK,328,115,33,4);
    rect(c,gold,330,115,30);
    rect(c,brass,330,116,30);
    rect(c,DARK,333,94,2,23);
    rect(c,brass,334,95,1,20);
    rect(c,gold,332,95,4,2);
    const flag=p.unread?96:106;
    for(let j=0;j<9;j++){
      const dy=R(1.5*Math.sin(t*4-j*.44)*j/9);
      rect(c,DARK,325+j,flag+dy,1,7);
      rect(c,tint,326+j,flag+1+dy,1,5);
      rect(c,LIGHT,326+j,flag+1+dy);
    }
    const clerk=R(106+Math.sin(t*2.7));
    rect(c,DARK,350,clerk,8,115-clerk);
    rect(c,'#733946',351,clerk+5,6,114-clerk-5);
    rect(c,'#ec6452',349,clerk-1,10,2);rect(c,'#b53e39',352,clerk-3,6,2);
    rect(c,LIGHT,351,clerk+2,1,2);rect(c,LIGHT,354,clerk+2,1,2);
    oval(c,DARK,348,113,4);oval(c,brass,348,113,3);
    const phase=a>=-2&&a<3?t*9:t;
    line(c,gold,348,113,348+2*Math.cos(phase),113+2*Math.sin(phase));
    // The stage only opens for a vessel while the fireworks are idle.
    if(reduced||festive||a>8||a< -9){
      if(p.unread)note(c,340,109,tint);
      return;
    }
    const depart=clamp((a-3)/4.3);
    const x=R(341-480*clamp((-a-1)/7)**1.76+560*depart*depart);
    const y=R(36+2*Math.sin(t*2)-15*depart-11*clamp((-a-1)/7));
    if(a>=-1.5&&a<3.25){
      const z=clamp((a+1.5)/1.5);
      const h=103-(103-y-10)*ease((a-.33)/2.24);
      if(p.last!==-1||a<0){
        const j=a<0?p.aboard:p.last;
        const b=R(y+9+(108-y-9)*ease(z));
        if(a<1.07){
          const cx=R((x-3)*(1-z)+339*z);
          if(a<0)line(c,DARK,x-3,y+3,cx,b-5);
          note(c,cx,b,addresses[j].color);
          if(a>=0)halo(c,339,108,15,tint,.65*(1-a));
        }
      }
      if(a>=.18){
        line(c,DARK,x+4,y+4,345,h-3,2,1);
        line(c,gold,x+4,y+4,345,h-3);
        rect(c,DARK,340,h-4,11,10);rect(c,brass,341,h-3,9,8);
        line(c,gold,341,h-3,349,h+4);line(c,gold,341,h+4,349,h-3);
        rect(c,tint,344,h-3,3,8);rect(c,LIGHT,344,h-3,3);
      }
    }
    this.ship.paint(c,x,y,t,to,colors,.46);
  }
}

export function mailCar(c:Ctx,p:NightPost,t:number){
  const i=p.aboard<0?p.next:p.aboard,col=addresses[i].color;
  const u=-207;
  rect(c,DARK,u,-8,43,7);
  rect(c,DARK,u,-22,38,17);rect(c,brass,u+1,-21,36,15);
  rect(c,'#3d2442',u+2,-19,34,11);rect(c,'#e49954',u,-23,38,3);
  rect(c,col,u+1,-23,36);
  for(const x of [u+7,u+31]){
    oval(c,DARK,x,-4,5);oval(c,brass,x,-4,3);oval(c,gold,x,-4,1);
    rect(c,col,x-2,-18,4,8);
  }
  note(c,u+19,-14,col);
  for(const s of [-1,1]){
    poly(c,LIGHT,[[u+19+s*6,-15],[u+19+s*12,-18],[u+19+s*9,-13],[u+19+s*6,-12]]);
  }
  const a=.5+.5*Math.sin(t*5);
  star(c,LIGHT,u+1,-12,1);halo(c,u+1,-12,10,col,.24+.21*a);
}


function pouch(c:Ctx,x:number,y:number,col:string){
  rect(c,DARK,x-2,y-8,5,6);
  rect(c,'#d68e57',x-1,y-7,3,4);
  poly(c,DARK,[[x-3,y-5],[x+3,y-5],[x+7,y+2],[x+6,y+7],[x-5,y+7],[x-7,y+2]]);
  poly(c,'#bb6843',[[x-2,y-4],[x+2,y-4],[x+5,y+2],[x+4,y+6],[x-4,y+6],[x-5,y+2]]);
  rect(c,'#ffbf60',x-3,y-1,7,5);
  line(c,LIGHT,x-3,y-1,x,y+1);line(c,LIGHT,x+3,y-1,x,y+1);
  rect(c,col,x-4,y-5,9,2);rect(c,col,x-4,y+4,9);
}

// A two-pronged iron arm reaches from the tail car. The pouch stays on
// the station hook until the metal tip is directly underneath its loop.
export function catcher(c:Ctx,p:NightPost,age:number,reduced:boolean){
  const x=bagX,y=bagY,lead=catchAfter(age),since=age-p.hookAt;
  const ready=p.canCatch(age),armed=p.armed;
  const tint=armed?'#ffca69':ready?'#78ffe4':'#db7e54';
  const caught=!armed&&since>=0&&since<=3.4;
  const cord=reduced?0:R((armed?.72:1.45)*Math.sin(age*4));
  rect(c,DARK,x+10,y-13,5,15);rect(c,brass,x+11,y-12,2,12);
  rect(c,DARK,x-4,y-12,21,5);rect(c,gold,x-3,y-11,19);rect(c,brass,x-3,y-10,17);
  line(c,DARK,x+11,y-2,x+4,y-9,2);
  line(c,brass,x+11,y-3,x+6,y-8);
  rect(c,DARK,x-1,y-9,3,7);rect(c,gold,x,y-9,1,6);
  if(!caught)pouch(c,x+cord,y,tint);
  if(ready||armed){
    const bob=reduced?0:R(2*Math.sin(age*7));
    poly(c,DARK,[[x-7,y-24+bob],[x+7,y-24+bob],[x,y-14+bob]]);
    poly(c,tint,[[x-5,y-23+bob],[x+5,y-23+bob],[x,y-16+bob]]);
    star(c,LIGHT,x-7,y-1,2);
    halo(c,x,y,20,tint,.42);
  }
  if(reduced)return;
  const pulling=caught&&since<2.24;
  if(!pulling&&(!armed||lead>.74))return;
  const cx=carAt(age)-188;
  const up=pulling?1-ease(since/.49):ease(1-lead/.74);
  const tip=R(y+17-18*up);
  if(pulling&&!up)return;
  line(c,DARK,cx-8,y+20,cx-1,tip,3);
  line(c,'#f4ab50',cx-7,y+20,cx,tip);
  line(c,DARK,cx-1,tip,cx+6,tip-2,2);
  rect(c,LIGHT,cx-1,tip,6);
  if(pulling){
    pouch(c,cx,tip+1,'#a9ffed');
    if(since<.46){
      for(let i=0;i<9;i++){
        const angle=i*2.32,dist=since*42;
        rect(c,i%2?LIGHT:'#75ecd7',x+Math.cos(angle)*dist,y+Math.sin(angle)*dist,2,1);
      }
      halo(c,x,y,17,'#85ffd2',1-.5*since);
    }
  }
}
