import {DARK,LIGHT,R,halo,line,oval,poly,rect,rope,star,type Ctx} from './ink.ts';
import {addresses,type NightPost} from './nightpost.ts';
import {Vessel} from './ship.ts';
import {connectingRod} from './boilerdeck.ts';
import {note} from './postage.ts';
import type {Branch} from './places.ts';
import type {Foundry} from './world.ts';

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const lamps=[204,249,164,289];
const yOf=(x:number)=>R(197-9*((x-226)/86)**2);
const shade=['#287a8a','#795493','#ba5246'],cream=['#dafff9','#fff2ff','#ffdf94'];
const ink='#281e35',gold='#f5b854';
export type MailCue='sendmail'|'opening'|'postlamp'|'castoff'|'stamp';

export function bridgeLamp(c:Ctx,x:number,y:number,i:number,lit:boolean,light:number){
  const tint=lit?addresses[i].color:'#735650',top=lit?cream[i]:'#ac8464',body=lit?shade[i]:'#573641';
  rect(c,DARK,x-4,y-7,9,3);
  rect(c,gold,x-3,y-6,7);
  if(i===0){
    // Pearl, suspended in the mouth of a scallop.
    for(let k=-2;k<=2;k++){
      const b=y-Math.abs(k);
      line(c,DARK,x,y+3,x+3*k,b,2);
      line(c,body,x,y+3,x+3*k,b);
      rect(c,tint,x+3*k,b,1,2);
    }
    oval(c,DARK,x,y-1,5,5);
    oval(c,body,x,y-1,4);
    oval(c,tint,x,y-2,3);
    oval(c,top,x-1,y-3,2);
  }else if(i===1){
    poly(c,DARK,[[x,y-8],[x+7,y-1],[x,y+6],[x-7,y-1]]);
    poly(c,body,[[x,y-6],[x+5,y-1],[x,y+4],[x-5,y-1]]);
    line(c,tint,x-5,y-1,x,y-6);line(c,tint,x,y+4,x+5,y-1);
    poly(c,top,[[x,y-5],[x-3,y],[x,y],[x-1,y+4],[x+3,y-2],[x+1,y-2],[x+3,y-5]]);
  }else{
    for(let j=0;j<5;j++){
      const a=j*1.257-1.571,b=x+4*Math.cos(a),h=y-2+3*Math.sin(a);
      oval(c,DARK,b,h,3);oval(c,body,b,h,2);
      rect(c,tint,b-1,h-2,2,2);
    }
    oval(c,tint,x,y-2,3);
    star(c,top,x,y-2,2);
  }
  rect(c,ink,x-3,y+4,7,3);
  rect(c,gold,x-2,y+4,5);
  rect(c,lit?tint:body,x,y+6,1,3);
  if(lit)halo(c,x,y-1,13+6*light,tint,.3+.46*light);
}

function ribbon(c:Ctx,x:number,y:number,age:number,slot:number,i:number){
  const col=addresses[i].color;
  // One short wreath of petals at each socket. It can settle below the
  // train without covering the signals, baskets, or the top of the heap.
  for(let j=0;j<21;j++){
    const a=j*2.4+slot*.4;
    const p=age*(.63+.17*(j%5));
    if(p>1)continue;
    const u=x+Math.cos(a)*p*(18+j%4*5),v=y-p*(27+Math.sin(a)*22)+40*p*p;
    if(j%4===0)star(c,LIGHT,u,v,1);
    else rect(c,j%4===1?cream[i]:col,u,v,2,1);
  }
}

// The same full hull and hand-woven sail as the player's launched ship,
// with a temporary mail roundel that remains legible at small sizes.
export class PostShip {
  private ship?:Vessel;
  paint(c:Ctx,x:number,y:number,t:number,i:number,flag?:Branch,scale=.59){
    const tint=addresses[i].color;
    c.save();c.translate(R(x),R(y));
    c.save();c.scale(scale,scale);
    const prop=t*21;
    for(let j=0;j<22;j++){
      const k=(j*.127+t*(.8+j%2*.21))%1;
      const xx=-70-k*94,yy=-4+Math.sin(j+3*t)*k*12;
      c.globalAlpha=1-k;
      rect(c,j%3?tint:LIGHT,xx,yy,6-4*k,1);
    }
    c.globalAlpha=1;
    (this.ship??=new Vessel()).paint(c,1,1,1,flag);
    for(const n of [-1,1]){
      const a=-71+4*n*Math.sin(prop),b=-4+16*n*Math.cos(prop);
      line(c,DARK,-71,-4,a,b,3);
      line(c,gold,-70,-4,a,b,2);
      rect(c,LIGHT,a,b,2,2);
    }
    oval(c,DARK,-70,-4,3);
    oval(c,gold,-70,-4,2);
    for(const xx of [-40,-17]){
      for(let n=0;n<4;n++){
        const a=prop+n*Math.PI/2;
        line(c,'#b36a47',xx,-3,xx+6*Math.cos(a),-3+6*Math.sin(a),2);
      }
      oval(c,LIGHT,xx,-3,2);
    }
    connectingRod(c,prop);
    halo(c,61,-16,16,tint,.61);
    c.restore();
    // Keep the wax seal and the white folded edge a full pixel even on
    // the smaller hull docked above Clock End.
    const center=-R(43*scale),r=R(19*scale);
    oval(c,'#57303d',0,center,r);
    oval(c,gold,0,center,r-1);
    oval(c,shade[i],0,center,r-2);
    note(c,0,center,'#ce493f');
    c.restore();
  }
}

const release=1.18,interval=.28,fall=1.27;
export class MailFlight {
  private ship=new PostShip();
  private time=15;
  private delivery=false;
  private amount=0;
  private route=-1;
  cue?:(event:MailCue,x:number,power:number)=>void;
  get flying(){return this.time<5.65&&this.delivery;}
  reset(){this.time=15;}
  call(p:NightPost,count:number,reduced:boolean){
    this.time=reduced?15:0;
    this.amount=count;
    this.delivery=count>0;
    this.route=p.active;
    this.cue?.(reduced?'stamp':count?'sendmail':'postlamp',count?80:225,p.active);
  }

  draw(c:Ctx,w:Foundry,dt:number,reduced:boolean,left:number,frameWidth=c.canvas.width){
    const town=w.journey.town,p=town.post;
    if(!town.hasMail||p.active<0)return;
    if(reduced)this.time=15;
    const before=this.time;
    this.time+=dt;
    const t=this.time,clock=reduced?0:w.age;
    const rank=p.rank(),i=p.active;
    if(this.route!==i)this.reset();
    const start=this.delivery?release+fall:0;
    rope(c,DARK,[141,180],[312,180],10);
    rope(c,'#bb8050',[141,181],[312,181],10);
    for(let k=0;k<lamps.length;k++){
      const x=lamps[k],y=yOf(x);
      const age=t-start-interval*k;
      const lit=k<rank;
      const boom=age>=0&&age<.72;
      const pulse=reduced?.2:.45*p.glow+.18+.12*Math.sin(clock*3.1+k*1.53);
      const up=lit&&boom?4*Math.sin(age*15)*(1-age/.72):0;
      line(c,DARK,x,y-10,x,y-4+up,2);
      bridgeLamp(c,x,y+R(up),i,lit&&age>=0,lit&&boom?1:pulse);
      if(lit&&boom){
        if(before<start+interval*k)this.cue?.('postlamp',x,i);
        ribbon(c,x,y,age/.72,k,i);
      }
    }
    if(!this.flying)return;
    const yard=w.yard.open,center=yard?307:164;
    const portrait=c.canvas.height>frameWidth;
    const xAt=(n:number)=>center+7*(n-2)
      -Math.pow(clamp(1-n/1.48),2)*(center-left+98)
      +Math.pow(clamp((n-3.4)/2.25),2)*(left+frameWidth-center+101);
    const yAt=(n:number)=>(yard?-30:portrait?86:69)+3*Math.sin(n*3)-18*clamp(1-n/1.4)-26*clamp((n-3.3)/2.12);
    const x=xAt(t),y=yAt(t);
    if(before<release&&t>=release)this.cue?.('opening',x,i);
    if(before<3.46&&t>=3.46)this.cue?.('castoff',x,i);
    // First letters follow the lamp order. The rest peel off in paper
    // spirals, then fall with the same gravity towards the waiting socket.
    const letters=Math.min(20,Math.max(rank,this.amount));
    for(let k=letters-1;k>=0;k--){
      const slot=k%rank;
      const depart=release+(k<rank?k*interval:k*.052);
      const s=(t-depart)/fall;
      if(s<0||s>1)continue;
      const q=s*s*(3-2*s),n=Math.sin(Math.PI*s);
      const xx=R(xAt(depart)*(1-q)+lamps[slot]*q+n*(Math.sin(s*6.28+k*2.03)*(k<rank?9:28)));
      const yy=R(yAt(depart)+9+(yOf(lamps[slot])-9-yAt(depart))*s*s+n*Math.sin(s*5+k)*8);
      if(k<rank){
        for(let j=0;j<6;j++)rect(c,j%2?LIGHT:addresses[i].color,xx+6*Math.sin(j+t*8),yy-5-j*3,2,1);
        halo(c,xx,yy,15,addresses[i].color,.31);
        note(c,xx,yy,shade[i]);
      }else{
        // Thin slips flutter edge-on between the heavier sealed envelopes.
        const angle=Math.sin(s*12+k*1.43),fold=R(3*angle);
        if(Math.abs(fold)<=1){
          line(c,DARK,xx-5,yy-fold,xx+4,yy+fold,2,3);
          line(c,LIGHT,xx-4,yy+1-fold,xx+3,yy+1+fold,2,1);
        }else{
          // Stagger the columns by whole pixels to keep the folds sharp
          // as the slip rolls over. Its reverse only shows a postage mark.
          const tilt=.27*Math.sin(k+s*8);
          for(let d=-5;d<=5;d++){
            const row=yy+R(tilt*d),u=xx+d;
            rect(c,DARK,u,row-3,1,7);
            if(Math.abs(d)>4)continue;
            rect(c,fold>0?'#eba661':'#ffd586',u,row-2,1,5);
            const v=R((4-Math.abs(d))*.5);
            if(fold>0){
              rect(c,cream[i],u,row-2,1,1+v);
              rect(c,'#a44c39',u,row-1+v);
            }else{
              rect(c,'#fff1be',u,row-2,1,3);
              rect(c,gold,u,row+2);
            }
          }
          if(fold>0)rect(c,shade[i],xx,yy,1,2);
          else rect(c,shade[i],xx+2,yy-2+R(tilt*3),2,2);
        }
      }
    }
    this.ship.paint(c,x,y,clock,i,w.journey.commissions.flying);
  }
}
