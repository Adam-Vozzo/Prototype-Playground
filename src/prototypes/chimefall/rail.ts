import { knobs } from './settings.ts';

// One winding track under the bridge. The light outbound leg primes the scoop,
// then the loaded engine crawls home and disappears into the furnace siding.
export const LINE_PERIOD = 13;
export const RETURN_START = 4.4;
export const RETURN_END = 10.8;
export const SIGNAL_X = 243;
export const CAR_Y = 184;

export function carX(time: number) {
  const outward = time < RETURN_START;
  const p = outward ? time / RETURN_START : (time - RETURN_START) / (RETURN_END - RETURN_START);
  const eased = .5 - .5 * Math.cos(Math.min(1,p) * Math.PI);
  return outward ? 96 + 235 * eased : 331 - 235 * eased;
}

export function loading(time: number) {
  return time >= RETURN_START && time < RETURN_END;
}

export function inStation(time: number) {
  return loading(time) && Math.abs(carX(time) - SIGNAL_X) <= knobs['train.distance'];
}

// The grates and signal use the middle of the track above. Beyond both
// grates the track continues inside stone portals. The entire consist must
// clear a portal before it can turn round out of sight.
export function cabX(time:number){
  const x=carX(time);
  if(time<RETURN_START)return x+59*Math.max(0,(x-208)/123)**2;
  if(x>307)return x+23*((x-307)/24)**2;
  if(x<115)return x-22*((115-x)/19)**2;
  return x;
}

export const watchCab=(time:number)=>Math.min(310,Math.max(136,cabX(time)));
export const wagons=[19,38] as const;
export const TIP_X=159;
export const tipTime=wagons.map(offset=>RETURN_START+
  (RETURN_END-RETURN_START)*Math.acos(1-2*(331+offset-TIP_X)/235)/Math.PI);

export function bucketAt(now:number,i:number){
  const d=now-tipTime[i];
  const ease=(val:number)=>{const k=Math.max(0,Math.min(val,1));return k*k*(3-2*k);};
  return {
    angle:-.74*ease((d+.24)/.22)*ease((.34-d)/.25),
    left:1-ease((d+.092)/.218)
  };
}
