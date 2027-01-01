import { DARK, LIGHT, R, band, halo, line, oval, poly, rect, rope, star, surface, type Ctx } from './ink.ts';
import { random } from './world.ts';
import { lampFlight, portChange, type Voyage } from './voyage.ts';

type Rand=()=>number;
const SKY=320, W=1536;
const weather=[
  {top:'#0b112d',dusk:'#213d62',rim:'#4b9eac',mist:'#f1ca97',far:'#496b85',near:'#204361',void:'#0a1730',light:'#aaffeb',dark:'#203557'},
  {top:'#0d0e2b',dusk:'#252253',rim:'#514580',mist:'#f090a7',far:'#584678',near:'#302957',void:'#130f2c',light:'#d7c9ff',dark:'#291d48'},
  {top:'#230f32',dusk:'#5a305b',rim:'#b85675',mist:'#ffd082',far:'#975577',near:'#542c52',void:'#200f2b',light:'#ffd683',dark:'#512343'},
];

function cloud(c:Ctx,x:number,y:number,w:number,h:number,color:string,shadow:string,rng:Rand) {
  for(let i=0;i<29;i++){
    const dx=(rng()-.5)*w;
    const rx=(.03+rng()*.19)*w,ry=(.2+rng()*.8)*h*(1-Math.abs(dx/w)*1.7);
    oval(c,color,x+dx,y-ry*.68,rx,ry);
    oval(c,shadow,x+dx-2,y-ry*.31,rx,ry*.65);
  }
  for(let i=0;i<12;i++){
    rect(c,shadow,x+(rng()-.67)*w,y+rng()*4,w*(.13+rng()*.26),1+rng());
  }
}

function backdrop(id:number) {
  const c=surface(W,SKY*2),rng=random(4261+id*317),p=weather[id];
  c.translate(0,SKY);
  band(c,-SKY,SKY,[[0,p.top],[.31,p.top],[.43,p.dusk],[.529,p.rim],[.60,p.mist],[.68,p.near],[.88,p.void],[1,p.top]],0,W);
  for(let i=0;i<2300;i++){
    const x=rng()*W,y=rng()*(SKY+44)-SKY;
    c.globalAlpha=.12+.62*rng();
    star(c,p.light,x,y,rng()>.958?1:0);
  }
  for(let i=0;i<90;i++) {
    const x=rng()*W,y=rng()*196-117;
    c.globalAlpha=.09+.13*rng();
    cloud(c,x,y,27+rng()*162,2+rng()*10,y<0?p.rim:p.mist,p.dusk,rng);
  }
  c.globalAlpha=1;
  // A chain of narrow volcanic plugs breaks the glowing line of the horizon.
  for(let i=0;i<92;i++) {
    const x=W*rng(),w=6+24*rng(),y=9+60*rng();
    c.globalAlpha=.26+.43*rng();
    for(let a=-w;a<w;a++){
      const h=R(y+(55-y)*Math.min(1,(Math.abs(a/w))**.83)+rng()*4);
      rect(c,p.far,x+a,h,1,146-h);
      if(a<0 && rng()<.46)rect(c,p.mist,x+a,h,1,rng()*3);
    }
  }
  c.globalAlpha=1;
  band(c,35,150,[[0,p.mist+'00'],[.3,p.mist+'59'],[.54,p.far],[1,p.dark]],0,W);
  for(let i=0;i<27;i++) {
    const x=W*rng(), w=17+rng()*54,y=54+rng()*62;
    const rise=4+rng()*13;
    oval(c,p.near,x,y,w,rise);
    // Little silhouettes break up the unlit rock. Only a few warm panes
    // show through the mist, keeping the working deck in the foreground.
    const roof=R(y-rise+2);
    for(let j=0;j<8;j++){
      const xx=R(x+Math.sin(j*7.31)*w*.58);
      const h=R(3+3*Math.sin(j*2.21+i)+4*(j%2));
      if(id===2){
        rect(c,p.near,xx,roof-h,2,h+2);
        oval(c,p.near,xx,roof-h,5+h*.48,4+h*.41);
        rect(c,p.far,xx-2,roof-h*1.32,4,1);
      }else{
        rect(c,p.near,xx-3,roof-h,7,h+2);
        poly(c,p.near,[[xx-5,roof-h],[xx,roof-h-(id?6:3)],[xx+5,roof-h]]);
        if(j%4===1)rect(c,p.far,xx,roof-h-6,1,4);
        if(j%3===1)rect(c,p.mist,xx-1,roof-h+2,1,2);
      }
    }
    for(let j=-w;j<=w;j++) {
      const h=(1-Math.abs(j/w))**1.85*(55+39*Math.sin(j*.3))+rng()*22;
      rect(c,p.near,x+j,y,1,h);
      if(rng()>.93)rect(c,p.dark,x+j,y+2,1,h*.71);
    }
    if(i%4===1){
      c.globalAlpha=.64;
      rect(c,p.rim,x,y,1,84);
      rect(c,p.far,x-1,y,1,74);
      c.globalAlpha=1;
    }
  }
  for(let i=0;i<49;i++){
    const x=W*rng(),y=114+144*rng();
    c.globalAlpha=.16+rng()*.51;
    cloud(c,x,y,70+175*rng(),3+18*rng(),p.near,p.dark,rng);
  }
  c.globalAlpha=1;
  band(c,108,SKY,[[0,p.void+'00'],[.55,p.void],[1,p.top]],0,W);
  return c.canvas;
}

function ocean(c:Ctx,x:number,y:number,id:number,r:number) {
  const p=weather[id];
  halo(c,x,y,r*2.1,p.light,.59);
  if(id===0) {
    oval(c,'#8ed9de',x,y,r+1);
    oval(c,'#bbf6e6',x,y-1,r);
    const rng=random(9382);
    for(let i=0;i<19;i++){
      const a=rng()*6.28,d=rng()*r*.79;
      oval(c,'#97dce0',x+Math.cos(a)*d,y+Math.sin(a)*d,1+rng()*r*.19,1+rng()*r*.09);
    }
    // Ice dust above the limb catches the light. Only part of the ring
    // crosses the disk, so that the tilt reads in a handful of pixels.
    for(let a=-r*1.83;a<r*1.83;a++){
      const h=Math.sqrt(Math.max(0,1-(a/(r*1.83))**2))*r*.29;
      rect(c,'#72cbd6',x+a,y-a*.25+h,1,2);
      rect(c,'#d3ffdf',x+a,y-a*.25+h);
      if(Math.abs(a)>r*.9)rect(c,'#81c8d4',x+a,y-a*.25-h);
    }
  } else if(id===1) {
    oval(c,'#e7b9ed',x,y,r+1);
    oval(c,'#392f64',x-3,y-2,r);
  } else {
    oval(c,'#ffcb75',x,y,r+1);
    oval(c,'#ffe58c',x,y-1,r);
    for(let i=0;i<5;i++)rect(c,'#fcab66',x-r*.84+i*1.3,y+r*.54+3*i,r*1.5-i*3,2);
  }
}

function tree(c:Ctx,x:number,y:number,seed:number) {
  const rng=random(seed);
  const bark='#321d39';
  line(c,bark,x,y,x+6,y-23,6,2);
  line(c,'#793c52',x+1,y,x+6,y-24,2,1);
  for(let i=0;i<16;i++){
    const a=i*2.81,len=30*rng()+8;
    const xx=x+3+Math.cos(a)*len,yy=y-24+Math.sin(a)*len*.45;
    line(c,bark,x+6,y-14,xx,yy,3);
    const radius=4+rng()*9;
    oval(c,'#542441',xx,yy,radius,1+radius*.68);
    oval(c,'#963551',xx-1,yy-2,radius-1,radius*.61);
    oval(c,'#ca4757',xx,yy-4,radius-1,radius*.46);
    for(let j=0;j<16;j++) {
      rect(c,j%3?'#ef7159':'#ffd479',xx+(rng()-.5)*radius*1.6,yy-5-rng()*radius*.29,2,1+rng());
    }
    if(i%3===2) {
      const d=5+13*rng();
      rect(c,'#6a2f44',xx,yy+1,1,d);
      oval(c,'#ff8839',xx,yy+d,2);
      rect(c,'#ffe896',xx,yy+d-1,1,2);
    }
  }
}

function vane(c:Ctx,x:number,y:number,r:number,t:number) {
  for(let i=0;i<5;i++){
    const a=i*1.2566+t,dx=Math.cos(a),dy=Math.sin(a);
    line(c,'#9a71ad',x,y,x+r*dx,y+r*dy);
    poly(c,'#59477b',[[x+dx*4,y+dy*4],[x+r*dx+dy*5,y+r*dy-dx*5],[x+r*dx,y+r*dy]]);
    line(c,'#f9bfd8',x+dx*4,y+dy*4,x+r*dx+dy*5,y+r*dy-dx*5);
    rect(c,'#eee0ff',x+r*dx,y+r*dy,2,2);
  }
  oval(c,DARK,x,y,3);
  oval(c,'#c8a6fb',x,y,2);
  rect(c,LIGHT,x,y);
}

function rock(id:number,leg:number) {
  const c=surface(152,196),p=weather[id],rng=random(57+id*18+leg*711);
  c.translate(76,80);
  const width=43+leg*3;
  for(let i=-width;i<=width;i++){
    const f=1-Math.abs(i/width),h=Math.max(5,Math.floor(84*f**1.14+Math.sin(i*.55)*9+rng()*7));
    rect(c,p.void,i,0,1,h+2);
    const mark=rng();
    rect(c,mark>.65?p.near:p.dark,i,1,1,h*(.2+rng()*.72));
    if(i%6===0)rect(c,p.far,i,5,1,h*.62);
    rect(c,p.dark,i,0,1,rng()*8);
    if(i%7===2)rect(c,p.rim,i,0,1,rng()*13);
    rect(c,p.near,i,0,1,3);
    rect(c,p.light,i,0);
  }
  for(let n=0;n<21;n++){
    const x=(rng()-.5)*width*2.3,y=rng()*13+36;
    poly(c,p.dark,[[x,y],[x+2,y-2],[x+5,y],[x+2,y+8]]);
  }
  if(id===2)tree(c,-17,-2,71+leg);
  for(let i=0;i<5+leg;i++){
    const x=R(6+33*rng()),h=R(6+12*rng());
    rect(c,p.void,x-5,-h,11,h);
    rect(c,p.near,x-4,-h,7,h);
    poly(c,p.void,[[x-7,2-h],[x,-h-6],[x+8,2-h]]);
    line(c,p.rim,x-6,1-h,x,-h-6);
    for(let j=0;j<2;j++)rect(c,j?'#ff9259':'#ffdb89',x-3+j*4,3-h,2,4);
  }
  if(id===0){
    for(const [x,h] of [[-25,30],[-10,46],[10,14]]) {
      poly(c,p.near,[[x-4,0],[x-5,-h+6],[x,-h],[x+5,-h+8],[x+4,0]]);
      line(c,'#50c4c2',x-4,-h+7,x,-h);
      line(c,'#8ef4d6',x,-h,x+2,-h+18);
      rect(c,p.rim,x-3,-h+6,3,h-10);
    }
  }
  if(id===1){
    for(const [a,h] of [[-19,39],[12,28]]){
      for(let i=0;i<4;i++) {
        line(c,p.void,a-4,-h+i*10,a+4,-h+10+i*10,2);
        line(c,p.void,a+4,-h+i*10,a-4,-h+10+i*10,2);
      }
      rect(c,p.dark,a-5,-h,3,h); rect(c,p.dark,a+4,-h,3,h);
      rect(c,p.far,a-5,-h,1,h);
    }
  }
  for(let x=-44;x<44;x+=9){
    if(rng()<.47)oval(c,p.dark,x,-2,3+4*rng(),2+4*rng());
    for(let j=0;j<6;j++)rect(c,p.rim,x+8*rng(),-3,1,2);
  }
  rect(c,p.void,-19,-6,38,9);
  rect(c,p.dark,-18,-5,36,5);
  rect(c,p.rim,-17,-6,34);
  rect(c,p.void,-25,-1,50,5);
  rect(c,p.far,-24,0,48);
  halo(c,26,-9,19,'#ff9259',.31);
  return c.canvas;
}

function underpass(c:Ctx,v:Voyage,t:number){
  const width=c.canvas.width, h=c.canvas.height;
  if(h<358)return;
  const p=weather[v.index],x=Math.min(229,R(width*.4)),y=R(147+(h*.5-167)*.28);
  c.save();c.translate(0,y);
  for(const s of [-1,1]){
    const r=x*s;
    // The rock face and its buttresses must read in front of the dark
    // cloud bank, especially on the taller portrait aspect ratios.
    poly(c,p.dark,[[r-17,32],[r-9,12],[r-5,0],[r+5,0],[r+9,13],[r+18,34],[r+38,143],[r-37,143]]);
    poly(c,p.near,[[r-12,24],[r-4,3],[r+2,2],[r-6,76],[r-19,110]]);
    for(let i=0;i<12;i++){
      const a=R(r-20+i*3.5),depth=R(47+13*Math.sin(r+i*6.8));
      rect(c,i%3?p.void:p.near,a,depth,2,140-depth);
      if(i%4===2)rect(c,p.far,a,depth,1,8);
    }
    for(let i=0;i<9;i++)rect(c,i%4?p.dark:p.near,r-4+i,-2,1,24+i*3);
    rect(c,p.dark,r-9,-3,19,5);
    rect(c,p.far,r-8,-3,18);
    rect(c,p.dark,r-5,-12,11,9);
    rect(c,p.mist,r-3,-11,7,6);
    rect(c,p.void,r,-11,1,6);
    poly(c,p.void,[[r-10,-11],[r,-19],[r+10,-11]]);
    line(c,p.far,r-8,-12,r,-19);
    rect(c,p.rim,r,-20,1,2);
    halo(c,r,-7,25,'#ff9e42',.29);
    for(let i=0;i<4;i++){
      const k=i*15;
      rect(c,p.void,r-10-i*2,16+k,21+4*i,3);
      rect(c,p.near,r-8-i*2,16+k,17+i*4);
      for(let j=0;j<2;j++)rect(c,p.far,r-4+j*9,12+k,2,2);
    }
    rope(c,p.dark,[r,1],[s*(width/2+6),-12],6);
  }
  rope(c,p.void,[-x,0],[x,0],35);
  rope(c,p.near,[-x,1],[x,1],35);
  rope(c,p.void,[-x,6],[x,6],35);
  const f=.5-.485*Math.cos(t*.138+.81);
  for(let i=0;i<2;i++){
    const a=R((f-.5)*x*(i?2:-2)),b=R(140*f*(1-f))+6*i;
    rect(c,p.void,a-1,b,3,9);
    rect(c,p.void,a-10,b+8,21,12);
    rect(c,p.dark,a-9,b+9,19,9);
    for(let n=0;n<4;n++){
      rect(c,n%2?p.mist:p.rim,a-7+n*4,b+11,3,4);
      rect(c,p.light,a-7+n*4,b+11,2);
    }
    rect(c,p.rim,a-10,b+8,21,1);
    rect(c,p.near,a-6,b+19,13,2);
    halo(c,a,b+13,17,'#ffba63',.27);
  }
  c.restore();
}

function jelly(c:Ctx,x:number,y:number,t:number,n:number) {
  const r=R(7+Math.sin(t*2+n)*1.5);
  for(let i=0;i<4;i++) {
    const length=13+i*2;
    for(let k=0;k<length;k++) {
      rect(c,i%2?'#6ccbc6':'#449eac',x-4+3*i-k*.43+Math.sin(t*2.3+i+k*.37)*1.47,y+k);
    }
  }
  oval(c,'#3d7a9a',x,y,r,4);
  oval(c,'#64c6c7',x,y-2,r-1,5);
  oval(c,'#99e3d5',x,y-4,r-2,3);
  rect(c,'#e8ffda',x-2,y-6,4);
  rect(c,'#16546d',x+1,y-2,2,2);
  halo(c,x,y,16,'#85f0db',.22);
}

export class SkyIsles {
  private route=-1;
  private sky?:HTMLCanvasElement;
  private towns:HTMLCanvasElement[]=[];
  private layer?:HTMLCanvasElement;
  private prepare(id:number) {
    if(this.route===id)return;
    this.route=id;
    this.sky=backdrop(id);
    this.towns=[0,1,2].map(i=>rock(id,i));
    const c=surface(W,126),p=weather[id],rng=random(588+id);
    for(let i=0;i<24;i++){
      const x=rng()*W,y=rng()*77+21;
      c.globalAlpha=.2+rng()*.32;
      cloud(c,x,y,28+rng()*155,3+rng()*12,p.rim,p.near,rng);
    }
    this.layer=c.canvas;
  }

  // The island remains reachable on a narrow phone and the rigging can
  // still launch a light into the gap below the bow.
  berth(width:number){ return Math.min(201,R(width*.5-41)); }

  island(c:Ctx,id:number,leg:number,x:number,y:number,n:number,t:number) {
    c.save();c.translate(x,y);
    const p=weather[id];
    c.drawImage(this.towns[leg],-76,-80);
    if(id===0){
      const alpha=c.globalAlpha;
      for(const a of [-32,28]) {
        c.globalAlpha=alpha;
        rect(c,'#386684',a,2,4,91);
        for(let j=0;j<9;j++){
          const k=(j/9+t*.32)%1;
          c.globalAlpha=alpha*(1-k);
          rect(c,j%3?'#6de0e1':'#fffbd7',a+j%4,2+97*k*k,1,1+12*k);
        }
      }
      c.globalAlpha=alpha;
    }
    if(id===1){
      vane(c,-19,-39,19,t*1.1);
      vane(c,12,-28,12,-t*1.6);
    }
    const count=4+id;
    for(let i=0;i<count;i++){
      const a=R((i-(count-1)/2)*8);
      rect(c,DARK,a-3,-14,7,9);
      rect(c,i<n?'#ee6d32':'#3c3145',a-2,-13,5,6);
      rect(c,i<n?'#ffdb68':'#63526b',a-1,-13,3,5);
      rect(c,i<n?'#ffd875':'#766779',a-3,-15,7);
      if(i<n){
        star(c,'#fff9ae',a,-11,1);
        halo(c,a,-10,19,'#ff8848',.5);
      }
    }
    if(n>0){
      const f=n/count;
      if(id===0){
        halo(c,-10,-41,24,p.light,f*.56);
        star(c,p.light,-10,-46,1+R(2*f));
      }else if(id===1){
        halo(c,-19,-39,26,p.light,f*.52);
        halo(c,12,-28,19,p.light,f*.45);
      }else{
        for(let i=0;i<n;i++){
          const x=R(-18+16*Math.sin(i*1.78)),y=R(-27+7*Math.sin(i*3.95));
          star(c,p.light,x,y,1);
          halo(c,x,y,11,'#ff9851',.47);
        }
      }
      if(n===count)halo(c,0,-15,52,p.light,.41+Math.cos(3*t)*.06);
    }
    c.restore();
  }

  paint(c:Ctx,v:Voyage,t:number){
    const id=v.index;
    this.prepare(id);
    const w=c.canvas.width,p=weather[id];
    const layer=(img:HTMLCanvasElement,y:number,speed:number)=>{
      const start=Math.floor(-w*.5-(t*speed)%W);
      c.drawImage(img,start,y);
      if(start+W<w/2)c.drawImage(img,start+W,y);
    };
    layer(this.sky!,-SKY,.76);
    const moon=Math.min(183,R(w*.406));
    const rise=R(Math.max(0,Math.min(86,(c.canvas.height-265)*.29)));
    ocean(c,moon,-46-rise,id,w<460?21:31);
    for(let i=0;i<61;i++) {
      const x=R((467+i*73)%W-W/2),y=-70+(i*181)%186-140;
      c.globalAlpha=.45+Math.cos(t*1.7+i*5.1)*.3;
      star(c,p.light,x,y,i%3?0:1);
    }
    c.globalAlpha=1;
    if(id===0){
      for(let i=0;i<6;i++){
        const x=(i*313+53+t*5)%937-468;
        const y=Math.sin(1.4*t+i)*5+(i*77)%152-62;
        jelly(c,R(x),R(y),t,i);
      }
    }
    layer(this.layer!,36,4.7);
    underpass(c,v,t);
    const perPort=v.course.lamps;
    let landed=v.lit;
    if(t>0)for(const lamp of v.outgoing)if(t-v.depart(lamp)<lampFlight)landed--;
    const leg=Math.min(2,Math.floor(landed/perPort));
    const changing=t>0 && !v.done && leg>0 && v.lastPort>0;
    const f=changing?Math.max(0,Math.min(1,(t-v.lastPort-lampFlight)/portChange)):1;
    const k=f*f*(3-2*f);
    if(w>=466 || k<1) {
      const x=-205+(this.berth(w)+205)*(1-k), zoom=1-.29*k;
      c.save();
      c.globalAlpha=w<466?1-k:1;
      c.translate(R(x),R(90-15*k+72*Math.sin(k*Math.PI)));c.scale(zoom,zoom);
      this.island(c,id,(leg+2)%3,0,0,leg>0?perPort:0,t);c.restore();
    }
    const n=landed-leg*perPort;
    const dest=R(this.berth(w)+(1-k)*(w/2+96-this.berth(w)));
    this.island(c,id,leg,dest,90,n,t);
    if(id===1){
      for(let i=0;i<98;i++){
        const x=(i*167+t*173)%W-W/2,y=(i*71+t*245)%458-229;
        line(c,'#8f7ca3',x,y,x-5,y+7);
      }
    } else if(id===2){
      for(let i=0;i<90;i++){
        const x=(i*181+t*23)%W-W/2, y=92*Math.sin(i*5.4+t*.32)+i*19%96-48;
        rect(c,i%3?'#ffb668':'#ff825e',x,y,1+Math.sin(i+t)**2,2);
      }
    }
  }

  postcard(i:number) {
    this.prepare(i);
    const c=surface(132,75);
    c.translate(66,38);
    c.drawImage(this.sky!,-256,-SKY-15);
    ocean(c,27,-11,i,16);
    c.save();c.translate(-10,19);c.scale(.72,.72);this.island(c,i,1,0,0,3,2);c.restore();
    c.canvas.setAttribute('aria-hidden','true');
    return c.canvas;
  }
}
