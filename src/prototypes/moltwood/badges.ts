import { Brush, ink, pixel } from './ink.ts';
import { dawnBadge } from './dawn-art.ts';
import type { Part } from './traits.ts';

const milk = '#fffde6', gold = '#ffe16b', peach = '#ff9861', berry = '#ac3b61';
const foam = '#b7fff5', pool = '#28c5c0', deep = '#2768a2';
const mint = '#adf373', fern = '#58ad5b', pine = '#296450';

/** Distinct part shapes fit both the field notes and the small in-game strip. */
export function badge(part: Part, mystery = false) {
  const b = new Brush(28,28,14,14);
  switch(part) {
    case 'thread':case 'scale':case 'snout':case 'heel':
      dawnBadge(b,part);
      break;
    case 'horn':
      for (const s of [-1,1]) {
        b.poly('#8f3946',s*2,8,s*3,2,s*8,-3,s*9,-10,s*11,-5,s*10,1,s*7,5,s*6,9);
        b.poly(peach,s*3,6,s*4,2,s*6,-6,s*6,-1,s*10,-4,s*9,0,s*6,5,s*5,8);
        b.stroke(gold,2,s*8,-2,s*6,1,s*4,5);
        b.line(milk,s*9,-5,s*9,-8);
        b.line('#b05038',s*3,4,s*7,5);
        b.line('#ffc26f',s*3,6,s*6,7);
      }
      b.oval('#92324c',0,8,6,2);
      b.line('#f27356',-5,7,4,7,2);
      b.line(gold,-3,7,0,7);
      break;
    case 'fin':
      b.poly(deep,-9,5,-11,-1,-8,-3,-5,1,-6,-6,-1,-9,2,-1,7,-7,11,-3,7,3,9,7,3,9,-5,9);
      b.poly(pool,-8,3,-9,0,-6,2,-4,2,-4,-5,-1,-7,2,2,7,-5,9,-3,5,3,7,6,-4,7);
      b.stroke(foam,2,-2,6,-1,1,-2,-6);
      b.line(foam,-1,5,7,-3,2); b.line(foam,-3,5,-8,0);
      b.poly('#6de4ec',-2,5,-9,6,-10,9,-2,10,5,8,3,6);
      b.line(milk,-8,7,-2,7);
      break;
    case 'moth':
      for(const s of [-1,1]){
        b.poly('#624f97',0,0,s*5,-7,s*10,-9,s*11,-7,s*10,-3,s*7,0,s*9,4,s*6,9,s*2,8);
        b.poly('#b682dc',s*2,-1,s*6,-6,s*9,-7,s*8,-3,s*4,0,s*7,4,s*5,7,s*2,5);
        b.line('#fbb6e8',s*3,-2,s*8,-6,2);
        b.oval(gold,s*6,-3,1.5);
        b.dot(milk,s*5,-4);
        b.line('#ffc9ed',s*3,3,s*5,5,2);
        b.stroke(ink,1,s,-4,s*3,-8,s*5,-9);
      }
      b.oval(ink,0,2,2,6);b.oval('#e775a4',0,0,1,3);
      b.line(milk,0,-3,0,-2);
      break;
    case 'thorn':
      for(let i=0;i<9;i++){
        const a=Math.PI*i*2/9;
        const x=(r:number,q=0)=>Math.cos(a+q)*r,y=(r:number,q=0)=>Math.sin(a+q)*r;
        b.poly(i%2?fern:pine,x(5,-.42),y(5,-.42),x(11),y(11),x(5,.42),y(5,.42));
        b.line(mint,x(7),y(7),x(10),y(10));
      }
      b.oval(pine,0,0,7);
      b.oval(fern,-1,-1,6);
      b.oval(mint,-2,-3,4);
      b.oval('#dff697',-3,-3,2);
      b.dot(milk,-3,-4); b.line(pine,2,2,5,1);
      b.line(mint,1,4,4,3);
      break;
    case 'whisker':
      for (const s of [-1,1]) {
        b.stroke('#89483f',2,s*3,0,s*6,-4,s*10,-5);
        b.stroke('#93563d',2,s*3,2,s*7,1,s*11,2);
        b.stroke('#93563d',2,s*3,3,s*6,5,s*8,8);
        b.stroke(milk,1,s*3,0,s*6,-4,s*10,-5);
        b.stroke(gold,1,s*3,2,s*7,1,s*11,2);
        b.stroke(milk,1,s*3,3,s*6,5,s*8,8);
        b.oval('#db7943',s*2,1,3,4);b.oval('#ffe0a6',s*2,0,3,3);
        b.oval(gold,s*10,-5,1);
      }
      b.oval(ink,0,-2,3,2);b.oval('#e57173',0,-3,2,1);b.dot(milk,-1,-3);
      break;
    case 'tongue':
      b.oval(berry,1,-4,10,6);b.oval('#532347',1,-4,8,4);
      b.line(milk,-4,-7,-1,-7,2);b.line(milk,3,-7,6,-7,2);
      b.stroke(berry,7,-3,-2,-7,3,-4,7,4,7,8,4);
      b.stroke('#f16a92',5,-3,-2,-7,3,-4,7,4,7,8,4);
      b.stroke('#ffb0b5',2,-3,-3,-7,2,-5,5,3,6);
      b.oval('#ff92a3',8,3,3,3);b.dot(milk,8,1);
      break;
    case 'tail':
      b.poly('#994033',-10,7,-10,2,0,1,-5,-5,10,-11,4,-3,0,-3,7,4,-3,6,-6,10);
      b.poly('#f57a32',-9,6,-8,3,2,2,-3,-5,8,-9,2,-4,-2,-4,5,3,-4,5,-6,8);
      b.stroke(gold,2,-7,4,3,3,-1,-4,6,-8);
      b.line(milk,0,-4,5,-7);
      b.box('#ffe189',-10,4,3,4);
      break;
    case 'crown':
      b.poly('#bf5c31',-10,-6,-5,-2,0,-8,5,-2,10,-6,7,6,5,8,-6,8,-8,5);
      b.poly('#ffb136',-9,-4,-4,0,0,-7,4,0,9,-4,6,5,-6,5);
      b.stroke(gold,2,-9,-5,-5,-1,0,-7,5,-1,9,-5);
      b.line(gold,-6,5,6,5,2);
      for(const x of [-10,0,10]){b.oval(gold,x,x?-6:-9,2);b.dot(milk,x-1,x?-7:-10);}
      b.oval(berry,0,1,2,3);b.oval('#ff7c85',0,0,1,2);b.dot(milk,0,-1);
      break;
    case 'hood':
      b.poly(pine,-9,7,-10,0,-6,-7,2,-9,10,-10,9,-4,10,3,5,9,-4,9);
      b.poly(fern,-8,4,-8,-2,-4,-6,7,-9,5,-3,8,2,3,6,-4,6);
      b.poly(mint,-8,0,-4,-6,7,-9,2,-4,-2,-4,-3,-2);
      b.line('#dcfca1',-6,-3,4,-7);
      b.poly('#3c3646',-7,5,-5,0,0,-3,5,0,7,5,4,8,-4,8);
      b.oval('#f3bd73',0,4,5,3);b.oval(ink,-2,3,1);b.oval(ink,3,3,1);
      b.oval(foam,5,-1,1);b.dot(milk,5,-2);
      break;
    case 'glow':
      for(const [x,y,r] of [[-5,2,5],[1,-4,5],[6,5,4]]) {
        b.oval('#314879',x,y,r+1);
        b.oval('#359ac5',x,y,r);
        b.oval('#6cead7',x-1,y-1,r-1);
        b.oval(foam,x-1,y-2,r-3);
        b.dot(milk,x-2,y-2);
      }
      b.line(milk,8,-7,8,-3);b.line(milk,6,-5,10,-5);
      b.dot(gold,-8,-7);
      break;
    case 'sail':
      b.poly('#494c95',-6,7,-8,3,-5,-5,3,-9,10,-10,8,-4,3,0,7,-1,1,5);
      b.poly('#70a5e0',-5,5,-6,2,-3,-5,6,-8,2,-3,7,-5,-1,3);
      b.poly('#c9efff',-6,3,-3,-5,4,-8,-3,0);
      b.stroke('#e8f2ff',2,-9,9,-2,0,7,-7);
      b.line(deep,-3,2,1,2);
      b.line(milk,1,-2,5,-4);
      break;
    case 'shell':
      for(const s of [-1,1]){
        b.poly(berry,0,7,s*9,5,s*11,-4,s*4,-3,s*3,-8,0,-5);
        b.poly('#ec78a0',0,5,s*7,4,s*10,-3,s*4,0,s*3,-4);
        b.line('#ffc2cd',s*5,2,s*9,-2,2);
      }
      b.poly('#bc3464',0,-10,-5,-3,-4,4,0,8,4,4,5,-3);
      b.poly('#ff98b7',0,-9,-4,-2,-3,2,0,5,3,2,4,-2);
      b.line(milk,-1,-6,-2,-1,2);
      b.oval(pine,0,7,8,2);b.line(mint,-6,6,5,6,2);b.oval(gold,0,5,2);
      break;
  }
  b.outline(ink);
  if (mystery) {
    const shade = pixel('#352640');
    for (let i = 0; i < b.data.length; i++) if (b.data[i]) b.data[i] = shade;
  }
  return b.finish();
}
