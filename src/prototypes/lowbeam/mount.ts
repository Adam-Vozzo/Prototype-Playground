import type { Euler, Vector3 } from 'three';
import type { Drive } from './drive.ts';
import { runningGear } from './cars/wheel-angles.ts';

const asterEye={x:.28,y:1.13,z:-.41};

/** A rigid mount. The damped chassis carries the lens and its sight line
 * together. Moving just the eye by 6 mm when looking 1 m ahead introduced
 * an artificial 0.34° pitch oscillation even on perfectly smooth asphalt. */
export function seatView(d:Drive,bumper:boolean,rotation:Euler,origin:Vector3,eye:Vector3,aim:Vector3){
  const body=runningGear[d.car].body;
  const head='cockpit' in body?body.cockpit:asterEye;
  if(bumper)eye.set(0,d.car===2?1.016:d.car===1?.937:1.04,-1.57);
  else eye.set(head.x,head.y,head.z);
  eye.applyEuler(rotation).add(origin);
  aim.set(0,(bumper?0:.007)-d.pitch*.52,-1).applyEuler(rotation).add(eye);
}
