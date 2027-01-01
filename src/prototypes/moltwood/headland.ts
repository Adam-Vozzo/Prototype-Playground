import { Atlas, Brush, paint } from './ink.ts';
import { clamp, wet } from './world.ts';
import { reflect } from './stream.ts';
import type { Glade, Land, Point } from './world.ts';

const ink='#45304a',rope='#ffe0a3',sun='#ffbd66',bleach='#fff3be';

function duneArch(b:Brush,swing:number) {
  // Strata point out to the sea. An unpainted arch lets the tide cross.
  const shadow='#363751',rock='#50607c',flat='#6a8095',edge='#9ab09e';
  b.poly(shadow,-43,-1,-39,-11,-35,-15,-30,-38,-20,-52,-11,-54,-8,-59,
    9,-56,19,-48,29,-44,33,-30,30,-20,40,-8,42,-1,24,1,17,-3,15,-19,7,-31,-5,-32,-14,-23,-18,-5,-23,0);
  b.poly(rock,-39,-4,-35,-15,-30,-38,-19,-50,-11,-53,-8,-58,9,-56,21,-46,29,-43,
    30,-31,28,-26,19,-29,7,-37,-7,-39,-19,-29,-24,-11,-29,-4);
  b.poly(flat,-40,-3,-36,-14,-31,-20,-30,-36,-19,-50,-9,-55,-16,-43,-23,-31,-24,-23,-30,-15,-33,-5);
  b.poly(flat,5,-50,18,-47,28,-39,23,-32,18,-37,11,-38);
  b.poly(rock,18,-22,22,-18,27,-24,30,-17,39,-4,28,-2,20,-5);
  b.poly(flat,24,-21,30,-13,32,-7,23,-8,20,-17);
  b.stroke(edge,2,-39,-5,-34,-14,-31,-16,-27,-33,-20,-42);
  b.stroke(edge,2,-9,-55,-17,-48,-22,-47,-29,-37);
  for(const [x,y,w] of [[-32,-31,11],[-34,-24,12],[-26,-45,17],[-21,-49,18],[14,-39,14],[20,-9,15],[-40,-7,19]]){
    b.line(shadow,x,y,x+w,y+2);
    b.line(edge,x+2,y-1,x+w*.7,y);
  }
  for(const [x,y,w] of [[0,-55,13],[15,-47,10],[-22,-43,9],[-31,-13,7],[28,-7,9]]) {
    b.oval('#195162',x,y,w,4);b.oval('#379878',x-1,y-1,w-1,3);b.oval('#72c277',x-3,y-2,w*.63,2);
    b.box('#b8dc75',x-w+2,y-3,w*.5,1);
    for(let j=0;j<3;j++)b.line('#317f6c',x-w+j*3,y,x-w+j*3,y+4+(j%2)*3);
  }
  b.stroke(ink,2,-18,-32,-10,-27,4,-24,16,-28);
  b.stroke(rope,1,-18,-33,-10,-28,4,-25,16,-29);
  for(const [x,y] of [[-11,-28],[-3,-25],[5,-25],[12,-27]]){
    b.poly(x<0?'#f68151':'#75e6bd',x-2,y+1,x+2,y+1,x+swing,y+8);
    b.line(bleach,x-2,y+1,x+1,y+1);
  }
  for(const x of [-34,-29,28,35]){
    b.oval(shadow,x,-1,4,2);b.oval(flat,x-1,-2,3,1);b.box(edge,x-2,-3,2,1);
  }
}
function cutter(b:Brush,wave:number) {
  const trim='#643343',wood='#ac5849',plank='#75394b',beam='#dd8655';
  b.poly(trim,-39,-13,-27,-22,-5,-17,19,-24,36,-21,29,-7,16,-3,-16,-1);
  b.poly(plank,-36,-14,-24,-19,-3,-15,22,-22,32,-20,16,-12,-17,-8);
  b.poly(wood,-38,-12,-13,-13,13,-15,36,-22,27,-5,11,-2,-19,0);
  b.stroke(trim,2,-39,-14,-21,-11,9,-15,37,-23);
  b.stroke(beam,2,-39,-16,-21,-13,9,-17,37,-25);
  b.stroke(rope,1,-39,-17,-21,-14,9,-18,37,-26);
  b.stroke(plank,2,-33,-10,-19,-6,18,-11,34,-18);
  b.stroke(sun,1,-31,-10,-19,-7,17,-12,34,-19);
  b.stroke(trim,2,-18,-1,18,-6,28,-9);
  for(let i=0;i<5;i++){
    const x=-18+9*i,y=-6-i;
    b.oval(trim,x,y,3);b.oval(sun,x-1,y-1,2);b.oval(ink,x-1,y-1,1);
  }
  b.line(ink,-8,-14,-18,-65,5);b.line(beam,-9,-14,-19,-65,2);
  b.line(rope,-38,-17,-19,-63);
  b.stroke(rope,1,-17,-61,8,-41,35,-25);
  b.line(plank,-19,-52,14,-52,3);b.line(sun,-18,-53,15,-53);
  b.poly('#cf8d67',-12,-49,12,-51,19+wave,-43,20+wave,-33,27+wave,-26,
    12,-29,4,-26,0,-31,-8,-28,-12,-39);
  b.poly(rope,-12,-50,11,-51,15+wave,-43,16+wave,-35,20+wave,-30,9,-32,4,-29,-3,-33,-8,-30);
  b.poly(bleach,-12,-50,-8,-48,-7,-34,-9,-32,-13,-40);
  b.stroke('#a04551',3,-11,-44,5,-44,15+wave,-46);
  b.stroke('#ab485a',2,-9,-39,7,-40,15+wave,-42);
  b.poly('#bb3944',-17,-63,-4,-66,7,-62+wave,1,-60+wave,3,-56+wave,-8,-60,-17,-58);
  b.line('#ff9161',-16,-62,-5,-65);
  b.oval('#eaac54',-18,-66,3);b.box(bleach,-20,-68,2,2);
  for(const x of [-29,-17,17,28]){
    b.oval(trim,x,-1,6,2);b.oval(beam,x-2,-2,4,2);b.line(rope,x-4,-3,x-1,-3);
  }
}
function glassBells(b:Brush,wave:number) {
  const indigo='#544773',blue='#5080b1',spark='#cffff0';
  for(const side of [-1,1]) {
    b.poly(indigo,side*31,-1,side*24,-10,side*19,-43,side*23,-52,side*27,-47,side*27,-29,side*36,-2);
    b.poly(blue,side*29,-4,side*24,-17,side*21,-44,side*24,-47,side*25,-24,side*33,-6);
    b.line('#a9efda',side*24,-46,side*25,-26);
    b.oval(indigo,side*26,-2,10,3);b.oval(blue,side*25,-3,8,2);b.box('#d7e6cd',side*25-4,-5,6,2);
  }
  b.stroke(ink,5,-32,-47,-8,-41,7,-41,33,-48);
  b.stroke('#a77995',2,-32,-48,-8,-42,7,-42,33,-49);
  for(let i=-2;i<=2;i++){
    const x=i*9,y=-9-Math.abs(i)*8,dx=x+wave*(3-Math.abs(i));
    b.line(rope,x,-42-Math.abs(i)*2,dx,y-11);
    b.poly('#52436f',dx-5,y,dx-4,y-8,dx,y-16,dx+4,y-7,dx+5,y);
    b.poly('#5ccacf',dx-4,y-2,dx-3,y-8,dx,y-15,dx+2,y-5,dx+2,y-2);
    b.line(spark,dx-2,y-8,dx,y-13);
    b.line('#ffabdd',dx-4,y-2,dx+4,y-2);
    b.oval('#feeaa3',dx,y+2,1,2);
  }
}
export function seamark(region:number,wave:number) {
  const b=new Brush(96,88,48,81);
  if(region===1)duneArch(b,wave);
  else if(region===2)cutter(b,wave);
  else glassBells(b,wave);
  b.outline(ink);
  return b.finish();
}
export function headland(c:CanvasRenderingContext2D,a:Atlas,p:Glade,h:Point,land:Land,time:number){
  const wave=Math.round(Math.sin(time*3.75+p.x)*1.7);
  const art=a.get('headland'+p.region+':'+wave,()=>seamark(p.region,wave));
  const x=p.x+(p.horizontal?-16:-43),y=p.y-(p.horizontal?30:10);
  const flood=wet(land,x,y),sail=p.region===2;
  const bob=flood&&sail?1+Math.round(Math.sin(time*2.3)):0;
  c.beginPath();c.ellipse(x+3,y+1,38,6,0,0,Math.PI*2);c.fillStyle='#22284142';c.fill();
  if(flood)reflect(c,art,x,y,1,time,art.height-7,17,.42);
  c.globalAlpha=1-.57*clamp(1.45-Math.hypot((x-h.x)/49,(y-20-h.y)/46));
  paint(c,art,x,y-bob,1,7);
  if(flood){
    c.fillStyle='#bcfff4';
    c.fillRect(x-39,y,13+wave,1);c.fillRect(x+18,y+1,17-wave,1);
  }
  c.globalAlpha=1;
}
