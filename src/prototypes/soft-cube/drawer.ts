import { Check, Layers, X, SlidersHorizontal } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { SkinDef } from './skins/types';

const swatches: Record<string,string> = {
  soft:'#e2b799', water:'#6fbbcd', slime:'#83da28', lava:'#ec5022', rock:'#696361',
  mercury:'#929aa9', prism:'#998cf7', opal:'#a1e9ce', honey:'#ff9b0b', snow:'#d0e3ff',
  moss:'#638d30', plasma:'#c65aff', galaxy:'#383780', aurora:'#19cdb3', kintsugi:'#b49048',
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
    sensitivity:Number(read('sensitivity','1')),
    sound:(params.get('sound')??read('sound','0'))==='1',
    haptics:(params.get('haptics')??read('haptics','0'))==='1',
    shake:read('shake','1')==='1',
  };
  const settings=h('div',{class:'sc-settings',hidden:true});
  const axes=h('select',{'aria-label':'Tilt axes'},
    ...['Auto','Natural','+90°','180°','−90°'].map((label,i)=>h('option',{value:['auto','0','90','180','270'][i]},label)));
  axes.value=options.axes;
  axes.onchange=()=>{options.axes=axes.value;save('axes',axes.value);};
  const gain=h('input',{id:'sc-sensitivity',type:'range',min:.25,max:2.5,step:.05,value:options.sensitivity,'aria-label':'Sensitivity'});
  const amount=h('output',{},options.sensitivity+'×');
  gain.oninput=()=>{options.sensitivity=gain.valueAsNumber; amount.value=gain.value+'×';save('sensitivity',gain.value);};
  settings.append(h('label',{},'Tilt axes',axes),h('label',{for:'sc-sensitivity'},'Sensitivity',amount),gain);
  for(const [name,label] of [['shake','Camera shake'],['sound','Impact sound'],['haptics','Vibration']] as const){
    if(name==='haptics'&&!navigator.vibrate)continue;
    const input=h('input',{type:'checkbox',checked:options[name]});
    input.onchange=()=>{options[name]=input.checked;save(name,input.checked?'1':'0');};
    settings.append(h('label',{},label,input));
  }
  const picker=h('div',{class:'sc-skins',role:'radiogroup','aria-label':'Cube material'});
  const title=h('strong',{},'Materials');
  const count=h('span',{},String(skins.length));
  const head=h('div',{class:'sc-header'},title,count);
  const controls=h('button',{type:'button',class:'sc-options'},icon(SlidersHorizontal,16),'Options');
  controls.onclick=()=>{
    settings.hidden=!settings.hidden;
    picker.hidden=!settings.hidden;
    title.textContent=settings.hidden?'Materials':'Options';
    count.hidden=!settings.hidden;
    controls.replaceChildren(icon(settings.hidden?SlidersHorizontal:Layers,16),settings.hidden?'Options':'Materials');
    if(settings.hidden)reveal();
  };
  const panel=h('aside',{id:'sc-drawer',class:'sc-drawer','aria-label':'Materials and options'},head,picker,settings,controls);
  const toggle=h('button',{type:'button',class:'sc-toggle','aria-controls':panel.id,'aria-expanded':'false'},icon(Layers,18),'Materials');
  let selected='';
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
    toggle.replaceChildren(icon(show?X:Layers,18),show?'Close':'Materials');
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
  let group='';
  for(const def of skins){
    const category=def.category??'Originals';
    if(group!==category){
      group=category;
      picker.append(h('div',{class:'sc-group','aria-hidden':'true'},group));
    }
    const swatch=h('span',{class:'sc-swatch','aria-hidden':'true'});
    if(def.swatch)swatch.style.background=def.swatch;
    else swatch.style.backgroundColor=swatches[def.id]??'#aaa';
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
    for(const [key,b] of buttons){
      b.setAttribute('aria-checked',String(id===key));
      b.tabIndex=id===key?0:-1;
    }
    reveal();
  }};
}
