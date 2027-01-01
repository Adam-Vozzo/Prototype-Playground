import type { Drive } from '../drive.ts';
import type { Options } from '../preferences.ts';
import { stations } from '../sound.ts';

const views=['Chase','Low','Cabin','Bumper'];
const commands=[
 ['radio','Radio','R','D-pad right'],
 ['camera','View','C','Y'],
 ['rear','Rear','Q','LB'],
 ['map','Map','M','View'],
 ['pause','Pause','Esc','Start']
] as const;

// The glass uses the same clipped segment ends and unlit anodes as the
// receiver in the cabin. Both frequencies and the mute mask share one die.
const strokes=[
 'M2 0H8L9 1L8 2H2L1 1Z', 'M9 1.5L10 2.5V7L9 8.5L8 7.5V2.5Z',
 'M9 9.5L10 11V15.5L9 16.5L8 15.5V10.5Z', 'M2 16H8L9 17L8 18H2L1 17Z',
 'M1 9.5L2 10.5V15.5L1 16.5L0 15.5V11Z', 'M1 1.5L2 2.5V7.5L1 8.5L0 7V2.5Z',
 'M2 8H8L9 9L8 10H2L1 9Z'
];
const masks:Record<string,string>={
 '0':'012345','1':'12','2':'01346','3':'01236','4':'1256','5':'02356',
 '6':'023456','7':'012','8':'0123456','9':'012356','-':'6'
};
function numerals(value:string){
 return Array.from(value.replace('.',''),(n,i)=>{
   const d=Array.from(masks[n],k=>strokes[Number(k)]).join('');
   return `<path transform="translate(${[0,12,28][i]})" d="${d}"/>`;
 }).join('')+'<path d="M23.5 15.5H26V18H23.5Z"/>';
}
const dialGlass=`<svg class="lb-digits" aria-hidden="true" viewBox="0 0 40 18">
 <g transform="translate(1.8 0) skewX(-5)"><g fill="#193d33">${numerals('88.8')}</g>
  <g class="lb-lit-frequency" fill="currentColor"></g></g></svg>`;

// Rows of a five-column character cell, left to right. Keep the native
// station text for selection, testing and any future names off this plate.
const alphabet:Record<string,number[]>={
 ' ':[0,0,0,0,0,0,0], A:[14,17,17,31,17,17,17], C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
 G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
 L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17],
 O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
 W:[17,17,17,21,21,21,10], Y:[17,17,10,4,4,4,4]
};
function matrix(word:string){
 let path='';
 for(const [i,glyph] of Array.from(word.toUpperCase()).entries()){
   const rows=alphabet[glyph];
   if(!rows)return '';
   rows.forEach((row,y)=>{
     for(let x=0;x<5;x++)if(row&(16>>x))path+='M'+(i*6+x)+' '+y+'h.88v.88h-.88Z';
   });
 }
 return path;
}
const titles=new Map([...stations,'Muted'].map(name=>[name,matrix(name)]));
const display=`<span class="lb-vfd" aria-hidden="true">
 <span class="lb-tuning"><b></b><span>FM</span><small></small></span>
 ${dialGlass}
 <span class="lb-program"><strong></strong>
   <svg viewBox="0 0 71 7"><path fill="currentColor"/></svg>
 </span>
 <span class="lb-volume">${'<i></i>'.repeat(8)}</span>
</span>`;

// Update the existing receiver in place. A retune never replaces a held
// rear key, moves focus or invalidates the instrument cluster's measurements.
export function syncDrive(ui:HTMLElement,d:Drive,opt:Options){
 const tools=ui.querySelector<HTMLElement>('.lb-tools');
 if(!tools)return;
 const id=d.rally?.broadcast?4:opt.station;
 const name=opt.music?stations[id]:'Muted',band=id===4?'90.2':'88.7';
 const camera=tools.querySelector<HTMLButtonElement>('[data-act="camera"]')!;
 const radio=tools.querySelector<HTMLButtonElement>('[data-act="radio"]')!;
 camera.dataset.readout=views[opt.cam];
 camera.title='Change view · '+views[opt.cam];
 camera.setAttribute('aria-description','Current view is '+views[opt.cam]);
 camera.querySelector('em')!.textContent=views[opt.cam];
 radio.title='Change radio · '+name;
 radio.setAttribute('aria-description',opt.music?band+' FM, '+name:'Muted');
 const tuning=id+'/'+opt.music;
 if(radio.dataset.tuning===tuning)return;
 radio.dataset.tuning=tuning;
 radio.dataset.readout=opt.music?'P'+(id+1):'Off';
 radio.style.setProperty('--lb-preset',String(id));
 radio.toggleAttribute('data-muted',!opt.music);
 radio.querySelector('b')!.textContent=opt.music?band+' FM':'FM';
 radio.querySelector('small')!.textContent='P'+(id+1);
 radio.querySelector('strong')!.textContent=name;
 radio.querySelector('.lb-lit-frequency')!.innerHTML=numerals(opt.music?band:'--.-');
 const lettering=titles.get(name);
 radio.toggleAttribute('data-text',!lettering);
 radio.querySelector('.lb-program path')!.setAttribute('d',lettering??'');
 radio.querySelectorAll('.lb-volume i').forEach((lamp,i)=>lamp.toggleAttribute('data-on',opt.music>i/8));
}

function shortcuts(touch:boolean,pad:boolean,freeway:boolean){
 return commands.map(([name,label,key,gamepad])=>{
   if(name==='map'&&!freeway)return '';
   const hold=name==='rear',hint=pad?gamepad:key;
   const shortcut=!touch&&!pad?' aria-keyshortcuts="'+(key==='Esc'?'Escape':key)+'"':'';
   const keycap=gamepad==='D-pad right'&&pad?'<i data-ico="right"></i>':hint;
   const description=hold?'Hold for rear view':name==='camera'?'Change view':name==='radio'?'Change radio':label;
   const cap=touch?'':'<kbd aria-hidden="true">'+keycap+'</kbd>';
   const title='<span class="lb-legend">'+label+'</span>';
   const face=name==='radio'?
     '<span class="lb-dial">'+cap+'</span>'+display+title:
     cap+'<i data-ico="'+name+'"></i>'+title+(name==='camera'?'<em></em>':'');
   return `<button type="button" ${hold?'data-hold="rear"':'data-act="'+name+'"'}${shortcut}
      aria-label="${description}${touch?'':' ('+hint+')'}">${face}</button>`;
 }).join('');
}

const pedals=`<div class="lb-hands" role="group" aria-label="Driving controls">
 <div>
  <button data-hold="L" aria-label="Steer left"><i data-ico="left"></i>Left</button>
  <button data-hold="R" aria-label="Steer right"><i data-ico="right"></i>Right</button>
  <button data-hold="hand" aria-label="Handbrake">H-brake</button>
 </div>
 <div>
  <button data-hold="boost"><i data-ico="boost"></i>Boost</button>
  <button data-hold="brake">Brake</button>
  <button data-hold="gas">Gas</button>
 </div>
</div>`;

function coach(pad:boolean){
 const hints=pad?[['RT','Gas'],['LT','Brake'],['A','Boost'],['X','Handbrake']]:
   [['WASD','Drive'],['Shift','Boost'],['Space','Handbrake']];
 return `<div class="lb-coach">${hints.map(([key,label])=>'<span><kbd>'+key+'</kbd>'+label+'</span>').join('')}</div>`;
}

export function driving(touch:boolean,pad:boolean,freeway:boolean){
 const controls=touch?'touch':pad?'pad':'keys';
 return `<div class="lb-tools" data-input="${controls}">
   <div class="lb-commands" role="group" aria-label="On the road">${shortcuts(touch,pad,freeway)}</div>
 </div>${touch?pedals:coach(pad)}`;
}
