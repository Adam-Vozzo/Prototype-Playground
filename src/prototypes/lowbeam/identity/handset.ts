import { drivers, type Profile } from '../drive.ts';
import { models } from '../chassis.ts';
import type { Page } from '../menu.ts';
import { money } from './garage.ts';
import { portrait } from './crew.ts';
import { pictogram } from './pictograms.ts';
import { contact, flip } from './flip.ts';
import { keys } from './q6/pad.ts';
import logotype from './wordmark.svg?url';

const apps=[
 ['cruise','Free roam'],['list','Race list'],['tune','Garage'],
 ['overlook','Car meet'],['port','Port circuit'],['time','Time trial'],
 ['pass','Nami Pass'],['frequency','Radio relay'],['settings','Settings']
] as const;

export function launcher(p:Profile) {
 const id=Math.min(p.beaten,drivers.length-1), driver=drivers[id];
 return `<div class="lb-home">
  <h1><img src="${logotype}" alt="Lowbeam" draggable="false"></h1>
  <div class="lb-ident"><b>${models[p.car].name}</b><em></em><strong>${money(p.cash)}</strong></div>
  <nav aria-label="Main menu" class="lb-apps">${apps.map(([key,title],i)=>
    `<button data-act="${key}" aria-keyshortcuts="${i+1}" class="lb-app${i===0?' lb-launch is-dialled':''}">
      <i aria-hidden="true">${i+1}</i>${pictogram(key)}<span>${title}</span>
    </button>`).join('')}
  </nav>
  <button class="lb-invitation" data-act="quick" aria-keyshortcuts="0">
   ${portrait(id)}
   <span><b>Race ${driver.name}</b><small>${driver.title}</small></span>
   <span>Stake ${money(Math.min(p.cash,driver.stake))}<strong>Prize ${money(driver.stake)}</strong></span>
  </button>
 </div>`;
}

const signal=`<svg viewBox="0 0 30 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M2 2h10L7 8 2 2ZM7 8v7"/><path fill="currentColor" d="M11 12h3v3h-3zM16 9h3v6h-3zM21 5h3v10h-3zM26 1h3v14h-3z"/></svg>`;
const battery=`<svg viewBox="0 0 27 14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M1 1h22v12H1zM25 4v6"/><path fill="currentColor" d="M3 3h5v8H3zM9 3h5v8H9zM15 3h6v8h-6z"/></svg>`;
const envelope=`<svg viewBox="0 0 21 15" aria-hidden="true"><rect rx="1" x="1" y="1" width="19" height="13" fill="currentColor"/><path d="M1 2L10 9H11L20 2" fill="none" stroke="#162143" stroke-width="1.4"/></svg>`;

// Project full, rectangular contact patches through the same matrix as the
// keypad. Put space between targets without shrinking a key to its legend.
function controls(home:boolean,left:string,close:string){
 const buttons=keys.map(([name,x,y],i)=>{
  const action=name==='back'||name==='end'?home?'fold':'back':name;
  const title=i<4?[left,close,home?'Read invitation':'Confirm',close][i]:i<8?'Move '+name:i===8?'Select':name;
  const w=i<4?9.2:i<9?6.41:13.2,h=i<4?9.12:i<9?6.42:11;
  const style='left:'+(50+(x-w/2)*2)+'cqw;top:'+((y-h/2)*2)+'cqw;width:'+w*2+'cqw;height:'+h*2+'cqw';
  return `<button type="button" data-contact="${i+1}" data-phone="${action}" tabindex="-1" class="lb-cap lb-${name==='end'?'end':'padkey'}" aria-label="${title}" style="${style}"></button>`;
 });
 return '<div class="lb-callkeys">'+buttons.slice(0,9).join('')+'</div><div class="lb-dialpad">'+buttons.slice(9).join('')+'</div>';
}

// The controls are rendered outside the scrolling LCD. Every physical key
// addresses an existing control so that opening, buying and saving stay atomic.
export function phone(page:Page,content:string,time:string) {
 const home=page==='home',close=home?'Fold':page==='pause'?'Resume':page==='result'?'Menu':'Back';
 const left=home?'Controls':page==='help'?'Next':page==='pause'?'Controls':page==='list'?'Details':'Scroll';
 const leftAction=home?' data-act="help"':' data-phone="soft" tabindex="-1"';
 const rightAction=home?' data-phone="fold"':page==='pause'||page==='result'?' data-phone="back" tabindex="-1"':' data-act="back" class="lb-back"';
 return `<div class="lb-handset" data-app="${page}" role="group" aria-label="Quay mobile">
  <div class="lb-lid">
   <div class="lb-glass">
    <div class="lb-lcd">
     <div class="lb-network" aria-hidden="true">${signal}<b>QUAY</b>${envelope}<i>1</i><time>${time}</time>${battery}</div>
     ${content}
     <div class="lb-soft">
      <button${leftAction}>${left}</button>
      <button data-phone="ok" type="button" tabindex="-1" aria-label="Choose highlighted item">Select</button>
      <button${rightAction}>${close}</button>
     </div>
    </div>
   </div>
  </div>
  <button class="lb-exterior" data-phone="unfold" type="button" aria-label="Open flip phone"></button>
  <div class="lb-hand">${controls(home,left,close)}</div>
 </div>`;
}

const pick='button:enabled:not([data-phone]),input:enabled';
function choices(phone:HTMLElement) {
 return Array.from(phone.querySelectorAll<HTMLElement>(pick)).filter(el=>el.getClientRects().length);
}
function highlight(phone:HTMLElement,b:HTMLElement) {
 phone.querySelector('.is-dialled')?.classList.remove('is-dialled');
 b.classList.add('is-dialled');
}
function select(phone:HTMLElement,b?:HTMLElement) {
 if(!b)return;
 highlight(phone,b);
 b.focus({preventScroll:true});
 const sheet=phone.querySelector<HTMLElement>('.lb-sheet');
 if(sheet&&sheet.contains(b)){
  const box=sheet.getBoundingClientRect(),to=b.getBoundingClientRect();
  if(to.bottom>box.bottom-6)sheet.scrollTop+=to.bottom-box.bottom+10;
  else if(to.top<box.top+6)sheet.scrollTop+=to.top-box.top-10;
 }
}
function unfold(phone:HTMLElement,open:boolean) {
 flip(phone,open);
 for(const node of phone.querySelectorAll<HTMLElement>('.lb-lid,.lb-hand'))node.inert=!open;
 const outside=phone.querySelector<HTMLElement>('.lb-exterior')!;
 outside.inert=open;
 if(!open)outside.focus({preventScroll:true});
 else select(phone,phone.querySelector<HTMLElement>('.is-dialled')??undefined);
}

export function pressKey(phone:HTMLElement,k:string) {
 if(phone.closest('.lb-ui')?.querySelector('[aria-busy="true"]'))return;
 contact(phone,'key');
 if(phone.classList.contains('is-folded')){unfold(phone,true);return;}
 const home=phone.dataset.app==='home',buttons=choices(phone);
 const act=(s:string)=>phone.querySelector<HTMLButtonElement>('[data-act="'+s+'"]');
 const back=act('back')??act('resume')??act('home');
 const current=phone.querySelector<HTMLElement>('.is-dialled:enabled')??buttons[0];
 const pos=buttons.indexOf(current),n=buttons.length;
 if(k==='fold')return unfold(phone,false);
 if(k==='back'){back?.click();return;}
 if(k==='soft'||k==='*'||k==='#'){
   if(home){(k==='#'?act('settings'):act('help'))?.click();return;}
   if(phone.dataset.app==='pause'&&k==='soft'){act('help')?.click();return;}
   const next=phone.querySelector<HTMLButtonElement>('.lb-next-card');
   if(next&&k==='soft'){next.click();return;}
   const lcd=phone.querySelector('.lb-sheet');
   if(lcd){
    if(phone.dataset.app==='list'&&k==='soft'){
      lcd.scrollTop=lcd.scrollTop+lcd.clientHeight>=lcd.scrollHeight-1?0:lcd.scrollHeight;
      const selected=phone.querySelector<HTMLElement>('.lb-drivers [aria-pressed=true]');
      select(phone,lcd.scrollTop?act('race')??undefined:selected??undefined);
      return;
    }
    const down=k!=='*';
    if(down&&lcd.scrollHeight-lcd.scrollTop<=lcd.clientHeight+1)lcd.scrollTop=0;
    else lcd.scrollTop+=lcd.clientHeight*(down?.78:-.78);
    const r=lcd.getBoundingClientRect();
    const first=buttons.find(b=>{
     const rect=b.getBoundingClientRect();return rect.top>=r.top&&rect.bottom<=r.bottom;
    });
    if(first)select(phone,first);
   }
   return;
 }
 if(k==='call'&&home&&current!==act('quick')){select(phone,act('quick')??undefined);return;}
 if(k==='ok'||k==='call'){current?.click();return;}
 if(/^\d$/.test(k)){
   const b=buttons[(Number(k)||10)-1];
   if(home)b?.click();else select(phone,b);
   return;
 }
 const side=k==='left'||k==='right',d=k==='left'||k==='up'?-1:1;
 if(current instanceof HTMLInputElement&&current.type==='range'&&side){
   current.stepUp(d);current.dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 let to=(pos+n+d)%n;
 if(home&&!side){
   // The invitation and controls sit under all three columns.
   if(pos<9)phone.dataset.column=String(pos%3);
   const col=Number(phone.dataset.column??0);
   to=pos>=9?(pos===9&&d<0?6+col:pos===10&&d>0?col:pos+d)
            :pos<3&&d<0?10:pos>=6&&d>0?9:pos+3*d;
 }
 select(phone,buttons[to]);
}

export function bindPhone(ui:HTMLElement) {
 const phone=ui.querySelector<HTMLElement>('.lb-handset')!;
 phone.querySelector<HTMLElement>('.lb-exterior')!.inert=true;
 // Race, climb and broadcast always have a visible start key, even when
 // the timetable takes more than one screen. Keep the full spoken price.
 const sheet=phone.querySelector<HTMLElement>('.lb-sheet');
 const go=phone.querySelector<HTMLElement>('.lb-programme .lb-go');
 if(go){
   const label=go.querySelector('span')!;
   go.setAttribute('aria-label',label.textContent!);
   if(go.dataset.act==='race')label.textContent='Race '+label.textContent!.split(' · ').at(-1);
   const soft=phone.querySelector<HTMLElement>('.lb-soft')!;
   soft.querySelector('[data-phone=ok]')!.replaceWith(go);
   soft.classList.add('has-go');
 }
 if(sheet){
   const scroller=phone.querySelector<HTMLButtonElement>('.lb-soft [data-phone=soft]');
   const flag=()=>{
     const top=sheet.scrollTop<1,bottom=sheet.scrollHeight-sheet.scrollTop<=sheet.clientHeight+1;
     if(scroller&&phone.dataset.app!=='pause'&&phone.dataset.app!=='help'){
       const label=phone.dataset.app==='list'?(bottom&&!top?'Rivals':'Details'):bottom?'Top':'Scroll';
       if(scroller.textContent!==label)scroller.textContent=label;
     }
   };
   sheet.addEventListener('scroll',flag,{passive:true});
   flag();
 }
 phone.addEventListener('focusin',e=>{
   const b=(e.target as Element).closest<HTMLElement>(pick);
   if(b)highlight(phone,b);
 });
 phone.addEventListener('pointerdown',e=>{
   if((e.target as Element).closest('[data-phone]'))e.preventDefault();
 });
 phone.addEventListener('click',e=>{
   const key=(e.target as Element).closest<HTMLElement>('[data-phone]');
   if(key){e.stopPropagation();pressKey(phone,key.dataset.phone!);}
   else if((e.target as Element).closest('button'))contact(phone,'key');
 });
 if(!phone.querySelector('.is-dialled')){
   const first=go??phone.querySelector<HTMLElement>('.lb-rows .lb-go:enabled')??choices(phone)[0];
   if(first)highlight(phone,first);
 }
}

// Keep W as a hold-to-drive shortcut. Leave editing, tab order, screen reader
// activation and native button repeat semantics to the browser.
export function phoneKey(ui:HTMLElement,e:KeyboardEvent) {
 const phone=ui.querySelector<HTMLElement>('.lb-handset');
 if(!phone||e.target instanceof Element&&e.target.closest('input:not([type="range"]),[contenteditable]'))return false;
 const folded=phone.classList.contains('is-folded');
 const key=e.code.startsWith('Arrow')?e.code.slice(5).toLowerCase():
   /^(Digit|Numpad)[0-9]$/.test(e.code)?e.code.slice(-1):
   (e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space')?'ok':
   folded&&(e.code==='Escape'||e.code==='KeyW')?'unfold':'';
 if(!key||(!folded&&key==='ok'&&(e.target as Element)?.closest?.('button')))return false;
 if(!folded&&phone.dataset.app==='home'&&e.code==='ArrowUp'&&!phone.contains(document.activeElement))return false;
 e.preventDefault();
 if(!e.repeat||e.code.startsWith('Arrow'))pressKey(phone,key);
 return true;
}
