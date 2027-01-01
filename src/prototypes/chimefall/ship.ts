import { crest, ribbon, weaves } from './livery.ts';
import type { Branch } from './places.ts';
import { DARK, LIGHT, R, line, oval, poly, rect, rope, star, surface, type Ctx } from './ink.ts';

const brass = '#ce7945', gold='#f6bd68', mahogany='#6f3841', wine='#422338', shadow='#251b32';
const silk = ['#18243c','#214354','#306579','#368787','#5bb296','#93dab1','#c1eab9'];
const linen = ['#5b3446','#8c4b53','#b66449','#d38656','#f3ad66','#ffd688','#ffecb6'];
const CY = -43;
const radius = (x:number) => R(26*Math.sqrt(Math.max(0,1-(x/77)**2))*(1+x*.0016));
export const bagTop = (x:number)=>CY-radius(x);
export const clothEdge = (part:number)=>R(-92+178*part);
const width = 204, height = 104, cx = 104, cy = 83;
function layer(paint: (c: Ctx)=>void) {
  const c=surface(width,height);
  c.translate(cx,cy);
  paint(c);
  return c.canvas;
}

function frame(c: Ctx) {
  for(let x=-77; x<=77; x++) {
    const h=radius(x);
    rect(c,DARK,x,CY-h-1,1,2);
    rect(c,'#b9664a',x,CY-h);
    rect(c,DARK,x,CY+h,1,2);
    if(x%6===0)rect(c,'#754451',x,CY-h,1,h*2);
    if(x%12===0){
      const k=Math.min(77,x+12), next=radius(k);
      line(c,'#684052',x,CY-h,k,CY);
      line(c,'#402841',x,CY,k,CY+next);
      line(c,'#543048',x,CY,k,CY-next);
      line(c,'#38223a',x,CY+h,k,CY);
    }
  }
  rect(c,shadow,-77,CY-1,155,4);
  rect(c,brass,-77,CY-1,155);
  for(let i=0;i<9;i++) {
    const x=i*15-60;
    line(c,DARK,x,CY+radius(x),R(x*.82),0);
    line(c,'#5b3941',x,CY+radius(x),R((x+13)*.82),0);
  }
  for (let x=-57;x<=53;x+=10) {
    line(c,DARK,x,-2,x+5,7);
    line(c,'#8a4a42',x+5,7,x+10,-2);
  }
  rect(c,DARK,-60,-2,123,3);
  rect(c,'#b47955',-60,-2,123);
  rect(c,DARK,-52,7,102,3);
}

function canopy(c: Ctx,id?:Branch) {
  const fabric=id ? weaves[id] : {silk,linen};
  // Hand-picked values make the far end stand proud of the cool underside.
  for(let x=-77; x<=77; x++) {
    const h=radius(x);
    const s=(x+77)/154, arc=R(4*Math.cos(s*5));
    const canvas=Math.abs(x)<64;
    const cloth=canvas?fabric.silk:fabric.linen;
    for(let y=-h;y<=h;y++) {
      const v = y/Math.max(1,h);
      const dither = (x+3*y)%5===0 ? .06 : 0;
      const panel = (x+98+R(v*v*4))%14;
      const level = R(3.05-3*v-.32*Math.sin(s*4)+dither+.26*Math.sin(panel*.48));
      const color = cloth[Math.min(6,Math.max(0,level))];
      rect(c,color,x,CY+y);
      if (panel===0) rect(c,'#1612288c',x,CY+y);
      if (panel===1) rect(c,'#fff8c427',x,CY+y);
    }
    rect(c,DARK,x,CY-h-1);
    rect(c,canvas?'#cae29c':LIGHT,x,CY-h);
    rect(c,shadow,x,CY+h);
    if (h<5) continue;
    rect(c,'#744044',x,CY+arc*.4,1,4);
    rect(c,'#fbc067',x,CY+arc*.4,1,2);
    if ((x+1)%4===0) rect(c,'#fff5bd',x,CY+arc*.4);
    if (h>12) {
      const yy=CY+R(h*.52);
      rect(c,'#18293c',x,yy,1,2);
      rect(c,'#e09453',x,yy);
      if(x%6===0)rect(c,gold,x,yy+1);
    }
    // Longitudinal gores pinch together at both ends of the envelope.
    // The shadow belongs to one panel and the bright stitch to the next.
    if(h>8){
      for(const q of [-.74,-.34,.30,.78]){
        const seam=CY+R(q*h);
        rect(c,'#19143338',x,seam);
        if((x+3)%4!==0)rect(c,q<0?'#fffad74a':'#ffd79826',x,seam+1);
      }
    }
  }
  if(id)ribbon(c,id,CY);
  for(const x of [-62,-46,-28,29,47,63]) {
    const h=radius(x);
    const r=x<0?1:-1;
    for(let i=-h;i<=h;i++) {
      const k=R(4*(i/h)**2)*r;
      rect(c,DARK,x+k-1,CY+i,3);
      rect(c,i<1?'#b97045':'#75384a',x+k,CY+i);
      if(i%5===0) rect(c,i<1?LIGHT:gold,x+k,CY+i);
    }
    rect(c,gold,x-1,CY,3,3);
  }
  oval(c,shadow,0,CY,19,20);
  oval(c,brass,0,CY,18,19);
  oval(c,gold,-1,CY-1,17,18);
  oval(c,'#6a3741',0,CY,16,17);
  oval(c,id?weaves[id].field:'#143944',0,CY,15,16);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    rect(c,i%2?brass:LIGHT,17*Math.cos(a),CY+18*Math.sin(a));
  }
  if(id)crest(c,id,0,CY);
  else {
  poly(c,'#8b4944',[[0,CY-14],[5,CY-5],[14,CY],[5,CY+5],[0,CY+14],[-5,CY+5],[-14,CY],[-5,CY-5]]);
  poly(c,'#ec9349',[[0,CY-13],[4,CY-4],[13,CY],[4,CY+4],[0,CY+13],[-4,CY+4],[-13,CY],[-4,CY-4]]);
  poly(c,LIGHT,[[0,CY-11],[2,CY-2],[12,CY],[2,CY+2],[0,CY+12],[-2,CY+2],[-11,CY],[-2,CY-2]]);
  }
  for(const sign of [-1,1]) {
    const yy = CY+sign*4;
    poly(c,DARK,[[-68,yy],[-91,CY+sign*25],[-84,yy],[-80,CY]]);
    poly(c,id?weaves[id].field:wine,[[-70,yy],[-89,CY+sign*22],[-82,yy],[-79,CY]]);
    line(c,brass,-71,yy,-89,CY+sign*23);
    line(c,id?weaves[id].thread:'#427987',-76,CY+sign*4,-86,CY+sign*17,2);
    rect(c,gold,77,yy,2,1);
  }
  rect(c,DARK,76,CY-3,6,7);
  rect(c,brass,77,CY-2,4,5);
  rect(c,gold,78,CY-2,2,4);
  rect(c,LIGHT,81,CY,3);
}

function hull(c: Ctx) {
  // The top rail is straight so the hands and feet of workers can find it.
  poly(c,DARK,[[-65,-7],[-39,-3],[48,-3],[65,-9],[58,4],[44,11],[-49,11],[-62,4]]);
  poly(c,mahogany,[[-62,-5],[-28,-2],[51,-2],[62,-6],[55,4],[40,9],[-44,9],[-58,4]]);
  rect(c,wine,-54,1,109,4);
  for(let i=-6;i<=6;i++) {
    const x=8*i;
    rect(c,shadow,x-1,-1,2,8);
    rect(c,brass,x,-1,1,7);
    rect(c,DARK,x+2,1,4,4);
    rect(c,'#b46e4b',x+2,1,3,3);
    rect(c,'#fba645',x+2,1,2,2);
    rect(c,LIGHT,x+2,1);
  }
  rect(c,DARK,-53,6,105,3);
  rect(c,brass,-53,6,105);
  rect(c,'#4c3442',-45,8,88);
  for(let x=-49;x<53;x+=8){
    rect(c,'#8b4441',x,6,2);
    rect(c,'#ffc470',x+1,6);
    rect(c,shadow,x,8);
  }
  rect(c,gold,-61,-2,119,2);
  rect(c,'#f6d787',-61,-2,119);
  line(c,'#f4ba62',51,-2,64,-8);
  line(c,'#dd874c',60,-5,55,3,2);
  for(let i=0;i<3;i++) {
    rect(c,'#8b3e3c',51+i*3,-3-i,1,4);
    rect(c,LIGHT,51+i*3,-2-i);
  }
  rect(c,DARK,60,-16,2,11);
  rect(c,gold,61,-15,1,8);
  star(c,LIGHT,61,-16,2);
  // Wheelhouse with a bank of three lit windows.
  rect(c,DARK,21,-14,24,12);
  rect(c,'#813f3c',23,-12,21,9);
  rect(c,brass,23,-12,21,2);
  for(let i=0;i<3;i++) {
    const x=24+7*i;
    rect(c,shadow,x,-10,5,6);
    rect(c,'#d7713c',x+1,-9,3,4);
    rect(c,gold,x+2,-9,2,3);
    rect(c,LIGHT,x+2,-9,2);
    rect(c,'#ef9850',x,-4,5);
  }
  rect(c,DARK,19,-16,27,4);
  rect(c,'#327175',20,-15,25,2);
  rect(c,'#8fc8ac',22,-16,22);
  for(let u=22;u<46;u+=4){
    rect(c,'#13425b',u,-15,1,2);
    rect(c,'#ffbe5c',u,-12);
  }
  line(c,DARK,45,-13,49,-8);
  line(c,brass,45,-12,49,-7);
  rect(c,DARK,48,-8,2,6);
  rect(c,gold,49,-8,1,6);
  rect(c,DARK,31,-20,5,4);
  rect(c,'#e77d3d',32,-19,3,3);
  line(c,brass,34,-20,34,-24);
  rect(c,gold,34,-24,7,3);
  for (let x=-9;x<18;x+=5) {
    rect(c,DARK,x,-6,1,4);
    rect(c,'#bb7253',x,-6,5);
  }
}

function boiler(c: Ctx) {
  rect(c,DARK,-68,-5,24,5);
  rect(c,brass,-68,-4,23,2);
  rect(c,'#b07745',-53,-11,31,6);
  rect(c,DARK,-52,-10,29,4);
  rect(c,'#844343',-51,-9,29,2);
  rect(c,DARK,-45,-18,9,13);
  rect(c,'#b36a47',-43,-17,5,8);
  rect(c,DARK,-47,-20,13,5);
  rect(c,'#ed964d',-45,-19,8,2);
  for(const x of [-40,-17]) {
    oval(c,shadow,x,-3,9,9);
    oval(c,brass,x,-3,8,8);
    oval(c,'#7b4045',x,-3,7,7);
    oval(c,shadow,x,-3,5,5);
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      rect(c,gold,x+7*Math.cos(a),-3+7*Math.sin(a));
    }
  }
  rope(c,DARK,[-46,-13],[-14,-8],6);
  rope(c,gold,[-46,-12],[-14,-7],6);
}

export class Vessel {
  private bones=layer(frame);
  private silk?:HTMLCanvasElement;
  private design?:Branch;
  private planks=layer(hull);
  private motor=layer(boiler);

  paint(c: Ctx, wood: number, cloth: number, heat: number, colors?:Branch) {
    if(!this.silk || this.design!==colors) {
      this.design=colors;
      this.silk=layer(ctx=>canopy(ctx,colors));
    }
    c.drawImage(this.bones,-cx,-cy);
    const place=(canvas:HTMLCanvasElement,left:number,right:number,p:number) => {
      if(p<=0)return;
      const size=R((right-left)*p);
      if(size) c.drawImage(canvas,cx+left,0,size,height,left,-cy,size,height);
    };
    const edge=clothEdge(cloth);
    if(edge < -66 || edge > 67)place(this.silk,-92,86,cloth);
    else {
      // The sewing line follows the round bag. Small tacks catch the light.
      const r=radius(edge);
      for(let y=-27;y<=27;y++) {
        const x=edge+Math.sign(edge)*R(4*(1-Math.min(1,Math.abs(y/r))**2));
        const extent=92+x;
        c.drawImage(this.silk,cx-92,cy+CY+y,extent,1,-92,CY+y,extent,1);
        if(Math.abs(y)<=r){
          rect(c,shadow,x-1,CY+y,3);
          rect(c,y%4===0?LIGHT:brass,x,CY+y);
        }
      }
    }
    place(this.planks,-67,67,wood);
    place(this.motor,-69,-5,heat);
  }
}
