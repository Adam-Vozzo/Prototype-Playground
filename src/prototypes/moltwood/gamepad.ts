import type { Point } from './world.ts';

export type PadFrame = Point & {
  dx:number; dy:number; press:number;
};
export const padKeys = {
  south: 1, east: 2, west: 4, north: 8,
  leftBumper: 16, rightBumper: 32, rightTrigger: 128,
  map: 256, pause: 512,
};

function devices() {
  // An embedding page can disable the Gamepad API via Permissions Policy.
  try { return navigator.getGamepads?.() ?? []; } catch { return []; }
}

function mask(pad:Gamepad) {
  let down=0;
  for(let i=0;i<16;i++) if(pad.buttons[i]?.pressed) down |= 1<<i;
  return down;
}

/** Circular dead zone. Recover the full steering range even on a short-throw stick. */
export function stickPosition(axes:readonly number[], buttons:number) {
  let x=((buttons>>15)&1)-((buttons>>14)&1);
  let y=((buttons>>13)&1)-((buttons>>12)&1);
  if (x || y) return {x,y};
  x=axes[0]||0; y=axes[1]||0;
  const r=Math.hypot(x,y);
  if(r<=.21) return {x:0,y:0};
  const scale=Math.min(1,(r-.21)/.73)/r;
  return {x:x*scale,y:y*scale};
}

export class GamepadInput {
  private id=-1;
  private last=0;
  private menu='';
  private wait=false;
  private held=0;
  private repeat=0;
  private inactive=false;
  constructor(signal:AbortSignal, unplug:()=>void) {
    const find=()=>devices().find(p=>p?.connected && p.mapping==='standard')?.index ?? -1;
    this.id=find();
    window.addEventListener('gamepadconnected',event=>{
      if(this.id<0 && event.gamepad.mapping==='standard') this.id=event.gamepad.index;
    },{signal});
    window.addEventListener('gamepaddisconnected',event=>{
      if(this.id!==event.gamepad.index) return;
      this.id=find();
      this.last=this.held=0;
      this.inactive=true;
      unplug();
    },{signal});
  }
  suspend() { this.inactive=true; }
  poll(now:number,menu:string):PadFrame|null {
    if(this.id<0) return null;
    const pad=devices()[this.id];
    if(!pad?.connected || pad.mapping!=='standard')return null;
    const down=mask(pad);
    const {x,y}=stickPosition(pad.axes,down);
    const press=down&~this.last;
    this.last=down;
    if(this.inactive) {
      // A button held through tab switching or unplugging must never resume play.
      if(!down && !x && !y) this.inactive=false;
      return null;
    }
    if(this.menu!==menu) {
      this.menu=menu;
      this.wait=menu!==''&&!!(x||y);
      this.held=0;
    }
    if(!menu) return press||x||y ? {x,y,dx:0,dy:0,press} : null;
    if(!(x||y)) this.wait=false;
    const horizontal=Math.abs(x)>=Math.abs(y);
    let dx=horizontal&&Math.abs(x)>.49?Math.sign(x):0;
    let dy=!horizontal&&Math.abs(y)>.49?Math.sign(y):0;
    const direction=dx+2*dy;
    if (this.wait || !direction || this.held===direction && now<this.repeat) {
      dx=dy=0;
    } else this.repeat=now+(direction===this.held?145:400);
    this.held=direction;
    return press||dx||dy ? {x:0,y:0,dx,dy,press} : null;
  }
}

const targets='button:enabled, input[type=range]:enabled, a[href]';
/** Use the actual rectangles. Cards stack in portrait and the field guide wraps. */
export function moveFocus(panel:HTMLElement,dx:number,dy:number) {
  const choices=[...panel.querySelectorAll<HTMLElement>(targets)].filter(el=>el.getClientRects().length);
  const current=choices.find(el=>el===document.activeElement);
  if(!current) { choices[0]?.focus(); return; }
  if(dx && current instanceof HTMLInputElement) {
    current.value=String(current.valueAsNumber+dx*5);
    current.dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  const box=current.getBoundingClientRect();
  const cx=box.x+box.width/2,cy=box.y+box.height/2;
  let best=Infinity, choice:HTMLElement|undefined;
  for(const target of choices) {
    if(target===current)continue;
    const rect=target.getBoundingClientRect();
    const x=rect.x+rect.width/2-cx,y=rect.y+rect.height/2-cy;
    const along=x*dx+y*dy;
    if(along<4)continue;
    const cross=Math.abs(x*dy-y*dx);
    const half=dx? (box.height+rect.height)/2 : (box.width+rect.width)/2;
    const score=along+.45*cross+2*Math.max(0,cross-half);
    if(score<best){ best=score;choice=target; }
  }
  if(choice) {
    choice.focus({preventScroll:true});
    choice.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}

export function focusFirst(panel:HTMLElement,selector=targets) {
  const first=[...panel.querySelectorAll<HTMLElement>(selector)].find(el=>el.getClientRects().length);
  first?.focus({preventScroll:true});
}

export function confirmFocus(panel:HTMLElement) {
  const current=document.activeElement;
  if(current instanceof HTMLElement && panel.contains(current) && current.matches(targets)) current.click();
  else focusFirst(panel);
}
