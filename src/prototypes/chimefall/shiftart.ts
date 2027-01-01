import {DARK,LIGHT,R,band,halo,line,oval,poly,rect,rope,star,surface,type Ctx} from './ink.ts';
import {crewFace} from './actors.ts';
import {PostShip} from './mailflight.ts';
import {Vessel} from './ship.ts';
import {note} from './postage.ts';
import {addresses} from './nightpost.ts';
import {placeAt} from './places.ts';
import type {Receipt} from './shift.ts';

const wood='#6b3845',brass='#bc6543',gold='#ffc96c',teal='#53928f';
const width=244,height=64;

function horizon(c:Ctx,r:Receipt){
  const place=placeAt(r.choices),dawn=place==='dawn';
  const cold=place==='inlet'||place==='ice';
  const high=cold?'#225573':dawn?'#765380':'#433667';
  const mist=cold?'#86bcd2':dawn?'#fa8c75':'#c0798c';
  band(c,0,height,[[0,'#191937'],[.24,high],[.51,mist],[.76,'#ffd38f'],[1,'#fb8550']],0,width);
  for(let i=0;i<60;i++){
    const x=R((42.361*i)%width),y=R(Math.sin(i*27.31)*11)+12;
    if(i%19===4)star(c,'#ffefd0',x,y,1);
    else rect(c,i%2?'#927fa1':'#f7d4c7',x,y);
  }
  const sun=147;
  halo(c,sun,33,41,'#ff9e5b',.64);
  oval(c,dawn?'#ffedaf':'#ffebd2',sun,32,14);
  if(!dawn)oval(c,high,sun-6,27,10);
  for(let i=0;i<13;i++){
    const x=R((i*50.6+93)%width),y=19+R(Math.sin(4.39*i)*7);
    c.globalAlpha=.51;
    rect(c,'#dd9b9c',x-14,y,17+(i*11)%20);
    rect(c,'#fac1aa',x-7,y+1,19+(i*5)%13);
  }
  c.globalAlpha=1;
  for(let j=0;j<3;j++){
    const hill=['#884966','#533854','#342647'][j];
    for(let x=0;x<width;x++){
      const top=R(38+j*6+3*Math.sin(x*.067+j)+6*Math.sin(x*.136-j)+Math.sin(x*1.985+j));
      rect(c,hill,x,top,1,height-top);
      if(j===0&&x%8<3)rect(c,'#ce837c',x,top);
      if(j>0&&x%7===2){
        const n=7+R(Math.sin(17.785*x)*4);
        rect(c,hill,x,top-n,1,n+3);
        for(let k=2;k<n;k++)rect(c,hill,x-k*.24,top-n+k,R(k*.48)+1);
      }
    }
  }
}

function dial(c:Ctx,seconds:number){
  const x=211,y=31;
  for(const sign of [-1,1]){
    const pole=x+sign*17;
    rect(c,DARK,pole-3,y,7,37);
    rect(c,wood,pole-1,y,3,36);
    rect(c,brass,pole-2,y,1,36);
    rect(c,gold,pole-2,y+21,3,5);
    rect(c,brass,pole-3,y+25,7);
  }
  rect(c,DARK,x-26,y+24,53,9);
  rect(c,brass,x-24,y+24,49,2);
  rect(c,gold,x-23,y+24,34);
  rect(c,wood,x-24,y+28,49,5);
  for(let u=x-21;u<=x+22;u+=7)rect(c,gold,u,y+30,3,2);
  oval(c,DARK,x,y,24);
  oval(c,wood,x,y,22);
  oval(c,brass,x,y-1,21);
  oval(c,gold,x,y-1,20);
  oval(c,DARK,x,y,19);
  oval(c,teal,x,y,17);
  oval(c,'#ac6a46',x,y,16);
  oval(c,'#ffce83',x,y+1,15);
  oval(c,'#ffebaa',x,y+1,13);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const d=i%3?13:11;
    line(c,wood,x+Math.sin(a)*d,y-Math.cos(a)*d,x+Math.sin(a)*14,y-Math.cos(a)*14);
    if(i%3===0)rect(c,'#ffd478',x+Math.sin(a)*21-1,y-Math.cos(a)*21-1,3,3);
  }
  // The two hands show the duration worked, read from twelve o'clock.
  for(const [unit,length,shade] of [[43200,8,DARK],[3600,12,'#be3935']] as const){
    const a=seconds/unit*Math.PI*2;
    line(c,shade,x,y,x+length*Math.sin(a),y-length*Math.cos(a),2);
  }
  oval(c,wood,x,y,2);rect(c,LIGHT,x,y);
  rect(c,DARK,x-6,4,12,4);rect(c,brass,x-4,3,8,3);
  rect(c,gold,x-2,1,4,3);star(c,LIGHT,x-2,2,2);
  star(c,LIGHT,x-17,y-12,2);
}

function trestle(c:Ctx){
  for(let x=-3;x<width;x+=22){
    rect(c,DARK,x,54,3,13);
    line(c,DARK,x,65,x+13,55,2);
    line(c,wood,x,63,x+11,55);
    rect(c,brass,x+1,57,1,3);
  }
  rect(c,DARK,0,53,width,5);rect(c,wood,0,54,width,2);
  for(let x=0;x<width;x+=19){
    rect(c,brass,x,53,16);
    rect(c,gold,x,53,5);
    rect(c,'#76c6c0',x+16,54,1,2);
  }
}

function attendant(c:Ctx,x:number,y:number,face:number,worker=false){
  c.save();c.translate(x,y);c.scale(face,1);c.translate(-9,-16);
  crewFace(c,worker);
  c.restore();
}
function haul(c:Ctx,r:Receipt){
  const x=72,y=46;
  // Two hand-carved wheels, a slatted bed and a physical sample of gold.
  line(c,DARK,x-34,y+3,x+21,y+2,2);
  rect(c,DARK,x-22,y-6,45,9);
  rect(c,brass,x-21,y-6,43,6);
  rect(c,gold,x-20,y-3,41);
  for(let i=0;i<7;i++)rect(c,wood,x-19+i*6,y-6,2,6);
  for(const side of [-1,1]){
    const px=x+side*14;
    oval(c,DARK,px,y+2,5);oval(c,brass,px,y+2,4);oval(c,wood,px,y+2,3);
    rect(c,gold,px-1,y+1,3,3);rect(c,LIGHT,px-1,y+1);
  }
  const size=Math.max(6,Math.min(19,5+R(Math.log2(1+r.delivered))));
  for(let j=0;j<size;j++){
    const w=18-R(j*16/size);
    rect(c,'#b0432e',x-w,y-7-j,2*w+1);
    for(let i=-w;i<=w;i+=3){
      const bright=((i*23+j*5)&15)<4;
      rect(c,bright?LIGHT:(i+j)%3?gold:'#f4832b',x+i,y-7-j,2,1+Number(bright));
    }
  }
  rect(c,DARK,x-23,y-8,47,3);rect(c,gold,x-21,y-7,43);
  halo(c,x,y-9-size,23,'#ffbe3c',.49);
  star(c,LIGHT,x-3,y-7-size,3);
  attendant(c,36,52,-1);
  attendant(c,105,52,-1,true);
}

function rooftops(c:Ctx,r:Receipt){
  for(let i=0;i<4;i++){
    const x=26+i*29,h=13+3*r.after.streets[i];
    const shade=['#348788','#b5423c','#626ea4','#ba743d'][i];
    rect(c,DARK,x-11,53-h,23,h);
    rect(c,wood,x-9,55-h,18,h-2);
    poly(c,DARK,[[x-15,53-h],[x,41-h],[x+15,53-h]]);
    poly(c,shade,[[x-11,51-h],[x,43-h],[x+11,51-h]]);
    line(c,gold,x-9,49-h,x,42-h);
    for(let y=56-h;y<50;y+=7){
      for(let w=-7;w<8;w+=6){
        rect(c,DARK,x+w,y,5,6);
        rect(c,'#f5874a',x+w+1,y+1,3,3);
        rect(c,LIGHT,x+w+1,y+1,2,2);
      }
    }
    if(r.after.streets[i]===5)star(c,LIGHT,x,40-h,2);
  }
}

export function shiftArt(r:Receipt,mail:number,town:boolean,yard:boolean){
  const c=surface(width,height);
  horizon(c,r);
  trestle(c);
  if(mail>=0){
    new PostShip().paint(c,72,44,1.12,mail,undefined,.5);
    note(c,133,41,addresses[mail].color);
    note(c,157,46,addresses[mail].color);
  }else if(yard){
    rect(c,DARK,16,1,3,54);rect(c,brass,17,2,1,50);
    rope(c,DARK,[17,4],[98,17],12);
    c.save();c.translate(75,46);c.scale(.54,.54);
    new Vessel().paint(c,r.after.sections[0]/100,r.after.sections[1]/100,r.after.sections[2]/100);
    c.restore();
    attendant(c,137,52,-1,true);
  }else if(town)rooftops(c,r);
  else haul(c,r);
  if(mail<0&&!yard)attendant(c,160,52,-1,true);
  dial(c,r.seconds);
  c.canvas.setAttribute('aria-hidden','true');
  c.canvas.className='cf-shift-art';
  return c.canvas;
}
