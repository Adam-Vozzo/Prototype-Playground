import { DARK, LIGHT, R, halo, line, oval, poly, rect, rope, star, surface, type Ctx } from './ink.ts';
import { Vessel } from './ship.ts';
import { SkyIsles } from './skyisles.ts';
import { crossing, lampFlight, type Voyage } from './voyage.ts';
import type { Branch } from './places.ts';

const brass='#c87948',shine='#ffcb70',red='#8d4140',wine='#402239',deep='#21152d';
const colors=['#7decdf','#ffdb89','#ff945c'];
const deckY=39;
export const benchX=(i:number)=>R((i-1)*86);

function boiler(c:Ctx,x:number,y:number) {
  oval(c,DARK,x,y,12);
  oval(c,'#b36244',x,y-1,10);
  oval(c,wine,x,y,8);
  for(let a=0;a<6.28;a+=.7854)rect(c,shine,x+10*Math.cos(a),y-1+10*Math.sin(a));
}

function deck() {
  const c=surface(328,142);
  c.translate(164,40);
  for(const side of [-1,1]) {
    line(c,DARK,side*108,-28,side*126,45,2);
    line(c,'#d78b48',side*108,-28,side*126,45);
    line(c,deep,side*89,-11,side*103,43,2);
    line(c,brass,side*89,-11,side*103,43);
    rope(c,wine,[side*115,11],[side*52,9],7);
    rope(c,wine,[side*52,9],[0,12],11);
    for(const x of [39,94]){
      rect(c,DARK,side*x-2,5,5,34);
      rect(c,brass,side*x-1,6,2,32);
      for(const y of [5,15,23,35])rect(c,red,side*x-3,y,7,3);
    }
  }
  // A curved keel with a sunlit upper plank and iron reinforcement under
  // the line of portholes. The forecastle carries the hanging signal bell.
  poly(c,DARK,[[-132,37],[116,37],[134,27],[123,51],[75,68],[52,70],[9,70],[0,76],[-23,68],[-78,64],[-121,51]]);
  poly(c,red,[[-127,39],[115,39],[129,32],[119,50],[75,66],[-80,61],[-119,49]]);
  poly(c,wine,[[-117,46],[119,46],[111,51],[75,63],[-78,61],[-112,51]]);
  rect(c,deep,-132,38,251,9);
  rect(c,'#e69750',-131,39,251,2);
  rect(c,'#ffdf88',-129,39,242);
  rect(c,'#ae5e3b',-122,44,232);
  for(let x=-117;x<113;x+=9){
    rect(c,'#4b2634',x,39,1,4);
    rect(c,shine,x+2,42);
  }
  for(const s of [-1,1]){
    line(c,brass,s*71,59,s*112,50,2,2);
    line(c,shine,s*74,59,s*112,49);
    for(let x=10;x<87;x+=13) {
      const y=51-(x>68?1:0);
      rect(c,DARK,s*x-4,y-4,9,9);
      rect(c,'#9a5641',s*x-3,y-3,7,7);
      rect(c,'#ef8c41',s*x-2,y-2,5,5);
      rect(c,LIGHT,s*x-2,y-2,4,2);
      rect(c,'#bd5037',s*x-2,y+1,5,2);
      rect(c,red,s*x+4,y-6,1,14);
    }
    for(const x of [37,72]){
      rect(c,deep,s*x-2,43,5,20);
      rect(c,brass,s*x-1,44,2,18);
      rect(c,shine,s*x-1,47,2,2);
      rect(c,shine,s*x-1,53,2,2);
      rect(c,shine,s*x-1,59,2,2);
    }
    line(c,deep,s*68,63,s*21,70,2,3);
    line(c,'#a55b47',s*68,63,s*21,70,2);
    line(c,brass,s*66,62,s*24,68);
    line(c,DARK,s*17,66,s*6,81,3);
    line(c,brass,s*17,65,s*6,80);
  }
  rect(c,DARK,-150,46,29,7);
  rect(c,'#bf6842',-149,47,28,3);
  rect(c,shine,-144,47,19);
  boiler(c,-119,50);
  boiler(c,-98,53);
  rect(c,DARK,119,4,3,33);
  rect(c,brass,120,4,1,28);
  star(c,LIGHT,120,5,2);
  // A protective rail behind the workers. The open central gap is for
  // the cargo runners, whose hands must remain visible against the sky.
  for(let x=-113;x<117;x+=12) {
    rect(c,deep,x,30,2,8);
    rect(c,shine,x,30);
  }
  rect(c,wine,-116,30,232,2);
  rect(c,brass,-116,30,232);
  return c.canvas;
}

function spinner(c:Ctx,t:number,blades:number) {
  for(let i=0;i<blades;i++){
    const a=t+6.28*i/blades,dx=R(Math.cos(a)*4),dy=R(Math.sin(a)*19);
    line(c,DARK,-146,49,-146+dx,49+dy,4,2);
    line(c,brass,-145,49,-145+dx,49+dy,2,2);
    rect(c,shine,-145+dx,49+dy,3,3);
  }
  oval(c,DARK,-144,49,4);
  oval(c,shine,-144,48,3);
  rect(c,red,-145,47,3,3);
  for(const [x,y] of [[-119,50],[-98,53]]){
    for(let i=0;i<5;i++){
      const a=6.28*i/5+t*.37;
      line(c,'#ac6046',x,y,x+6*Math.cos(a),y+6*Math.sin(a),2);
    }
    oval(c,shine,x,y,2);
    rect(c,LIGHT,x,y-1);
  }
}

function hand(c:Ctx,x:number,y:number,hat:string,t:number,direction=1,run=false) {
  const phase=t*10+x*.08;
  const bob=R(Math.sin(phase)*(run?1.3:.72)),stride=R(Math.sin(phase*1.05)*(run?2.4:.45));
  const top=y-13+bob;
  rect(c,DARK,x-4,top,9,9);
  rect(c,DARK,x-3,top+6,7,5);
  rect(c,'#3f3049',x-3,top+6,7,2);
  rect(c,'#7df5e5',x,top+2,1,3);
  rect(c,'#7df5e5',x+3*direction,top+2,1,3);
  rect(c,DARK,x-5,top-3,11,4);
  rect(c,hat,x-5,top-2,11,2);
  rect(c,hat,x-3,top-4,7,2);
  rect(c,LIGHT,x-2,top-4,3);
  rect(c,DARK,x+stride-3,y-3,2,3);
  rect(c,DARK,x+1-stride,y-3,2,3);
  rect(c,hat,x-4,top+6,9,1);
  line(c,DARK,x+direction*3,top+7,x+direction*6,top+6-bob,2,2);
  return top;
}

export function globe(c:Ctx,x:number,y:number,blue:boolean,size:number) {
  const r=R(size);
  oval(c,DARK,x,y,r+1);
  oval(c,blue?'#25738e':'#d33f24',x,y,r);
  oval(c,blue?'#6de0db':'#ff9938',x,y-1,r-1);
  rect(c,blue?'#ddffef':'#fff798',x-r*.55,y-r*.71,Math.max(1,r*.8),Math.max(1,r*.4));
}

function bench(c:Ctx,x:number,y:number,width:number) {
  rect(c,DARK,x-width,y,width*2,10);
  rect(c,red,x-width+2,y+2,width*2-4,5);
  rect(c,brass,x-width+1,y+1,width*2-2,2);
  rect(c,shine,x-width+2,y+1,width*2-4);
  for(const s of [-1,1])rect(c,wine,x+s*(width-5),y+3,2,6);
}

function glass(c:Ctx,v:Voyage,t:number) {
  const x=-86, f=v.work[0], active=!v.full(0);
  const y=R(22-5*Math.sin(f*Math.PI));
  rect(c,DARK,x-6,20,16,12);
  oval(c,DARK,x+1,20,8,7);
  oval(c,'#893e3a',x+1,21,6,5);
  oval(c,'#ff7532',x+1,23,4,3);
  rect(c,'#efbe58',x-2,24,5,6);
  halo(c,x+1,23,17,'#ff762c',.38);
  bench(c,x+2,29,12);
  hand(c,x-14,deckY,colors[0],active?t:0);
  line(c,DARK,x-11,26,x+5,y,2);
  line(c,'#adb7a3',x-11,26,x+5,y);
  globe(c,x+6,y,f>.23,1+f*4);
  if(f>.47)halo(c,x+6,y,17,'#8bffdc',f*.44);
  if(active)for(let i=0;i<4;i++) {
    const k=(t*.76+i/4)%1;
    rect(c,'#8ce4c8',x+5+Math.sin(k*6.28+i)*4,y-5-k*11,1+(i%2));
  }
}

function furnace(c:Ctx,v:Voyage,t:number) {
  const x=84,y=25,power=v.work[2],active=!v.full(2);
  rect(c,DARK,x-9,y-7,20,20);
  rect(c,red,x-8,y-6,18,17);
  oval(c,DARK,x,y-7,10,7);
  oval(c,red,x,y-7,8,6);
  oval(c,DARK,x,y,7,7);
  rect(c,DARK,x-7,y,15,12);
  rect(c,brass,x-10,14,21,2);
  rect(c,shine,x-9,14,13);
  for(let i=-5;i<6;i++) {
    const h=R(7+4*power+Math.sin(i+t*13)*2-Math.abs(i)*.5);
    rect(c,'#e44925',x+i,36-h,1,h);
    rect(c,'#ff8b32',x+i,36-h*.74,1,h*.74);
    rect(c,'#ffe477',x+i,36-h*.41,1,h*.41);
  }
  for(let i=0;i<7;i++) {
    const k=(t*.62+i*.142)%1;
    rect(c,i%2?shine:'#fe8539',x+Math.sin(11*k+i)*4-k*5,12-k*14);
  }
  halo(c,x,28,20,'#ff722e',.46+power*.19);
  hand(c,x+15,deckY,colors[2],active?t:0,-1);
  const lever=R(19+Math.sin(t*10)*(active?3:0));
  line(c,DARK,x+7,29,x+12,lever,2);
  line(c,brass,x+8,29,x+13,lever);
  rect(c,shine,x+11,lever,4,2);
}

export function lamp(c:Ctx,x:number,y:number,r:number,on=true,glow=.53) {
  const col=on?'#ff873d':'#3c91a1';
  oval(c,DARK,x,y,r+1,r+2);
  oval(c,red,x,y,r,r+1);
  oval(c,col,x,y,r-1,r);
  rect(c,on?'#ffdb67':'#77ccbe',x-1,y-r+1,3,2*r-1);
  rect(c,LIGHT,x-1,y-2,2,3);
  for(const s of [-1,1]){
    rect(c,deep,x-r+1,y+s*(r+1)-1,r*2-1,3);
    rect(c,shine,x-r+2,y+s*(r+1),r*2-3);
    rect(c,brass,x+r*.62*s,y-r+2,1,2*r-3);
  }
  if(on)halo(c,x,y,r*3.7,'#ffad48',glow);
}

function rigging(c:Ctx,v:Voyage,t:number) {
  bench(c,0,29,13);
  for(const s of [-1,1]){
    rect(c,deep,s*11-1,7,3,22);
    rect(c,brass,s*11,8,1,20);
    rect(c,shine,s*11,8,1,5);
    oval(c,DARK,s*11,8,3);
    oval(c,shine,s*11,8,2);
  }
  rect(c,DARK,-11,7,22,3);
  rect(c,brass,-10,7,20);
  rect(c,DARK,0,9,1,17);
  if(v.fitting){
    const r=3+R(3*v.work[1]);
    lamp(c,0,27-r,r,v.work[1]>.36);
  }
  hand(c,-17,deckY,colors[1],v.fitting?t:0);
  line(c,DARK,-13,28,-6,22+R(Math.sin(t*10)*2),2);
  for(const side of [0,2] as const){
    const x=side===0?-46:42;
    bench(c,x,31,13);
    for(let n=0;n<v.stock[side];n++){
      globe(c,x-7+n%3*7,27-7*Math.floor(n/3),side===0,3);
    }
  }
  // Keep the cargo high over the two apprentices. The two strands follow
  // the wheels on the carriage rather than cutting through its load.
  for(const s of [-1,1]) {
    rope(c,deep,[s*79,1],[s*44,5],3);
    rope(c,brass,[s*79,2],[s*44,6],3);
    for(const edge of [79,44]) {
      const y=edge===79?2:6;
      oval(c,DARK,s*edge,y,3);
      oval(c,'#a56544',s*edge,y,2);
      rect(c,LIGHT,s*edge,y);
    }
  }
  for(const parcel of v.parcels) {
    const s=parcel.side===0?-1:1;
    const f=parcel.time/crossing;
    const x=R(s*(79-f*35));
    const y=R(1+4*f+12*f*(1-f));
    const h=y+8+R(6*f**6);
    oval(c,deep,x,y,2);
    rect(c,LIGHT,x,y);
    for(const side of [-1,1])line(c,DARK,x,y+1,x+4*side,h+4);
    rect(c,deep,x-5,h+4,11,3);
    rect(c,shine,x-4,h+4,9);
    globe(c,x,h,parcel.side===0,4);
    halo(c,x,h,12,colors[parcel.side],.34);
  }
}

function signalBell(c:Ctx,v:Voyage,t:number) {
  const swing=v.wind>0?3*Math.sin(t*17):0;
  const x=R(swing);
  oval(c,DARK,x,74,8);
  oval(c,'#d88a42',x,74,6);
  rect(c,DARK,x-8,74,17,8);
  rect(c,brass,x-6,73,13,8);
  rect(c,shine,x-6,73,7,8);
  rect(c,LIGHT,x-4,71,2,8);
  rect(c,deep,x-10,79,21,5);
  rect(c,shine,x-9,80,19,2);
  oval(c,deep,x,84,3);
  oval(c,brass,x,84,2);
  if(v.wind>0 || v.cooldown<=0) {
    halo(c,x,77,v.wind>0?38:21,'#ffbb42',.47+.15*Math.cos(t*4));
    star(c,LIGHT,x+4,78,2);
  }
}

function stations(c:Ctx,v:Voyage,t:number,arrived:number[]) {
  for(const i of [0,1,2]){
    const a=benchX(i),color=colors[i];
    rect(c,deep,a-24,42,48,5);
    rect(c,'#53404d',a-23,43,46,3);
    rect(c,color,a-23,43,46*v.work[i],3);
    if(i===v.focus) {
      for(let k=0;k<3;k++) {
        rect(c,LIGHT,a-22+k*4,39,2);
        rect(c,LIGHT,a+13+k*4,39,2);
      }
      halo(c,a,38,37,color,.17);
    }
    if(v.index===1 && i===v.nextBolt){
      const y=R(6+Math.sin(t*6)*2);
      halo(c,a,y,23,'#e5ceff',.55);
      poly(c,'#fff5d9',[[a+1,y-9],[a-5,y],[a-1,y],[a-2,y+5],[a+5,y-4],[a+1,y-4]]);
    }
    if(v.index===2 && v.flowers&(1<<i)) {
      for(let k=0;k<5;k++)oval(c,'#f67470',a+4*Math.cos(k*1.26),4+4*Math.sin(k*1.26),2);
      oval(c,'#fff3a6',a,4,2);
      halo(c,a,4,15,'#ff8046',.56);
    }
  }
  for(let i=0;i<2;i++){
    const position=v.hands[i], side=i===0?-1:1;
    const moving=position!==v.focus;
    const offset=R(i===0?-30+11*Math.max(0,position-1):29-9*Math.max(0,1-position));
    const x=benchX(position)+offset,y=43-(moving?R(Math.abs(Math.sin(11*t))*3):0);
    const face=moving?Math.sign(v.focus-position):-side;
    const silk=i?'#ff79b8':'#b295ff';
    const top=hand(c,x,y,silk,t*(moving?1.71:1),face,moving);
    // The two apprentices wear white feathers and trailing scarves. The
    // ribbon lengthens into motion and the gold tip flashes as they stop.
    const length=moving?13:8;
    for(let j=0;j<=length;j++) {
      const k=j/length,h=R(top-2-k*(moving?2:4)+k*2*Math.sin(t*10-j*.54));
      const xx=x-face*(j+3);
      rect(c,deep,xx,h-1,1,4);
      rect(c,silk,xx,h,1,2);
      rect(c,k>.78?LIGHT:'#fff5df',xx,h);
    }
    line(c,'#fff4df',x-2*face,top-3,x-6*face,top-8,2,2);
    rect(c,LIGHT,x-4,top-4,7);
    if(moving)arrived[i]=-1;
    else if(arrived[i]<0)arrived[i]=t;
    const elapsed=t-arrived[i];
    if(!moving && t>0 && elapsed<.48) {
      const peak=Math.sin(elapsed/.48*Math.PI);
      halo(c,x,top-6,21,'#fff5bb',peak*.57);
      star(c,LIGHT,x+3*face,top-9-elapsed*8,1+R(peak*3));
    }
    if(!moving) {
      const lift=R(3*Math.sin(t*10+i));
      line(c,deep,x-side*4,y-7,x-side*7,y-13+lift,2);
      rect(c,'#dfba8a',x-side*7-2,y-14+lift,5,2);
      if(lift===3)star(c,'#ffed99',x-side*9,y-11,1);
    }
  }
}

function stream(c:Ctx,v:Voyage,t:number) {
  if(t===0)return;
  for(let i=0;i<34;i++){
    const k=(t*(.37+.17*(i%4))+i*.231)%1;
    c.globalAlpha=(1-k)*.74;
    rect(c,i%2?'#ffcf5d':'#fffdcd',-150-k*(v.wind?168:77),48+13*Math.cos(3*i+t)*k,1+(1-k)*(v.wind?12:6));
  }
  if(v.wind>0)for(let i=0;i<59;i++) {
    const k=(i*.16672+t*.91)%1;
    c.globalAlpha=Math.sin(k*Math.PI)*.52;
    rect(c,i%3?'#fffdcb':'#ffbe63',194-388*k,96-((i*33)%184),7+(i%8));
  }
  c.globalAlpha=1;
}

function weatherCharge(c:Ctx,v:Voyage) {
  const target=benchX(v.lastBolt);
  const side=v.lastBolt===0?-1:1;
  const f=v.lightning/.76;
  const left=side*158;
  c.save();c.globalAlpha=f*f;
  // A single fork connects the outer stay to the marked copper contact.
  // The bolt fades in place so there is no screen flash or random flicker.
  let x=side*195,y=-176;
  for(let i=1;i<=18;i++){
    const nextX=R(left+(x-left)*.66+14*Math.sin(i*3.57)),nextY=y+10;
    line(c,'#9685fc',x,y,nextX,nextY,4,2);
    line(c,'#ebe3ff',x+1,y,nextX+1,nextY,2,1);
    if(i%4===1)line(c,'#9d99ef',x,y,x+22*side,y+15);
    x=nextX;y=nextY;
  }
  for(let i=0;i<12;i++){
    const nextX=R(x+(target-x)/(12-i)),nextY=R(8+Math.sin(29*i)*4);
    line(c,'#b5a4ff',x,y,nextX,nextY,2,3);
    line(c,'#fff1ff',x,y,nextX,nextY);
    x=nextX;y=nextY;
  }
  halo(c,target,10,43,'#c6c0ff',.84);
  c.restore();
}

export class AirDeck {
  private rig=new Vessel();
  private frame=deck();
  private isles=new SkyIsles();
  private arrived=[-1,-1];
  constructor(readonly c:Ctx){}

  paint(v:Voyage,colors:Branch|undefined,reduced:boolean,after=0) {
    const c=this.c;
    const w=c.canvas.width,h=c.canvas.height;
    c.setTransform(1,0,0,1,R(w*.5),R(h*.5));
    const t=reduced?0:v.time+after;
    this.isles.paint(c,v,t);
    const bob=R(2*Math.sin(t*1.68));
    c.save();c.translate(0,bob);
    stream(c,v,t);
    c.save();c.translate(0,32);c.scale(1.74,1.74);
    this.rig.paint(c,0,1,0,colors);c.restore();
    c.drawImage(this.frame,-164,-40);
    spinner(c,t*(v.wind>0?18:10),3);
    glass(c,v,t);
    furnace(c,v,t);
    rigging(c,v,t);
    stations(c,v,t,this.arrived);
    signalBell(c,v,t);
    c.restore();
    if(reduced)return;
    if(v.lightning>0)weatherCharge(c,v);
    for(const parcel of v.outgoing) {
      const elapsed=t-v.depart(parcel);
      if(elapsed<0 || elapsed>lampFlight+.81)continue;
      const f=Math.min(1,elapsed/lampFlight);
      const berth=this.isles.berth(w);
      const path=(k:number)=>85-7*k+(parcel.flower
        ? 35*Math.sin(Math.sqrt(k)*Math.PI)
        : 11*Math.sin(k*Math.PI));
      for(let i=0;i<34;i++){
        const k=f-i*.006;
        if(k<0)continue;
        c.globalAlpha=(1-i/36)*(1-f**9);
        const x=berth*k,y=path(k)+Math.sin(i*9.4)*i*.18;
        rect(c,i%3?(parcel.flower?'#ff87a5':'#ffbe55'):LIGHT,x,y,1+i%2);
      }
      c.globalAlpha=1;
      if(f<1) {
        const x=R(berth*f),y=R(path(f));
        lamp(c,x,y,5);
        if(parcel.flower)halo(c,x,y,21,'#ff6998',.7);
      }else {
        const k=(elapsed-lampFlight)/.81;
        halo(c,berth,78,52,'#ffba47',1-k);
        c.globalAlpha=1-k;
        for(let i=0;i<23;i++){
          const a=i*2.39,d=k*(15+i%5*6);
          rect(c,i%2?'#ffcf5d':'#fffbbb',berth+d*Math.cos(a),78+d*Math.sin(a)-12*k,1,2);
        }
        c.globalAlpha=1;
      }
    }
  }
}
