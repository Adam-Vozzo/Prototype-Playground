import {DARK,LIGHT,halo,line,oval,poly,rect,star,surface,type Ctx} from './ink.ts';
import {addresses} from './nightpost.ts';

export function note(c:Ctx,x:number,y:number,tint:string){
  rect(c,DARK,x-7,y-5,15,11);
  rect(c,'#ac6351',x-6,y-4,13,9);
  rect(c,'#ebae68',x-6,y-4,13,8);
  for(const sign of [-1,1]){
    line(c,'#ffde98',x+sign*5,y+3,x,y-1);
    line(c,'#813c3e',x+sign*6,y-3,x,y+1);
    line(c,LIGHT,x+sign*5,y-4,x,y);
  }
  poly(c,'#fff0b2',[[x-5,y-4],[x,y],[x+5,y-4]]);
  rect(c,'#7d3440',x-1,y-1,3,4);
  rect(c,tint,x-1,y-1,3,3);
  rect(c,LIGHT,x-1,y-1,2);
}
export function postIcon(){
  const c=surface(19,15);
  note(c,8,8,'#ee5036');
  star(c,LIGHT,16,3,2);
  c.canvas.setAttribute('aria-hidden','true');
  return c.canvas;
}

function sea(c:Ctx){
  oval(c,'#de777c',26,9,4);
  oval(c,'#ffe1a0',26,8,4);
  oval(c,'#524879',24,7,4);
  poly(c,'#244066',[[3,13],[7,10],[11,13],[15,8],[24,16],[31,12],[35,11],[35,22],[3,22]]);
  rect(c,'#35698b',3,16,33,9);
  for(let i=0;i<34;i++)rect(c,i%3?'#6bc3ca':'#468da0',3+(i*11)%30,16+(i*i+3*i)%9,2+i%3);
  for(let i=0;i<8;i++)rect(c,'#ffe5ae',24+(i*9)%4,16+i,2+(i*7)%4);
  // Three fluted shells cradle a pearl.
  const x=15,y=16;
  for(let i=0;i<7;i++){
    const dx=(i-3)*3,k=4-Math.abs(i-3);
    line(c,'#382d59',x,y+5,x+dx,y-k,3);
    line(c,'#4687a2',x,y+5,x+dx,y-k,2);
    line(c,'#79e5dd',x+1,y+4,x+dx,y-k);
    rect(c,'#c4fff5',x+dx,y-k,2);
  }
  oval(c,'#312c57',x+1,y-3,6);
  oval(c,'#8798ce',x+1,y-4,5);
  oval(c,'#c7fff8',x,y-5,4);
  oval(c,'#fffae3',x-1,y-6,2);
  star(c,'#ffffe4',x-4,y-9,3);
  halo(c,x,y-4,11,'#84ffee',.35);
}

function storm(c:Ctx){
  for(let i=0;i<6;i++){
    const x=4+6*i,y=13+Math.sin(i*2.3)*3;
    oval(c,'#8778ba',x,y,6,5);
    oval(c,'#464478',x,y+1,6,4);
    oval(c,'#332c59',x,y+2,5,3);
  }
  for(let i=0;i<6;i++){
    const x=7+5*i;
    poly(c,'#262441',[[x-4,24],[x,16+i%4],[x+4,24]]);
  }
  line(c,'#a7b5ff',17,10,8,17);
  line(c,'#ffffff',8,17,12,17);
  line(c,'#a3c8ff',12,17,7,24);
  line(c,'#a7b5ff',22,10,30,13);
  line(c,'#a7b5ff',30,13,27,16);
  line(c,'#d5a7fb',27,16,32,22);
  poly(c,'#bb9bf7',[[19,4],[10,15],[18,15],[13,25],[28,10],[21,10],[26,4]]);
  poly(c,'#fff3a2',[[20,4],[13,14],[20,14],[15,23],[26,11],[19,11],[24,4]]);
  line(c,'#fffcef',21,5,15,13,2,1);
  star(c,LIGHT,22,12,3);
  halo(c,17,13,11,'#beabff',.48);
}

function orchard(c:Ctx){
  for(let i=0;i<6;i++){
    const x=4+6*i,y=24+Math.cos(i*2.5)*3;
    oval(c,'#a05759',x,y,5,6);
    oval(c,'#643648',x,y+2,5,6);
  }
  line(c,'#301d35',3,23,32,14,2);
  line(c,'#35213c',28,15,32,8);
  for(let i=0;i<3;i++){
    const x=7+i*10;
    line(c,'#88b989',x,20-i*3,x+4,15-i*3,3,2);
    rect(c,'#c5df86',x+2,16-i*3,3);
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4-1.57,x=18+6*Math.cos(a),y=13+5.2*Math.sin(a);
    oval(c,'#942e4b',x,y,4);
    oval(c,'#ee775d',x,y-1,3);
    oval(c,'#feb878',x,y-2,2);
    line(c,'#fed07e',18,13,x,y-1);
  }
  oval(c,'#ffbc4f',18,12,4);
  star(c,LIGHT,18,12,4);
  star(c,'#ffffeb',18,12,2);
  halo(c,18,12,10,'#ffb656',.5);
}

// Gummed perforations, hand engraved horizon, and a partial cancellation
// across the bottom corner. The three subjects also appear on the bridge.
export function postage(i:number){
  const c=surface(39,29);
  const paper='#f2d091',light='#ffeab6';
  rect(c,paper,1,1,37,27);
  for(let j=2;j<37;j+=3){rect(c,light,j,0,2);rect(c,paper,j,28,2);}
  for(let j=1;j<28;j+=3){rect(c,light,0,j,1,2);rect(c,paper,38,j,1,2);}
  rect(c,light,1,1,36,26);
  rect(c,DARK,2,2,35,25);
  c.save();
  c.beginPath();c.rect(3,3,33,23);c.clip();
  rect(c,['#524879','#574f91','#763c62'][i],3,3,33,23);
  for(let k=0;k<18;k++)rect(c,k%4?'#b6a0c5':'#ffdf99',4+(k*29)%32,4+(k*k+7*k)%13);
  [sea,storm,orchard][i](c);
  c.restore();
  c.save();c.globalAlpha=.72;
  for(let k=0;k<3;k++){
    for(let x=25;x<=38;x++)rect(c,'#392541',x,20+k*3+Math.sin((x-22)*.54));
  }
  c.restore();
  rect(c,addresses[i].color,3,25,9);
  c.canvas.setAttribute('aria-hidden','true');
  return c.canvas;
}
