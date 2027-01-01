export type Contents={
  upgrades:[number,number,number];paint:number;rims:number;wing:number;livery:number;plate:string;
};
export type Car=0|1|2;
export const tankLitres=[62,72,48] as const;
export const models=[
  {name:'Aster 26R',code:'aster',layout:'FR / 2.6 L',gears:[0,16,27,40,54,70,93],half:.84,nose:2.14,
    drive:1,grip:1,turn:1,drag:.000666,limit:92,redline:7700,brake:1},
  {name:'Ibis M36',code:'ibis',layout:'MR / 3.6 L',gears:[0,17,29,43,59,76,97],half:.91,nose:2.14,
    drive:1.19,grip:1.093,turn:1.13,drag:.000582,limit:96,redline:8100,brake:1.1},
  {name:'Tobi 16T',code:'tobi',layout:'FF / 1.6 L',gears:[0,15,27,41,57,81],half:.758,nose:1.794,
    drive:1.156,grip:1.064,turn:1.27,drag:.000787,limit:81,redline:7600,brake:1.135}
] as const;
export function finish(car:Car):Contents{
  if(car===2)return {upgrades:[0,0,0],paint:0xf59f19,rims:0,wing:1,livery:0,plate:'1616'};
  return car===0?
   {upgrades:[0,0,0],paint:0xc7cbd2,rims:0,wing:1,livery:0,plate:'2807'}:
   {upgrades:[0,0,0],paint:0x22544b,rims:1,wing:1,livery:0,plate:'3611'};
}
export function cloneBuild(p:Contents):Contents{
 return {upgrades:[...p.upgrades],paint:p.paint,rims:p.rims,wing:p.wing,livery:p.livery,plate:p.plate};
}
