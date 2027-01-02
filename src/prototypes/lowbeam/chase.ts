import {clamp,smooth} from './route.ts';

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

// Only the trailing arm moves. Steering, the contact patch and both rigid
// mounts always use the presented pose. Track the *world* direction so
// travelling straight along a curved deck still reveals the inside flank.
export class ChaseArm {
  private last=NaN;
  private offset=0;
  private sustained=0;

  turn(heading:number,dt:number,speed:number,rate:number,motion:number,cut=false){
    const delta=wrap(heading-this.last);
    this.last=heading;
    if(cut||!Number.isFinite(delta)||motion<=0||dt>.25||Math.abs(delta)>.85){
      this.sustained=this.offset=0;
    }else if(dt>0){
      // Exact first-order response to a heading moving between two samples.
      // The first stage has a 230 ms time constant at cruising speed.
      const k=rate*(1-.67*smooth((speed-1)/11))*dt;
      const ease=-Math.expm1(-k);
      // A second stage only adds travel through a sustained turn. Integrate
      // the cascade for the same linear input, without a frame of delay.
      const steady=-delta/k;
      const held=this.sustained*(1-ease)+steady*ease+(this.offset-steady)*k*(1-ease);
      this.sustained=clamp(held,-.12,.12);
      this.offset=clamp(this.offset*(1-ease)+steady*ease,-.265,.265);
    }else if(Math.abs(delta)>1e-6){
      this.sustained=this.offset=0; // replay scrub or a still camera moved in the workshop
    }
    const travel=this.offset+1.63*smooth((speed-3)/13)*this.sustained;
    return clamp(travel,-.265,.265)*clamp(motion);
  }
}
