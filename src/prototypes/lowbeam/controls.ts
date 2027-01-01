import type { Control } from './drive.ts';

// The same controller must drive, request recovery and operate the pump.
// Some browsers list inactive or auxiliary devices before the gamepad.
export function drivingPad(){
  try{return navigator.getGamepads?.()?.find(p=>p?.connected&&p.buttons.length>=12);}
  catch{return undefined;}
}

const keys=new Map([
  ['KeyA',1],['ArrowLeft',2],['KeyD',4],['ArrowRight',8],
  ['KeyW',16],['ArrowUp',32],['KeyS',64],['ArrowDown',128],
  ['Space',256],['ShiftLeft',512],['ShiftRight',1024],
]);

// A key can go down and up between two render callbacks. Queue changes in
// event time, then consume them on the same 120 Hz clock as the physics.
// Never let key autorepeat reapply a pedal after returning from pause.
export class DriveKeys {
  private held=0;
  private active=0;
  private events:{time:number,bits:number}[]=[];
  set(code:string,down:boolean,ms:number){
    const bit=keys.get(code);
    if(!bit)return;
    const bits=down?this.held|bit:this.held&~bit;
    if(bits===this.held)return;
    this.held=bits;
    const time=Math.max(ms,this.events.at(-1)?.time??0);
    this.events.push({time,bits});
  }
  reset(){
    this.active=this.held=0;
    this.events.length=0;
  }
  sample(base:Control,ms:number,out:Control){
    while(this.events.length&&this.events[0].time<=ms)this.active=this.events.shift()!.bits;
    const held=this.active;
    const right=!!(held&12),left=!!(held&3);
    out.steer=left||right?+right- +left:base.steer;
    out.gas=(held&48)?1:base.gas;
    out.brake=(held&192)?1:base.brake;
    out.hand=!!(held&256)||base.hand;
    out.boost=!!(held&1536)||base.boost;
    out.wet=base.wet;
    out.response=base.response;
  }
}

// Reserve the whole useful stick range after the dead zone. The extra
// resolution near centre makes a fast sweeper possible on a short stick.
export function stickInput(x:number){
  const t=Math.max(0,Math.min(1,(Math.abs(x)-.085)/.915));
  return Math.sign(x)*t*(.58+.42*t);
}
