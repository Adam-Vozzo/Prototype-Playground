import * as T from 'three';
import {sectors} from './route.ts';

// All dimensions are in pixels on a single, mipmapped sign sheet. Lettering
// is local to this game. No font downloads or remote map tiles are needed.
export type Region=[number,number,number,number];
const size=2048;
const ink='#172027',gold='#ffbc1c',milk='#fffbe7',blue='#175789',teal='#124b5b';
const tau=2*Math.PI;
export function enamel(){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=size;
 const g=sheet.getContext('2d')!;
 const tiles=new Map<string,Region>();
 function place(name:string,x:number,y:number,w:number,h:number,draw:()=>void){
   g.save();g.translate(x+4,y+4);g.scale((w-8)/w,(h-8)/h);
   g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore();
   tiles.set(name,[(x+4)/size,(y+4)/size,(w-8)/size,(h-8)/size]);
 }
 function box(x:number,y:number,w:number,h:number,r:number,c:string){
   g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
 }
 function path(c:string,pts:number[],line=0){
   g.beginPath();g.moveTo(pts[0],pts[1]);
   for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
   if(line){g.lineWidth=line;g.strokeStyle=c;g.stroke();}
   else {g.fillStyle=c;g.fill();}
 }
 function type(word:string,x:number,y:number,px:number,w:number,c=milk,align:CanvasTextAlign='center',bold=700){
   g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';
   g.font=bold+' '+px+'px Arial, sans-serif';g.fillText(word,x,y,w);
 }
 function badge(x:number,y:number,scale:number){
   g.save();g.translate(x,y);g.scale(scale,scale);
   path(milk,[0,-51,43,-27,43,26,0,51,-43,26,-43,-27]);
   path(blue,[0,-47,39,-24,39,24,0,47,-39,24,-39,-24]);
   type('21',0,0,47,67);path(milk,[-14,-27,14,-27],3);path(milk,[-14,27,14,27],3);
   g.restore();
 }
 function warning(hairpin:boolean,right:boolean){
   g.translate(128,128);g.rotate(Math.PI/4);
   box(-92,-92,184,184,14,gold);box(-86,-86,172,172,12,ink);box(-80,-80,160,160,8,gold);
   g.rotate(-Math.PI/4);if(!right)g.scale(-1,1);
   g.strokeStyle=ink;g.lineWidth=19;g.beginPath();
   if(hairpin){
     g.moveTo(-34,53);g.lineTo(-34,-17);g.bezierCurveTo(-34,-65,35,-65,35,-17);g.lineTo(35,15);
     g.stroke();path(ink,[9,9,61,9,35,51]);
   }else{
     g.moveTo(-19,59);g.lineTo(-19,6);g.quadraticCurveTo(-19,-29,14,-29);g.lineTo(33,-29);
     g.stroke();path(ink,[25,-56,25,-2,66,-29]);
   }
 }
 for(let i=0;i<4;i++)place('turn'+i,i*256,0,256,256,()=>warning(i>=2,i%2===1));
 for(let i=0;i<2;i++)place('arrow'+i,1024+i*256,0,256,256,()=>{
   box(0,0,256,256,6,'#ffb320');box(8,8,240,240,6,ink);box(12,12,232,232,4,'#ffad18');
   if(!i){g.translate(256,0);g.scale(-1,1);}
   path(ink,[42,20,124,20,213,128,124,236,42,236,130,128]);
 });
 place('shield',1536,0,256,256,()=>badge(128,128,2.5));
 place('mirror',1792,0,256,256,()=>{
   for(const [r,col] of [[127,'#ee6a21'],[117,'#28252a'],[112,'#adc3d1']] as const){
     g.beginPath();g.arc(128,128,r,0,tau);g.fillStyle=col;g.fill();
   }
 });
 // Sector signs use Roman lettering, measured elevation and a common
 // prefectural badge. Avoid relying on installed CJK fonts in offline files.
 for(let i=0;i<sectors.length;i++){
   const [s,title]=sectors[i];
   place('area'+i,(i%4)*512,256+Math.floor(i/4)*192,512,192,()=>{
     box(0,0,512,192,14,blue);box(7,7,498,178,8,milk);box(12,12,488,168,5,blue);
     badge(71,97,.98);path(milk,[132,28,132,164],3);
     type(title,151,71,49,341,milk,'left');path('#7fa9bf',[152,107,485,107],2);
     type('NAMI PASS',151,142,25,159,milk,'left',600);
     type((s*.001).toFixed(1)+' km',481,142,26,142,milk,'right',600);
   });
 }
 for(let i=1;i<=3;i++)place('split'+i,i*512,640,512,192,()=>{
   box(0,0,512,192,7,teal);box(7,7,498,178,6,milk);box(12,12,488,168,4,teal);
   for(let y=0;y<5;y++)for(let x=0;x<3;x++){
     if((x+y)%2===0)box(x*29+32,24+29*y,29,29,0,milk);
   }
   type('SPLIT',148,58,41,200,milk,'left',800);type(String(i),464,98,139,106,'#b2ffd9','right',900);
   type((1.5*i).toFixed(1)+' km',146,132,52,215,'#b2ffd9','left');
 });
 for(let i=0;i<20;i++){
   place('id'+i,(i%8)*256,832+Math.floor(i/8)*106,256,106,()=>{
     box(0,0,256,106,7,'#efeeda');box(6,6,244,94,6,ink);box(10,10,236,86,4,'#efeeda');
     type('C',51,54,39,55,ink);type(String(i+1).padStart(2,'0'),155,58,78,141,ink);
   });
 }
 // White timing band and vermilion star, each end of the pass faces the
 // arriving car. Small vertical vanes carry the same design from afar.
 for(let i=0;i<2;i++)place('line'+i,0,1160+i*248,2048,248,()=>{
   const c=i?'#e45c36':'#2b96a0',bg='#102431';
   box(0,0,2048,248,3,bg);
   for(let k=0;k<2;k++){
     const x=k?1754:0;
     for(let y=0;y<5;y++)for(let z=0;z<6;z++){
       box(x+z*49,y*49,50,50,0,(z+y)%2===0?c:bg);
     }
   }
   path(milk,[317,218,881,218],4);path(milk,[1142,218,1731,218],4);
   path('#e1ece4',[953,124,1024,35,1095,124,1024,213]);
   path(c,[967,124,1024,51,1081,124,1024,197]);
   g.fillStyle=milk;g.beginPath();g.arc(1024,121,20,0,tau);g.fill();
   type('NAMI  PASS',609,117,107,556,milk,'center',900);
   type(i?'FINISH':'START',1434,117,136,542,milk,'center',900);
 });
 for(let i=0;i<4;i++)place('km'+i,1024+i*256,1044,256,106,()=>{
    box(0,0,256,106,5,teal);box(4,4,248,98,3,milk);
    if(!i)type('APEX',128,58,62,214,teal);else type([0,50,100,150][i]+' m',128,58,59,209,teal);
 });
 place('flag',0,1664,224,384,()=>{
   box(0,0,224,384,7,'#e65d39');box(11,10,202,364,7,'#192634');
   g.translate(112,193);g.rotate(-Math.PI*.5);type('NAMI',0,-19,110,291,'#fff2db','center',800);
   type('P A S S',0,55,43,274,'#ff8964','center');
 });
 place('kite',256,1664,672,320,()=>{
   box(0,0,672,320,17,teal);box(9,9,654,302,14,milk);box(15,15,642,290,10,teal);
   type('Kite Bridge',345,105,108,578,milk);type('312 m',342,236,74,396,'#fff3ce');
 });
 const texture=new T.CanvasTexture(sheet);
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return {texture,get:(name:string)=>{const a=tiles.get(name);if(!a)throw Error(name);return a;}};
}
