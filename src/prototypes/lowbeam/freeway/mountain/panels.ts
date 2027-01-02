import * as T from 'three';
import type { Print } from '../stations/print.ts';

type Rect=Print;
export const signs={
  climb:[8,8,1008,304],port:[1032,8,1008,304],
  house:[8,328,1008,192],end:[1032,328,640,164],open:[1688,328,352,164],
  specials:[8,536,424,480],window:[448,536,552,144],
  card:[448,696,360,320],cloth:[824,696,184,320],pass:[1024,536,1008,336],
  optics:[1375,1191,143,132],notice:[1024,888,1008,128],
  turn:[8,1040,1008,304],till:[1032,1040,488,118],tin:[1536,1040,124,218],
  lookout:[1856,1208,184,142],short:[1676,1208,163,142],icer:[1676,1040,352,154],slip:[1032,1174,124,172],coins:[1172,1174,188,152],
} satisfies Record<string,Rect>;
const cream='#ffefd3',midnight='#183145',cinnabar='#912314',gold='#fbb441';

export function enamel(){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1360;
  const c=sheet.getContext('2d')!;
  c.font='74px "Meiryo",sans-serif';
  c.fillText('波峠',6,86);
  const first=c.getImageData(0,0,73,98).data;
  c.clearRect(0,0,190,120);c.fillText('茶屋',6,86);
  const second=c.getImageData(0,0,73,98).data;
  const jp=first.some((v,i)=>v!==second[i]);
  const atlas=(box:Rect,color:string,paint:(w:number,h:number)=>void)=>{
    const [x,y,w,h]=box;
    c.save();
    c.translate(x,y);
    c.fillStyle=color;c.fillRect(-5,-5,w+10,h+10);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    paint(w,h);
    c.restore();
  };
  const text=(s:string,x:number,y:number,height:number,max:number,color=cream,weight=700)=>{
    c.save();
    c.font=weight+' '+height+'px Arial, "Meiryo", "Yu Gothic", sans-serif';
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.fillText(s,x,y,max);c.restore();
  };
  const line=(x:number,y:number,w:number,h:number,color=cream)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  const border=(w:number,h:number)=>{
    c.lineWidth=8;c.strokeStyle=cream;
    c.beginPath();c.roundRect(11,11,w-22,h-22,19);c.stroke();
  };
  for(const climb of [true,false])atlas(climb?signs.climb:signs.port,climb?'#16478a':'#075043',(w,h)=>{
    border(w,h);
    c.strokeStyle=cream;c.lineWidth=8;c.beginPath();
    c.roundRect(49,72,179,154,48);c.stroke();
    text(climb?'N6':'P',139,156,100,148);
    text(jp?(climb?'波 峠':'アジサシ 駐車場'):(climb?'NAMI PASS':'TERN POINT'),526,107,112,516);
    text(jp?(climb?'Nami Pass':'Tern Point'):(climb?'6.3 km':'PARKING   /   EXIT'),526,226,62,523);
    c.translate(884,150);
    c.fillStyle=cream;c.beginPath();c.moveTo(-16,79);c.lineTo(-16,-20);
    c.lineTo(-71,-20);c.lineTo(0,-98);c.lineTo(71,-20);c.lineTo(16,-20);c.lineTo(16,79);c.fill();
  });
  atlas(signs.turn,'#11498f',(w,h)=>{
    border(w,h);
    c.fillStyle=cream;
    c.beginPath();c.moveTo(37,148);c.lineTo(136,53);c.lineTo(136,118);
    c.lineTo(212,118);c.arcTo(253,118,253,161,39);c.lineTo(253,236);
    c.lineTo(207,236);c.lineTo(207,177);c.lineTo(136,177);c.lineTo(136,242);c.fill();
    text(jp?'波 峠':'NAMI PASS',519,108,111,398);
    text(jp?'Nami Pass':'6.3 km',519,223,64,398);
    c.strokeStyle=cream;c.lineWidth=8;c.beginPath();
    c.roundRect(769,78,175,147,48);c.stroke();
    text('N6',856,155,96,147);
  });
  atlas(signs.house,'#35251b',(w,h)=>{
    line(24,18,w-48,4,gold);line(24,h-23,w-48,4,gold);
    text(jp?'波 峠 茶 屋':'NAMICHA',w*.29,106,100,479);
    text('NAMI  TEA  HOUSE',w*.756,102,53,413,gold);
  });
  atlas(signs.end,'#b9331a',(w,h)=>{border(w,h);text(jp?'終 点    TURN BACK':'END   /   TURN BACK',w/2,87,72,w-66);});
  atlas(signs.open,'#375732',(w,h)=>{border(w,h);text(jp?'営業中':'OPEN',w/2,88,89,w-64);});
  atlas(signs.specials,cream,w=>{
    line(0,0,w,92,cinnabar);
    text(jp?'峠の献立':'TEA  HOUSE',w/2,49,51,w-44);
    for(const [i,label] of ['Hojicha','Sencha','Anko mochi','Rice balls'].entries()){
      const y=144+i*84;
      text(label,138,y,36,229,midnight);text(['240','260','350','420'][i],345,y,36,90,cinnabar);
      line(28,y+37,w-56,2,'#c99365');
    }
  });
  atlas(signs.window,midnight,(w,h)=>{text(jp?'ほうじ茶    HOJICHA':'FRESH ROASTED TEA',w/2,h*.54,56,w-26);});
  atlas(signs.card,'#eac991',w=>{
    c.fillStyle=midnight;c.beginPath();c.arc(180,125,99,0,Math.PI*2);c.fill();
    c.fillStyle='#dd4932';c.beginPath();c.arc(172,94,52,0,Math.PI*2);c.fill();
    c.fillStyle='#eac991';c.beginPath();c.moveTo(64,162);c.lineTo(157,80);c.lineTo(190,114);
    c.lineTo(227,92);c.lineTo(286,168);c.fill();
    text('N A M I',w/2,269,53,240,midnight);
  });
  for(const [box,r] of [[signs.cloth,70],[signs.short,56]] as const)atlas(box,cinnabar,(w,h)=>{
    c.strokeStyle=cream;c.lineWidth=6;
    c.beginPath();c.arc(w/2,h*.5,r,0,Math.PI*2);c.stroke();
    text(jp?'茶':'N',w/2,h*.54,r*1.35,115);
  });
  atlas(signs.pass,midnight,(w,h)=>{
    border(w,h);
    text(jp?'波 峠    NAMI  PASS':'N A M I   P A S S',w/2,115,107,888);
    line(78,191,w-156,4,gold);
    text('SUMMIT     /     340 m',w/2,258,68,866);
  });
  atlas(signs.notice,'#49302a',(w,h)=>text('LAST  ORDERS     05.30     /     CASH  ONLY',w/2,h*.52,44,w-36));
  atlas(signs.till,'#0d2326',()=>{
    text('PLU',66,37,26,105,'#408788');
    text('01',62,84,41,73,'#78cbb4');
    for(let i=0;i<6;i++)text('8',149+i*59,64,81,50,'#183838');
    for(const [i,d] of [...'¥240'].entries())text(d,267+i*59,64,81,50,'#82e9bd');
  });
  atlas(signs.tin,'#ebe2c1',(w,h)=>{
    line(0,0,w,18,cinnabar);line(0,h-24,w,24,'#1e473a');
    text(jp?'波':'N',62,62,65,103,'#2f4236');
    text(jp?'峠':'6',62,134,65,103,'#2f4236');
    text('N A M I',62,h-9,16,105);
  });
  atlas(signs.slip,'#f4f1e6',(w,h)=>{
    text('NAMI',w/2,23,22,92,midnight);
    for(let i=0;i<9;i++){
      const y=52+i*8;
      line(9,y,30+(i*17)%37,3,midnight);line(89,y,22,3,midnight);
    }
    text('0358',w/2,h-22,19,89,midnight);
  });
  atlas(signs.coins,'#183b39',w=>{
    text(jp?'お 会 計':'CASH',w/2,49,44,w-24,'#ebd398');
    text('THANK  YOU',w/2,111,30,w-40,'#99c9b8');
  });
  atlas(signs.icer,'#f9ebda',(w,h)=>{
    line(0,0,w,16,'#a92822');line(0,h-11,w,11,'#a92822');
    text(jp?'夜間営業中':'OPEN LATE',w/2,57,43,288,midnight);
    text('NAMI  •  06',w/2,116,25,240,cinnabar);
  });
  atlas(signs.optics,'#13282b',(w,h)=>{
    line(6,5,w-12,6,gold);line(6,h-11,w-12,6,gold);
    text('N A M I',w/2,33,33,127);
    text('08 × 40',w/2,65,27,128,gold);
    text(jp?'ご自由にどうぞ':'FREE TO USE',w/2,99,22,130);
  });
  atlas(signs.lookout,'#0f3c4c',(w,h)=>{
    for(const s of [-1,1]){
      c.fillStyle=cream;c.beginPath();
      c.arc(92+21*s,51,20,0,Math.PI*2);c.moveTo(92+18*s,52);
      c.arc(92+15*s,29,13,0,Math.PI*2);c.fill();
      c.fillStyle=midnight;c.beginPath();c.arc(92+21*s,51,13,0,Math.PI*2);c.fill();
    }
    text(jp?'展 望 台':'LOOKOUT',w/2,96,30,146);
    text('H A R B O U R',w/2,h-16,15,150,'#ffd599');
  });
  const print=new T.CanvasTexture(sheet);
  print.colorSpace=T.SRGBColorSpace;
  print.name='Nami / road enamel, woven curtains and paper menus';
  print.anisotropy=8;
  return print;
}
