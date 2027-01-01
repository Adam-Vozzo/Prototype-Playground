import mako from './mako.webp?url';
import tetsu from './tetsu.webp?url';
import kei from './kei.webp?url';
import yuri from './yuri.webp?url';
import rei from './rei.webp?url';
import { drivers } from '../drive.ts';
import { swatch } from '../on-foot/calls.ts';

// The five regulars from Overlook 07, photographed with their in-game
// wardrobe. The race numbers match the vinyl on each Orca in cars/crests.
const pictures=[mako,tetsu,kei,yuri,rei];
const numbers=['71','31','46','84','01'];

export function number(id:number){
 return `<b class="lb-number" style="--vinyl:${swatch(drivers[id].paint)}" aria-hidden="true">${numbers[id]}</b>`;
}

export function portrait(id:number){
 return `<span class="lb-portrait" style="--vinyl:${swatch(drivers[id].paint)}" aria-hidden="true">
   <img src="${pictures[id]}" alt="" width="192" height="230" draggable="false">
   ${number(id)}
  </span>`;
}
