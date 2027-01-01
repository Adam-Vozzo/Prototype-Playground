import { dot, label, line, shape, stops, type Ink, type Paint } from './ink.ts';

type Corners=number|number[];

export function panel(c:Ink,x:number,y:number,w:number,h:number,r:Corners,ink:Paint){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=ink;c.fill();
}

// The screw slot catches one edge of the dash light. Vary the tool angle
// so even the tiny fixings look like parts fitted by hand.
export function screw(c:Ink,x:number,y:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  dot(c,0,.3,2.4,'#5f636a');dot(c,0,0,2.4,'#030409');
  dot(c,0,0,1.8,stops(c.createLinearGradient(0,-2,.6,2),'#adb7bd','#384046','#14181b'));
  line(c,-1.3,.4,1.3,.4,.65,'#89979d');line(c,-1.3,0,1.3,0,.85,'#070b0f');
  c.restore();
}

export function diode(c:Ink,x:number,y:number,tone:string){
  dot(c,x,y,3.9,'#03070b');dot(c,x,y,2.8,tone+'96');
  dot(c,x,y,2,tone);dot(c,x-.5,y-.6,1,'#fffde7');
  dot(c,x,y,5.1,tone+'22');
}

/** A moulded housing with a satin face, a mould seam and a return edge.
 * Coordinates are relative to the face, leaving the bottom lip in shadow. */
export function casework(c:Ink,w:number,h:number,r:Corners){
  c.save();c.shadowColor='#000815bf';c.shadowBlur=9;c.shadowOffsetY=3;
  panel(c,-1,-1,w+2,h+5,r,'#020305');c.restore();
  panel(c,0,2,w,h+1,r,stops(c.createLinearGradient(0,0,w,h*.21),
    '#434c55','#151b21','#0b0d11','#242930','#06080a'));
  panel(c,0,1,w,h,r,'#06080a');
  const rim=stops(c.createLinearGradient(0,0,4,h),
    '#b8c2c9','#5d6673','#3e4853','#2e353e','#080b0f','#383e43');
  panel(c,0,0,w,h,r,rim);
  const base=stops(c.createLinearGradient(0,-4,5,h),
    '#31363c','#202730','#191f26','#0c1116');
  panel(c,1.3,1.3,w-2.6,h-2.6,r,base);
  // Short glints on the raised seam, away from the windows.
  line(c,15,.65,w*.48,.65,.75,'#edf0ef96');
  line(c,w*.64,h-1,w-11,h-1,.65,'#a3b4b534');
}

export function windowGlass(c:Ink,x:number,y:number,w:number,h:number,r:number){
  panel(c,x-2,y-1,w+4,h+3,r+2,'#53636a');
  panel(c,x-2,y-2,w+4,h+3,r+2,'#040609');
  panel(c,x,y,w,h,r,stops(c.createLinearGradient(0,y,0,y+h),
    '#091e26','#071619','#030d13','#061219'));
  c.save();c.clip();
  const edge=stops(c.createLinearGradient(0,y,0,y+9),'#000309bd','#00030900');
  c.fillStyle=edge;c.fillRect(x,y,w,9);
  const glare=stops(c.createLinearGradient(x,y,x+w*.48,y+h),
    '#d4fcff18','#d4fcff09','#d4fcff00');
  shape(c,glare,x,y,x+w*.78,y,x+w*.1,y+h,x,y+h);
  c.restore();
}

export function keycap(c:Ink,x:number,y:number,w:number,h:number,word:string,red=false){
  const r=[3,3,5,5];
  panel(c,x-1.5,y-1.7,w+3,h+4.5,r,'#010306');
  panel(c,x,y+2,w,h,r,red?'#531713':'#151b20');
  panel(c,x,y,w,h,r,stops(c.createLinearGradient(0,y,1,y+h),
    red?'#e26c57':'#68717c',red?'#b02d22':'#39434f',red?'#721711':'#222b36'));
  line(c,x+3,y+.4,x+w-3,y+.4,.8,red?'#ffc287':'#cfd7dc');
  line(c,x+4,y+h-.5,x+w-4,y+h-.5,.7,'#070c11ac');
  label(c,word,x+w*.5,y+h*.5+2.7,8.6,red?'#fff4df':'#dbdfe0','center',w-5);
}

/** Cache each housing separately. Only the lettering, lamps, map and
 * telemetry need to be composited anew on a frame. */
export function createCase(paint:(c:Ink,w:number,h:number)=>void){
  const canvas=document.createElement('canvas');
  let width=0,height=0,scale=0,ready=false;
  return (c:Ink,w:number,h:number,pixels:number)=>{
    const dpi=Math.min(3,Math.max(1.5,pixels)),loaded=document.fonts.status==='loaded';
    const outerW=w+16,outerH=h+20;
    if(width!==w||height!==h||scale!==dpi||ready!==loaded){
      width=w;height=h;scale=dpi;ready=loaded;
      canvas.width=Math.ceil(outerW*dpi);canvas.height=Math.ceil(outerH*dpi);
      const a=canvas.getContext('2d')!;
      a.scale(canvas.width/outerW,canvas.height/outerH);
      a.translate(8,8);paint(a,w,h);
    }
    c.drawImage(canvas,-8,-8,outerW,outerH);
  };
}
