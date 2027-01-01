import { crewFace, wings } from './actors.ts';
import { globe, lamp } from './airdeck.ts';
import { DARK, LIGHT, R, line, oval, poly, rect, star, surface, type Ctx } from './ink.ts';
import type { Item } from './catalogue.ts';

// All the little shop illustrations share an 18-pixel cell, including the
// tucked ends of a scarf and the gold tip of the nearest propeller blade.
export const construction=['hull','canopy','boiler','plans'] as const;
export const aloft=['rig','silk','town','ship'] as const;
export const districts=['quay','kiln','mill','clock'] as const;
export const stations=['glass','rig','flame','bell'] as const;
export type Mark=Item | (typeof construction)[number] | (typeof aloft)[number]
  | (typeof stations)[number] | (typeof districts)[number] | 'gilded' | 'book';
const brass='#cb7540',gold='#ffb649',red='#803939',rim='#853f42';
const sea='#57d5c4',foam='#aeffdb',cold='#217890',iron='#543249';

function fire(c:Ctx) {
  poly(c,'#d94b30',[[3,10],[5,6],[5,10],[9,1],[12,7],[12,9],[15,5],[16,12],[12,16],[5,16],[2,13]]);
  poly(c,'#ff8a2f',[[4,12],[8,8],[9,5],[11,11],[14,9],[13,14],[10,16],[7,16]]);
  poly(c,'#ffe45e',[[6,14],[9,9],[12,14],[10,16],[8,16]]);
  rect(c,LIGHT,9,13,2,3);
  rect(c,gold,4,4,1,2);
  rect(c,LIGHT,14,3);
}

function brassWheel(c:Ctx) {
  oval(c,DARK,9,9,8);
  oval(c,brass,9,9,7);
  oval(c,iron,9,9,5);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3-.35,x=Math.cos(a),y=Math.sin(a);
    line(c,brass,9,9,9+6*x,9+6*y,2,1);
    rect(c,gold,9+6*x,9+6*y,2,2);
    rect(c,LIGHT,9+6*x,9+6*y);
  }
  oval(c,DARK,9,9,3);
  oval(c,gold,9,9,2);
  rect(c,LIGHT,8,8,2,1);
}

function envelope(c:Ctx) {
  oval(c,DARK,9,8,8,6);
  oval(c,cold,9,8,7,5);
  oval(c,sea,9,6,6,3);
  oval(c,foam,9,5,5,1);
  line(c,rim,2,8,5,13);
  line(c,rim,16,8,13,13);
  for(const x of [5,12]){
    rect(c,iron,x,4,1,9);
    rect(c,gold,x,4,1,5);
    rect(c,LIGHT,x,5,1,2);
  }
  rect(c,brass,2,8,15);
  star(c,LIGHT,9,8,2);
}

export function stamp(c:Ctx,id:Mark){
  switch(id){
    case 'porter': crewFace(c);return;
    case 'ram':
      crewFace(c,true);
      line(c,brass,1,7,5,14,2,1);
      rect(c,DARK,0,4,6,6);
      rect(c,'#aab7c7',1,5,4,4);
      rect(c,LIGHT,1,5,3);rect(c,'#694859',4,6,1,3);
      return;
    case 'moth': case 'gilded':
      wings(c,9,9,.91,id==='gilded');
      rect(c,gold,7,13,5,3);rect(c,LIGHT,7,13,4);
      return;
    case 'basket':
      for(let i=0;i<10;i++){
        const x=R(9+5*Math.sin(4.1*i)),y=R(4+Math.abs(x-9)*.45+i%3);
        rect(c,brass,x-1,y,4,4);
        rect(c,gold,x-1,y,4,2);
        rect(c,LIGHT,x,y,2);
      }
      poly(c,red,[[1,8],[17,8],[14,16],[4,16]]);
      rect(c,brass,4,9,10,6);
      rect(c,gold,2,8,14,2);
      rect(c,LIGHT,3,8,9);
      rect(c,rim,4,12,11);
      rect(c,cold,8,8,3,8);
      rect(c,sea,8,8,2,6);
      rect(c,foam,8,8,1,3);return;
    case 'alloy':
      poly(c,brass,[[2,13],[4,8],[7,5],[14,3],[16,1],[15,8],[12,13],[7,15]]);
      poly(c,gold,[[2,14],[4,7],[8,4],[15,2],[11,8]]);
      line(c,LIGHT,2,14,13,4);
      for(let j=0;j<3;j++){
        rect(c,'#ffea82',6+3*j,6-2*j,1,4);
        rect(c,rim,7+2*j,11-2*j,4);
      }
      line(c,brass,1,16,7,10);star(c,LIGHT,4,4,1);return;
    case 'wheel': brassWheel(c);return;
    case 'magnet':
      oval(c,cold,8,10,6);oval(c,sea,8,9,5);
      oval(c,'#23556b',8,10,4);oval(c,'#8fffd8',8,9,3);
      star(c,'#fff7c8',8,9,2);rect(c,foam,4,6);
      line(c,cold,12,6,16,2);
      rect(c,gold,13,3,2,2);rect(c,LIGHT,14,3);
      rect(c,gold,16,8,2,2);rect(c,LIGHT,16,8);return;
    case 'flue':
      rect(c,red,1,9,12,6);rect(c,brass,1,10,11,3);
      rect(c,gold,2,10,7);rect(c,rim,0,8,3,8);
      rect(c,brass,9,7,4,9);rect(c,LIGHT,10,7,2,4);
      rect(c,DARK,11,9,2,6);rect(c,'#ee6539',12,10,3,3);
      rect(c,gold,15,7,2,2);rect(c,LIGHT,15,7);
      rect(c,gold,12,3,2,2);rect(c,LIGHT,12,3);
      rect(c,gold,7,2,2,2);return;
    case 'hull':
      poly(c,brass,[[0,7],[14,7],[17,4],[15,11],[11,14],[5,14]]);
      rect(c,rim,3,9,12,3);rect(c,gold,1,7,14);
      for(const x of [4,8,12])rect(c,LIGHT,x,9,2,2);
      rect(c,sea,4,15,9);return;
    case 'canopy': envelope(c);return;
    case 'boiler':
      oval(c,red,9,10,7);oval(c,brass,9,10,6);
      oval(c,DARK,9,10,5);
      rect(c,red,3,2,12,5);rect(c,brass,4,3,10,3);
      rect(c,gold,3,4,12);
      c.save();c.translate(4,6);c.scale(.57,.56);fire(c);c.restore();return;
    case 'plans': case 'book':
      rect(c,id==='plans'?cold:red,2,2,14,14);rect(c,id==='plans'?sea:brass,3,2,12,13);
      rect(c,id==='plans'?'#317da2':'#77313e',5,3,10,11);
      rect(c,LIGHT,4,15,11);
      if(id==='plans'){
        line(c,foam,6,9,10,5);line(c,foam,10,5,13,9);rect(c,foam,7,11,6);
      }else{
        rect(c,gold,7,5,6,4);rect(c,LIGHT,8,6,4);
        rect(c,brass,8,10,4);rect(c,'#ff7060',6,13,2,4);
      }
      return;
    case 'silk':
      rect(c,brass,2,1,2,16);rect(c,LIGHT,2,1,1,11);
      poly(c,'#ca5145',[[4,3],[10,5],[17,3],[14,8],[17,13],[10,14],[4,12]]);
      line(c,gold,4,3,10,5);line(c,gold,10,5,16,3);
      star(c,LIGHT,9,9,2);return;
    case 'ship':
      c.save();c.translate(0,-2);envelope(c);c.restore();
      rect(c,brass,5,12,9,2);rect(c,gold,6,14,7);rect(c,LIGHT,8,12,2);
      rect(c,gold,1,11,2,5);return;
    case 'glass':
      globe(c,9,9,true,6);star(c,LIGHT,13,4,2);return;
    case 'town':
      rect(c,brass,2,8,15,8);rect(c,rim,2,11,15,5);
      for(const x of [2,10])poly(c,sea,[[x-2,9],[x+3,4],[x+8,9]]);
      rect(c,rim,6,4,7,12);poly(c,gold,[[4,6],[9,0],[14,6]]);
      rect(c,LIGHT,8,7,3,4);
      for(const x of [3,14])rect(c,gold,x,11,2,3);
      rect(c,gold,1,15,16);return;
    case 'quay':
      rect(c,brass,8,1,2,13);poly(c,foam,[[7,2],[2,10],[7,10]]);
      poly(c,sea,[[10,4],[10,10],[16,10]]);rect(c,gold,1,11,16,2);
      rect(c,brass,4,13,11,2);rect(c,sea,1,16,15);return;
    case 'kiln':
      poly(c,red,[[6,2],[12,2],[13,8],[16,16],[2,16],[5,8]]);
      rect(c,brass,5,1,8,2);rect(c,gold,5,1,6);rect(c,brass,3,11,12);
      oval(c,gold,9,13,3);rect(c,LIGHT,8,13,2,3);return;
    case 'mill':
      poly(c,cold,[[7,5],[11,5],[14,16],[4,16]]);
      for(const dx of [-1,1])for(const dy of [-1,1]){
        line(c,foam,9+dx,8+dy,9+dx*6,8+dy*6);
        line(c,sea,8+dx*2,8+dy*2,8+dx*6,8+dy*6,2,1);
      }
      rect(c,gold,8,7,3,3);rect(c,LIGHT,8,13,2,3);return;
    case 'clock':
      oval(c,brass,9,9,8);oval(c,gold,9,9,7);oval(c,iron,9,9,6);
      line(c,LIGHT,9,4,9,9);line(c,LIGHT,9,9,13,10);
      rect(c,gold,8,8,2,2);return;
    case 'rig': lamp(c,9,9,6,true,.13);return;
    case 'flame': fire(c);return;
    case 'bell':
      rect(c,gold,8,1,3,3);
      oval(c,brass,9,8,5);rect(c,brass,4,8,11,5);
      rect(c,gold,5,5,6,7);rect(c,LIGHT,6,6,2,5);
      rect(c,rim,2,12,15,3);rect(c,gold,2,12,15);
      rect(c,LIGHT,3,12,7);rect(c,brass,8,15,3,2);return;
  }
}

export function setMark(el:HTMLCanvasElement,id:Mark){
  if(el.dataset.mark===id)return;
  el.dataset.mark=id;
  const c=el.getContext('2d')!;
  c.clearRect(0,0,18,18);
  stamp(c,id);
}

export function mark(id:Mark){
  const el=surface(18,18).canvas;
  el.className='cf-mark';
  el.setAttribute('aria-hidden','true');
  setMark(el,id);
  return el;
}
