import * as T from 'three';
import type {Ink} from './mould.ts';
type Brush=CanvasRenderingContext2D;

// Only ink and the two LCDs use a texture. The embossed keys, mould lines,
// optical stack, collar and perforations are geometry at macro distance.
export function printSheet(){
 const paper=document.createElement('canvas');
 paper.width=paper.height=1024;
 const p=paper.getContext('2d')!;
 const marks:Record<string,Ink>={};
 function rect(name:string,x:number,y:number,w:number,h:number,draw:(p:Brush)=>void){
  p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();
  p.fillStyle='#fff';p.textAlign='center';p.textBaseline='middle';draw(p);p.restore();
  marks[name]=[x/1024,y/1024,w/1024,h/1024];
 }
 function text(msg:string,x:number,y:number,height:number,max=1000){
  p.font='bold '+height+'px Arial,sans-serif';p.fillText(msg,x,y,max);
 }
 function time(x:number,y:number,s:number,d:number){
  p.save();p.translate(x,y);p.scale(s,s);
  const seg=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][d];
  const strokes=[[0,0,39,5.4],[34,0,5,32],[34,33,5,32],[0,60,39,5.4],[0,33,5,32],[0,0,5,32],[0,30,39,5]];
  for(let i=0;i<7;i++){
   p.globalAlpha=seg.includes('abcdefg'[i])?.99:.038;
   const a=strokes[i];p.fillRect(a[0],a[1],a[2],a[3]);
  }
  p.restore();
 }
 function status(w:number){
  p.fillStyle='#effff5';p.strokeStyle=p.fillStyle;p.lineWidth=3;
  p.beginPath();p.moveTo(15,13);p.lineTo(30,13);p.lineTo(23,25);p.closePath();p.stroke();
  p.fillRect(21.5,23,3,10);
  for(let i=0;i<4;i++)p.fillRect(31+i*7,30-i*5,4,5+i*5);
  p.strokeRect(w-47,15,30,16);p.fillRect(w-16,20,3,7);
  for(let i=0;i<3;i++)p.fillRect(w-44+i*9,18,6,10);
 }
 function stripes(w:number,h:number){
  p.fillStyle='#02061333';
  for(let y=0;y<h;y+=4)p.fillRect(0,y,w,1);
 }
 rect('clock',2,2,292,400,()=>{
  p.fillStyle='#06060a';p.fillRect(0,0,292,400);status(292);
  p.shadowBlur=8;p.shadowColor='#effff45e';p.fillStyle='#fffff1';
  time(54,53,2.04,0);time(157,53,2.04,2);time(54,219,2.04,1);time(157,219,2.04,7);
  p.fillRect(118,199,9,8);p.fillRect(162,199,9,8);
  text('O P E N',146,377,17);stripes(292,400);
 });
 // Lock screen available when the handset is viewed away from the game.
 rect('wall',302,2,404,596,()=>{
  const sky=p.createLinearGradient(0,0,0,596);
  sky.addColorStop(0,'#002035');sky.addColorStop(.75,'#194387');sky.addColorStop(1,'#04072a');
  p.fillStyle=sky;p.fillRect(0,0,404,596);
  p.fillStyle='#90dabf';p.fillRect(0,41,404,1);status(404);text('QUAY',104,24,17);
  text('L O W B E A M',202,132,35);
  p.fillStyle='#90f7e0';for(const [i,d] of [0,2,1,7].entries())time(53+i*70+(i>1?17:0),197,1.47,d);
  p.fillRect(188,226,8,8);p.fillRect(188,257,8,8);
  for(let i=0;i<20;i++){
    const y=404+Math.sin(i*22.8)*64;
    p.fillStyle='#05122a';p.fillRect(i*21,y,21,590-y);p.fillRect(i*21+4,y-11,13,12);
    for(let j=0;j<19;j++){
     p.fillStyle=j%3?'#c48836':'#669fc8';
     if((i+3*j)%7<2)p.fillRect(i*21+5,y+4+7*j,10,3);
    }
  }
  p.fillStyle='#05122a';p.fillRect(0,529,404,67);p.fillStyle='#efe9bd';text('N O R T H   Q U A Y',202,563,22);
  stripes(404,596);
 });
 rect('maker',714,2,300,50,()=>{text('K O G A N E',102,28,38,195);p.fillRect(221,6,2,36);text('Q6',261,29,36);});
 rect('badge',714,56,300,60,()=>text('K O G A N E',150,33,48,288));
 rect('ok',714,124,110,55,()=>text('OK',55,30,49));
 rect('arrow',833,124,78,55,()=>{
   p.beginPath();p.moveTo(6,49);p.lineTo(39,4);p.lineTo(72,49);p.fill();
 });
 rect('call',718,186,140,90,()=>{
   p.fillStyle='#fff';p.beginPath();p.moveTo(7,58);p.bezierCurveTo(15,1,124,1,133,58);
   p.lineTo(129,72);p.lineTo(98,77);p.lineTo(93,54);p.quadraticCurveTo(69,35,46,54);
   p.lineTo(40,77);p.lineTo(11,72);p.closePath();p.fill();
 });
 rect('spec',2,410,286,171,()=>{
   text('KOGANE    /    Q6',142,29,26);text('MODEL      MB-06     DC 3.7V',142,65,16);
   for(let i=0;i<78;i++)p.fillRect(20+i*3.2,84,i%3?1:2.3,38);
   text('2 8 0 7   -   0 0 8 8 7',142,144,17);
 });
 rect('mark',880,190,132,75,()=>text('QUAY',66,39,35,124));
 for(const [i,d] of [...'123456789*0#'].entries()){
  rect(d,4+(i%4)*254,617+Math.floor(i/4)*128,245,113,()=>{
    const letters=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i];
    text(d,letters?57:123,d==='*'?83:62,92);
    if(letters)text(letters,154,64,34,105);
  });
 }
 const texture=new T.CanvasTexture(paper);texture.name='Kogane · pad legends and sub-LCD';
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return {texture,marks};
}
export type Marks=ReturnType<typeof printSheet>['marks'];
