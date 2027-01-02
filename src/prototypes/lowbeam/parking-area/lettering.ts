import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Print } from '../freeway/stations/print.ts';
import { districts } from '../freeway/waysides/joinery.ts';

export const parkingBadge=(id:number):Print=>[4,4+190*districts.findIndex(d=>d.id===id%34),1008,182];
export const club:Print=[1028,4,1008,178];
export const directions:Print=[1028,198,1008,218];
export const advert:Print=[1028,436,496,511];
export const menu:Print=[1538,436,496,511];

export function parkingPrint(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const g=canvas.getContext('2d')!;
  const warm='#fff4d6',ink='#152c37',soda='#40dec5',lemon='#ffae32';
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{
    g.fillStyle=c;g.fillRect(x,y,w,h);
  };
  function line(x:number,y:number,width:number,height:number,color:string,copy:string,font='900'){
    g.fillStyle=color;g.font=font+' '+height+'px Arial, sans-serif';
    g.fillText(copy,x,y,width);
  }
  function wing(x:number,y:number,r:number){
    g.save();g.translate(x,y);g.scale(r,r);
    g.fillStyle=lemon;g.beginPath();g.arc(.18,-.1,.61,0,Math.PI*2);g.fill();
    g.fillStyle=ink;g.beginPath();g.moveTo(-1.39,-.42);g.lineTo(.06,-.13);
    g.lineTo(1.23,-.87);g.lineTo(.42,.19);g.lineTo(-.77,.71);
    g.lineTo(-.35,.2);g.closePath();g.fill();
    g.fillStyle=warm;g.translate(0,-.105);
    g.beginPath();g.moveTo(-1.43,-.55);g.lineTo(.07,-.16);
    g.lineTo(1.21,-.92);g.lineTo(.4,-.04);g.lineTo(-.82,.57);
    g.lineTo(-.43,.02);g.closePath();g.fill();g.restore();
  }
  rect(0,0,2048,1024,ink);
  for(const d of districts.slice(0,5)){
    const [,h]=parkingBadge(d.id);
    const fill='#'+d.color.toString(16).padStart(6,'0');
    const mark='#'+d.accent.toString(16).padStart(6,'0');
    g.save();g.translate(0,h-4);
    rect(0,0,1016,190,'#152a30');rect(10,10,996,170,mark);rect(13,13,990,164,fill);
    rect(24,24,140,142,warm);line(44,144,119,132,fill,'P');
    line(191,113,790,93,warm,d.name.toUpperCase());
    line(195,156,780,32,mark,'24H    /    '+d.banner+'     •     '+d.small);
    g.restore();
  }
  g.save();g.translate(1024,0);
  wing(118,94,74);
  line(231,108,757,108,warm,'TERN POINT','italic 900');
  rect(248,133,103,7,lemon);
  line(375,153,610,32,soda,'P A R K I N G     A R E A     •     2 4 H');
  rect(0,190,1024,235,'#05535c');
  rect(12,200,994,211,warm);rect(17,205,984,201,'#04535c');
  g.fillStyle=warm;
  for(let i=0;i<2;i++){
    const x=119+55*i;
    g.beginPath();g.moveTo(x,232);g.lineTo(x-59,305);g.lineTo(x,378);
    g.lineTo(x+35,378);g.lineTo(x-19,305);g.lineTo(x+35,232);g.closePath();g.fill();
  }
  line(248,300,711,83,warm,'OBSERVATION DECK');
  line(254,371,645,43,'#ffcb54','OVERPASS     /     STAIRS');
  g.restore();
  g.save();g.translate(1024,432);
  rect(0,0,508,534,'#054353');
  for(let i=0;i<11;i++){
    g.fillStyle=['#51d2ce','#1b9b9e','#147179'][i%3];
    g.beginPath();g.moveTo(0,217+i*16);g.lineTo(500,103+i*19);g.lineTo(500,117+i*19);g.lineTo(0,231+i*16);g.closePath();g.fill();
  }
  wing(255,190,155);
  line(33,401,450,80,warm,'TERN 24','italic 900');
  line(42,465,431,34,soda,'SUNRISE    /    05:18');
  g.translate(509,0);
  rect(0,0,513,534,'#75251f');
  line(38,90,424,59,lemon,'NIGHT STOP');
  rect(38,122,427,7,lemon);
  line(40,205,412,44,warm,'DRIP COFFEE');
  line(40,282,412,44,warm,'JASMINE TEA');
  line(40,359,412,44,warm,'HOT COCOA');
  rect(38,402,427,4,lemon);
  line(40,475,430,44,lemon,'LAST ORDER    4 AM');
  g.restore();
  const sheet=new CanvasTexture(canvas);
  sheet.colorSpace=SRGBColorSpace;sheet.anisotropy=4;
  sheet.name='Over the carriageway / Tern Point and district plates';
  return sheet;
}
