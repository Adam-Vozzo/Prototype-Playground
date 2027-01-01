// The screen hit test and the solid model sample this one movement before
// each draw. Interruption starts from the current pose, even on the rebound.
interface Movement {
 start:number;span:number;hold:number;from:number;to:number;leave:boolean;
}
const motion=new WeakMap<HTMLElement,Movement>();
const quiet=(el:HTMLElement)=>!!el.closest('[data-quiet]')||matchMedia('(prefers-reduced-motion: reduce)').matches;
export function contact(phone:HTMLElement,kind:'key'|'open'|'shut',delay=0){
 phone.dispatchEvent(new CustomEvent('lb-contact',{bubbles:true,detail:{kind,delay}}));
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(t:number)=>t*t*(3-2*t);

export function hingeState(phone:HTMLElement,now:number){
 const m=motion.get(phone);
 if(!m)return {open:phone.classList.contains('is-folded')?0:1,drop:0,active:false};
 const age=Math.max(0,now-m.start-m.hold);
 const t=clamp(age/m.span);
 const fraction=t<.76?smooth(t/.76):1+(m.to===0?-.009:.019)*Math.sin((t-.76)*Math.PI/.12)*(1-t)/.18;
 const open=m.from+(m.to-m.from)*fraction;
 const drop=m.leave?clamp((age-.58*m.span)/218):0;
 const active=m.leave?drop<1:t<1;
 if(!active){
   motion.delete(phone);
   if(m.leave)phone.closest('.lb-pocket')?.remove();
 }
 return {open,drop:drop*drop,active};
}

function swing(phone:HTMLElement,open:boolean,entry?:'intro'|'resume'|'stow'){
 const now=performance.now();
 const from=entry&&entry!=='stow'?0:hingeState(phone,now).open;
 const to=Number(open);
 phone.classList.toggle('is-folded',!open);
 if(quiet(phone)){
   motion.delete(phone);
   if(!entry)contact(phone,open?'open':'shut');
   return;
 }
 const travel=Math.abs(to-from);
 const span=(open?610:entry==='stow'?348:510)*Math.max(.2,Math.sqrt(travel));
 const hold=entry==='intro'?280:0;
 motion.set(phone,{start:now,span,hold,from,to,leave:entry==='stow'});
 if(entry!=='intro'&&travel>.04)contact(phone,open?'open':'shut',span*.76);
}

export function flip(phone:HTMLElement,open:boolean){swing(phone,open);}
export function welcome(ui:HTMLElement,first=false){
 const phone=ui.querySelector<HTMLElement>('.lb-handset');
 if(phone&&!phone.classList.contains('is-folded'))swing(phone,true,first?'intro':'resume');
}

export function stow(phone:HTMLElement,host:HTMLElement){
 if(!phone.isConnected||quiet(phone))return 0;
 const wrap=document.createElement('div');
 wrap.inert=true;wrap.className='lb-ui lb-pocket';wrap.setAttribute('aria-hidden','true');
 wrap.dataset.page=phone.dataset.app;
 host.querySelector('.lb-pocket')?.remove();
 wrap.append(phone);host.append(wrap);
 swing(phone,false,'stow');
 // A hidden tab or a transfer to photo mode may suspend the drawing clock.
 window.setTimeout(()=>wrap.remove(),800);
 return 425;
}
