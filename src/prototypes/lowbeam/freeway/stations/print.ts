import * as T from 'three';
import { links } from '../layout/index.ts';
import { packaging } from '../../on-foot/labels.ts';
import { fuelSites } from '../service-sites.ts';

export type Print=[x:number,y:number,width:number,height:number];
type Pen=CanvasRenderingContext2D;
export const fascia:Print=[8,8,1024,144], owl:Print=[1048,8,248,248], petrol:Print=[1312,8,216,248];
export const meter:Print=[8,168,336,208], card:Print=[360,168,160,208];
export const numbers:Print[]=[[536,168,144,144],[696,168,144,144],[856,168,144,144]];
export const serial:Print=[536,328,464,64], word:Print=[1048,272,480,88];
export const service:Print=[8,408,480,88], counter:Print=[504,408,464,88];
export const notice:Print=[8,512,248,144], air:Print=[272,512,216,144], self:Print=[504,512,464,144];
export const hours:Print=[984,408,240,152], coffee:Print=[1240,408,288,256], cold:Print=[984,576,240,88];
export const enamelFace:Print=[8,688,496,416];
export const refuel:Print=[520,688,352,144], repair:Print=[888,688,352,144];
export const wrench:Print=[1256,688,136,136], seal:Print=[1408,688,120,136];
// Pack eight site strips beside the enamel face, then three per row.
export const site:Print=[8,846,496,54],depot:Print=[1032,1182,160,54];
const stockY=1120+66*Math.ceil((Math.max(13,fuelSites.length)-7)/3);
export const wraps:Print[]=Array.from({length:8},(_,i)=>[6+192*i,stockY,180,100]);
export const prices:Print[]=Array.from({length:4},(_,i)=>[1048+78*i,370,64,28]);
export const till:Print=[1376,370,152,28],collect:Print=[8,383,184,18];

const ink='#00443c',teal='#007364',yellow='#ffb61b',ivory='#fff2cc',black='#112626';

function letters(p:Pen,word:string,x:number,y:number,w:number,size:number,color:string,italic=false) {
  p.save();p.translate(x,y);
  if (italic) p.transform(1,0,-.14,1,0,0);
  p.font='900 '+size+'px "Arial Black",Arial,sans-serif';
  p.textBaseline='alphabetic';p.textAlign='center';p.fillStyle=color;
  const metrics=p.measureText(word);
  p.scale(w/metrics.width,1);
  p.fillText(word,0,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5);
  p.restore();
}

// Two wings folded under the eyes. The amber diamond is visible even
// when the driver sees only the small, square pump badge.
export function bird(p:Pen,x:number,y:number,size:number) {
  p.save();p.translate(x,y);p.scale(size/120,size/120);
  const path=(s:string,color:string)=>{p.fillStyle=color;p.fill(new Path2D(s));};
  path('M-56-48L0-27 56-48 51 4 36 30 0 52-36 30-51 4Z',yellow);
  path('M-53-35L0-14 53-35 43 2 26 23 0 36-26 23-43 2Z',ink);
  for (const k of [-1,1]) {
    p.save();p.scale(k,1);
    path('M7-7L51-23 43 3Q41 19 24 19Q8 19 7 5Z',ivory);
    path('M54 6L33 34 51 26 59 3Z',yellow);
    p.fillStyle=ink;p.beginPath();p.arc(25,1,11,0,Math.PI*2);p.fill();
    p.fillStyle=yellow;p.beginPath();p.arc(25,1,5,0,Math.PI*2);p.fill();
    p.restore();
  }
  path('M-9 9L0 3 9 9 0 25Z',yellow);
  p.restore();
}

// The fascia is cut from a single set of forward-canted stencil letters.
function logotype(p:Pen,x:number,y:number,w:number,h:number) {
  const glyphs=[
    [84,'M0 100V0H23L58 55V0H84V100H61L26 45V100Z'],
    [27,'M0 0H27V100H0Z'],
    [87,'M16 0H87V23H30L26 28V73L30 77H63V61H44V41H87V100H16L0 84V16Z'],
    [81,'M0 0H26V38H55V0H81V100H55V62H26V100H0Z'],
    [82,'M0 0H82V24H54V100H28V24H0Z'],
    [86,'M16 0H70L86 16V84L70 100H16L0 84V16ZM30 22L26 26V74L30 78H56L60 74V26L56 22Z'],
    [115,'M0 0H26L35 62L48 0H68L81 62L89 0H115L97 100H69L58 51L46 100H18Z'],
    [67,'M0 0H26V76H67V100H0Z'],
  ] as const;
  p.save();p.translate(x,y);p.scale(w/716,h/100);p.transform(1,0,-.13,1,13,0);
  for (let i=0;i<glyphs.length;i++) {
    const [width,path]=glyphs[i];
    p.fillStyle=i<5?ivory:yellow;p.fill(new Path2D(path),'evenodd');
    p.translate(width+(i===4?30:8),0);
  }
  p.restore();
}

function fuel(p:Pen) {
  p.fillStyle=ivory;
  p.fill(new Path2D('M24 211V191H35V47L46 36H126L136 46V191H147V211ZM54 60V111H117V60Z'),'evenodd');
  p.strokeStyle=ivory;p.lineWidth=13;p.lineJoin='round';
  p.stroke(new Path2D('M128 129H147Q157 129 157 141V172Q157 188 171 188Q185 188 185 172V82L150 47'));
  p.fillStyle=yellow;p.fill(new Path2D('M148 59L162 74V97H180V76L156 52Z'));
  p.fillRect(54,60,63,51);
}

function face(p:Pen) {
  p.fillStyle='#c4d4ad';p.fillRect(8,8,320,192);
  // A resting LCD. Unpowered segments are still just visible behind the
  // glass. Price and delivered volume both stay at zero between customers.
  const zero=new Path2D('M5 1H31L34 4 30 8H6L2 4ZM1 6L7 11V24L3 28 0 25ZM35 6L29 11V24L33 28 36 25Z'+
    'M1 54L7 49V36L3 32 0 35ZM35 54L29 49V36L33 32 36 35ZM5 59H31L34 56 30 52H6L2 56Z');
  const dash=new Path2D('M5 30L9 27H27L31 30 27 33H9Z');
  for (const [y,unit] of [[51,'YEN'],[134,'L']] as const) {
    for (let i=0;i<5;i++) {
      p.save();p.translate(21+i*42+(i>2?10:0),y-30);
      p.fillStyle='#b6c7a2';p.fill(dash);
      if (i===4||(unit==='L'&&i>=2)) p.fillStyle=black;
      p.fill(zero);
      if (i===2&&unit==='L') p.fillRect(40,51,8,8);
      p.restore();
    }
    letters(p,unit,278,y+11,unit==='L'?22:59,24,black);
  }
  p.fillStyle='#4f654e';p.fillRect(17,93,302,2);
  letters(p,'DELIVERY   /   READY',149,183,218,17,black);
}

// Continuous katakana strokes avoid a dependency on local CJK fonts.
function kana(p:Pen) {
  p.strokeStyle=ivory;p.lineWidth=15;p.lineCap='square';
  p.stroke(new Path2D('M22 61L136 45 112 81M55 22V93Q55 113 77 113H130 M200 32V65Q200 96 176 112M240 22V109Q273 97 288 63M329 32H436Q425 93 358 116'));
}

const wrenchPath='M13-40Q-7-34-4-15L-39 18Q-49 31-36 41Q-26 48-17 38L14 5Q42 6 41-22L25-7 10-11 7-25 21-40ZM-24 25A5 5 0 1 1-34 25A5 5 0 1 1-24 25Z';

// The label windows are covered by live controls during a service.
// Conventional illuminated legends are visible on an ordinary drive-by.
function key(p:Pen,repair:boolean) {
  const fill=repair?'#78efc2':yellow;
  p.fillStyle=fill;p.fillRect(4,4,344,136);
  p.fillStyle=ink;p.fillRect(12,13,96,118);
  p.save();p.translate(60,72);p.scale(.89,.89);
  if (repair) {
    p.fillStyle=fill;
    p.fill(new Path2D(wrenchPath),'evenodd');
  } else {
    p.fillStyle=fill;
    p.fill(new Path2D('M-37 38V29H-32V-32L-26-38H8L13-33V29H18V38ZM-24-28V-8H4V-28Z'),'evenodd');
    p.strokeStyle=fill;p.lineWidth=6;p.lineJoin='round';
    p.stroke(new Path2D('M10 0H17Q22 0 22 5V15Q22 25 29 25Q35 25 35 16V-17L22-30'));
  }
  p.restore();
  letters(p,repair?'REPAIR':'REFUEL',225,71,199,59,ink,true);
}

// Contact shadows and chips follow the two folded edges and the hardware.
// Paint this once in the same sheet as the badges. No noise clock or decals.
function wear(p:Pen) {
  let seed=71;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const shade=p.createLinearGradient(0,0,0,416);
  shade.addColorStop(0,'#908c81');shade.addColorStop(.06,'#fffef7');
  shade.addColorStop(.65,'#f9f6ec');shade.addColorStop(1,'#dedad1');
  p.fillStyle=shade;p.fillRect(0,0,496,416);
  p.shadowColor='#29261edb';p.shadowBlur=11;p.shadowOffsetY=5;
  p.fillStyle='#716f66';
  p.fillRect(10,17,476,190);p.fillRect(199,211,280,205);
  p.fillRect(38,229,125,147);p.fillRect(47,387,102,44);
  p.shadowColor='transparent';
  for (let i=0;i<195;i++) {
    const edge=i%3===0?2:495;
    const x=rand()<.71?edge+(rand()-.5)*11:158+rand()*42;
    const y=rand()*416,r=.5+rand()*1.8;
    p.fillStyle=i%5?'#a7977b':'#59574d';
    p.fillRect(x,y,r,r*(.4+rand()*1.34));
    if (i%4===0) p.fillRect(x+(edge===2?1:-1),y+1,1,rand()*4);
  }
  for (let i=0;i<13;i++) {
    const x=rand()*496,y=rand()*416;
    p.strokeStyle='#66583d54';p.lineWidth=.58+rand();
    p.beginPath();p.moveTo(x,y);p.lineTo(x+rand()*13,y-6*rand());p.stroke();
  }
}

// The three cans sold at the quay share the same artwork here. Downsample
// into the station sheet once, before upload. The big source never enters GL.
function shopPrint(p:Pen,tile:(rect:Print,base:string,draw:()=>void)=>void) {
  const cans=packaging();
  p.save();p.imageSmoothingQuality='high';
  for(let i=0;i<3;i++) p.drawImage(cans.image,0,512*i,896,512,...wraps[i]);
  p.restore();cans.dispose();cans.image.width=cans.image.height=1;

  // The sleeve seam, lot block and barcode face the back of the cabinet.
  function sleeve(i:number,base:string,detail:()=>void) {
    tile(wraps[i],base,()=>{
      detail();
      p.fillStyle='#fff7dd';p.fillRect(12,30,27,46);p.fillRect(143,46,23,30);
      p.fillStyle=ink;
      for(let j=0;j<9;j++) {
        p.fillRect(15,34+4*j,j%3?21:15,2);
        p.fillRect(145+2*j,50,1+(j%4===0?.5:0),20);
      }
    });
  }
  for(const i of [3,4]) {
    const dark=i===3;
    sleeve(i,dark?ink:'#f4be61',()=>{
      const c=dark?ivory:'#562821';
      p.fillStyle=dark?yellow:'#9a3b21';p.fillRect(0,4,180,4);p.fillRect(0,89,180,6);
      if(!dark){p.fillStyle=ink;p.fillRect(0,11,180,43);}
      bird(p,90,32,46);
      letters(p,dark?'BLACK':'LATTE',90,66,51,17,c,true);
      letters(p,'NIGHT COFFEE',90,80,49,7,c);
    });
  }
  for(const i of [5,6]) {
    const green=i===5,forest=green?'#085336':'#6a2312',leaf=green?'#9cc735':'#df772e';
    sleeve(i,forest,()=>{
      p.fillStyle=leaf;p.fillRect(0,6,180,85);
      p.fillStyle=ivory;p.fillRect(0,11,180,74);
      p.fillStyle=forest;p.fill(new Path2D('M0 44Q25 11 60 33T127 28T187 27V56H0Z'));
      p.fillStyle=leaf;p.fill(new Path2D('M0 24Q56 56 90 38Q140 14 180 41V48H0Z'));
      p.fillStyle=forest;
      p.fill(new Path2D('M89 35Q76 35 76 21Q89 19 89 35M90 35Q89 19 103 16Q105 31 90 35'));
      p.fillStyle=ivory;p.fillRect(0,46,180,25);
      letters(p,green?'SENCHA':'OOLONG',90,58,54,17,forest);
      letters(p,'BAY TEA',90,76,34,9,forest);
    });
  }
  sleeve(7,'#155699',()=>{
    p.fillStyle='#3fc7df';p.fill(new Path2D('M0 28L180 7V43L0 78Z'));
    p.fillStyle='#ed472d';p.beginPath();p.arc(90,38,24,0,Math.PI*2);p.fill();
    p.fillStyle='#123967';p.fill(new Path2D('M0 72L180 31V58L0 94Z'));
    letters(p,'TIDE',90,49,58,30,'#ffffff',true);
    letters(p,'SALT SODA',90,78,43,9,ivory);
  });
  prices.forEach((rect,i)=>tile(rect,'#112939',()=>
    letters(p,['¥130','¥150','¥170','OUT'][i],32,14,53,23,i===3?'#ff6742':'#f9f5be')));
  tile(till,'#092b26',()=>letters(p,'¥     0',76,14,99,24,'#87ffbd'));
  tile(collect,'#263736',()=>letters(p,'PUSH   ▼   PICK UP',92,9,160,16,ivory));

  // A parts-store marque also appears on the short ends of the canopy.
  ['TYRES','OIL','FILTERS'].forEach((name,i)=>{
    const color=['#fbb932','#92e4ce','#f37c44'][i];
    tile([depot[0]+168*i,depot[1],depot[2],depot[3]],color,()=>{
      p.fillStyle=ink;p.fillRect(4,4,46,46);
      p.fillStyle=color;p.fill(new Path2D([
        'M27 9A18 18 0 1 0 27 45A18 18 0 1 0 27 9M27 17A10 10 0 1 0 27 37A10 10 0 1 0 27 17M27 23A4 4 0 1 0 27 31A4 4 0 1 0 27 23',
        'M27 8Q41 26 41 32A14 13 0 1 1 13 32Q13 26 27 8M17 28Q14 41 27 41V37Q19 37 20 28Z',
        'M10 13H44V18H10ZM12 20H16V34H12ZM19 20H23V34H19ZM26 20H30V34H26ZM33 20H37V34H33ZM40 20H43V34H40ZM10 36H44V41H10Z',
      ][i]),'evenodd');
      letters(p,name,103,27,name==='OIL'?70:94,30,ink,true);
    });
  });
}

export function artwork() {
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=stockY+108;
  const p=canvas.getContext('2d',{alpha:false})!;
  p.fillStyle=ink;p.fillRect(0,0,canvas.width,canvas.height);
  function tile([x,y,w,h]:Print,color:string,paint:()=>void) {
    p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();
    p.fillStyle=color;p.fillRect(0,0,w,h);paint();p.restore();
  }

  tile(fascia,ink,()=>{bird(p,89,72,156);logotype(p,176,25,827,94);});
  tile(owl,ink,()=>bird(p,124,121,230));
  tile(word,ink,()=>logotype(p,12,14,452,60));
  tile(petrol,teal,()=>fuel(p));
  tile(meter,black,()=>face(p));
  tile(card,'#17292c',()=>{
    p.fillStyle='#65c4bc';p.fillRect(9,10,142,100);
    bird(p,80,50,77);letters(p,'WELCOME',80,94,100,13,ink);
    p.fillStyle='#6d8785';p.fillRect(19,139,122,18);p.fillStyle='#051011';p.fillRect(25,145,110,7);
    letters(p,'CARD   ▼',80,181,93,19,ivory);
  });
  numbers.forEach((q,i)=>tile(q,teal,()=>{
    letters(p,'0'+(i+1),69,65,115,96,ivory,true);
    p.fillStyle=yellow;p.fillRect(9,114,126,13);
  }));
  tile(serial,'#c0c4b5',()=>{
    p.fillStyle=black;
    letters(p,'NIGHT OWL    /    SERIES 02',171,21,301,26,black);
    letters(p,'PORT  SERVICE    ·    INSPECTED    18402',176,47,302,15,black);
    for (let x=348;x<454;x+=5) p.fillRect(x,9,x%3+1,44);
  });
  tile(enamelFace,ivory,()=>wear(p));
  tile(refuel,ink,()=>key(p,false));
  tile(repair,ink,()=>key(p,true));
  tile(wrench,ink,()=>{
    p.fillStyle='#9affdf';p.translate(68,68);p.scale(1.47,1.47);
    p.fill(new Path2D(wrenchPath),'evenodd');
  });
  tile(seal,'#ddd4b3',()=>{
    p.fillStyle='#ab4b2e';p.fillRect(0,0,120,28);
    letters(p,'TESTED',59,14,99,22,ivory);
    p.strokeStyle=teal;p.lineWidth=5;p.beginPath();p.arc(60,77,39,0,Math.PI*2);p.stroke();
    letters(p,'08',58,74,57,42,teal,true);letters(p,'N° 174',58,102,54,13,teal);
  });
  tile(service,ink,()=>letters(p,'PARTS  STORE',240,45,430,68,ivory,true));
  tile(counter,yellow,()=>letters(p,'NIGHT   WINDOW',232,45,418,60,ink,true));
  tile(air,teal,()=>{letters(p,'AIR',108,54,171,93,ivory,true);letters(p,'TYRE SERVICE',108,114,177,21,yellow);});
  tile(cold,'#143948',()=>{
    letters(p,'COLD',72,43,118,53,'#baf2ff',true);
    letters(p,'HOT',188,43,80,52,'#ff9560',true);
  });
  tile(self,ink,()=>kana(p));
  tile(hours,yellow,()=>letters(p,'24h',119,76,207,115,ink,true));
  tile(notice,ivory,()=>{
    p.fillStyle='#ba2816';p.fillRect(0,0,248,40);letters(p,'CAUTION',124,20,174,32,ivory);
    letters(p,'ENGINE OFF',124,69,218,36,black);
    letters(p,'NO SMOKING',124,112,218,29,'#ba2816');
  });
  tile(coffee,'#ac4022',()=>{
    p.fillStyle='#e77131';p.beginPath();p.arc(144,127,110,0,2*Math.PI);p.fill();
    p.fillStyle=ink;p.fillRect(102,33,84,150);
    p.fillStyle=ivory;p.fillRect(101,30,86,8);p.fillRect(101,175,86,7);
    bird(p,144,92,78);letters(p,'BLACK',145,151,68,18,ivory);
    letters(p,'NIGHT COFFEE',144,218,249,34,ivory,true);
  });

  shopPrint(p,tile);
  const offsets=fuelSites.map((location,i)=>{
    // Slot 13 is the parts marque. Future sites start in the next row.
    const j=i>12?i+1:i;
    const x=512*(j<8?1+j%2:(j-8)%3);
    const y=j<8?66*Math.floor(j/2):270+66*Math.floor((j-8)/3);
    tile([site[0]+x,site[1]+y,496,54],ink,()=>{
      p.fillStyle=yellow;p.fillRect(0,0,87,54);
      letters(p,links[location.link].code,43,27,68,40,ink,true);
      letters(p,location.name.toUpperCase(),290,27,365,40,ivory);
    });
    return new T.Vector2(x,y);
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.name='NIGHT OWL / enamel, lamps and forecourt labels';
  return {map,offsets};
}
