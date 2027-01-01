import { h } from '../../lib/dom';
import { beacon, hues } from './beacons.ts';
import { peaks } from './catalogue.ts';

// The seven physical lanterns are the keys. Their small numbered tabs are
// native buttons so a keyboard or a screen reader can play the same lights.
export function carillonView(choices:number[]){
  const last=beacon(choices.length-1,choices);
  const first=beacon(0,choices);
  return {
    x:Math.round((last.x+first.x)/2), y:Math.round((first.y+last.y)/2)+3,
    span:Math.max(86,last.x-first.x+22),
  };
}

export function nearestLight(centers:number[],x:number){
  let found=-1,best=8.51;
  for(let i=0;i<centers.length;i++){
    const delta=Math.abs(x-centers[i]);
    if(delta<best){best=delta;found=i;}
  }
  return found;
}

export class Carillon {
  readonly element=h('div',{class:'cf-carillon',role:'group','aria-label':'Peak bells'});
  private keys:HTMLButtonElement[]=[];
  private touches=new Map<number,number>();
  private centers:number[]=[];
  private activate:(i:number)=>void;
  private lastHit=new Float64Array(7).fill(-1);
  private visible=0;

  constructor(onhit:(i:number)=>void){
    this.activate=onhit;
    this.keys=peaks.map((peak,i)=>{
      const key=h('button',{type:'button','aria-label':'Play '+peak.name,'aria-keyshortcuts':String(i+1),
        title:peak.name+' · '+(i+1)},h('span',{},String(i+1)));
      key.style.setProperty('--cast',hues[i]);
      key.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();
        key.setPointerCapture(e.pointerId);
        this.touches.set(e.pointerId,i);
        this.press(i);
      });
      key.addEventListener('pointermove',e=>{
        const prev=this.touches.get(e.pointerId);
        if(prev===undefined)return;
        const box=key.getBoundingClientRect();
        // A pointer captured by this key may continue across several
        // neighbours before the browser delivers the next move event.
        const x=this.centers[i]+((e.clientX-box.left)/box.width-.5)*17;
        if(e.clientY<box.top-box.height*.55||e.clientY>box.bottom+box.height*.55)return;
        const k=nearestLight(this.centers,x);
        if(k===-1||k===prev)return;
        const dir=Math.sign(k-prev);
        for(let n=prev+dir;n!==k+dir;n+=dir)this.press(n);
        this.touches.set(e.pointerId,k);
      });
      key.addEventListener('lostpointercapture',e=>{this.touches.delete(e.pointerId);});
      key.addEventListener('click',e=>{if(!e.detail)this.press(i);});
      return key;
    });
  }
  press(i:number){
    if(i<0||i>=this.visible)return;
    this.activate(i);
    this.keys[i].classList.add('cf-answer');
    this.lastHit[i]=.18;
  }
  release(dt:number){
    for(let i=0;i<this.visible;i++)if(this.lastHit[i]>0){
      this.lastHit[i]-=dt;
      if(this.lastHit[i]<=0)this.keys[i].classList.remove('cf-answer');
    }
  }
  hide(){
    if(!this.visible)return;
    this.lastHit.fill(-1);
    this.touches.clear();
    for(const key of this.keys)key.classList.remove('cf-answer');
    this.element.replaceChildren();
    this.visible=0;
  }
  place(choices:number[],left:number,top:number,width:number,height:number){
    this.hide();
    this.visible=choices.length;
    this.centers=[];
    for(let i=0;i<choices.length;i++){
      const key=this.keys[i],{x,y}=beacon(i,choices);
      this.centers.push(x);
      key.style.left=100*(x-left-8)/width+'%';
      key.style.top=100*(y-top-8)/height+'%';
      key.style.width=1700/width+'%';
      key.style.height='calc('+1800/height+'% + 23px)';
      this.element.append(key);
    }
  }
}
