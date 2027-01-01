import { Atlas, Brush, paint } from './ink.ts';
import { GOLD_RADIUS, SAW_GOLD, SAW_RADIUS, sawGold } from './sawfish.ts';
import type { Sawfish } from './sawfish.ts';

const ink='#242546',back='#303963',deep='#245688',blue='#2979a5',lagoon='#3db2b3',spray='#8be2ca',bone='#fff5c7',milk='#fffdf2';
type Context=CanvasRenderingContext2D;
type Mood='calm'|'hunt'|'gold'|'friend';
const round=Math.round;

/** A pair of triangular dorsals, a deep pectoral wing and a tapered
 * wrist drive the profile. The last two joints follow the tail beat.
 * The forward-most tooth is x=0 throughout all eight poses. */
export function glintsaw(pose:number,mood:Mood='calm',dip=0){
  const b=new Brush(96,58,84,49);
  const phase=pose*Math.PI*.25;
  const tail=Math.round(Math.sin(phase)*4),wrist=Math.round(Math.sin(phase-.77)*2);
  const fin=Math.round(Math.sin(phase+.8)*2),lift=mood==='hunt'?1:0;
  const rim=mood==='friend'?'#92ffcf':mood==='gold'?'#ffc934':mood==='hunt'?'#ff7d4f':'#eabe6f';
  const crest=mood==='hunt'?'#dc5462':mood==='friend'?'#16a278':'#e68e4b';
  const caudal=-9+tail;
  // Swept upper lobe and a shorter trailing lower web.
  b.poly(back,-59,-10+wrist,-67,caudal-3,-78,caudal-14,-74,caudal-3,-77,caudal+5,-67,caudal+1,-58,-5+wrist);
  b.poly(blue,-60,-8+wrist,-68,caudal-2,-76,caudal-12,-72,caudal-2,-75,caudal+3,-65,caudal);
  b.poly(lagoon,-69,caudal-3,-77,caudal-13,-73,caudal-4);
  b.stroke(spray,1,-73,caudal-4,-68,caudal-1,-65,caudal);
  b.line(rim,-78,caudal-14,-75,caudal-10,2);b.line(rim,-76,caudal+4,-72,caudal+3);
  b.stroke(back,7,-66,caudal,-58,-9+wrist,-48,-9);
  b.stroke(deep,4,-66,caudal-1,-58,-10+wrist,-45,-10);
  b.stroke(lagoon,2,-65,caudal-2,-58,-11+wrist,-48,-10);
  b.stroke(bone,1,-65,caudal+2,-57,-6+wrist,-49,-6);
  b.poly(back,-60,-11+wrist,-63,-19+wrist,-57,-17+wrist,-52,-12+wrist);
  b.line(lagoon,-63,-19+wrist,-57,-16+wrist);
  b.line(rim,-63,-19+wrist,-60,-18+wrist);
  b.poly(back,-47,-12,-52,-24+fin,-46,-23+fin,-39,-19,-35,-13);
  b.poly(blue,-46,-13,-51,-23+fin,-44,-20+fin,-38,-13);
  b.stroke(lagoon,2,-49,-23+fin,-44,-21+fin,-38,-16);
  b.line(rim,-52,-24+fin,-48,-23+fin,2);
  b.poly(back,-41,-13,-45,-22,-38,-20,-33,-14);
  b.line(lagoon,-44,-21,-38,-18);
  b.oval(back,-43,-9,16,6);
  b.oval(back,-34,-10,15,9);
  b.oval(deep,-34,-11,17,7);
  b.oval(blue,-33,-13,13,5);
  b.oval(lagoon,-36,-15,7,2);
  b.oval(spray,-34,-16,3,1);
  b.poly(spray,-50,-5,-37,-6,-27,-7,-19,-7,-21,-4,-26,-2,-42,-3);
  b.oval(bone,-32,-4,9,2);
  b.box(ink,-27,-6,6,1);
  b.dot(ink,-28,-7);
  b.box('#f2ae81',-27,-5,4,1);
  // Large near wing with a cream leading seam.
  b.poly(back,-42,-11,-49,-5,-54,2+fin,-46,3+fin,-38,1,-31,-6);
  b.poly(deep,-42,-10,-51,1+fin,-43,1,-33,-7);
  b.poly(blue,-42,-10,-48,-3+fin,-34,-8);
  b.stroke(lagoon,2,-34,-8,-43,-3,-49,fin);
  b.stroke(bone,1,-53,2+fin,-46,3+fin,-39,1,-34,-4);
  b.line(rim,-53,2+fin,-49,2+fin,2);
  for(const [x,y] of [[-52,-10],[-48,-12],[-43,-9],[-42,-15],[-38,-12],[-35,-14],[-32,-11],[-40,-5],[-45,-2+fin],[-62,-9+wrist]]){
    b.oval(back,x,y,1.35,1.3);
    b.dot(bone,x,y);b.dot(spray,x,y-1);
  }
  for(let i=0;i<3;i++)b.line(back,-34-i*2,-8,-35-i*2,-6);
  b.oval(ink,-26,-14+lift,5,5);
  b.oval(bone,-26,-14+lift,4);
  b.oval(rim,-25,-14+lift,3);
  b.oval(ink,-24,-14+lift,2,3);
  b.dot(milk,-25,-16+lift);b.dot(milk,-23,-15+lift);
  b.line(back,-29,-19+lift,-23,-17+lift,2);
  b.line(spray,-30,-19+lift,-25,-19+lift);
  b.box('#fd967a',-31,-10,4,2);
  // The blade changes from coral to gold as a pounce becomes possible.
  if(dip){
    const y=-8+4*dip,base=(x:number)=>round(-8+(1+x/21)*(y+8));
    b.line(back,-21,-8,-1,y,5);b.line(crest,-21,-8,-1,y,3);
    b.line(rim,-21,-10,-1,y-1,2);b.line(bone,-19,-9,-1,y);
    for(let i=0;i<6;i++){
      const x=-18+i*3,v=base(x);
      for(const d of [-1,1]){
        b.line(rim,x,v+2*d,x+1,v+(4+i%2)*d);
        b.dot(milk,x+1,v+(4+i%2)*d);
      }
    }
    b.oval(rim,0,y,2);b.box(milk,-1,y-1,2,2);
    b.outline(ink);
    return b.finish();
  }
  b.poly(back,-23,-10,-17,-11,-2,-10,0,-8,-2,-6,-17,-6,-23,-7);
  b.box(crest,-20,-9,19,3);
  b.line(rim,-21,-10,-2,-9,2);
  b.box(bone,-18,-9,16,1);
  for(let i=0;i<6;i++){
    const x=-18+i*3,y=i%2?1:0;
    b.line(rim,x,-10,x+1,-12-y);
    b.dot(milk,x+1,-12-y);
    b.line(rim,x,-7,x+1,-5+y);
    b.dot(bone,x+1,-5+y);
  }
  b.oval(rim,-1,-8,2);b.box(milk,-2,-9,2,2);
  b.outline(ink);
  return b.finish();
}

const mint='#9cffe0',aqua='#3abad0';
const ARC_FRAMES=11;
const {PI,sin,cos}=Math;
const pitch=(t:number)=>PI*t*t*(3-2*t);

/** The bill stays at the contact point. The shoulders follow the turn
 * before the wrist, exposing the spotted back as the tail curls around.
 * x and y are the water plane. The two dorsal fins always point up. */
export function curlingSaw(step:number) {
  const b=new Brush(180,108,90,41);
  const t=step/ARC_FRAMES,theta=pitch(t),rise=sin(theta),side=cos(theta);
  const rim=step<3?'#ffe979':mint;
  const mid:{x:number;y:number;nx:number;ny:number}[]=[];
  let x=0,y=0;
  for(let j=0;j<=80;j++){
    const tail=Math.max(0,(j-20)/60);
    const a=theta-rise*tail*tail*1.31;
    if(j){x-=cos(a);y+=sin(a)*.66;}
    mid.push({x,y: y-(Math.min(1,j/20)*8+sin(j/80*PI)*2)*side*side,nx:sin(a),ny:cos(a)});
  }
  const at=(j:number,w=0,height=0)=>{
    const m=mid[j];
    return [m.x+m.nx*w,m.y+m.ny*w-height] as const;
  };
  // A split, flexing tail. Its leading edge lags behind the spine, then
  // snaps around between frames eight and eleven.
  b.poly(back,...at(58,0,2),...at(67,-2,3),...at(78,-6,10),...at(74,1,2),...at(76,4,-2),...at(66,0,-2),...at(58,0,-3));
  b.poly(blue,...at(59,0,1),...at(67,-1,2),...at(76,-5,9),...at(72,1,1),...at(75,3,-1),...at(66,0,0));
  b.stroke(lagoon,2,...at(62,0,1),...at(69,-2,3),...at(77,-5,9));
  b.line(rim,...at(78,-6,10),...at(75,-5,8),2);
  b.line(bone,...at(75,4,-2),...at(70,2,-1));
  const wing=(d:number)=>{
    b.poly(back,...at(31,d*4,2),...at(40,d*7,3),...at(53,d*18,3),
      ...at(51,d*19,0),...at(43,d*15,-1),...at(31,d*5));
    b.poly(deep,...at(34,d*5,2),...at(41,d*9,3),...at(51,d*17,2),...at(43,d*13),...at(36,d*9));
    b.stroke(aqua,2,...at(38,d*7,3),...at(46,d*14,3),...at(50,d*17,3));
    b.line(bone,...at(50,d*18,0),...at(43,d*14,0));
    b.line(rim,...at(53,d*18,3),...at(52,d*18,1),2);
    b.oval(bone,...at(45,d*13,3),1);
  };
  wing(-1);wing(1);
  // Cross sections are widest behind the gills. Light falls down the
  // moving spine, while the pale belly rolls out of sight at mid-turn.
  const depth=(j:number)=>j>52?3+(66-j)*.24:j>36?6.4+(52-j)*.17:j>27?9:4+(j-20)*.71;
  for(const [tone,offset,shrink] of [[back,0,0],[bone,.1,1],[deep,1,1],[blue,2,2],[lagoon,3,4]] as const){
    for(let j=66;j>=21;j--){
      const r=Math.max(.64,depth(j)-shrink);
      b.oval(tone,...at(j,0,offset),r,r*(.79+.21*rise));
    }
  }
  for(const [j,d] of [[57,0],[52,-2],[47,-3],[43,1],[39,-3],[38,4],[34,-1],[31,4],[44,-4],[50,2]]){
    const p=at(j,d,2);
    b.oval(back,...p,1.33);b.dot(bone,...p);b.dot(spray,p[0],p[1]-1);
  }
  for(const [j,l,h] of [[56,7,10],[38,13,16]]){
    const shoulder=side<0?1:-1;
    b.poly(back,...at(j,0,4),...at(j+l,shoulder,h),...at(j+l-2,0,5),...at(j+4,0,3));
    b.stroke(blue,3,...at(j+3,0,6),...at(j+l-2,shoulder,h-3),...at(j+l-2,0,6));
    b.line(aqua,...at(j+l,shoulder,h-1),...at(j+1,0,5));
    b.line(rim,...at(j+l,shoulder,h),...at(j+l-4,shoulder,h-3),2);
  }
  const eye=(d:number)=>{
    const [u,v]=at(26,d*5*rise,5-.7*rise);
    b.oval(ink,u,v,5,5);b.oval(bone,u,v,4);b.oval(rim,u,v,3);
    b.oval(ink,u+side,v-rise,2,2.5);b.dot(milk,u,v-2);
    b.box('#fc9984',u-2,v+4,4,1);
  };
  if(rise>.63)eye(-1);
  eye(1);
  b.stroke(back,6,...at(21),...at(2));b.stroke('#19a17e',4,...at(21),...at(2));
  b.line(mint,...at(20,-1),...at(1,-1),2);
  b.line(bone,...at(18,-1),...at(2,-1));
  for(let i=0;i<6;i++) for(const d of [-1,1]){
    const j=3+3*i;
    b.line(rim,...at(j,d*2),...at(j-1,d*(4+i%2)));
    b.dot(milk,...at(j-1,d*(4+i%2)));
  }
  b.oval(rim,0,0,2);b.box(milk,-1,-1,2,2);
  b.outline(ink);
  return b.finish();
}

function turnWake(c:Context,x:number,y:number,face:number,amount:number) {
  const theta=pitch(amount),travel=sin(theta);
  const end=theta-.49*travel;
  c.save();c.translate(x,y);c.scale(face,1);
  for(let j=0;j<3;j++){
    const radius=29+j*14;
    const n=Math.max(2,round(24*end/PI));
    c.beginPath();
    for(let i=0;i<=n;i++){
      const a=end*(.04+j*.05+(1-j*.05)*i/n);
      const q=radius+sin(4*a+j)*2;
      const u=round(-q*cos(a)),v=round(q*.61*sin(a)+j*2);
      if(i)c.lineTo(u,v);else c.moveTo(u,v);
      if(i%3===0) {
        c.fillStyle=i%2?milk:'#63c8db';
        c.fillRect(u-4,v+1,3+i%3,1);
      }
    }
    c.globalAlpha=.34+.59*travel;
    c.lineWidth=j===1?2:1;c.strokeStyle=j===2?bone:mint;c.stroke();
  }
  c.restore();
}

function ellipse(c:Context,x:number,y:number,r:number,h:number) {
  c.beginPath();c.ellipse(x,y,r,h,0,0,2*Math.PI);
}

// This capsule has the exact length, endpoints and width of the live cut.
// Shrink only the elapsed part and show a gold circle at the bill itself.
export function sawLine(c:Context,s:Sawfish,time:number) {
  if(s.mode!=='warn'&&s.mode!=='cut')return;
  const gold=sawGold(s),t=1-s.timer/s.span;
  const hue=gold?'#ffeb72':'#ff785a';
  const a=s.x,b=s.to.x,y=s.y,side=s.face;
  c.save();c.lineCap='round';
  c.beginPath();c.moveTo(a,y);c.lineTo(b,y);
  for(const [w,tint] of [[2*SAW_RADIUS+3,'#401e3eb5'],[2*SAW_RADIUS,hue],[2*SAW_RADIUS-3,'#a73d4c']] as const){
    c.lineWidth=w;c.strokeStyle=tint;c.globalAlpha=w===2*SAW_RADIUS-3?.76:.91;c.stroke();
  }
  c.globalAlpha=1;
  const length=Math.abs(b-a);
  for(let n=15;n<length;n+=16){
    const x=round(a+side*n);
    c.beginPath();c.moveTo(x-3*side,y-4);c.lineTo(x+2*side,y);c.lineTo(x-3*side,y+4);
    c.lineWidth=3;
    c.strokeStyle=gold||n<t*length?'#fff7bd':'#ffad7c';
    c.stroke();
  }
  c.lineCap='butt';
  if(gold){
    ellipse(c,a,y,GOLD_RADIUS,GOLD_RADIUS);
    c.strokeStyle=ink;c.lineWidth=4;c.stroke();
    c.strokeStyle='#fff590';c.lineWidth=2;c.stroke();
    c.fillStyle='#fff8bf';c.fillRect(round(a+1),round(y-GOLD_RADIUS-4+Math.sin(time*9)),2,7);
  }
  c.restore();
}

export function drawSaw(c:Context,a:Atlas,s:Sawfish,time:number) {
  const t=1-s.timer/s.span;
  const cut=s.mode==='cut',vault=s.mode==='return',turn=s.mode==='turn';
  const pulse=sawGold(s),gone=s.mode==='dive';
  const mood=s.flipped?'friend':pulse?'gold':'hunt';
  const pose=Math.floor(time*(cut||vault?18:8))%8;
  const x=round(s.x),y=round(s.y),flank=x-37*s.face;
  const theta=turn?pitch(t):0,skew=sin(theta);
  const shadow=turn?x-round(37*s.face*cos(theta)):flank;
  const leap=vault?19*Math.sin(t*Math.PI):0;
  const yy=y+(gone?round(12*t):s.mode==='warn'?round(7*Math.max(0,1-4*t)):0)-round(leap);
  c.save();
  c.globalAlpha=gone?1-t:1;
  ellipse(c,shadow,y+round(skew*21),38-23*skew,7+14*skew);c.fillStyle='#142b4c85';c.fill();
  if(turn) {
    turnWake(c,x,y,s.face,t);
    const step=round(ARC_FRAMES*t);
    const curl=a.get('sawcurl'+step,()=>curlingSaw(step));
    paint(c,curl,x+Number(s.face<0),y,s.face,67);
    c.fillStyle=step<3?'#ffea60':mint;
    const size=round(4-2*t);
    c.fillRect(x-size-1,y,size*2+3,2);
    c.fillStyle=milk;c.fillRect(x,y-size,1,size*2+1);
  } else {
    c.globalAlpha*=gone?1-t:s.mode==='warn'?clampIn(t*5):1;
    const dip=pulse||vault&&t<.09?2:vault&&t<.21||s.mode==='warn'&&s.timer<=SAW_GOLD+.10?1:0;
    const art=a.get('glintsaw'+mood+pose+dip,()=>glintsaw(pose,mood,dip));
    // Place the tooth itself at the sampled point, including the one-pixel
    // difference in mirroring an even-width sprite on the Canvas pixel grid.
    paint(c,art,x-36*s.face+Number(s.face<0),yy,s.face,9);
    if(!vault){
      for(let i=0;i<5;i++){
        const ripple=round(Math.sin(time*7+i)*3);
        c.fillStyle=i%2?'#9ff5dd':'#fff9ce';
        c.fillRect(round(x-(14+i*13)*s.face+ripple),y-2+i%3,8+ripple,1);
      }
    }
    if(pulse) {
      const r=2+round(Math.sin(time*11)+1);
      c.fillStyle='#ffea60';c.fillRect(x-r-1,y,2*r+3,2);
      c.fillStyle=milk;c.fillRect(x,y-r,1,2*r+1);c.fillRect(x-r,y,2*r+1,1);
    }
    if(cut||vault) {
      for(let i=0;i<17;i++){
        const n=(i*.21+time*2.1)%1;
        const dx=14+i*2.4+28*n,dy=4+Math.sin(n*Math.PI)*((i%5)+1)*3;
        c.fillStyle=i%3?'#fffacf':'#9afada';
        c.fillRect(round(x-s.face*dx),round(yy-dy),i%2+1,1);
      }
    }
  }
  c.restore();
}
function clampIn(t:number) { return Math.min(1,.49+t); }
