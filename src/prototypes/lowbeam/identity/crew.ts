import mako from './mako.webp?url';
import tetsu from './tetsu.webp?url';
import kei from './kei.webp?url';
import yuri from './yuri.webp?url';
import rei from './rei.webp?url';
import { drivers } from '../drive.ts';
import { swatch } from '../on-foot/calls.ts';

// Q6 invitations and conversations use the same illustrations.
// The numbers match the vinyl on each Orca in cars/crests.
const pictures=[mako,tetsu,kei,yuri,rei];
const numbers=['71','31','46','84','01'];

export function number(id:number){
 return `<b class="lb-number" style="--vinyl:${swatch(drivers[id].paint)}" aria-hidden="true">${numbers[id]}</b>`;
}

export function portrait(id:number){
 return `<span class="lb-portrait" style="--vinyl:${swatch(drivers[id].paint)}" aria-hidden="true">
   <img src="${pictures[id]}" alt="" width="800" height="1000" draggable="false">
   ${number(id)}
  </span>`;
}

// Reuse the interaction buttons and focus order from both roofs.
const accents=['#ff865b','#87c4ff','#ffca58','#e3a2da','#eadcc9'];
export function dialogue(panel:HTMLElement,key:string){
 const match=/^(host|race|pair)([0-4])$/.exec(key);
 panel.classList.toggle('lb-dialogue',!!match);
 if(!match)return false;
 const id=Number(match[2]),who=drivers[id];
 const image=document.createElement('img');
 image.src=pictures[id];image.alt='';image.draggable=false;
 image.width=800;image.height=1000;
 const page=document.createElement('article'),head=document.createElement('header');
 const name=panel.querySelector('h2')!,line=panel.querySelector('p')!;
 const badge=panel.querySelector('small')!;
 name.textContent=who.name;
 badge.textContent=numbers[id]+'   /   '+(match[1]==='pair'?'Pair run':who.title);
 if(match[1]==='race')line.textContent='“'+who.line+'”';
 head.append(name,badge,panel.querySelector('.lb-close')!);
 page.style.setProperty('--driver',accents[id]);
 page.append(head,line,panel.querySelector('div')!);
 panel.replaceChildren(image,page);
 return true;
}
