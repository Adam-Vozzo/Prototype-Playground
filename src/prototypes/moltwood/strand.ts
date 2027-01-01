import { Brush } from './ink.ts';
import { cell, HEIGHT, random, WIDTH } from './world.ts';
import type { Land, Prop } from './world.ts';

type Rand=()=>number;
export const littoral=[
  ['#c18c63','#d5a26e','#e3b67a','#eec385','#f3d198','#ffe7ad'],
  ['#64a993','#72b69a','#87c2a1','#a0cfa9','#aed5a8','#ccdeb3'],
  ['#bd735d','#cf8366','#de9876','#eda87e','#f8bc8e','#fbd39b'],
  ['#8a74a1','#9d88ac','#a693b9','#b899bf','#c7afc4','#dbbccc']
];
export const saltgrass=[
  ['#b87d59','#cf9666','#ffdc94','#fff1bc','#fff9ed'],
  ['#479984','#69aa86','#b8d99b','#d8e8a0','#fef8be'],
  ['#ad635c','#c67961','#ffc48d','#ffdc91','#fff3b8'],
  ['#714f89','#916990','#cbabd2','#ffcaeb','#abfbed']
];
export const lagoon=['#17598d','#186da1','#2089aa','#269fae','#35b4b2','#5fcdbc','#8fe0c7'];
const fronds=[
  ['#19394b','#185258','#1e7160','#248d5a','#44ac59','#71c251','#b5e368'],
  ['#183f55','#155762','#146969','#188c77','#29a67a','#57c685','#98e496'],
  ['#5e2940','#7b3544','#963644','#c94c41','#de7037','#f49b43','#ffd566'],
  ['#343865','#434373','#514584','#835795','#a868a6','#d786b3','#f9b8c2'],
];
const deep='#452942',hull='#734043',red='#9e5640',tawny='#ca7551',honey='#f1ae65';

/** Broken drift lines, beach glass and tiny ribbed cockles show where a
 * future wave can reach. No solid specks survive under the flood layer. */
export function drift(b:Brush,land:Land) {
  const rnd=random(land.seed^53429);
  for(let i=0;i<11500;i++){
    const x=Math.floor(rnd()*WIDTH),y=Math.floor(rnd()*HEIGHT);
    const k=cell(x,y),h=land.terrain[k];
    if(h<6||h>27)continue;
    const [shadow,dark,glint]=saltgrass[land.zones[k]];
    const len=rnd()*19+3;
    for(let j=0;j<len;j++){
      const xx=Math.round(x+len*(rnd()-.5)),yy=y+Math.round(1.1*Math.sin(xx*.19)+rnd()*4);
      if(land.terrain[cell(xx,yy)]<6)continue;
      b.dot(rnd()<.56?dark:glint,xx,yy);
    }
    if(rnd()<.08){
      b.oval(shadow,x,y+1,3,1);
      b.box(rnd()<.18?'#a1d1b6':'#ffe2b7',x-2,y-1,5,2);
      b.box('#fff1c5',x-1,y-2,3,1);
      b.dot(shadow,x-1,y); b.dot(shadow,x+1,y);
      b.dot('#ffffde',x-1,y-1);
    }
  }
}

function propRoot(b:Brush,x:number,y:number,foot:number,h:number,rear:boolean) {
  const side=Math.sign(foot-x),knee=x+(foot-x)*.50;
  const bend=y+(h-y)*.25;
  const path=[x,y,knee,bend,foot-side*3,h-8,foot,h];
  b.stroke(deep,rear?2:3,...path);
  b.stroke(rear?hull:red,rear?1:2,...path);
  b.stroke(rear?red:tawny,1,x-1,y,knee-1,bend-1,foot-side*3-1,h-8);
  if(!rear) {
    b.stroke(honey,1,knee-3*side,bend-2,knee,bend-1);
    b.line('#c78457',foot-2,h-2,foot+1,h-2);
    b.line('#dfdd9d',foot-side*2,h,foot+side*3,h);
  }
}
function canopyCloud(b:Brush,r:Rand,p:string[],cx:number,cy:number,w:number,h:number) {
  b.oval(p[0],cx,cy+1,w,h);
  for(let i=0;i<9;i++){
    const a=i*.7;
    b.oval(p[1],cx+Math.cos(a)*(w-4),cy+Math.sin(a)*(h-3),4+r()*2,3+r()*2);
  }
  // Stacked, irregular leaf facets with hard light on the sea-facing side.
  for(let tier=0;tier<4;tier++) {
    const base=tier+1,wide=w*(1-tier*.123),high=h*(1-tier*.145);
    const x=cx-tier*1.3,y=cy-tier*1.63;
    b.oval(p[base],x,y,wide,high);
    for(let i=0;i<18;i++) {
      const a=r()*Math.PI*2;
      const xx=x+Math.cos(a)*wide*.89,yy=y+Math.sin(a)*high*.91;
      const len=r()*4+2,light=Math.cos(a)+Math.sin(a)<-.1;
      b.oval(p[base],xx,yy,len,1.3+r()*1.5);
      if(light||r()<.18) {
        b.line(p[base+1],xx-len*.76,yy,xx,yy-1,2);
        b.line(p[base+1],xx,yy-1,xx+2,yy);
        if(tier===3&&r()<.73)b.box(p[6],xx-2,yy-2,2,1);
      }
    }
  }
  for(let i=0;i<w;i++) {
    const x=cx-w*.76+r()*w*1.4,y=cy-h+r()*h*.9;
    b.line(r()<.24?p[6]:p[5],x-2,y+1,x+1,y);
    if(r()<.5)b.box(p[3],x,y+3,2,1);
  }
}

function mangrove(b:Brush,r:Rand,p:string[],v:number,lean:number) {
  const split=v===1, tall=v===4;
  const root=tall?-23:-17,dx=tall?6:split?-7:-2,cy=tall?-55:split?-39:-44;
  for(const foot of [-17,3,17])propRoot(b,dx,root-1-r()*8,foot+r()*5,-3,true);
  b.stroke(deep,12,0,root,dx+1,root-9,dx-1,cy+3);
  b.stroke(hull,9,-1,root,dx,root-10,dx-1,cy+2);
  b.stroke(red,6,-2,root-3,dx-1,root-10,dx-2,cy+2);
  b.stroke(tawny,2,-3,root-4,dx-2,root-10,dx-4,cy+1);
  for(const s of [-1,1]) {
    const bx=dx+s*18+lean;
    b.stroke(deep,7,dx,root-7,bx-s*6,root-12,bx,cy);
    b.stroke(red,4,dx-1,root-8,bx-s*6,root-13,bx,cy);
    b.line(tawny,dx-1,root-10,bx-s*6,root-15);
    propRoot(b,bx-s*10,root-10,s*(21+r()*9),0,true);
    if(tall||s>0) {
      b.line(hull,bx-2,cy+4,bx-1,-12);
      b.line(red,bx-3,cy+4,bx-2,-15);
    }
  }
  for(const foot of [-22,23,-8,7])propRoot(b,dx*.55,root+r()*3,foot+r()*4-2,r()*2,false);
  for(const foot of [-23,-10,7,19]){
    const y=Math.round(Math.sin(foot*1.5));
    b.line(hull,foot,y,foot-2,y-5);
    b.line(hull,foot,y,foot+2,y-4);
    b.dot(tawny,foot+2,y-4);
  }
  b.ox+=lean;
  canopyCloud(b,r,p,-15,cy+(split?3:tall?13:8),tall?10:14,split?11:8);
  canopyCloud(b,r,p,tall?13:17,cy+(split?14:tall?-1:7),split?10:15,tall?12:8);
  canopyCloud(b,r,p,dx,cy-(tall?8:3),tall?14:19,tall?12:10);
  if(split)canopyCloud(b,r,p,7,cy+4,12,8);
  if(tall)canopyCloud(b,r,p,-5,cy+5,14,8);
  for(let i=0;i<(tall?13:7);i++) {
    const xx=(r()-.5)*43,yy=cy+8+r()*6;
    if(i%3===0){
      b.line(p[1],xx,yy-4,xx-1,yy+7);
      b.line('#aacf7d',xx-1,yy+3,xx-1,yy+6);
      b.dot('#fce584',xx-1,yy+7);
    }else{
      b.oval(p[2],xx,yy,2,1);b.dot('#ffe480',xx-1,yy);
    }
  }
  b.ox-=lean;
}

function seaFan(b:Brush,r:Rand,x:number,y:number,high:number,cool:boolean) {
  const p=cool?['#414a75','#765da1','#b38ac2','#ffcfe6']:['#80394d','#c55759','#f18671','#ffc197'];
  for(const h of [0,1]){
    for(const side of [-1,1]){
      for(let i=1;i<=3;i++) {
        const end=side*(high*.31*i+x),top=y-high*(1.06-.235*i);
        const limb=[x,y,x+side*i,y-4,end-side*4,top+6,end,top];
        b.stroke(p[h],h?2:3,...limb);
        b.stroke(p[h+1],1,end-side*4,top+6,end,top);
        b.stroke(p[h+1],2,end-side*4,top+4,end-side*4,top-1);
        b.dot(p[3],end-side*4,top-2);b.dot(p[3],end,top);
        if(h && r()<.6)b.dot(p[2],end-1,top+2);
      }
    }
  }
  b.line(p[0],x,y,x,y-high-1,3);b.line(p[2],x,y-1,x,y-high);b.dot(p[3],x,y-high-1);
}
function clump(b:Brush,r:Rand,p:string[],x:number,y:number,wide:number) {
  for(const s of [-1,1])for(let i=0;i<6;i++) {
    const k=(i+.5)/6,dx=x+s*wide*k,dy=y-wide*.67*(1-k*k)-r()*4;
    b.line(p[1],x,y,dx,dy,3);
    b.line(p[i%2?3:4],x,y-1,dx,dy);
    b.line(p[5],dx,dy+1,dx-s,dy+2);
    if(r()<.25)b.dot(p[6],dx,dy-1);
  }
}
function driftwood(b:Brush,r:Rand,v:number) {
  const s=v%2?-1:1;
  b.stroke('#765056',6,-17*s,-2,0,-5,9*s,-4,19*s,-9);
  b.stroke('#c08564',4,-17*s,-3,0,-6,9*s,-5,19*s,-10);
  b.stroke('#e6b981',2,-17*s,-4,0,-7,9*s,-6,19*s,-11);
  b.stroke('#eebc89',3,-4*s,-5,-11*s,-9,-11*s,-14);
  b.stroke('#8f645c',2,9*s,-3,16*s,-3,21*s,-5);
  b.stroke('#fff2c4',1,-16*s,-5,0,-8,8*s,-7);
  for(let i=0;i<8;i++) {
    const x=(r()-.5)*32;
    b.dot(r()<.45?'#936a58':'#fce5ad',x,-3-r()*3);
  }
}


function screwPine(b:Brush,r:Rand,p:string[],v:number,lean:number) {
  const wind=v===0?-1:1;
  const main=v===0?-54:-45;
  for(const foot of [-13,-8,-1,6,11]){
    b.stroke(deep,4,0,-19,foot*.6,-9,foot,0);
    b.stroke(hull,2,0,-19,foot*.6,-9,foot,0);
    b.stroke(tawny,1,-2,-19,foot*.6-1,-9,foot-1,0);
  }
  b.stroke(deep,9,0,-15,wind*3,-30,wind*9,main-2);
  b.stroke(red,6,-1,-15,wind*3-1,-30,wind*9-1,main);
  b.stroke(honey,2,-2,-15,wind*3-2,-30,wind*9-2,main);
  for(let y=-16;y>=main+4;y-=5) b.line(hull,wind*(-y-16)*.2-3,y-1,wind*(-y-16)*.2+2,y);
  for(const s of [-1,1]){
    b.stroke(deep,6,wind*2,-26,s*13,-30,s*17,main+6);
    b.stroke(red,4,wind*2,-26,s*13,-30,s*17,main+6);
    b.stroke(honey,1,wind*2-1,-27,s*13-1,-31,s*16,main+6);
  }
  b.ox+=lean;
  for(const [x,y,n] of [[-wind*16,main+8,16],[wind*17,main+12,13],[wind*5,main,20]]){
    b.oval(p[0],x,y+1,n*.62,4);
    for(let i=0;i<14;i++){
      const dx=x+(r()-.5)*n*1.4;
      b.stroke(i%2?hull:p[1],1,dx,y,dx-1,y+5,dx+wind*r()*3,y+5+r()*6);
    }
    // Arching blades turn down from a crowded rosette. A few bare ribs
    // and a lighter seam on the upwind edge keep the tips apart.
    for(let tier=0;tier<3;tier++)for(let i=-6;i<=6;i++){
      const side=i<0?-1:1,k=Math.abs(i)/6;
      const base=x+i*.58,drop=y+tier;
      const reach=(.67+r()*.58)*n*(1-.14*tier);
      const peak=drop-reach*(1-k*.52),u=base+side*k*reach*.67+wind*(v===0?4:1);
      const end=peak+Math.max(.18,k)*reach*(r()*.67+.23);
      const tip=Math.max(-39,Math.min(39,u+side*(2+5*k)+wind*1.4));
      const lit=Math.min(5,2+tier+(i<0?1:0)+(r()<.25?1:0));
      b.poly(p[lit-2],base-1,drop,u-1,peak,tip,end,u+1,peak+3,base+2,drop);
      b.stroke(p[lit-1],2,base,drop-1,u,peak+1,tip-side,end-1);
      b.stroke(p[lit],1,base-1,drop*.78+peak*.22,u,peak,tip,end);
      if(i<2)b.line(p[lit+1],u-1,peak+1,u-2,peak+4);
    }
    if(v===3){
      b.oval(deep,x-1,y+5,3,5);b.oval('#e78525',x-1,y+4,2,4);
      b.line('#ffde64',x-2,y+2,x-2,y+5);
      b.line(hull,x-3,y+5,x,y+6);
    }
  }
  b.ox-=lean;
}

const coastTrees=[
  ['palm','mangroves','fan','screw','perch'],
  ['screw','mangroves','cypress','roots','spire'],
  ['fan','stack','roots','perch','stacklet'],
  ['spire','willow','perch','cypress','bells']
];
export function shoreProp(prop:Prop,lean:number,mirror=false) {
  const {variant:v,biome:z,type}=prop;
  const r=random(3541+z*455+v*127),p=fronds[z];
  const b=new Brush(92,94,46,87);
  if(type==='tree'||type==='fungus') {
    const tree=coastTrees[z][v];
    if(mirror)lean=-lean;
    if(tree==='screw')screwPine(b,r,p,v,lean);
    else if(tree==='palm'||tree==='fan')palm(b,r,p,lean,tree==='palm');
    else if(tree==='bells'){
      roostTree(b,r,p,lean,true);
      b.ox+=lean;
      canopyCloud(b,r,p,4,-62,9,7);
      for(const side of [-1,1]) {
        const x=side*24;
        b.stroke('#764883',3,x,-39,x+3*side,-16,x+4*side,-8);
        b.oval('#b7679f',x+4*side,-8,4,6);b.oval('#db8cba',x+4*side,-9,3,4);
        b.box('#ffe9bf',x+4*side-2,-9,2,3);
        b.line('#fcdae1',x+4*side,-5,x+4*side,-3);
      }
      b.ox-=lean;
    }
    else if(tree==='perch'||tree==='willow')roostTree(b,r,p,lean,tree==='willow');
    else if(tree==='stack'||tree==='stacklet')stack(b,r,p,lean,tree==='stack');
    else if(tree==='cypress'||tree==='spire')cypress(b,r,p,lean,tree==='spire');
    else mangrove(b,r,p,v,lean);
    b.outline(p[0]);
    if(mirror)for(let i=0;i<b.h;i++)b.data.subarray(i*b.w,(i+1)*b.w).reverse();
  } else if(type==='log') {
    driftwood(b,r,v);
    clump(b,r,p,-14,0,7);
    b.outline(hull);
  } else if(type==='shrub') {
    if(v%2===0) {
      clump(b,r,p,-6,-1,10);clump(b,r,p,5,0,14);
      clump(b,r,p,-4,1,8);
    } else {
      canopyCloud(b,r,p,0,-6,11,5);
      clump(b,r,p,8,0,8);clump(b,r,p,-13,0,7);
    }
    b.outline(p[0]);
  } else if(type==='reeds') {
    if(v===1)seaFan(b,r,0,0,13,z===3);
    else{
      clump(b,r,p,-4,0,7+r()*5);
      clump(b,r,p,4,0,6);
      for(let i=0;i<4;i++) {
        const x=r()*12-6,t=-9-r()*5;
        b.line(p[1],x+1,-2,x,t);
        b.box(z===2?'#f5c66b':'#fcacc3',x-1,t-3,2,5);
        b.dot('#ffefba',x-1,t-3);
      }
    }
    b.box('#a2ebc0',-9,0,8,1);b.box('#d4f1cf',2,1,5,1);
  } else if(type==='lily') {
    if(v===1||v===4)seaFan(b,r,0,1,8+v*1.25,z===3||v===1);
    else {
      b.oval('#267b8c',-2,1,8,2);
      for(let i=0;i<6;i++) {
        const x=(r()-.5)*17,h=1+r()*4;
        b.oval('#326c87',x,-h+1,3,h);
        b.oval('#508399',x,-h-1,3,1);
        b.box('#7ccebf',x-2,-h-2,3,1);
        b.dot('#a9efcd',x-2,-h-2);
      }
    }
    b.box('#62c3b7',-9,1,6,1);b.box('#a4e7d4',1,1,6,1);
  } else {
    for(let i=0;i<4;i++){
      const x=(r()-.5)*15,s=r()*3+3;
      b.oval('#785560',x,-2,s,s*.7);
      b.oval('#be8072',x-1,-3,s*.86,s*.6);
      b.box('#f1b17d',x-2,-4-s*.4,3,2);
      b.dot('#ffda96',x-2,-4-s*.4);
    }
  }
  return b.finish();
}


/** Sparse light between palm leaflets projects a fan on the sand. */
function palm(b:Brush,r:Rand,p:string[],lean:number,high:boolean) {
  const n=high?16:12;
  const tip=high?-14:13;
  const height=high?54:40;
  for(let i=0;i<=n;i++){
    const t=i/n,x=tip*t*(2-t)+ (high?9:-7)*t*t+lean*t;
    const y=-height*t;
    const w=Math.round(5.6-t*3.2);
    b.oval(deep,x,y,w+1,3);
    b.oval(hull,x,y,w,3);
    b.oval(i%3?tawny:red,x-1,y,w-1,2);
    b.box(honey,x-w+1,y,2,1);
  }
  clump(b,r,p,-5,0,7);
  const dx=tip+(high?9:-7)+lean,y=-height;
  for(let layer=0;layer<2;layer++)for(const side of [-1,1])for(const branch of [0,1,2]){
    const w=branch===1?28:branch===2?15:22;
    const peak=branch===1?10:branch===2?22:1;
    const drop=branch===1?17:branch===2?18:19;
    let x0=dx,y0=y;
    const length=w*(.83+r()*.21);
    const color=2+layer+(side<0?1:0);
    for(let i=1;i<=16;i++) {
      const t=i/16;
      const x1=dx+side*(length*t+Math.sin(t*Math.PI)*4);
      const y1=y-peak*Math.sin(1.97*t)+drop*t*t-layer*2+r()*.4;
      const fray=Math.sin(t*Math.PI);
      if(i%4!==1||i<4) {
        const tipX=x1+side*2,tipY=y1+Math.round(fray*(3+4*r())+1);
        b.poly(p[color-1],x0,y0,x1,y1,tipX,tipY,tipX-side*2,tipY-3);
        b.line(p[color],x1,y1,tipX,tipY);
        if(i%2===0)b.line(p[color+1],x1,y1,tipX,tipY-3);
      }
      b.line(p[color+1],x0,y0,x1,y1);
      if(i<10&&side<0)b.line(p[color+2],x0,y0-1,x1,y1-1);
      x0=x1;y0=y1;
    }
  }
  for(const s of [-1,1]){
    b.poly(p[2],dx,y,dx+s*8,y-10,dx+s*17,y-13,dx+s*26,y-10,dx+s*12,y-8);
    b.stroke(p[4],2,dx,y-1,dx+s*10,y-10,dx+s*18,y-12,dx+s*24,y-11);
    b.line(p[6],dx+s*9,y-11,dx+s*17,y-13);
    b.stroke(p[2],3,dx,y,dx+s*5,y-10,dx+s*3,y-21);
    b.stroke(p[5],1,dx,y-2,dx+s*4,y-10,dx+s*2,y-21);
  }
  for(const x of [-3,1,4]) {
    b.oval(hull,dx+x,y+4,3,4);
    b.oval('#bd832f',dx+x,y+3,2,3);
    b.box('#f8c458',dx+x-1,y+1,2,2);
  }
}

function roostTree(b:Brush,r:Rand,p:string[],lean:number,willow=false) {
  const tip=willow?-12:12,high=willow?-51:-43;
  b.poly(deep,-14,0,-6,-5,-3,-23,tip-4,high,tip+8,high,9,-21,6,-6,18,0);
  b.stroke(hull,10,1,-4,4,-22,tip,high);
  b.stroke(red,6,0,-3,1,-23,tip-2,high);
  b.stroke(tawny,2,-6,-2,-1,-9,-1,-23,tip-3,high);
  b.stroke(honey,1,-12,0,-6,-3,-4,-8);
  b.stroke(deep,6,2,-14,-8,-25,-19,-26,-28,-31);
  b.stroke(red,4,1,-15,-9,-26,-19,-27,-27,-31);
  b.stroke(tawny,1,1,-17,-9,-28,-19,-29,-28,-33);
  b.stroke(deep,3,-16,-25,-15,-19,-18,-16);
  b.stroke(hull,4,2,-21,17,-31,23,-33,28,-43);
  b.stroke(honey,1,1,-21,18,-32,23,-35,27,-42);
  b.oval(deep,3,-16,3,5);b.oval('#cf8c50',3,-13,2,1);
  for(const s of [-1,1])clump(b,r,p,s*10,0,5);
  b.ox+=lean;
  if(willow){
    for(let i=-3;i<=3;i++) {
      const x=i*8,y=high+Math.abs(i)*4;
      for(let j=0;j<3;j++){
        const length=13+r()*19;
        const dx=x+j*2;
        b.stroke(p[j+1],3,dx,y,dx-3,y+9,dx-2+lean,y+length*.77,dx+lean,y+length);
        b.stroke(p[j+2],1,dx-1,y,dx-3,y+11,dx+lean-1,y+length-2);
        if((j+i)%4===0) {
          b.oval('#623765',dx+lean,y+length,2,3);
          b.oval('#ed90ce',dx+lean,y+length,1,2);
          b.dot('#fff2be',dx+lean,y+length);
        }
      }
    }
    canopyCloud(b,r,p,-18,-46,11,9);
    canopyCloud(b,r,p,16,-45,15,9);
    canopyCloud(b,r,p,-2,-51,17,12);
  }else {
    canopyCloud(b,r,p,22,-37,12,7);
    canopyCloud(b,r,p,6,-42,16,9);
    canopyCloud(b,r,p,17,-51,10,7);
    clump(b,r,p,-23,-30,5);
    // The small guest's feet and folded wing rest on the long, bare limb.
    b.ox-=lean;
    b.oval('#322741',-15,-35,5,4);
    b.oval('#fff0bf',-15,-35,4,3);
    b.oval('#384664',-12,-34,3,2);
    b.line('#496d88',-11,-34,-7,-30,2);
    b.oval('#354862',-17,-39,4,3);b.oval('#fff6dc',-18,-39,3,2);
    b.dot('#291d3d',-19,-39);b.line('#ee943c',-21,-38,-25,-37);
    b.ox+=lean;
  }
  b.ox-=lean;
}

/** Local sandstone wears in horizontal courses with a tiny fringe of grass. */
function stack(b:Brush,r:Rand,p:string[],lean:number,tall:boolean) {
  const layers=tall?6:4;
  let top=0,cx=0;
  const side=tall?-1:1;
  b.poly('#803448',-20,0,-15,-13,-15+side*5,-27,side*10-6,tall?-39:-26,side*9+11,tall?-42:-31,16,-19,19,-4,19,0);
  b.poly('#b95840',-17,-2,-13,-17,-9+side*5,-24,-4+side*6,tall?-36:-26,7,-16,6,-1);
  for(let i=0;i<layers;i++) {
    const w=Math.round(18-1.8*i+r()*6),h=Math.round(4+6*r());
    cx=Math.round(3*Math.sin(1.78*i)+i*(tall?-1.3:1.7));
    const l=cx-w,rt=cx+w,y=top-h;
    b.poly('#6d344b',l-1,top-1,l+3,y,rt-6,y,rt+1,top-2,rt-2,top,l+3,top);
    b.poly('#a44d4a',l,top-2,l+3,y,rt-7,y,rt-3,top-2);
    b.poly('#ce6146',l,top-3,l+3,y,cx+2,y,cx-4,top-3);
    b.line('#ed9154',l+1,top-3,l+4,y,2);
    b.oval(i===layers-1?'#f3a956':'#d87747',cx-1,y,w-4,2);
    b.line('#ffca74',l+5,y-1,cx-2,y-2);
    if(i%2===0)b.stroke('#7d3c45',2,cx-3,top-3,cx,top-6,cx-2,y);
    b.line('#af523f',rt-4,top-3,rt-8,y,3);
    b.line('#d8784a',l+2,top-2,l+6,y-2,2);
    top=y+1;
  }
  clump(b,r,p,cx+lean,top,11);
  if(tall) {
    b.stroke('#543543',4,cx,top,cx+6,top-10,cx+4+lean,top-18);
    canopyCloud(b,r,p,cx+5+lean,top-18,11,6);
  } else {
    clump(b,r,p,cx-7,top,6);
    seaFan(b,r,0,top,16,false);
  }
  clump(b,r,p,13,0,8);
  clump(b,r,p,-15,1,7);
  if(tall){
    b.poly('#78304b',-14,-1,-18,-9,-15,-16,-7,-11,-4,-6,-3,-1);
    b.poly('#c55e48',-13,-2,-16,-10,-15,-15,-10,-11,-9,-6,-9,-2);
    b.line('#fa995f',-16,-11,-14,-13,2);
  }
}

function cypress(b:Brush,r:Rand,p:string[],lean:number,high:boolean) {
  const crown=high?-65:-47;
  b.poly(deep,-13,0,-7,-11,-4,-39,1,crown,6,-37,8,-10,15,0);
  b.poly(red,-9,-1,-5,-12,-3,-42,1,crown,2,-28,5,-1);
  for(const x of [-11,-5,1,7]){
    b.stroke(tawny,2,x,0,x*.4,-14,x*.23,-24);
    b.dot(honey,x-1,0);
  }
  for(const x of [-19,-15,14,21]){
    const top=-3-r()*8;
    b.poly(hull,x-2,0,x-1,top,x+1,top+1,x+2,0);
    b.line(tawny,x-1,-1,x-1,top+1);
  }
  for(let i=0;i<4;i++) {
    const side=(i%2)?1:-1,dx=side*(14-i*2.2),y=-14+i*(crown+16)/5;
    b.stroke(deep,4,0,y,dx,y-7,dx+side*5,y-13);
    b.line(tawny,0,y-1,dx,y-8);
    canopyCloud(b,r,p,dx+lean,y-11,11-i,5+i*.62);
    for(let j=0;j<4;j++) {
      const x=dx+lean+r()*8-4;
      b.line(p[1],x,y-9,x,y+r()*4);
      b.dot(p[5],x,y-1);
    }
  }
  canopyCloud(b,r,p,lean,crown+2,9,10);
}

