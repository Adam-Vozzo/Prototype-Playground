import {DARK,LIGHT,R,halo,line,oval,poly,rect,rope,star,surface,type Ctx} from './ink.ts';
import {districts} from './town.ts';

// Each house is drawn from the street up. A shopfront on the quay sits
// over a boat gate, while a storey in the city needs a timber cross-brace.
const colours=[
  {shade:'#1a3e49',tile:'#296876',ridge:'#61c9bd',timber:'#543644',plank:'#976154',wall:'#c8875d'},
  {shade:'#62303b',tile:'#a93b34',ridge:'#fa8353',timber:'#632e33',plank:'#ac5142',wall:'#e5784a'},
  {shade:'#2d3861',tile:'#476490',ridge:'#b6daef',timber:'#3b3556',plank:'#786487',wall:'#bea0a5'},
  {shade:'#4a2a52',tile:'#85486a',ridge:'#ea8860',timber:'#4e3743',plank:'#a56b54',wall:'#efb77a'},
];

export const bellX=[-11,-10,-14,-12],bellY=[-61,-69,-63,-76];
const gold='#e39a4d',brass='#a46442';

function roof(c:Ctx,i:number,x:number,y:number,r:number,h:number,flat=0){
  const p=colours[i];
  poly(c,DARK,[[x-r-2,y+1],[x-flat-1,y-h-2],[x+flat+1,y-h-2],[x+r+2,y+1],[x+r,y+3],[x-r,y+3]]);
  for(let k=0;k<h;k++){
    const width=R(r-(r-flat)*k/h);
    rect(c,p.tile,x-width,y-k,2*width+1);
    rect(c,k%3===0?p.shade:p.tile,x-width,y-k,width+2);
    rect(c,p.shade,x+3,y-k,Math.max(0,width-2));
    if(k%2===0&&width>4)rect(c,p.ridge,x-width+2,y-k,Math.min(8,width));
    rect(c,p.ridge,x-width,y-k,i===2?3:1);
    if(width>6&&k%3===1)rect(c,p.tile,x+4,y-k,width-4);
  }
  rect(c,p.ridge,x-flat-1,y-h,flat*2+3);
  rect(c,DARK,x-r-1,y+1,2*r+3);
  rect(c,i===2?'#b9e5f8':p.ridge,x-r,y,2*r+1);
  for(const side of [-1,1]){
    rect(c,p.ridge,x+side*r,y-2,1,3);
    rect(c,LIGHT,x+side*r,y-2);
  }
}

function window(c:Ctx,x:number,y:number,w=5,h=7){
  rect(c,DARK,x-1,y-1,w+2,h+2);
  rect(c,'#c6553d',x,y,w,h);
  rect(c,'#ffb447',x,y,w,h-2);
  rect(c,LIGHT,x,y,w-1,2);
  rect(c,'#61333c',x+R((w-1)/2),y,1,h);
  if(h>5)rect(c,'#8d4443',x,y+R(h*.53),w);
  rect(c,brass,x-2,y+h+1,w+4);
  rect(c,'#ffc169',x-1,y+h+1,3);
}

function home(c:Ctx,i:number,x:number,y:number,r:number,h:number,peak:number,kind=0){
  const p=colours[i],a=x-r,floor=y,top=y-h;
  rect(c,DARK,a-1,top-1,r*2+3,h+2);
  rect(c,p.plank,a,top,r*2+1,h);
  rect(c,p.timber,x+R(r*.55),top,R(r*.45)+1,h);
  for(let yy=top+3;yy<floor;yy+=4){
    rect(c,p.timber,a,yy,r*2);
    rect(c,p.wall,a,yy-1,3+(yy%5));
  }
  if(i===3||kind===1){
    for(let yy=top;yy<floor-6;yy+=10){
      rect(c,p.wall,a+1,yy+2,r*2-2,8);
      line(c,p.timber,a+1,yy+2,a+10,yy+9,1,2);
      line(c,p.timber,x+r-1,yy+2,x+r-9,yy+9,1,2);
      rect(c,DARK,a,yy+1,r*2+1);
    }
  }
  for(const xx of [a+1,x-3,x+3,x+r-2]){
    rect(c,DARK,xx,top,2,h);
    rect(c,brass,xx,top+1,1,h-2);
  }
  for(let yy=top+4;yy<floor-7;yy+=12){
    window(c,x-9,yy,5,6);
    window(c,x+5,yy,5,6);
  }
  if(kind!==1){
    rect(c,DARK,x-4,floor-11,9,11);
    rect(c,'#643d3f',x-3,floor-10,7,10);
    rect(c,'#de7f46',x-2,floor-9,5,4);rect(c,'#ffcb6e',x-1,floor-9,2,3);
    rect(c,gold,x+1,floor-4);
  }
  if(i===0&&kind===0){
    // Slip opening below an inhabited floor.
    rect(c,DARK,x-9,floor-10,19,10);
    rect(c,'#344460',x-8,floor-5,17,4);
    poly(c,'#b65638',[[x-9,floor-6],[x+8,floor-6],[x+5,floor-2],[x-5,floor-2]]);
    rect(c,'#ffc962',x-8,floor-6,15);
    line(c,'#c17d46',x-6,floor-7,x-1,floor-10);
    for(const s of [-1,1])rect(c,'#ba7a58',x+s*9,floor-12,1,11);
  }
  roof(c,i,x,top,r+2,peak,i===0?5:2);
  if(kind===2){
    // Striped awning over a working counter.
    const edge=floor-9;
    rect(c,DARK,x-r,edge-5,2*r+1,7);
    for(let j=0;j<7;j++){
      const xx=x-10+3*j;
      rect(c,j%2?'#ffde9c':p.ridge,xx,edge-4,3,5);
      rect(c,j%2?gold:p.tile,xx,edge+1,3,2);
    }
    rect(c,DARK,x-r+2,floor-4,2*r-3,5);
    rect(c,p.plank,x-r+2,floor-3,2*r-4,2);
    for(let j=0;j<4;j++)oval(c,j%2?'#ed9043':'#bade8b',x-7+j*4,floor-5,2,1);
  }
  if(i===2){
    rect(c,'#d8f4ff',x-r-1,top-1,r+1);
    for(let j=0;j<6;j++)rect(c,'#aac6ed',x-r+j*4,top,1,2+(j%3));
  }
  rect(c,DARK,a-1,y-1,2*r+3);
  halo(c,x-6,top+6,10,'#ff8333',.23);
}

function oven(c:Ctx,x:number){
  for(let j=0;j<2;j++){
    const u=x+j*14,h=j?29:43,r=j?9:13;
    for(let k=0;k<h;k++){
      const f=k/h,b=R(4+(r-4)*(1-Math.min(1,f**1.5))**1.45);
      rect(c,DARK,u-b-1,-k,2*b+3);
      rect(c,'#723339',u-b,-k,2*b+1);
      rect(c,k%4?'#ae4e36':'#783538',u-b,-k,b+1);
      rect(c,'#ed8751',u-b+1,-k,1+(k%4===2?1:0));
      if(k%3===0)rect(c,'#9c463a',u+2,-k,b-2);
      if(k%9===5)rect(c,DARK,u-b-1,-k,2*b+3);
    }
    rect(c,DARK,u-6,-h-2,13,4);rect(c,brass,u-5,-h-2,11,2);
    rect(c,'#ffab54',u-4,-h-2,7);
    oval(c,DARK,u,-8,6);
    rect(c,DARK,u-6,-8,13,8);
    oval(c,'#e4562e',u,-7,4);
    rect(c,'#db5131',u-4,-7,9,6);rect(c,gold,u-3,-6,7,4);
    for(let f=-1;f<=1;f++)rect(c,DARK,u+f*2,-10,1,8);
  }
}

function loft(c:Ctx,i:number){
  const x=30;
  if(i===2){
    poly(c,DARK,[[x-14,-16],[x-7,-57],[x+8,-57],[x+14,-16]]);
    poly(c,'#4b5271',[[x-12,-16],[x-6,-55],[x+6,-55],[x+12,-16]]);
    for(let j=0;j<9;j++)rect(c,'#8087a2',x-8-j*.5,-55+j*4,10+j);
    window(c,x-4,-44,7,10);
    rect(c,DARK,x-11,-49,23,3);rect(c,gold,x-10,-49,11);
    roof(c,i,x,-55,10,9,4);
    rect(c,DARK,x-6,-59,13,2);
  } else if(i===3) {
    home(c,i,x,-10,12,36,4);
    oval(c,DARK,x,-48,14,14);oval(c,'#2e5964',x,-48,12);
    oval(c,'#4a9392',x-5,-51,5,8);line(c,gold,x-2,-60,x+3,-46);
    rect(c,DARK,x-15,-48,31,4);rect(c,gold,x-13,-48,26);
    line(c,DARK,x,-56,x+13,-67,5);line(c,brass,x,-56,x+13,-67,3);
    for(let h=0;h<4;h++){
      line(c,'#29485b',x-9+h*6,-55,x-6+h*5,-49);
      rect(c,'#90c2a4',x-9+h*6,-50,2);
    }
    rect(c,DARK,x-12,-45,25,6);
    rect(c,'#59657a',x-11,-44,23,3);
    for(let k=0;k<4;k++)rect(c,k%2?gold:LIGHT,x-9+k*6,-44,3,3);
    line(c,'#ebae64',x+3,-56,x+13,-65,2);
    line(c,'#d38959',x+8,-64,x+12,-60,2);
    line(c,'#dc7d4a',x+12,-67,x+16,-63,2);
    rect(c,LIGHT,x+14,-68,2,5);
  }else if(i===0){
    for(const m of [x-12,x+6]){
      rect(c,DARK,m,-58,2,51);rect(c,'#bd7d50',m,-56,1,45);
      line(c,DARK,m-12,-46,m+11,-46);
      poly(c,'#acd9c1',[[m,-44],[m+9,-44],[m+6,-31],[m-2,-32]]);
      rope(c,'#d48854',[m-5,-47],[m+6,-32],5);
      rect(c,'#ce5d3c',m,-58,9,4);rect(c,LIGHT,m+1,-57,5);
      for(let k=0;k<4;k++)line(c,'#6ba29f',m+k*2,-43,m-2+k*2,-32);
      line(c,'#489697',m-2,-37,m+8,-37);
      rect(c,'#c27e54',m-11,-44,21);
    }
  }else{
    home(c,i,x,-14,11,33,13,1);
    rect(c,DARK,x-5,-51,11,12);
    window(c,x-3,-49,7,8);
    rect(c,DARK,x+8,-62,2,39);rect(c,LIGHT,x+8,-62,1,16);
    rect(c,'#ee6344',x+10,-62,9,5);
  }
}

function spire(c:Ctx,i:number){
  const x=bellX[i],y=bellY[i],p=colours[i];
  rect(c,DARK,x-10,y+5,21,-y-4);
  rect(c,p.timber,x-9,y+5,19,-y-5);
  rect(c,p.plank,x-8,y+5,10,-y-5);
  for(let k=0;k<4;k++)rect(c,p.wall,x-8,y+10+k*7,10);
  for(const xx of [x-8,x+7]){
    rect(c,'#8f5b4b',xx,y+7,2,-y-9);
    rect(c,'#ffb86b',xx,y+9,1,9);
  }
  rect(c,DARK,x-9,y-8,19,16);
  for(const u of [-9,7]){rect(c,brass,x+u,y-9,3,19);rect(c,gold,x+u,y-9,1,18);}
  rect(c,DARK,x-11,y+8,23,3);rect(c,gold,x-10,y+8,21);
  roof(c,i,x,y-8,12,12,1);
  rect(c,DARK,x,y-27,1,8);star(c,LIGHT,x,y-26,2);
  for(const side of [-1,1]){
    const xx=x+side*9;
    rect(c,DARK,xx-1,y-6,3,15);
    rect(c,p.ridge,xx,y-6,1,14);
    rect(c,'#f9af67',xx-1,y+4,3,2);
    line(c,p.ridge,x+side*7,y-2,x+side*2,y-7);
  }
  oval(c,'#f59539',x,y-1,4,6);rect(c,gold,x-5,y+2,11,3);
  rect(c,LIGHT,x-4,y+2,8);rect(c,LIGHT,x-2,y-4,2,5);
  rect(c,'#8d4233',x-4,y+1,9);
  rect(c,'#c56438',x+2,y-3,2,4);rect(c,LIGHT,x-3,y-3,2,4);
  rect(c,'#e08c39',x-1,y+5,3,2);
  if(i===3){
    oval(c,DARK,x,y+21,11);oval(c,'#ffd278',x,y+21,10);oval(c,'#49394b',x,y+21,8);
    for(let j=0;j<12;j++)rect(c,LIGHT,x+Math.cos(j*Math.PI/6)*7,y+21+Math.sin(j*Math.PI/6)*7);
  } else window(c,x-4,y+13,9,11);
}

export function townHouse(i:number,level:number,visits:number){
  const c=surface(116,119);
  c.translate(58,115);
  if(level>=5)spire(c,i);
  if(level>=4)loft(c,i);
  if(level>=3)home(c,i,0,0,14,i===2?35:36,i===2?15:9,1);
  if(level>=1){
    if(i===1)oven(c,-29);
    else home(c,i,-27,0,13,i===0?26:23,i===2?15:9);
  }
  if(level>=2)home(c,i,23,0,14,22,i===2?12:7,2);
  // The watchman's shelter survives every recast.
  const x=visits?-43:-31;
  rect(c,DARK,x-5,-17,11,18);
  rect(c,'#544353',x-4,-13,9,13);
  if(visits)window(c,x-2,-12,5,5);
  roof(c,i,x,-15,7,4,2);
  rect(c,DARK,x-2,-4,5,4);
  if(!visits){
    for(let j=0;j<6;j++){
      rect(c,DARK,-19+j*8,-11+j%3*2,4,11);
      rect(c,'#675464',-18+j*8,-10+j%3*2,2,10);
    }
    line(c,'#b47a64',-18,-7,25,-5);
    rect(c,DARK,-3,-16,14,14);
    oval(c,'#877166',4,-12,4,4);
    rect(c,DARK,2,-13,5,5);
    rect(c,'#c59b67',0,-10,9,7);
    rect(c,DARK,4,-8,1,3);
  }else{
    for(let j=0;j<3;j++){
      const xx=42-j*6;
      rect(c,DARK,xx-3,-6,7,6);rect(c,'#825043',xx-2,-5,5,4);rect(c,gold,xx-2,-5,5);
    }
    const tint=districts[i].color;
    rect(c,DARK,-43,-39,2,24);
    rect(c,'#d79962',-43,-38,1,19);
    rect(c,LIGHT,-43,-40,2,2);
    for(let j=0;j<visits;j++){
      const y=-37+5*j;
      poly(c,tint,[[-42,y],[-32,y+1],[-42,y+4]]);
      rect(c,DARK,-41,y+1,2);
    }
  }
  return c.canvas;
}
