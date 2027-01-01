import { clamp, smooth } from './route.ts';

// Fraction of the overtaken vehicle visible in chase view. Test the section
// of the camera ray that intersects its wheelbase, from the player's rear
// deck back to the lens. Cars beside the player and in mirrors stay solid.
export function visibility(z:number,x:number,half:number,length:number,
    target:number,eye:number,behind:number){
  const front=-z-length;
  if(front<.22||!behind)return 1;
  if(front>behind+.5)return 0;
  const span=behind-1.85;
  const a=target+(eye-target)*clamp((front-1.85)/span);
  const b=target+(eye-target)*clamp((-z+length-1.85)/span);
  const edge=Math.max(Math.min(a,b)-x,x-Math.max(a,b))-half;
  const block=1-smooth((edge-.16)/.65);
  return 1-block*smooth((front-.22)/1.52);
}
