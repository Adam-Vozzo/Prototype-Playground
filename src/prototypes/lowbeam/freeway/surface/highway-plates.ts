import * as T from 'three';

// Reflective transfers measured on the actual leaves of the cabinet.
// Normalized positions in one mipmapped sheet. Keep gutters between
// the prints so the white stripe cannot bleed into the red door.
export const plate={
  hydrant:[.02,.02,.98,.239],
  emergency:[.02,.27,.63,.48],
  pull:[.67,.27,.98,.48],
  service:[.02,.52,.63,.716],
  electric:[.67,.52,.98,.716],
  reel:[.02,.758,.98,.98],
} as const;

export function highwayPlates(){
  // The geometry survey runs without a graphics context.
  if(typeof document==='undefined')return new T.Texture();
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=512;
  const c=sheet.getContext('2d')!;
  const red='#9f241d',white='#e4e4d9',ink='#252c2e';
  function fill(x:number,y:number,w:number,h:number,colour:string){
    c.fillStyle=colour;
    c.fillRect(x,y,w,h);
  }
  function type(text:string,x:number,y:number,size:number,colour:string,weight=700){
    c.fillStyle=colour;
    c.font=`${weight} ${size}px Arial, sans-serif`;
    c.fillText(text,x,y);
  }
  function stroke(path:string,width:number,colour:string) {
    c.strokeStyle=colour;c.lineWidth=width;
    c.stroke(new Path2D(path));
  }
  fill(0,0,512,512,white);
  // Hose cabinet with a nozzle and folded hose. Draw the kanji as
  // strokes so the transfer works offline without a CJK system font.
  fill(0,0,512,129,red);
  fill(25,18,95,95,white);
  stroke('M38 98 V60 A29 29 0 1 1 67 89 A20 20 0 1 1 87 69 V100',7,red);
  fill(31,81,14,21,red);
  c.save();c.translate(160,23);c.scale(1.17,1.17);
  stroke('M1 4l9 6M0 17l8 5M2 41l8-13M15 4l5 8M28 0v15M42 4l-6 8M16 43V16h24v24q0 3-8 2M16 25h24M16 33h24',3.3,white);
  stroke('M75 0v10Q75 32 54 42M76 10Q77 32 96 42M62 9l-5 14M93 8L82 21',3.7,white);
  stroke('M105 12h17M114 0v44M113 14l-10 17M115 16l7 10M122 17L136 1L152 17M126 17h21M124 28h25M121 41h31M136 17v24',3.2,white);
  c.restore();
  type('F I R E   H Y D R A N T',158,102,21,white);
  fill(0,132,330,121,white);
  type('SOS',27,210,67,red,900);
  type('EMERGENCY CALL',30,236,17,ink);
  stroke('M228 160h23v20h-23zM239 187v32m-12-13 12 13 12-13',7,red);
  fill(335,132,177,121,red);
  type('PULL',365,226,42,white);
  stroke('M425 145v34m-19-16 19 19 19-19',8,white);
  fill(0,258,330,119,ink);
  type('SL   •   08  /  B',28,306,31,white);
  fill(27,316,272,3,white);
  type('AC  200 V    50/60 Hz',28,344,22,white);
  fill(332,258,180,119,'#f4bd39');
  stroke('M423 275L373 353H473Z',7,ink);
  c.fillStyle=ink;c.fill(new Path2D('M419 299h15l-13 20h12l-17 24 4-17h-12z'));
  fill(0,378,512,134,'#b9281e');
  type('FIRE HOSE',48,450,46,white);
  type('EMERGENCY   EQUIPMENT',50,481,19,white);
  for(let i=0;i<3;i++){
    const x=337+i*56;
    stroke(`M${x} 425l17 19 -17 19`,8,white);
  }
  const texture=new T.CanvasTexture(sheet);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  texture.flipY=false;
  return texture;
}
