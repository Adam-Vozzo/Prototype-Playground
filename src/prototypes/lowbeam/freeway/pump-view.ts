// The 02 dispenser is built in the station's road frame. Moving along
// the road is screen right. The LCD, card reader and handle legends sit
// on slightly different planes, so their projected sizes differ too.
export function pumpLens(w:number,h:number){
  const eye=-10.35;
  const scale=Math.min(w/1.835,Math.max(h/2.59,Math.min(254,h/1.70)));
  // Include the receipt below the reader, even on a short landscape LCD.
  const level=Math.min(1.485,.42+.5*h/scale);
  const focal=scale*(eye+11.94);
  return {eye,level,fov:360/Math.PI*Math.atan(.5*h/focal),focal};
}

export const pumpParts={
  display:[-11.988,-.657,.217,1.509,2.005],
  fuel:[-11.94,-.15,.29,.77,1.44],
  repair:[-11.94,.31,.75,.77,1.44],
  leave:[-11.978,-.6715,-.2925,.8915,1.3725],
  print:[-11.91,-.665,-.3,.465,.817],
} as const;

export function locatePump(w:number,h:number,name:keyof typeof pumpParts){
  const lens=pumpLens(w,h);
  const [x,left,right,bottom,top]=pumpParts[name];
  const density=lens.focal/(lens.eye-x);
  return {x:w/2+left*density,y:h/2+(lens.level-top)*density,
    width:(right-left)*density,height:(top-bottom)*density};
}
