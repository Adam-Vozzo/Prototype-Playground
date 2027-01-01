import { Brush, ink } from './ink.ts';
import { COUNTER_TIME } from './guardians.ts';
import type { Beast } from './game.ts';
import type { Tactic } from './tactics.ts';

const cream = '#ffe3a6', flame = '#fa8841', orange = '#d64445', red = '#943248';
const dark = '#4d2d46', light = '#fffce5', gold = '#ffc34d';

/** Only pose indices enter the sprite cache. All timing comes from the locked
 * forecast and the attack clock, including the frame where the arrows turn gold. */
export function actionPose(b: Beast, guard: Tactic | null) {
  if(b.kind==='heron' && b.attack==='jab'){
    if(b.mode==='warn')return b.timer>COUNTER_TIME?1:b.timer>.14?2:3;
    if(b.mode==='rush' || b.retract)return 4;
  }
  if (b.kind === 'fox' || b.kind === 'newt' || b.kind === 'spitter') {
    if (b.mode === 'warn') return b.timer > COUNTER_TIME ? 1 : b.timer > .14 ? 2 : 3;
    if (b.mode === 'rush') return b.timer > .27 ? 4 : b.timer > .16 ? 5 : b.timer > .063 ? 6 : 7;
    if (b.mode === 'rest' && b.timer > (b.kind === 'spitter' ? 1.04 : .78)) return 8;
  }
  if (b.kind === 'stag') {
    if (b.mode === 'warn') {
      if (b.attack !== 'rush') return b.timer > COUNTER_TIME ? 8 : 9;
      return b.timer > COUNTER_TIME ? 1 : b.timer > .14 ? 2 : 3;
    }
    if (b.mode === 'rush') return b.timer > .29 ? 4 : b.timer > .18 ? 5 : b.timer > .09 ? 6 : 7;
    if (guard?.kind === 'ice') return 10;
  }
  if (b.kind === 'hare' && b.mode === 'flee') return 1+Math.floor(b.stride*4/Math.PI)%8;
  if (guard?.kind === 'gust') return guard.age < .15 ? 1 : guard.age < .3 ? 2 : guard.age < .43 ? 3 : 0;
  if (guard?.kind === 'gulp') return 1+Math.round(Math.min(1,guard.age/.62) * (3 + Math.sin(guard.age*7)));
  return 0;
}

// A crouching predator folds its tail in front of the haunches. The shoulders
// lift first. The legs unfold last, and remain visible behind the moving body.
// Each row locates the hip, shoulder, face, tail bend and pale tip.
const pounce = [
  [-5,-8,  2,-6,  6,-7, -14,-10, -13,-2],
  [-6,-7,  2,-10, 6,-12,-15,-7,  -15,0],
  [-7,-5,  1,-11, 5,-14,-15,-6,  -17,0],
  [-6,-9,  3,-14, 7,-16,-14,-10, -22,-5],
  [-7,-12, 5,-14, 9,-14,-17,-12, -26,-10],
  [-7,-14, 5,-11, 9,-10,-17,-13, -26,-16],
  [-6,-12, 5,-8,  8,-7, -15,-14, -23,-19],
  [-6,-7,  2,-5,  6,-6, -13,-11, -18,-15],
];

export function cinderfox(b: Brush, frame: number) {
  const [hx,hy,sx,sy,fx,fy,bx,by,tx,ty]=pounce[frame-1];
  const rising=frame===2||frame===3;
  const tucked=frame===1||rising||frame===8;
  const release=frame===4||frame===5;
  const curve = tucked && frame<=3;
  const x=curve?tx+3:tx;
  const bend=curve?bx-2:bx;
  b.stroke(red,6,hx-1,hy,bx,by,bend,(ty+by)/2,x,ty);
  b.stroke('#e75640',4,hx-1,hy-1,bx,by-1,bend,(ty+by)/2,x,ty-1);
  b.line('#ff9955',hx-3,hy-2,bx,by-2,2);
  b.oval('#ed6643',bx,by,3,3);
  b.line(cream,x,ty,bend,(ty+by)/2,4);
  b.oval(cream,x,ty,2);
  b.line(light,x-1,ty-1,x+1,ty-1,2);
  // Far paws sit one pixel behind the sunlit flank.
  const heelX=tucked?hx-1:frame===4?hx-9:frame===5?hx-11:frame===6?hx-7:hx-4;
  const heelY=tucked?0:frame===4?-1:frame===5?-6:frame===6?-11:-7;
  const foreX=tucked?sx+4:release?sx+2:sx+7;
  const foreY=tucked?(rising?-3:0):release?sy+8:frame===6?-4:0;
  for(const side of [1,0]){
    const x=heelX-2*side, yy=heelY-2*side;
    const knee=tucked?hx+3:hx-3;
    const rise=hy + (tucked?3:4);
    b.stroke(side?dark:red,3,hx,hy,knee,rise,x,yy,x+2,yy);
    if(!side)b.line(orange,hx,hy,knee,rise,2);
    b.line(dark,x,yy,x+2,yy,2);
    const arm=foreX+2*side,base=foreY-2*side;
    b.stroke(side?dark:red,3,sx,sy,arm-(release?4:2),base-3,arm,base);
    b.line(dark,arm,base,arm+2,base-Number(release),2);
  }
  b.stroke(red,9,hx,hy,sx,sy);
  b.stroke('#ea5941',7,hx,hy-1,sx,sy-1);
  b.line(flame,hx-1,hy-4,sx+1,sy-4,2);
  b.line('#fec35b',hx-1,hy-4,hx+1,hy-4);
  b.line('#ffd182',hx+3,hy+3,sx+1,sy+3,2);
  b.oval(red,hx,hy+1,4,tucked?4:3);
  b.oval('#f36b40',hx,hy,3,3);
  b.oval(cream,sx+1,sy,4,4);
  const ear=frame>=4 && frame<=6 ? -3 : 0;
  b.poly(red,fx-6,fy-1,fx-7+ear,fy-10,fx-1,fy-5,fx+4+ear,fy-8,fx+5,fy-3,
    fx+8,fy+2,fx+1,fy+5,fx-4,fy+5);
  b.poly(flame,fx-5,fy-3,fx-6+ear,fy-8,fx-1,fy-4,fx+4+ear,fy-7,
    fx+3,fy-3,fx+6,fy,fx,fy-1,fx-4,fy+1);
  b.poly(dark,fx-5+ear,fy-7,fx-2,fy-5,fx-4,fy-3);
  b.poly(cream,fx-7,fy+1,fx-3,fy+2,fx,fy+1,fx+7,fy+2,fx+3,fy+4,fx-4,fy+5);
  b.oval(ink,fx,fy-1,2,2);
  b.oval(frame===1?'#ff7260':gold,fx,fy,1,1);
  b.line(ink,fx-3,fy-3,fx+2,fy-1);
  b.dot(light,fx+1,fy-1);
  b.oval(ink,fx+7,fy+2,1);
  b.line(ink,fx+2,fy+3,fx+6,fy+3);
  b.line(light,fx+3,fy+3,fx+3,fy+5);
}

/** A newt's warning is a curl of the orange underside at both ends. Its
 * throat and chin remain legible above the river even when its feet vanish. */
export function riverWarning(b: Brush, frame: number) {
  const rise=frame===1?2:frame===2?5:8;
  const end=-13-rise;
  b.stroke('#155467',6,-5,-6,-14,-6,-21,-9,-22,end+1,-17,end,-12,end+3,-14,end+6);
  b.stroke('#ff7b45',4,-12,-6,-21,-10,-21,end+1,-17,end,-12,end+3,-14,end+6);
  b.stroke('#ffdf76',1,-21,-10,-21,end+1,-17,end,-13,end+2);
  b.oval('#104a57',-17,end+5,1.7,2);
  b.dot('#318968',-17,end+4);
  for (const side of [-1,1]) {
    b.line('#194b54',side*5,-5,side*9,-1,3);
    b.line('#46bf8b',side*5,-5,side*8,-2,2);
    b.line('#76d48a',side*7,-1,side*11,-1);
  }
  for(let x=-9;x<=4;x+=4)b.poly('#f26056',x-2,-7,x-2,-12,x+2,-7);
  b.oval('#164b60',-1,-6,11,5);
  b.oval('#248e7b',-1,-7,10,4);
  b.line('#94e88a',-9,-8,-3,-10,2);
  b.line('#ff8250',3,-6,10,end+4,7);
  b.line('#ffe576',6,-5,12,end+5,3);
  b.oval('#287578',7,end+3,7,5);
  b.oval('#50c5a1',8,end+2,7,4);
  b.oval('#68e6a4',12,end+1,4,2);
  b.line(ink,7,end+4,16,end+2);
  for(const x of [9,12,15])b.line(light,x,end+3,x,end+5);
  b.oval(ink,6,end,2,2);
  b.oval(gold,6,end+1,1.4,1);
  b.line(ink,4,end-2,8,end);
  b.dot(light,5,end-1);
  b.dot('#276564',15,end+1);
}

export function footfall(b: Brush, frame: number) {
  const backs=[-5,-9,-13,-15,-12,-9,-5,-3];
  const soles=[-1,-2,-4,-6,-6,-3,-1,-1];
  const front=[4,1,2,6,9,10,7,5];
  const rise=[-4,-5,-7,-7,-4,-1,-1,-3];
  const i=frame-1;
  for(const s of [1,0]) {
    const x=backs[i]-s, y=soles[i]-2*s;
    b.line('#baa465',-4,-6,x,y,3);
    b.line('#fff3bf',-4,-7,x,y-1,2);
    b.line('#655043',x-2,y,x+1,y,2);
    b.line('#866446',front[i]-3,-5,front[i]+s,rise[i]-s,2);
    b.line(light,front[i]-1,-6,front[i]+s,rise[i]-s,2);
  }
}

/** A pair of long outer primaries lift first. A folded leg releases the last
 * talon as the second wingbeat carries Nightkite up to the gold feathers. */
export function launchWings(b: Brush, y: number, frame: number) {
  const top=y-[0,23,33,11][frame];
  const width=[0,27,22,34][frame];
  for(const side of [-1,1]) {
    const d=side<0?4:0;
    b.poly('#4b325f',side*10,y+8,side*(width-6),top+8+d,side*(width+2),top-2+d,
      side*(width-10),top-1+d,side*8,y-6);
    for(let i=0;i<6;i++){
      const x=width+4-i*2;
      const ty=top+i*3+d;
      b.poly(i%2?'#6855a2':'#826fc6',side*11,y+5,side*(x-4),ty+7,
        side*x,ty,side*(x-5),ty+1);
      b.line(i%2?'#cb88fc':'#dec0fe',side*(x-1),ty+1,side*(x-5),ty+3,2);
    }
    b.stroke('#a780dc',3,side*10,y-7,side*(width-10),top+4+d,side*(width-2),top+2+d);
    const flex = frame===1 ? (side===-1?6:3) : frame===2?4:1;
    const bottom = y+15+flex;
    b.line('#db754a',side*6,y+10,side*8,bottom-1,3);
    b.line('#ffc65d',side*6,y+10,side*8,bottom-2);
    b.line('#ffc65d',side*8,bottom-1,side*11,bottom,2);
    b.line(dark,side*11,bottom,side*10,bottom+2);
  }
}

export function throatSac(b: Brush, y:number, frame:number) {
  const r=4+frame;
  const x=11+frame, v=y+8;
  b.oval('#39565a',x,v,r+2,r+1);
  b.oval('#69967a',x,v,r+1,r);
  b.oval('#bddb7b',x+1,v-1,r,r-1);
  b.oval('#f6e687',x+1,v-2,r-1,r-3);
  b.line('#f9eead',x+1,v+3,x+4,v,2);
  b.stroke('#e4edb5',1,x-1,v+5,x+3,v+5,x+5,v+3);
  b.oval(light,x+2,v-4,1.7,1);
  b.dot(light,x+4,v-2);
}

export function chargedPore(b: Brush, frame:number, y:number) {
  const x=-1;
  if (frame===8) {
    b.oval('#8d3659',x,y-10,4,2);
    b.oval('#fdac70',x,y-11,3,1);
    b.line(ink,x-1,y-11,x+1,y-11);
    return;
  }
  const r=frame+1;
  b.oval('#a83a6c',x,y-10,r+1,r);
  b.oval('#fa785a',x,y-11,r,r-1);
  b.oval('#ffe17b',x,y-12,r-1,r-2);
  b.dot(light,x-1,y-13);
  if(frame>1) {
    b.dot(gold,x-3,y-15);
    b.dot(light,x+2,y-16);
    b.dot('#ffc363',x,y-17);
  }
}

/** A warning puff opens out from a single vent before the darts diverge. */
export function sporePuff(c:CanvasRenderingContext2D,x:number,y:number,remaining:number) {
  const q=1-remaining;
  const old=c.globalAlpha;
  for(let i=0;i<11;i++){
    const k=Math.max(0,q-i*.018);
    const u=x-1+Math.round(k*(i%2===0?1:-1)*(2+i*.86)+k*3*Math.sin(i*.39+k*7));
    const v=y-18-Math.floor(k*28);
    c.globalAlpha=old*(.54+k*.22);
    c.fillStyle=i%3?'#ffd875':'#fff8cf';
    const r=1+Math.ceil(k*2);
    c.fillRect(u-r,v-r,r*2,r*2);
    if(i%4===0)c.fillRect(u+2*r,v-r*2,1,1);
  }
  c.globalAlpha=old;
}

