import * as T from 'three';
import type {Print} from '../stations/print.ts';
import {cuts,type Cut} from './survey.ts';

// Retroreflective motorway panels sit in the deep lintel. Small enamel
// chainage marks beside the maintenance doors identify the two tubes.
const width=2048,height=2048;
export function title(c:Cut):Print {return [8,cuts.indexOf(c)*208+8,1520,192];}
export function serial(c:Cut):Print{return [1544,cuts.indexOf(c)*208+8,496,192];}
export const lowPoint:Print=[8,1680,1424,344];
export const vent:Print=[1456,1680,576,344];

export function lettering(){
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  const c=sheet.getContext('2d')!;
  const txt=(t:string,x:number,y:number,n:number,w:number,tint='#f9f8d8')=>{
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=tint;
    c.font='bold '+n+'px Arial, "Yu Gothic", Meiryo, sans-serif';
    c.fillText(t,x,y,w);
  };
  txt('東',75,72,112,150);
  const a=c.getImageData(0,0,150,144);
  c.clearRect(0,0,160,164);txt('山',75,72,112,150);
  const b=c.getImageData(0,0,150,144);
  const jp=a.data.some((x,i)=>x!==b.data[i]);
  function panel(rect:Print,bg:string,body:()=>void){
    const [x,y,w,h]=rect;
    c.save();c.translate(x,y);
    c.fillStyle=bg;c.fillRect(-7,-7,w+14,h+14);
    c.lineWidth=6;c.strokeStyle='#d9ede0';
    c.beginPath();c.roundRect(9,9,w-18,h-18,13);c.stroke();
    body();c.restore();
  }
  for(const cut of cuts){
    const dive=cut.kind==='bay';
    panel(title(cut),dive?'#104870':'#045436',()=>{
      const legend=cut.title+(dive?'':' Tunnel');
      c.lineWidth=9;c.strokeStyle='#fafff0';
      c.beginPath();c.roundRect(43,34,181,121,37);c.stroke();
      txt(cut.link.code,134,100,85,160);
      if(jp){
        txt(cut.native+'トンネル',767,68,89,891);
        txt(legend.toUpperCase(),767,146,47,887,'#e2eddb');
      }else txt(legend.toUpperCase(),767,100,94,875);
      c.fillStyle='#e2eddb';c.fillRect(1233,29,5,138);
      txt(String(cut.end-cut.start),1362,79,77,183);
      txt('m',1362,141,44,63);
    });
    panel(serial(cut),'#18303d',()=>{
      txt('T '+String(cut.id).padStart(2,'0'),246,76,88,433);
      txt('MAINTENANCE',246,147,38,412);
    });
  }
  panel(lowPoint,'#06406a',()=>{
    txt(jp?'海面下  14 m':'14 m BELOW SEA LEVEL',707,122,154,1248);
    txt('ISLAND TUNNEL    /    LOW POINT     −14 m',712,253,57,1306,'#a9f1ef');
  });
  panel(vent,'#2c3d44',()=>{
    txt(jp?'換気所':'VENT',288,121,123,493);
    txt('ISLAND   •   09',288,254,59,490);
  });
  const t=new T.CanvasTexture(sheet);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;t.name='Tunnel name, length and sump';
  return t;
}
