import { packaging } from '../../on-foot/labels.ts';
import type { Print } from '../stations/print.ts';

// Pixel coordinates in the lower strip of the shared wayside print. A
// sleeve is 12 equal facets. The seam is behind the bottle at the cooler.
export const sleeve=(i:number):Print=>[8+201*i,1266,192,112];
export const header=(i:number):Print=>[8+364*i,1390,352,60];
export const tariff=(i:number):Print=>[1464+132*(i%4),1390+35*Math.floor(i/4),120,27];
export const sticker=(i:number):Print=>[8+170*(i%8),1464+79*Math.floor(i/8),160,69];
export const coffee:Print=[1370,1464,296,348];
export const flag:Print=[1677,1464,112,348];
export const docket:Print=[1800,1464,54,94];
export const optics:Print=[1862,1464,136,94];
export const weight:Print=[1800,1736,198,74];
export const binMark=(i:number):Print=>[1800,1568+i*83,198,74];
export const card=(i:number):Print=>[8+225*(i%6),1623+200*Math.floor(i/6),214,188];
export const tag=(i:number):Print=>[1370+158*i,1823,148,188];
export const cream='#ffefcc',navy='#112537',red='#b3261b';

export function press(g:CanvasRenderingContext2D){
  const fill=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x:number,y:number,r:number,c:string)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const text=(s:string,x:number,y:number,size:number,c:string,w:number,font='bold')=>{
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font=font+' '+size+'px "Yu Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans JP", Arial, sans-serif';
    g.fillText(s,x,y,w);
  };
  const path=(s:string,c:string)=>{g.fillStyle=c;g.fill(new Path2D(s));};
  function plate([x,y,w,h]:Print,bg:string,draw:()=>void){
    g.save();g.translate(x,y);fill(-3,-3,w+6,h+6,bg);
    g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore();
  }
  return {fill,dot,text,path,plate};
}

const drinks=[
  ['潮風','SALT  WATER','#0b6e9d','#d9f4ef'],
  ['みかん','CITRUS','#ed7f0d','#fff2b0'],
  ['緑茶','SENCHA','#194b35','#e3d982'],
  ['炭酸','RAMUNE','#ebf4e4','#007da8'],
  ['コーン','SOUP','#ffc846','#7e281b'],
  ['微糖','ROAST','#763925','#ffd080'],
  ['醤油','SHOYU','#fbefd7','#131f28'],
] as const;

export function printWrappers(g:CanvasRenderingContext2D){
  const {plate,fill,text,dot,path}=press(g);
  const cans=packaging();
  for(let i=0;i<3;i++){
    plate(sleeve(i),[navy,'#c3e638','#c37231'][i],()=>{
      g.drawImage(cans.image,0,512*i,896,512,0,0,192,112);
    });
  }
  for(const [i,[jp,en,base,ink]] of drinks.entries())plate(sleeve(i+3),base,()=>{
    for(let k=0;k<5;k++)fill(0,3+2*k,192,1,ink);
    fill(0,99,192,9,i===4?red:ink);
    for(let k=0;k<9;k++)fill(9,21+6*k,23-(k%3)*3,2,ink);
    fill(154,42,28,42,'#f8f4e7');
    for(let k=0;k<10;k++)fill(157+k*2.3,46,1+(k%3)*.34,28,navy);
    if(i===1||i===4){
      dot(96,38,21,ink);dot(96,38,17,i===1?'#f7b91d':'#ecc546');
      for(let k=0;k<8;k++){
        g.save();g.translate(96,38);g.rotate(k*Math.PI/4);fill(-1,0,2,17,ink);g.restore();
      }
    }else if(i===2||i===6){
      dot(96,34,18,'#cc4225');
      path('M74 45Q88 21 109 22Q104 43 74 45M95 44Q115 47 119 31Q103 31 95 44',ink);
    }else{
      dot(98,34,17,ink);path('M65 44L90 23L103 32L120 18L128 40L77 49Z',base);
      for(let k=0;k<4;k++)fill(60,42+k*4,71-k*3,1.5,ink);
    }
    text(jp,96,69,23,ink,77);text(en,96,91,12,ink,82);
  });
  const names=[
    ['潮風天然水','SHIOHAMA   /   SPRING',navy,'#74cde4'],
    ['夜行珈琲','YASEN   /   BLACK','#261712','#e6ad5b'],
    ['あたたかい','HOT   COFFEE','#a8261c','#ffdd8b'],
    ['島の果実','ISLAND   CITRUS','#234c34','#eff875'],
  ];
  for(const [i,[jp,en,base,ink]] of names.entries())plate(header(i),base,()=>{
    fill(8,7,336,2,ink);fill(8,51,336,2,ink);
    dot(34,30,16,ink);path('M14 36L26 29L37 36L51 22L51 36Z',base);
    text(jp,119,31,25,cream,118);text(en,259,31,19,ink,153);
  });
  for(const [i,price] of ['100','120','130','150','120','130','150','160'].entries()){
    plate(tariff(i),i<4?'#0064a2':'#bf2b1b',()=>{
      text(i<4?'つめたい':'あったかい',31,14,14,'white',54);
      fill(61,2,56,23,'#faf8e4');text('¥'+price,89,15,19,navy,53);
    });
  }
  const notes=[
    ['¥ 0','販売中    READY'],['投入口','10  50  100  500'],['おつり','CHANGE'],['千円札','¥1,000   IN'],
    ['とりだし口','PUSH   ▼'],['つり銭返却','RETURN'],['売り切れ','SOLD OUT'],['IC','TOUCH'],
    ['点検済','31.12  /  07'],['つめたい','C O L D'],['缶・ビン','CANS'],['ペットボトル','BOTTLES'],
    ['開店中','OPEN'],['夜間窓口','NIGHT DESK'],['呼出','BELL'],['精算','TICKETS'],
  ];
  for(const [i,[a,b]] of notes.entries())plate(sticker(i),i===6?red:i===8?cream:navy,()=>{
    const ink=i===8?navy:i===0?'#80ffb9':cream;
    text(a,80,22,35,ink,148);text(b,80,55,17,i===8?red:'#ffcd77',151);
  });
  plate(coffee,'#1b1211',()=>{
    for(let j=0;j<32;j++)fill(j*10,0,3,348,'#2d1a14');
    fill(0,0,296,38,'#882616');text('あたたかい     HOT',148,21,22,cream,267);
    dot(142,133,74,'#e8b05a');dot(142,133,70,'#311b17');dot(142,133,65,'#b33e24');
    dot(164,124,40,'#ffe6a8');
    path('M73 166L129 101L161 140L195 109L222 166Z','#20181a');
    for(let j=0;j<5;j++)fill(76+j*6,163+j*8,135-j*12,3,'#f9b24d');
    g.save();g.translate(212,120);g.rotate(.143);
    g.drawImage(cans.image,246,0,404,512,-40,-59,80,116);
    fill(-39,-63,78,6,'#d7b978');fill(-39,57,78,5,'#b99862');g.restore();
    text('夜 行 珈 琲',143,227,32,'#f3bd6c',224);
    text('BLACK',145,276,67,cream,261,'italic 900');
    fill(0,312,296,36,'#9b3319');text('無糖  /  NO SUGAR    ¥120',148,332,21,cream,280);
  });
  cans.dispose();
  plate(flag,'#9b3019',()=>{
    fill(8,8,3,332,cream);fill(101,8,3,332,cream);
    dot(56,48,29,'#eab14e');path('M28 57L44 44L61 52L81 35L84 58Z','#613022');
    for(const [i,c] of [...'夜行珈琲'].entries())text(c,56,109+i*55,48,cream,72);
    text('HOT  24H',56,317,18,'#ffda76',84);
  });
  plate(docket,'#fff6d8',()=>{
    fill(0,0,54,23,'#792b1e');text('食 券',27,12,15,cream,49);
    text('黒にんにく',27,34,11,navy,49);text('一杯',26,49,12,navy,47);
    text('¥780',27,64,15,red,47);
    for(let j=0;j<13;j++)fill(5+j*3.4,76,j%4?1:2,10,navy);
  });
  plate(optics,'#152a33',()=>{
    fill(0,0,136,3,'#b6944e');fill(0,90,136,4,'#b6944e');
    text('望 遠 鏡',68,19,21,cream,114);text('100円',68,49,33,'#ffca68',114);
    text('100 SEC   •   20 ×',68,78,14,cream,122);
  });
  plate(weight,navy,()=>{
    text('¥ 220',97,26,37,'#87ffbf',164);text('みかん    0.46 kg',99,58,18,cream,179);
  });
  for(let i=0;i<2;i++)plate(binMark(i),i?'#16415a':'#155c45',()=>{
    text(i?'缶 ・ ビン':'ペットボトル',99,22,27,cream,180);text(i?'CANS  /  GLASS':'BOTTLES',99,55,18,cream,159);
  });
}
