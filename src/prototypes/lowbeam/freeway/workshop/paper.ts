import { models } from '../../chassis.ts';
import { colours, swatch } from '../../on-foot/calls.ts';
import { packaging } from '../../on-foot/labels.ts';
import type { Print } from '../stations/print.ts';

// The order, carbon copy, stock cards and log sheet are separate pieces
// of paper. The labels use chassis names, not a hard-coded licence plate
// or upgrade state that could become stale after a purchase.
export const ticket:Print=[1296,8,286,398], graph:Print=[1596,8,234,321];
export const calendar:Print=[1844,8,188,282], receipt:Print=[1844,304,188,100];
export const keySign:Print=[1296,420,724,100];
export const keyName=(i:number):Print=>[1296+244*i,536,230,62];
export const tag=(i:number):Print=>[1296+98*i,614,84,128];
export const sticker:Print=[1594,614,212,72], dash:Print=[1818,614,214,74];
export const pressure:Print=[1596,700,338,100];
export const rackTag=(i:number):Print=>[1944,700+i*34,88,26];
export const coffee:Print=[1296,816,396,220], parts:Print=[1708,816,324,96];
export const spray:Print=[1708,928,324,108];
export const ferry:Print=[1296,1050,334,218], decal:Print=[1646,1050,386,126];
export const label=(i:number):Print=>[1646+130*i,1190,118,70];
export const banner:Print=[8,1296,1216,224], mixer:Print=[1240,1296,792,148];
export const stockNo=(i:number):Print=>[1240+i*133,1456,120,64];
export const lockerTag=(i:number):Print=>[1120,726+i*47,144,38];
export const tone=(i:number):Print=>[(i<4?1296:1596)+(i%2)*121,(i<4?750:342)+(i%4>>1)*31,113,24];
type Pen=CanvasRenderingContext2D;
const ink='#142c34',paper='#efe6cb',blue='#245380',red='#bb422e',gold='#f7b849',white='#fff4da';
const font='Arial, "Yu Gothic", Meiryo, "Noto Sans CJK JP", sans-serif';

function japanese(){
  const card=document.createElement('canvas');
  card.width=80;card.height=40;
  const c=card.getContext('2d')!;
  c.font='bold 28px '+font;c.fillText('港',4,30);c.fillText('浜',44,30);
  const data=c.getImageData(0,0,80,40).data;
  for(let i=3;i<data.length;i+=4)if(i%320<160&&data[i]!==data[i+160])return true;
  return false;
}

export function documents(c:Pen){
  const jp=japanese();
  function card([x,y,w,h]:Print,bg:string,draw:()=>void){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    c.fillStyle=bg;c.fillRect(0,0,w,h);draw();c.restore();
  }
  function text(s:string,x:number,y:number,size:number,colour:string,width=1000,weight='bold'){
    c.font=weight+' '+size+'px '+font;c.fillStyle=colour;
    c.fillText(s,x,y,width);
  }
  const box=(x:number,y:number,w:number,h:number,colour:string)=>{
    c.fillStyle=colour;c.fillRect(x,y,w,h);
  };
  function path(d:string,colour:string,width=2){
    c.strokeStyle=colour;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function stamp(x:number,y:number,r:number){
    c.save();c.translate(x,y);c.rotate(-.207);c.globalAlpha=.77;
    c.strokeStyle=red;c.lineWidth=2.5;
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    box(-r*.9,-r*.33,1.8*r,1.3,red);box(-r*.9,r*.36,1.8*r,1.3,red);
    c.textAlign='center';
    text('06',0,-r*.44,r*.44,red);
    text(jp?'点検済':'CHECK',0,r*.22,r*.49,red,r*1.7);
    text('NQ',0,r*.8,r*.36,red);
    c.restore();
  }
  function barcode(x:number,y:number){
    for(let i=0;i<28;i++)box(x+i*3,y,i%5===0?2.8:i%3?1:2,18,ink);
  }
  card(ticket,paper,()=>{
    box(0,0,286,9,red);text('HAMAKAZE   MOTORS',14,31,16,ink);
    text('Nº 0462',208,31,15,red);
    box(12,42,262,2,ink);
    text(jp?'整備記録簿':'SERVICE ORDER',14,72,25,ink,143);
    text('BAY   06',184,72,21,red,86);
    text('NORTH QUAY    /    NIGHT SERVICE',15,91,11,ink);
    for(let i=0;i<9;i++)box(13,105+i*25,260,1,'#698485');
    for(const x of [13,42,184,231,272])box(x,105,1,200,'#698485');
    for(const [i,name] of ['CHECK','Oil level','Turbo feed','Charge pipe','Intercooler','Hose clips','Wheel nuts','Cold pressure'].entries()){
      const y=122+25*i;
      text(i?'0'+i:'Nº',19,y,11,ink);
      text(name,49,y,14,ink,132,i?'normal':'bold');
      text(['QTY','4 L','1','1','1','4','20','4'][i],191,y,12,blue);
      if(i===0)text('OK',241,y,12,ink);
      else if(i!==4)path('M240 '+(y-7)+'l6 7 14 -16',blue,2.9);
    }
    text('TECH',16,326,11,ink);text('SHIFT   /   02',16,346,11,ink);
    path('M66 342 Q82 291 74 341 L94 317 Q95 358 100 334 T112 334 L144 329 M66 348L166 342',blue);
    barcode(15,364);text('NQ  06   •   0462   /   C',109,378,11,ink);
    stamp(232,341,30);
  });
  card(graph,'#d6e0da',()=>{
    text('NQ   /   BOOST',12,28,20,ink);text('TEST  04',161,27,12,blue);
    box(11,36,211,3,ink);
    for(let i=0;i<18;i++){
      box(18+i*11,66,1,166,'#95b7b5');box(18,66+i*10,191,1,'#95b7b5');
    }
    text('PRESSURE',18,57,10,ink);text('rpm  x 1000',149,255,10,ink);
    for(let i=0;i<8;i++)text(String(i+1),18+i*26,244,9,ink);
    path('M18 193 Q51 189 65 131 T112 94 L156 96 Q180 99 208 121',red,3);
    path('M18 203 Q59 195 78 154 T132 123 L172 131 L208 145',blue,3);
    text('A   /   HOT',16,283,13,red);text('B   /   COLD',111,283,13,blue);
    text('SHIOHAMA     •     ROUTE TEST',16,305,11,ink);
  });
  card(calendar,'#f0e9d3',()=>{
    box(0,0,188,48,red);
    text('04',10,42,42,white);text('APRIL   1997',73,31,18,white,106);
    text('S    M    T    W    T    F    S',7,70,12,ink,174);
    for(let i=0;i<30;i++){
      const col=(i+2)%7;
      text(String(i+1),7+25*col,99+26*Math.floor((i+2)/7),14,col?ink:red);
    }
    path('M35 139 q-6 -5 -4 9 t18 5 t-9 -17 M113 105 l18 19 M82 163l12 14',blue);
    text(jp?'浜風モータース':'HAMAKAZE MOTORS',9,248,17,ink,170);
    text('NORTH QUAY   /   06',11,269,11,red);
  });
  card(receipt,'#e0d2af',()=>{
    text(jp?'引換券':'RECEIPT',11,25,17,ink);text('   06-17',105,25,15,red);
    box(9,36,172,1,ink);barcode(10,47);text('NQ /  016',107,60,12,ink);
    text('NIGHT SHIFT     /     B',11,85,13,ink);
  });
  card(keySign,ink,()=>{
    box(0,0,137,100,'#d24e2b');
    text('06',23,81,83,white,95);
    text('KEY LOCKER',164,76,73,white,429,'900');
    box(612,12,2,76,'#789194');
    text(jp?'鍵':'KEYS',636,72,jp?64:30,gold,76);
  });
  for(let i=0;i<3;i++){
    card(keyName(i),paper,()=>{
      box(0,0,10,62,[blue,red,'#99622b'][i]);
      text(models[i].name.toUpperCase(),19,43,35,ink,200,'900');
    });
    card(tag(i),['#ecbe48','#90d1c4','#ee7038'][i],()=>{
      box(6,5,72,118,ink);box(9,8,66,112,paper);
      text('NQ',23,39,21,ink);text('0'+(1+i),13,89,49,ink,58);
      text('BAY  06',17,111,14,ink,51);
    });
    card(label(i),['#28454c','#bd4627','#1c4263'][i],()=>{
      text(['M6 × 16','M8 × 25','M10 × 30'][i],7,33,23,white,103);
      text(['WASHER','FLANGE','HEX'][i],8,57,16,white,101);
    });
  }
  card(sticker,'#cf461c',()=>text('HAMAKAZE',8,55,42,white,196,'italic 900'));
  card(dash,'#153848',()=>{
    text('MIDNIGHT',8,43,39,white,199,'italic 900');
    text('N O R T H    Q U A Y',9,65,16,gold,193);
  });
  card(pressure,ink,()=>{
    text('COLD   PRESSURE',14,46,38,white,310);
    text(jp?'空気圧点検   /   kPa':'F R O N T    /    R E A R     •    kPa',15,82,24,gold,308);
  });
  for(let i=0;i<3;i++)card(rackTag(i),paper,()=>text(['TYRE','WHEEL','PIPE'][i],7,20,19,ink,74));
  card(parts,ink,()=>text('PARTS   /   06',13,72,61,white,298,'900'));
  card(spray,'#cdb886',()=>{
    box(0,7,324,7,red);box(0,89,324,11,ink);
    text('CLEAR',108,51,31,ink,108,'italic 900');
    text('A C R Y L I C',113,77,13,red,102);
    for(const x of [22,239]){
      text('NQ / 06',x,36,11,ink,58);
      for(let j=0;j<5;j++)box(x,46+j*6,37+(j*17%23),2,ink);
    }
  });
  card(decal,'#cb4b24',()=>{
    text('R  /  06',10,79,82,white,355,'italic 900');
    text('S H I O H A M A    •    C L U B',13,113,22,white,352);
  });
  card(ferry,white,()=>{
    const sky=c.createLinearGradient(0,12,0,183);
    sky.addColorStop(0,'#28506b');sky.addColorStop(.58,'#cb8468');sky.addColorStop(.82,'#633b42');sky.addColorStop(1,ink);
    c.fillStyle=sky;c.fillRect(11,11,312,176);
    c.fillStyle='#fdd69a';c.beginPath();c.arc(233,87,24,0,6.29);c.fill();
    for(let i=0;i<42;i++)box(11+i*7.4,132-(i*23)%33,8,28+(i*23)%33,ink);
    for(let i=0;i<62;i++)box(14+(i*57)%302,164+(i*19)%21,4+i%4,1,i%4?'#bb8d6f':'#395466');
    path('M11 79Q91 121 155 51Q220 120 323 93M11 106L323 114',ink,5);
    box(148,44,7,108,ink);box(162,44,6,106,ink);
    for(let i=0;i<22;i++)box(14+i*14,106+i*.35,3,3,paper);
    text('NORTH QUAY    •    05  /  96',15,207,13,ink,297);
  });
  card(banner,'#153747',()=>{
    for(let i=0;i<3;i++){
      c.save();c.translate(69+i*44,0);
      c.fillStyle=i===0?red:i===1?'#e47327':gold;
      c.fill(new Path2D('M25 183L93 28H129L62 183Z'));c.restore();
    }
    text('HAMAKAZE',281,137,139,white,678,'italic 900');
    text('N O R T H   Q U A Y     /     M O T O R   S E R V I C E',279,186,32,white,676);
    box(975,31,5,157,'#5d8088');
    text(jp?'浜風':'NQ',995,145,103,white,196,'900');
    text('NIGHT   SHIFT',1002,183,23,gold,187);
  });
  card(mixer,ink,()=>{
    text('PAINT  +  TRIM',19,101,85,white,603,'900');
    text(jp?'調色':'06',650,101,64,gold,125);
    for(let i=0;i<8;i++)box(22+94*i,123,91,9,swatch(colours[i][1]));
  });
  for(let i=0;i<8;i++)card(tone(i),paper,()=>text(colours[i][0].toUpperCase(),4,18,16,ink,105));
  for(let i=0;i<6;i++)card(stockNo(i),paper,()=>{
    text(['FEED','COIL','SEAL','LINE','RELAY','VALVE'][i],7,27,21,ink,107);
    barcode(8,35);
  });
  for(let i=0;i<4;i++)card(lockerTag(i),i%2?paper:'#e2dcc5',()=>{
    box(2,2,37,34,i===2?red:ink);
    text(['01','02','04','05'][i],6,27,23,white,30);
    text(['SERVICE','TYRES','PAINT','PARTS'][i],45,17,15,ink,91);
    text(jp?['整備','タイヤ','塗装','部品'][i]:'NORTH QUAY',45,32,12,ink,90);
  });
  // Reuse the night counter's coffee sleeve, downsampled into this atlas.
  const pack=packaging();
  c.drawImage(pack.image,0,0,896,512,...coffee);
  pack.dispose();pack.image.width=pack.image.height=1;
}
