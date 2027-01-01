import { DARK, LIGHT, R, halo, line, oval, poly, rect, sprite, star, surface, type Ctx } from './ink.ts';
import { companions } from './companions.ts';
import type { Branch } from './places.ts';

const jade = '#6ed9cb';
const shadow = '#27324e';
const pearl = '#fff6d9';
const copper = '#c17040';
const amber = '#ffbe56';
const snow = '#c1f7ff';

const ternBody = [
  '.............#####...',
  '............#bbbbp#..',
  '...........#bp#pp#a#.',
  '...#########pppppaa##',
  '..#bwwwwwwwwppppp###.',
  '.#bdddddwwpppppp#....',
  '#bbbdwwpppppppp#.....',
  '.####dwwwppppp#......',
  '.....#ddwwww##.......',
  '......######.........',
];
const ternInk = { '#':DARK,b:shadow,d:'#376f87',w:'#9bdddc',p:pearl,a:amber };

export function tern(c: Ctx, phase: number, folded: boolean, lifting: boolean) {
  const wing = folded ? 0 : R(Math.sin(phase) * 11);
  const reach = folded ? 0 : R(3 * Math.cos(phase));
  if (!folded) {
    poly(c,shadow,[[-3,0],[1,-wing],[7,-wing+1],[3,-wing+4],[4,0]]);
    line(c,'#64b7bf',2,-wing,4,0);
  }
  // Split tail stays independent of the turn of the near wing.
  const sway = folded ? R(Math.sin(phase*.13)) : 0;
  line(c,DARK,-5,0,-16,-3+sway,2);
  line(c,pearl,-5,0,-15,-3+sway);
  line(c,DARK,-6,1,-15,4+sway,2);
  line(c,'#7ccac7',-6,1,-14,4+sway);
  for (const x of [-2,2]) {
    line(c,DARK,x,3,x-1,6,2);
    line(c,'#fa9744',x,3,x-1,6);
    rect(c,amber,x-1,6,lifting?2:3);
  }
  sprite(c,ternBody,ternInk,-9,-6);
  if (folded) {
    poly(c,shadow,[[-11,2],[-6,-2],[2,-2],[0,1],[-5,2]]);
    line(c,'#65b8be',-7,-1,0,-2);
    rect(c,'#429aaf',-6,0,4);
  } else {
    const elbow = R(-5 - Math.abs(wing)*.27);
    const tip = -12 + reach;
    poly(c,DARK,[[2,0],[-1,-wing*.64-4],[tip,-wing-3],[tip+3,-wing+2],[elbow,2]]);
    poly(c,'#4186a1',[[1,-1],[-2,-wing*.64-3],[tip+2,-wing-2],[tip+4,-wing+2],[elbow,1]]);
    poly(c,pearl,[[1,-1],[-2,-wing*.64-3],[tip+2,-wing-2],[elbow,-wing*.64],[elbow,0]]);
    for (let i=0; i<3; i++) {
      line(c,shadow,tip+2+i,-wing-2+i,tip-2+i,-wing-2+i*2);
    }
    line(c,pearl,tip,-wing-3,-2,-wing*.64-3);
  }
  rect(c,'#ff9258',6,-1,2);
  if (folded && phase % 82 > 79) rect(c,'#d7caa6',5,-4,2);
}

const drakeHead = [
  '...#..........',
  '..#p#...#.....',
  '..#o#..#p#....',
  '###ro##o#.....',
  '#roooroo###...',
  '.#obbroooorr#.',
  '##rrp#rooobbo#',
  '#orrrrrrrrrr#.',
  '.#boorppbpp#..',
  '..##bbrrrro#..',
  '....#oooo##...',
  '.....####.....',
];
const fireInk = { '#':DARK,b:'#782746',r:'#d5463b',o:'#ff8e45',p:'#ffeb97' };

export function drake(c: Ctx, phase: number, hot: number, attack: number) {
  const flap = R(5*Math.sin(phase));
  const shake = R(attack*2);
  const tail = R(4*Math.sin(phase/3));
  const tip = -17;
  // Dorsal scallops travel down the curve of the tail.
  for (let j=0;j<2;j++) {
    for (let i=0;i<=14;i++) {
      const x=tip+i, y=R(tail*(1-i/14) + 6*Math.sin(i/14*Math.PI))+1;
      const width = i < 7 ? 1 : 2;
      if (!j) rect(c,DARK,x-1,y-width-1,3,width*2+3);
      else {
        rect(c,'#dc513c',x,y-width,2,2*width+1);
        rect(c,amber,x,y+width);
        if(i%4===0)rect(c,'#f78542',x,y-width-2,1,2);
      }
    }
  }
  const flame = 2 + R(3*hot);
  halo(c,tip,tail,7 + 9*hot,'#f64522',.35+hot*.48);
  oval(c,'#e44031',tip,tail,flame-1,flame);
  oval(c,'#ffb23c',tip+1,tail,flame-2,flame-1);
  rect(c,LIGHT,tip,tail-2,2,3);
  rect(c,amber,tip-2,tail-flame-2,1,2);
  const wing = (far:boolean) => {
    const a = far ? 3 : -2;
    const lift = -10 + (far ? R(5*Math.sin(phase+.53)) : flap);
    c.save();c.translate(a,0);
    if(far)c.scale(-1,1);
    poly(c,DARK,[[1,-1],[-5,lift],[-13,lift+2],[-9,lift+5],[-10,0],[-6,-2],[-4,1]]);
    poly(c,far?'#7c3655':'#a12544',[[0,-2],[-5,lift+1],[-11,lift+2],[-8,lift+4],[-9,-1],[-6,-3],[-4,0]]);
    line(c,far?'#c25a3b':'#ffb245',0,-2,-5,lift+1);
    line(c,'#df6140',-5,lift+1,-11,lift+2);
    if (!far) line(c,'#e86547',-5,lift+1,-7,-3);
    c.restore();
  };
  wing(true);
  oval(c,DARK,0,1,8,5);
  oval(c,'#bf3e38',0,1,7,4);
  oval(c,'#ffb04c',2,3,4,2);
  for(const x of [-3,3]) {
    line(c,DARK,x,3,x-2,7,2);
    line(c,'#f27138',x,3,x-2,6);
    rect(c,'#ffe581',x-1,7,2);
  }
  wing(false);
  sprite(c,drakeHead,fireInk,3-shake,-10);
  rect(c,'#ffefa9',7-shake,-5,1,2);
  rect(c,DARK,8-shake,-5,1,2);
  if(attack>.1) {
    rect(c,DARK,13-shake,-2,3,2);
    rect(c,LIGHT,14-shake,-2,3);
  }
}

const mothBody = [
  '..###..',
  '.#pjp#.',
  '#pdddp#',
  '#jpdpj#',
  '.#bbb#.',
  '.#pjp#.',
  '..#j#..',
  '..#p#..',
  '..#b#..',
  '..#p#..',
  '...#...',
];
const lunar = { '#':DARK, p:pearl, j:jade, d:'#47417c', b:'#9791e5' };

export function rime(c: Ctx, phase: number, fire: number) {
  const breadth = 11 + R(4*Math.sin(phase));
  const rise = R(2 * Math.cos(phase));
  halo(c,0,0,23,'#658aff',.24+.25*fire);
  for (const sign of [-1,1]) {
    c.save(); c.scale(sign,1);
    const x = breadth;
    const end = -11-rise;
    const tail = 8+R(Math.sin(phase*.5)*2);
    line(c,DARK,3,4,tail,12,2);
    line(c,jade,4,5,tail,12);
    rect(c,snow,tail,12,2,2);
    poly(c,DARK,[[0,-1],[x-4,-2],[x-2,4+rise],[x-4,8],[6,9],[1,4]]);
    poly(c,'#594eb5',[[0,-1],[x-5,-1],[x-3,4+rise],[x-5,7],[6,8],[2,3]]);
    line(c,'#a396ee',3,2,x-4,4+rise);
    line(c,jade,x-4,5,x-6,7);
    poly(c,DARK,[[0,-2],[x-6,end+2],[x+1,end],[x,0],[x-4,3],[1,1]]);
    poly(c,'#635dcc',[[0,-2],[x-5,end+3],[x,end+1],[x-1,-1],[x-4,2],[1,0]]);
    poly(c,'#7ccada',[[1,-2],[x-5,end+3],[x,end+1],[x-4,end+6],[x-3,0]]);
    line(c,snow,x-5,end+3,x,end+1);
    line(c,jade,3,0,x-3,0);
    const eye = Math.max(4,x-5);
    oval(c,'#39325f',eye,-4-rise,2);
    rect(c,fire>.2?LIGHT:jade,eye-1,-5-rise,3,3);
    rect(c,pearl,eye,-5-rise);
    line(c,DARK,1,-3,5,-10,2);
    line(c,'#a1b8ef',1,-3,5,-10);
    rect(c,pearl,5,-11,2,2);
    c.restore();
  }
  sprite(c,mothBody,lunar,-3,-5);
  if (fire>0) star(c,LIGHT,0,1,2);
}

const owlHead = [
  '#.............#',
  '#o#.........#o#',
  '.#oo#######oo#.',
  '.#boopppppoo#..',
  '#opppobbbopppo#',
  '#pbdbpopopbdbp#',
  '#pdjdbopobdjdp#',
  '#pdbdbpbpbdpdp#',
  '#opppododopppo#',
  '.#obbdpopdbbo#.',
  '..##bdpopdb##..',
  '....##bpb##....',
];
const brass = { '#':DARK, o:copper, p:amber, d:shadow, j:snow, b:'#724051' };

export function brassOwl(c: Ctx, phase: number, opening: number) {
  const bob = R(Math.sin(phase*.6)*.6);
  for (const side of [-1,1]) {
    c.save();c.scale(side,1);
    const x = 5+R(10*opening), y = 5-R(9*opening);
    for (let i=0;i<4;i++) {
      const a = x - i + R(3*opening), b = y + i;
      line(c,DARK,2,0,a,b,4,3);
      line(c,i%2 ? copper : '#965141',2,0,a+1,b,2);
      rect(c,amber,a+2,b+1,1,2);
    }
    rect(c,DARK,1,7,4,3);
    rect(c,amber,2,8,3);
    c.restore();
  }
  oval(c,DARK,0,3,6,6);
  oval(c,'#90483c',0,3,5,5);
  for(let i=0;i<3;i++) {
    rect(c,'#e99a48',-3+i,4+i,7-2*i);
    rect(c,'#724453',-1,4+i,3);
  }
  rect(c,amber,0,4,1,4);
  sprite(c,owlHead,brass,-7,-10+bob);
  for(const side of [-1,1]) {
    const x=side*4;
    rect(c,shadow,x-1,-5+bob,3,3);
    rect(c,jade,x,-5+bob,1,3);
    rect(c,LIGHT,x,-5+bob);
    if(opening>.65) star(c,pearl,x,-4+bob,1);
  }
  rect(c,pearl,0,-2+bob,1,2);
}

export function portrait(id: Branch) {
  // Stack a short seamless strip. The paused menu never needs a render loop.
  const ctx = surface(48,36*8);
  for (let i=0;i<8;i++) {
    const phase = Math.PI*i/4;
    ctx.save();
    ctx.translate(24,36*i+18);
    halo(ctx,0,0,21,companions[id].color,.16);
    switch (id) {
      case 'inlet': tern(ctx,phase+Math.PI*.5,false,false); break;
      case 'cinder': drake(ctx,phase,.78,0); break;
      case 'ice': rime(ctx,phase+Math.PI*.5,.1); break;
      case 'city': brassOwl(ctx,phase,.29+.28*Math.cos(phase)); break;
    }
    ctx.restore();
  }
  return ctx.canvas;
}
