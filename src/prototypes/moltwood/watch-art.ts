import { Brush, ink } from './ink.ts';
import type { Watch } from './history.ts';

const milk='#fffcd1',gold='#ffbe44',violet='#57417d';

/** Small enamel portraits keep the silhouettes readable at 38 CSS pixels. */
export function watchBadge(watch:Watch) {
  const b=new Brush(40,40,20,19);
  const warm=watch.defeated;
  b.oval('#432843',0,0,16,16);
  b.oval(warm?'#ba642f':'#227292',0,0,15,15);
  b.oval(warm?'#ffe582':'#adf7ff',0,-1,15,14);
  b.oval(warm?'#ad6635':'#2e5782',0,0,13,13);
  b.oval(warm?'#553747':'#433766',0,0,12,12);
  if(watch.kind==='boar'){
    b.oval('#87394a',0,0,10,9);
    b.oval('#c6534c',0,-2,9,7);
    for(const s of [-1,1]){
      b.poly('#883e4c',5*s,-6,12*s,-11,10*s,-3);
      b.line('#ed8452',7*s,-7,11*s,-10,2);
      b.poly(milk,6*s,5,10*s,0,10*s,6,6*s,8);
      b.line(ink,3*s,-2,7*s,-4,2);
      b.dot(gold,5*s,-1);
    }
    b.oval(ink,0,4,6,4);b.oval('#eb7560',0,3,5,3);
    b.box(ink,-3,2,2,3);b.box(ink,2,2,2,3);
    b.stroke('#ffad54',2,-3,-7,0,-11,3,-7);
  }else if(watch.kind==='owl'){
    b.oval('#8a5bbf',0,0,10,11);
    for(const s of [-1,1]){
      b.poly('#bd83ef',s,-5,s*12,-10,9*s,-1,3*s,4);
      b.oval(milk,s*5,0,5,6);
      b.oval(violet,s*4,0,4,5);
      b.oval('#ffcd48',s*4,1,3);
      b.oval(ink,s*4,1,2);
      b.dot(milk,s*4,0);
      b.line(violet,s,-2,s*10,-7,2);
    }
    b.poly(gold,0,7,-2,3,2,3);
  }else if(watch.kind==='toad'){
    b.oval('#21857d',0,3,12,8);
    b.oval('#83daa0',0,1,11,6);
    b.oval(milk,0,5,9,4);
    b.oval('#992851',0,4,8,3);
    b.line('#ff8799',-3,5,4,5,2);
    for(const s of [-1,1]){
      b.oval('#50bb84',s*7,-5,4,5);
      b.oval(milk,s*7,-5,3);
      b.oval(ink,s*7,-5,2);
      b.dot(milk,s*7,-6);b.dot('#247466',s*2,0);
    }
  }else{
    b.oval('#7d8def',0,2,6,9);
    b.oval('#b8f2ff',0,5,4,5);
    for(const s of [-1,1]){
      b.stroke('#85e3ff',2,2*s,-4,9*s,-9,9*s,-15);
      b.stroke('#eafbff',2,8*s,-8,13*s,-10,13*s,-13);
      b.line('#eafbff',5*s,-7,4*s,-12,2);
      b.poly('#6f9ed8',s*4,-2,s*11,-3,s*6,1);
      b.oval(ink,s*3,1,1,2);
    }
    b.line(ink,-1,5,1,5,2);b.line(milk,0,-3,0,1,2);
  }
  b.oval(ink,0,13,7,6);
  if(warm){
    b.poly(gold,0,7,2,11,6,11,3,14,4,18,0,16,-4,18,-3,14,-6,11,-2,11);
    b.box(milk,-1,11,3,3);
    if(watch.record){
      b.line(milk,-12,-14,-12,-8);
      b.line(milk,-15,-11,-9,-11);
    }
  }else{
    b.oval('#71e9f7',0,13,5,4);
    b.oval(ink,2,11,4);
    b.box(milk,-5,15,10,1);
  }
  return b.finish();
}
