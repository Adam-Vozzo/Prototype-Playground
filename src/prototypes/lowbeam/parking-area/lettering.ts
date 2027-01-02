import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Print } from '../freeway/stations/print.ts';
import { districts } from '../freeway/waysides/joinery.ts';

export const parkingBadge=(id:number):Print=>[4,4+190*districts.findIndex(d=>d.id===id%34),1008,182];
export const club:Print=[1028,4,1008,178];
export const directions:Print=[1028,198,1008,218];
export const advert:Print=[1028,436,496,511];
export const menu:Print=[1538,436,496,511];

// The two narrow strips below the existing plates are the only spare
// paper in this atlas. Leave bleed on every side for the distance mips.
export const sorting:Print[]=[0,1,2].map(i=>[8+i*164,958,154,56]);
export const hazard:Print=[502,958,116,56];
export const workPlate:Print=[628,958,142,56];
export const ticket:Print=[782,958,110,56];
export const receipt:Print=[904,958,100,56];
export const drinks:Print[]=[0,1,2].map(i=>[1032+i*156,970,144,48]);
export const teaBand:Print=[1500,970,204,48];
export const chopsticks:Print=[1718,970,302,48];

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
  // Small printed matter is unlit, masked by the fitting or wrapped
  // around the can. Its value is set at the point of use.
  for(const [i,[x,y,w,h]] of sorting.entries()){
    const base=['#156355','#8a451d','#33414a'][i];
    rect(x,y,w,h,warm);rect(x+2,y+2,w-4,h-4,base);
    if(i===0){
      rect(x+20,y+8,10,6,warm);rect(x+21,y+15,8,5,warm);
      g.fillStyle=warm;g.fill(new Path2D(`M${x+15} ${y+24}l7 -6h6l7 6v23h-20z`));
      rect(x+15,y+29,20,9,base);
    }else if(i===1){
      rect(x+14,y+11,23,34,warm);rect(x+16,y+14,19,2,base);rect(x+16,y+39,19,2,base);
      rect(x+19,y+20,4,16,base);
    }else{
      rect(x+12,y+14,27,4,warm);rect(x+21,y+10,10,4,warm);
      rect(x+15,y+21,21,23,warm);for(const a of [20,25,30])rect(x+a,y+24,2,16,base);
    }
    line(x+46,y+29,97,20,warm,['BOTTLES','CANS','GENERAL'][i]);
    line(x+46,y+44,93,10,warm,['CAPS OFF','EMPTY FIRST','BURNABLE'][i]);
  }
  rect(502,958,116,56,'#efb735');
  g.fillStyle=ink;g.fill(new Path2D('M526 963L506 1006H546Z'));
  g.fillStyle=lemon;g.fill(new Path2D('M527 973L517 991H525L523 1001L535 985H527Z'));
  line(548,985,62,18,ink,'200 V');line(548,1001,62,10,ink,'CAUTION');
  rect(628,958,142,56,'#d7dcce');rect(630,960,138,15,ink);
  line(634,972,128,11,warm,'BAY     LIGHTING');
  line(634,1005,94,30,ink,'PA   07');rect(733,981,31,23,ink);
  line(736,999,26,16,warm,'L');
  for(const [i,[x,y,w,h]] of [ticket,receipt].entries()){
    rect(x,y,w,h,i?'#f4e6ce':'#d6ddcf');
    const c=i?'#4b3831':'#225268';
    rect(x+4,y+5,w-8,3,c);
    line(x+6,y+21,w-12,10,c,i?'TAKE AWAY':'TERMINAL    02');
    line(x+6,y+42,w-12,20,c,i?'04    120':'04:30   B');
    for(let j=0;j<19;j++)rect(x+6+j*4.2,y+45,1+j%3,6,c);
  }
  for(const [i,[x,y,w,h]] of drinks.entries()){
    const field=['#222c37','#145143','#d65722'][i];
    rect(x,y,w,h,field);rect(x,y+3,w,2,lemon);rect(x,y+h-5,w,2,lemon);
    for(let j=0;j<11;j++)rect(x+3+j*1.75,y+11,1+(j%2)*.5,24,warm);
    line(x+45,y+17,54,10,lemon,['NORTH QUAY','ROASTED','SALT MARKET'][i]);
    line(x+45,y+38,54,22,warm,['BLACK','TEA','MIKAN'][i]);
    line(x+w-23,y+26,20,10,warm,i?'250':'190');
    for(let j=0;j<3;j++)rect(x+w-22,y+29+j*3,14+j*2,1,warm);
  }
  rect(1500,970,204,48,'#743427');
  line(1514,1005,72,31,warm,'NIGHT');
  line(1617,1005,72,31,warm,'STOP');
  for(const x of [1502,1600,1698])rect(x,978,4,32,lemon);
  rect(1718,970,302,48,warm);rect(1726,975,13,38,'#b84a2c');
  line(1753,1004,237,30,'#8e392b','N O R T H    Q U A Y');
  rect(2002,975,7,38,'#b84a2c');
  const sheet=new CanvasTexture(canvas);
  sheet.colorSpace=SRGBColorSpace;sheet.anisotropy=4;
  sheet.name='Over the carriageway / Tern Point and district plates';
  return sheet;
}
