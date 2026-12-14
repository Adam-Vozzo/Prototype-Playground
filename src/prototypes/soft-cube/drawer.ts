import { Check, Layers, X, SlidersHorizontal } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { SkinDef } from './skins/types';

const swatches: Record<string,string> = {
  timber:'#87532d', soft:'#e9765a', water:'#6fbbcd', slime:'#83da28', lava:'#ec5022', rock:'#696361',
  mercury:'#929aa9', prism:'#998cf7', opal:'#a1e9ce', honey:'#ff9b0b', snow:'#d0e3ff',
  moss:'#638d30', plasma:'#c65aff', galaxy:'#383780', aurora:'#19cdb3', kintsugi:'#b49048',
  ratking:'#5b4a3f', octopus:'#b4483a', beehive:'#c8973f', crt:'#6f5136', marbles:'#3f8fd6', meat:'#a3262b', dustbunny:'#9b9aa0',
};

export function drawer(skins:SkinDef[], params:URLSearchParams, signal:AbortSignal, choose:(id:string)=>void) {
  const key='soft-cube.controls.';
  const read=(name:string, fallback:string)=>{
    try { return localStorage.getItem(key+name) ?? fallback; } catch { return fallback; }
  };
  const save=(name:string,value:string)=>{
    try { localStorage.setItem(key+name,value); } catch { /* private mode */ }
  };
  const options={
    axes:read('axes','auto'),
    sensitivity:Number(read('sensitivity','2.5')),
    sound:(params.get('sound')??read('sound','1'))==='1',
    haptics:(params.get('haptics')??read('haptics','0'))==='1',
    shake:read('shake','1')==='1',
    gravity:read('gravity','0')==='1',
  };
  const settings=h('div',{class:'sc-settings',hidden:true});
  const axes=h('select',{'aria-label':'Tilt axes'},
    ...['Auto','Natural','+90°','180°','−90°'].map((label,i)=>h('option',{value:['auto','0','90','180','270'][i]},label)));
  axes.value=options.axes;
  axes.onchange=()=>{options.axes=axes.value;save('axes',axes.value);};
  const gain=h('input',{id:'sc-sensitivity',type:'range',min:.25,max:4,step:.05,value:options.sensitivity,'aria-label':'Sensitivity'});
  const amount=h('output',{},options.sensitivity+'×');
  gain.oninput=()=>{options.sensitivity=gain.valueAsNumber; amount.value=gain.value+'×';save('sensitivity',gain.value);};
  settings.append(h('label',{},'Tilt axes',axes),h('label',{for:'sc-sensitivity'},'Sensitivity',amount),gain);
  for(const [name,label] of [['gravity','Gravity'],['shake','Camera shake'],['sound','Impact sound'],['haptics','Vibration']] as const){
    if(name==='haptics'&&!navigator.vibrate)continue;
    const input=h('input',{type:'checkbox',checked:options[name]});
    input.onchange=()=>{options[name]=input.checked;save(name,input.checked?'1':'0');};
    settings.append(h('label',{},label,input));
  }
  const picker=h('div',{class:'sc-skins',role:'radiogroup','aria-label':'Cube material'});
  const title=h('strong',{},'Materials');
  const count=h('span',{},String(skins.length));
  const head=h('div',{class:'sc-header'},title,count);
  const controls=h('button',{type:'button',class:'sc-options','aria-label':'Options',title:'Options'},icon(SlidersHorizontal,20));
  controls.onclick=()=>{
    settings.hidden=!settings.hidden;
    picker.hidden=!settings.hidden;
    title.textContent=settings.hidden?'Materials':'Options';
    count.hidden=!settings.hidden;
    const next=settings.hidden?'Options':'Materials';
    controls.replaceChildren(icon(settings.hidden?SlidersHorizontal:Layers,20));
    controls.setAttribute('aria-label',next);
    controls.title=next;
    if(settings.hidden) {
      reveal();
      buttons.get(selected)?.focus({preventScroll:true});
    }
  };
  const panel=h('aside',{id:'sc-drawer',class:'sc-drawer','aria-label':'Materials and options'},head,picker,settings,h('div',{class:'sc-foot'},controls));
  const toggle=h('button',{type:'button',class:'sc-toggle','aria-controls':panel.id,'aria-expanded':'false'},icon(Layers,18),'Materials');
  let selected='', shown=false;
  // Closed, the button names the material in the room; open, it is the drawer's close button.
  function label(){
    const def=skins.find(d=>d.id===selected);
    const name=def?.label??'Materials';
    const dot=h('span',{class:'sc-swatch sc-swatch-'+selected,'aria-hidden':'true'});
    dot.style.backgroundColor=swatches[selected]??'#aaa';
    toggle.setAttribute('aria-label',shown?'Close drawer':'Material: '+name+'. Change material');
    toggle.replaceChildren(...(shown?[icon(X,18)]:[def?dot:icon(Layers,18),h('span',{class:'sc-toggle-name'},name),icon(Layers,16)]));
  }
  const buttons=new Map<string,HTMLButtonElement>();
  function reveal(){
    const item=buttons.get(selected);
    if(!item||panel.inert||picker.hidden)return;
    if(item.offsetTop<picker.scrollTop || item.offsetTop+item.offsetHeight>picker.scrollTop+picker.clientHeight)
      picker.scrollTop=item.offsetTop-(picker.clientHeight-item.offsetHeight)/2;
  }
  function open(show:boolean){
    if(show && !settings.hidden)controls.click();
    panel.inert=!show;
    panel.classList.toggle('is-open',show);
    toggle.setAttribute('aria-expanded',String(show));
    shown=show;
    label();
    if(show) reveal();
    else if(panel.contains(document.activeElement))toggle.focus();
  }
  panel.inert=true;
  toggle.onclick=()=>open(panel.inert);
  const observer=new ResizeObserver(reveal);
  observer.observe(picker);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  document.addEventListener('keydown',e=>{
    if(!panel.inert && e.key==='Escape'){open(false);toggle.focus();}
  },{signal});
  for(const def of skins){
    const swatch=h('span',{class:'sc-swatch sc-swatch-'+def.id,'aria-hidden':'true'});
    swatch.style.backgroundColor=swatches[def.id]??'#aaa';
    const chip=h('button',{type:'button',class:'sc-chip',role:'radio','aria-checked':'false'},swatch,def.label,icon(Check,17));
    chip.onclick=()=>choose(def.id);
    buttons.set(def.id,chip);
    picker.append(chip);
  }
  picker.onkeydown=e=>{
    const index=skins.findIndex(d=>buttons.get(d.id)===document.activeElement);
    if(index<0)return;
    const keys:Record<string,number>={ArrowDown:index+1,ArrowRight:index+1,ArrowUp:index-1,ArrowLeft:index-1,Home:0,End:skins.length-1};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    choose(skins[(keys[e.key]+skins.length)%skins.length].id);
    buttons.get(selected)?.focus();
  };
  return {toggle,panel,options,select(id:string){
    selected=id;
    label();
    for(const [key,b] of buttons){
      b.setAttribute('aria-checked',String(id===key));
      b.tabIndex=id===key?0:-1;
    }
    reveal();
  }};
}
