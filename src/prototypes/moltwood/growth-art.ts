// The second molt changes each part's silhouette. All coordinates are local
// to Rye's moving skeleton, including the folded wings and the landing squash.
import { Brush, ink } from './ink.ts';

const white = '#fff9d9';
const hot = '#ee7744';
const blue = '#3185a5';
const mint = '#bdfdff';
const lemon = '#ffe469';
const rose = '#e34b86';
const blush = '#ffb4bc';
const gold = '#fbb439';

export function forkTail(b: Brush, y: number, t: number, pose: number) {
  const base = t - 1;
  b.poly('#903548',-7,y+6,-18,base+5,-16,base+2,-28,base+1,-23,base-4,-27,base-9,
    -14,base-6,-15,base-2,-9,y,-4,y+3);
  b.poly(hot,-6,y+5,-16,base+4,-14,base,-25,base,-21,base-4,-25,base-8,
    -15,base-6,-17,base-2,-10,y+1);
  b.stroke(lemon,2,-9,y+4,-16,base+2,-13,base,-23,base,-20,base-4,-22,base-6,-15,base-5);
  b.stroke(white,1,-16,base+2,-13,base,-24,base);
  b.line(white,-23,base-7,-18,base-6);
  if (pose % 4 < 2) {
    b.line(white,-28,base-5,-26,base-5);
    b.line(lemon,-27,base-6,-27,base-4);
  }
}

export function silkFringe(b: Brush, y: number, flap: number) {
  const upper = y - 11 + flap;
  b.poly('#584076',-10,y-4,-20,upper-2,-24,upper+2,-22,y,-26,y+5,-22,y+7,-17,y+5);
  b.poly('#c28cf5',-14,y-4,-20,upper,-22,upper+2,-19,y,-22,y+4,-17,y+2);
  b.line('#f8c8fa',-20,upper,-22,upper+2);
  b.line('#ee7dd0',-22,y+5,-24,y+8);
  b.oval('#fab7ed',-24,y+8,1.4);
}

export function silkEyes(b: Brush, y: number, flap: number) {
  const upper = y - 8 + flap;
  b.oval('#a63581',-16,upper+3,3,2);
  b.oval(lemon,-16,upper+3,1.6,1.6);
  b.oval(ink,-16,upper+3,1);
  b.dot(white,-17,upper+2);
  b.line('#fd9bce',-17,y+3,-13,y+2);
  b.dot(white,-18,y+4);
}

export function riverFan(b: Brush, y: number, stride: number) {
  const base = y + 6 + Math.round(stride*.5);
  b.poly('#235078',-10,y+7,-16,base-3,-20,base-3,-23,base-1,-19,base+1,-24,base+3,
    -20,base+5,-15,base+5,-10,base+2);
  b.poly('#21bec4',-11,base+1,-19,base-2,-21,base-1,-16,base+1,-21,base+3,-17,base+4);
  b.line(mint,-12,base+1,-20,base-1);
  b.line(mint,-12,base+1,-20,base+3);
  b.line('#67eff7',-16,base+3,-16,base+4);
  b.dot(white,-21,base-1);
}

export function thornFan(b: Brush, y: number) {
  for (let i=0; i<4; i++) {
    const x = -13 + Math.abs(i-2), row = y + i*4-6;
    b.poly('#22544a',x+7,row+1,x-8,row-6,x-3,row+1,x+6,row+4);
    b.line('#daf771',x+2,row,x-6,row-4,2);
    b.line('#67b245',x+3,row+1,x-4,row-2,2);
    b.line(white,x-7,row-5,x-4,row-3);
  }
  b.oval('#a4365e',-12,y-6,2);
  b.oval('#fb6595',-12,y-7,1);
  b.dot(white,-13,y-7);
}

export function lotus(b: Brush, x:number, y:number) {
  for (let i=0;i<5;i++) {
    const a=i*1.257+Math.PI/2;
    const xx=x+Math.cos(a)*3.3, yy=y+Math.sin(a)*3.3;
    b.oval('#a13d73',xx,yy,2.7);
    b.oval('#ff7eb0',xx,yy,2.1);
    b.oval(blush,xx-.6,yy-.8,1.3);
    b.dot(white,xx,yy-1.2);
  }
  b.oval(rose,x,y,2.3);
  b.oval(lemon,x,y-.5,1.4);
  b.dot(white,x-1,y-1);
}

export function featherPair(b: Brush, head:number, wiggle:number) {
  const y = head - 13 + Math.round(wiggle/2);
  b.poly('#5151a1',-7,head-6,-12,head-11,-21,y-3,-19,y+1,-14,y+4,-20,y+3,-17,y+7,-11,head-6);
  b.stroke('#6fb9e6',2,-8,head-6,-14,y+1,-19,y-1);
  b.line(mint,-12,y+2,-19,y-2);
  b.line(white,-14,y+1,-18,y-1);
  b.line('#9fd9fc',-13,y+6,-18,y+4,2);
  b.poly(blue,6,head-6,10,head-11,15,y-2,15,y+2,12,y+5,13,y+5,8,head-5);
  b.stroke('#c4faff',2,7,head-6,11,head-10,14,y);
  b.line(white,11,head-10,14,y-1);
}

export function budHorn(b: Brush,x:number,d:number,y:number,pose:number) {
  const xx=x+d*5, top=y-15;
  b.stroke(ink,3,xx,top,xx+d*3,top-4,xx+d*3,top-6);
  b.stroke(ink,3,xx,top-1,xx-d*2,top-4);
  b.stroke(ink,3,xx+d*2,top-3,xx+d*7,top-5,xx+d*7,top-7);
  b.line('#ffbc61',xx+d*2,top-3,xx+d*7,top-5);
  b.line(white,xx+d*7,top-5,xx+d*7,top-7);
  b.stroke('#ffb676',1,xx,top,xx+d*3,top-4,xx+d*3,top-6);
  b.line(white,xx,top-1,xx-d*2,top-4);
  b.oval('#b4484e',xx+d*3,top-6,2);
  b.oval('#fe7966',xx+d*3,top-7,1.4);
  b.dot(pose%4===1?white:lemon,xx+d*3-1,top-7);
  b.line(white,x+d*6,y-11,x+d*9,y-13,2);
}

export function leafVeil(b: Brush, y:number, wiggle:number) {
  b.poly('#236054',-8,y-5,-3,y-12,3,y-11,10,y-15,11,y-9,10,y-3,6,y-4);
  b.poly('#49be83',-7,y-6,3,y-10,9,y-13,9,y-5);
  b.line('#b8f872',1,y-9,8,y-11);
  b.line('#e6ffb1',6,y-8,10,y-14);
  b.oval('#1c766c',10,y-4,2);
  b.oval('#6ae8de',10,y-5,1.4);
  b.dot(white,9,y-5);
  const point = y + 2 + Math.round(wiggle*.6);
  b.poly('#247654',-5,y-7,-10,y-5,-11,point,-8,point-2,-7,point+2,-5,y-3);
  b.line('#96ed6c',-6,y-5,-9,point-2,2);
  b.dot(white,-9,point-2);
}

export function silkCurls(b: Brush, head:number, pose:number) {
  for(const d of [-1,1]){
    const x=4+d*6;
    const y=head+2, y2=y+Math.round(Math.cos(pose*.785));
    b.stroke('#fff3a0',1,x,y,x+d*7,y2-3,x+d*10,y2-5,x+d*10,y2-7,x+d*8,y2-7);
    b.stroke(white,1,x,y+1,x+d*7,y2+2,x+d*11,y2+4);
    b.line('#ffce77',x+d*4,y+1,x+d*10,y2-1);
    b.oval(gold,x+d*8,y2-7,1.3);
    b.dot(white,x+d*8,y2-8);
  }
}

export function pinkCurl(b: Brush, y:number, wiggle:number) {
  const tip=y+3+Math.round(wiggle*.55);
  b.stroke(ink,4,5,y+5,8,y+7,14,y+7,16,y+5,16,tip);
  b.stroke('#d64468',3,5,y+5,8,y+7,14,y+7,16,y+5,16,tip);
  b.stroke(blush,1,5,y+5,8,y+6,14,y+6,16,y+4,16,tip);
  b.oval('#8b335b',15,tip,2.4);
  b.oval('#ff90a5',15,tip-.3,1.7);
  b.dot(white,15,tip-1);
}

export function lights(b: Brush, y:number, pose:number, rear:boolean) {
  for (let i=0;i<3;i++) {
    const x=rear? -5+i*5 : -11+i*3;
    const h=rear? y+3+(i===1?2:0) : y+1+i*2;
    b.oval('#114255',x,h,2.6);
    b.oval('#2ac3c1',x,h,2);
    b.oval(mint,x-.6,h-.6,1+Number((pose+i*2)%8<3)*.5);
    b.dot(white,x-1,h-1);
  }
}
