export interface Options {
  response:number;quality:number;wet:number;bloom:number;exposure:number;retro:number;motion:number;mix:number;music:number;
  uiScale:number;cam:number;units:number;station:number;outbound:number;
}
export const defaults=():Options=>({
  response:1,quality:1,wet:.79,bloom:.71,exposure:.85,retro:.58,
  motion:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches?0:1,
  mix:.57,music:.45,uiScale:1,cam:0,units:0,station:0,outbound:0
});

// The same selection sizes the canvas instruments and DOM controls.
export const interfaceScale=(setting:number)=>setting===0?1:setting===2?1.36:1.21;
