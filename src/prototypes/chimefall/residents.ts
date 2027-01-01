import {DARK,LIGHT,R,halo,line,oval,rect,rope,star,type Ctx} from './ink.ts';
import {districts,milestones,type Town} from './town.ts';
import {bellX,bellY} from './townhouse.ts';
import {streetX,streetY} from './townfield.ts';

function neighbour(c:Ctx,x:number,y:number,t:number,colour:string,dir=1,step=0,bend=0){
  const moving=step!==0;
  const hop=moving?R(Math.abs(Math.sin(step))):0;
  c.save();c.translate(R(x),R(y));c.scale(dir,1);
  const stride=moving?R(2*Math.sin(step)):0;
  rect(c,DARK,-2-stride,-2,2,2);
  rect(c,DARK,1+stride,-2,2,2);
  c.translate(0,R(bend)-hop);
  rect(c,DARK,-3,-8,7,6);rect(c,DARK,-2,-9,5,8);
  rect(c,'#433452',-2,-8,4,2);
  rect(c,colour,-3,-8,6);
  rect(c,colour,-2,-9,3);
  rect(c,LIGHT,-2,-8,2);
  rect(c,colour,-3,-3,5);
  rect(c,colour,-5,-4+hop,2,2);
  const blink=t!==0&&t%4.3<.09;
  for(const u of [0,2])rect(c,'#ffe8a8',u,-6,1,blink?1:2);
  c.restore();
}

function cat(c:Ctx,t:number){
  const p=t%21;
  const x=p<5?-5+p*6:p<14?25:p<19?25-(p-14)*6:-5;
  const dir=p<14?1:-1,sitting=p>=5&&p<14;
  const f=R(Math.sin(t*10));
  c.save();c.translate(R(x),-1);c.scale(dir,1);
  line(c,DARK,-4,-2,-6,-5);
  rect(c,DARK,-7,-5,2,2);
  rect(c,'#d88451',-7,-5,1,1);
  rect(c,DARK,-4,-4,sitting?5:8,4);
  rect(c,'#cc6c3a',-3,-4,sitting?4:6,3);
  for(const a of [-3,1])rect(c,DARK,a+(sitting?0:f),-1,2,1);
  const h=sitting?0:3;
  rect(c,DARK,h-1,-6,5,4);rect(c,DARK,h-1,-7);rect(c,DARK,h+2,-7);
  rect(c,'#e99462',h,-6,3,3);rect(c,LIGHT,h+2,-4);
  c.restore();
}

function cloth(c:Ctx,t:number,tint:string){
  rope(c,DARK,[-29,-25],[21,-27],6);
  for(let j=0;j<4;j++){
    const x=-18+9*j,y=-22+R(Math.sin(j)*2);
    const col=j%2?tint:'#fff2c1';
    for(let k=0;k<6;k++)rect(c,col,x+R(Math.sin(t*3+j+k*.4)*k*.23),y+k,5);
    rect(c,'#685476',x+1,y-1,1,2);
  }
}

function quay(c:Ctx,t:number,k:number){
  const cast=(t%12)/12;
  const flick=cast>.77?Math.sin((cast-.77)/.23*Math.PI):0;
  const px=-44-11*Math.cos(flick*1.25),py=-10-11*flick;
  neighbour(c,-41,-1,t,'#68f4d4',-1,0,Math.sin(flick*3));
  line(c,DARK,-43,-5,px,py);rect(c,'#de8f5c',px,py,2);
  const s=41-51*flick;
  line(c,'#605a64',px,py,px-3,s);
  rect(c,LIGHT,px-3,s,2,1);rect(c,'#e86b43',px-3,s-2,2);
  if(flick>.48){
    oval(c,'#8ae9da',px-3,s+3,2,4);rect(c,DARK,px-3,s+1);
    rect(c,'#a0f4d8',px-5,s+7,4);
  }
  if(k>=2){
    const u=(t*.23)%1,xx=27-25*u;
    rect(c,'#82d8c5',xx,-7-7*Math.sin(u*Math.PI),5,2);
    rect(c,LIGHT,xx,-7-7*Math.sin(u*Math.PI),2);
  }
}

function kiln(c:Ctx,t:number,k:number){
  for(const [x,y] of [[-29,-44],[-15,-30]]){
    for(let a=0;a<6;a++){
      const u=(a*.16+t*.34)%1;
      c.globalAlpha=(1-u)*.48;
      oval(c,'#f7be8e',x+9*u*u+Math.sin(t*2+a)*2,y-u*25,2+4*u,2+3*u);
    }
    c.globalAlpha=1;
    const glow=.38+.16*Math.cos(t*4+x)+.10*Math.sin(t*12);
    halo(c,x,-6,14,'#f47024',glow);
    rect(c,LIGHT,x-2,-5,2,2);
  }
  if(k>=2){
    const u=Math.max(0,Math.sin(t*3)),x=11+u*3;
    neighbour(c,10,-1,t,'#fff4ba',1,0,u);
    line(c,'#df9b55',x,-4,21,-5-u*3);
    oval(c,'#f7be74',20,-7-u*3,3,2);
    rect(c,LIGHT,19,-8-u*3,2);
  }
  if(k>=3){
    for(let j=0;j<5;j++){
      const f=(j*.2+t*.25)%1;
      c.globalAlpha=(1-f)*.46;
      oval(c,'#ffecd4',9+4*Math.sin(f*5),-43-13*f,3+4*f,2+3*f);
    }
    c.globalAlpha=1;
  }
}

function mill(c:Ctx,t:number,k:number){
  if(k>=2){
    const reach=R(Math.sin(t*1.5)*2);
    neighbour(c,9,-1,t,'#9dcfea',1);
    line(c,DARK,12,-5,23,-5+reach,1,2);
    oval(c,'#5ad3f7',24,-5+reach,2+Math.cos(t*1.5),3);
    rect(c,LIGHT,24,-7+reach,2,2);
    halo(c,24,-5+reach,8,'#66e5ff',.38);
  }
  if(k<4)return;
  const x=30,y=-55;
  for(let wing=0;wing<4;wing++){
    const angle=t*.75+wing*Math.PI*.5+.2,dx=Math.cos(angle),dy=Math.sin(angle);
    line(c,DARK,x,y,x+dx*25,y+dy*25,2,2);
    line(c,'#cba778',x,y,x+dx*25,y+dy*25);
    const ax=x+dx*6,ay=y+dy*6;
    line(c,'#3c4057',ax,ay,ax-dy*4,ay+dx*4);
    line(c,'#39435b',ax-dy*4,ay+dx*4,x+dx*25-dy*4,y+dy*25+dx*4);
    for(let i=7;i<=25;i+=3){
      const vx=x+dx*i,vy=y+dy*i;
      line(c,'#b2e2e4',vx,vy,vx-dy*3,vy+dx*3);
    }
    line(c,'#f1ecd1',ax-dy,ay+dx,x+dx*16-dy,y+dy*16+dx,2,2);
  }
  oval(c,DARK,x,y,4);oval(c,'#c66d42',x,y,3);oval(c,LIGHT,x-1,y-1,1);
}

function clockwork(c:Ctx,t:number,k:number){
  const f=t*.12%1;
  const xf=-31+30*((f*2)%1);
  if(f<.5){
    rect(c,'#ffe39b',xf,-10-5*Math.sin(f*Math.PI*2),6,4);
    rect(c,'#86414c',xf+2,-9-5*Math.sin(f*Math.PI*2),2);
  }
  if(k>=4){
    if(Math.cos(t*1.7)>.79)star(c,LIGHT,44,-67,2);
    halo(c,42,-67,12,'#faeaa6',.2);
  }
  if(k<5)return;
  const x=bellX[3],y=bellY[3]+21;
  for(const speed of [1,12]){
    const a=t*Math.PI*2/(60*speed);
    line(c,LIGHT,x,y,x+Math.sin(a)*(speed===1?6:4),y-Math.cos(a)*(speed===1?6:4));
  }
  const beat=t%6,hand=beat>.9?0:Math.sin(beat/.9*Math.PI);
  rect(c,DARK,x+11,y-22,2,7);rect(c,'#ffcb5c',x+11,y-23,2,4);
  line(c,'#f0b36c',x+11,y-17,x+8-4*hand,y-24+4*hand);
  rect(c,'#ffc16a',x+7-4*hand,y-25+4*hand,3,3);
}

function scaffold(c:Ctx,t:number,i:number,k:number,progress:number){
  const x=[-24,22,0,28,-11][k],high=[24,23,42,54,-bellY[i]+6][k];
  const y=R(-7-(high-7)*progress);
  const tint=districts[i].color;
  for(const xx of [x-11,x+10]){
    rect(c,DARK,xx,y-5,2,6-y);
    rect(c,'#995444',xx,y-5,1,5-y);
  }
  for(let yy=y+2;yy<-7;yy+=12){
    line(c,'#a5684e',x-10,yy,x+9,Math.min(0,yy+11));
    line(c,'#955142',x+9,yy,x-10,Math.min(0,yy+11));
  }
  rect(c,DARK,x-13,y,27,4);
  rect(c,'#ca7850',x-12,y,25,2);
  rect(c,LIGHT,x-11,y,12);
  rect(c,DARK,x-10,y+4,21,4);rect(c,tint,x-9,y+5,Math.floor(19*progress),2);
  const hit=Math.max(0,Math.sin(t*4.5)),p=R(hit*4);
  neighbour(c,x-4,y-1,t,tint,1,0,hit);
  line(c,'#f2aa5b',x-2,y-5,x+1+p,y-9+p,2);
  rect(c,DARK,x+p,y-11+p,6,4);rect(c,'#b1bac5',x+p,y-11+p,5,3);
  rect(c,LIGHT,x+p,y-11+p,4);
  rect(c,'#9e5140',x+4,y-4,6,4);rect(c,goldTop,x+4,y-4,5);
  if(hit>.88)star(c,LIGHT,x+7,y-6,2);
}
const goldTop='#f9b745';

export function residents(c:Ctx,town:Town,i:number,t:number,chime:number){
  if(!town.visits[i])return;
  const k=town.level(i),tint=districts[i].color;
  c.save();c.translate(streetX[i],streetY[i]);
  if(k>=1){
    if(i===0)quay(c,t,k);
    if(i===1)kiln(c,t,k);
    if(i===2)mill(c,t,k);
    if(i===3)clockwork(c,t,k);
    if(k>=3&&i<2)cloth(c,t+i,tint);
    if(k>=5){
      halo(c,bellX[i],bellY[i],17+chime*14,'#ffbc51',.41+chime*.46);
      if(chime>.08)star(c,LIGHT,bellX[i],bellY[i],3+chime*5);
    }
  }
  const walk=(t*.103+i*.171)%1;
  const a=walk<.5?walk*2:2-walk*2;
  const f=Math.min(1,Math.max(0,(a-.12)*1.32));
  const x=-29+58*f;
  neighbour(c,x,0,t+i,tint,walk<.5?1:-1,f===0||f===1?0:x*.59);
  if(walk<.5){
    rect(c,DARK,x+3,-6,6,5);rect(c,'#c4763e',x+3,-5,5,3);rect(c,LIGHT,x+3,-6,4);
  }
  if(k>=2)cat(c,t+i*6);
  if(k<5&&(town.bound===i||town.next===i||town.built[i]>0)){
    const last=k?milestones[k-1]:0;
    const progress=(town.built[i]-last)/(milestones[k]-last);
    scaffold(c,t,i,k,progress);
  }
  c.restore();
}
