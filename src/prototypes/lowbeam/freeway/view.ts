import type * as T from 'three';
import type { Drive } from '../drive.ts';
import type { Link } from './layout/index.ts';

// All freeway renderers share one night, origin, clock and local road position.
// Metres, y up, -Z north. Sea level is -8. The camera may turn in photo mode.
// Allow 340 m behind the car for mirrors even if they are outside the view.
export type FreewayView = {
  link:Link;
  s:number;             // clamped local distance on link
  seconds:number;       // simulation clock, frozen on pause
  quality:number;       // Fast 0, High 1, Ultra 2
  wet:number;           // 0..1
  motion:number;        // 0..1
  drive:Drive;
  meet?:import('./overlook/path.ts').OverlookWalk;
};
export type FreewayLayer = {
  update(view:FreewayView,camera:T.PerspectiveCamera):void;
  dispose():void;
};
export const seaLevel=-8;
export const nightFog=0x17202b;
export const nightDensity=.00172;
export const nightGLSL=/* glsl */`
vec3 freewayFog(vec3 rgb,vec3 p){
  vec3 v=p-cameraPosition;
  return mix(vec3(.008568,.014444,.024158),rgb,exp(-.00172*.00172*dot(v,v)));
}
`;
