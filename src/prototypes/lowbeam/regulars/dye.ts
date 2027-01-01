import * as T from 'three';
import {PI,cos,sin,type UV} from './pattern.ts';
import type {Cut} from './cut.ts';

const w=1024,h=1024;
export const print=(x:number,y:number):UV=>[x/w,1-y/h];
export const cheek=(x:number,y:number)=>print(196+x*2.12,241-y*2.12);
export const eyePrint=(x:number,y:number)=>print(474+x*4,94-y*4);
export const comb=(t:number,h:number)=>print(397+t*162,187+295*(1-h));
export const twill=(u:number,t:number)=>print(589+184*u,10+490*t);
export const armPrint=(u:number,t:number)=>print(794+211*u,10+490*t);
export const jacketPrint=(s:number,face:number,t:number,y:number)=>
 print((face>0?765:254)+s*t*226,549+(1294-y)*1.25);
const ink=(col:number)=>'#'+col.toString(16).padStart(6,'0');

// Hand-painted masks in a local atlas. The iris is a small area sampled by
// curved, skinned eyelids. Its centre can move independently of the lids.
export function makeDye(cut:Cut){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const p=canvas.getContext('2d')!;
 p.fillStyle='#fff';p.fillRect(0,0,w,h);
 let seed=23;
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;

 const haze=(x:number,y:number,a:number,b:number,col:string,angle=0)=>{
  p.save();p.translate(x,y);p.rotate(angle);p.scale(a,b);
  const g=p.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore();
 };
 p.save();p.translate(196,241);p.scale(2.12,-2.12);
 for(const s of [-1,1]){
  haze(34*s,3,27,14,'#83383796',s*.19);
  haze(35*s,7,26,10,'#642d3699',s*.22);
  haze(32*s,-7,22,6,'#94434752',s*.11);
  haze(45*s,-20,26,15,'#ff776964',s*.3);
  haze(45*s,-42,23,32,'#a0463841',s*.1);
  haze(9*s,-29,11,7,'#a14d4857');
  haze(7*s,-39,4,9,'#a858462d');
  haze(20*s,-47,8,5,'#6f331e4f',s*.13);
  if(cut.id===1||cut.id===4){
   haze(32*s,-6.5,19,2.6,'#6334425c',s*.085);
   haze(49*s,-2,6,.89,'#5c384259',-s*.19);
   haze(50*s,-4,5,.74,'#63344148',s*.21);
   if(cut.id===1)haze(19*s,-39,2,9,'#77393245',s*.46);
  }
  for(let i=0;i<[18,8,32,9,3][cut.id];i++){
   haze(s*(13+roll()*37),-12-roll()*11,roll()*.7+.4,.9,'#89413369');
  }
 }
 haze(0,-56,20,6,'#7c343957');
 haze(0,-31,16,5,'#b664555c');
 haze(0,-74,38,20,'#a24f3e34');
 if(cut.id===0)haze(43,-13,1.95,1.95,'#2f1827ee');
 if(cut.id===1){
  p.save();
  const shadow=new Path2D('M-86 23L-67 17Q-64 -20 -50 -27L-35 -35Q-31 -38 -25 -37L-9 -34L0 -36L9 -34L26 -37Q34 -39 37 -35L50 -27Q64 -20 67 17L86 23V-110H-86Z M-25 -46Q-22 -40 0 -41Q22 -40 25 -46L19 -50Q16 -52 7 -54L0 -52L-7 -54Q-19 -52 -25 -46Z');
  // Let short stubble run a little beyond the clipped edge on the cheeks.
  p.strokeStyle='#49333761';p.lineWidth=4.25;p.lineJoin='round';p.stroke(shadow);
  p.strokeStyle='#2d28358a';p.lineWidth=1.8;p.stroke(shadow);
  for(const s of [-1,1])for(let i=0;i<102;i++){
   const u=roll(),x=32+u*28;
   const y=-35+u*u*18+5*roll();
   p.strokeStyle=i%3?'#38313d7b':'#4332463b';p.lineWidth=.3+.6*roll();
   p.beginPath();p.moveTo(x*s,y);p.lineTo((x-.7)*s,y-1.2-3*roll());p.stroke();
  }
  p.clip(shadow,'evenodd');
  p.fillStyle='#2c3e57';p.fillRect(-88,-112,176,144);
  for(let i=0;i<1250;i++){
   const x=roll()*165-82.5,y=roll()*115-100;
   p.strokeStyle=i%11===0?'#f4eee34a':i%4?'#d7bcb530':'#130f2296';
   p.lineWidth=roll()+.4;
   p.beginPath();p.moveTo(x,y);p.lineTo(x-2*sin(x*.035),y-2-roll()*5);p.stroke();
  }
  p.restore();
 }
 if(cut.id===2){
  for(let i=0;i<23;i++)haze(roll()*76-38,roll()*12-18,.5+roll(),.65+roll()*.6,'#7b402ba1');
 }
 if(cut.id===3)haze(-24,-38,1.55,1.46,'#341332c9');
 p.restore();

 p.save();p.translate(474,94);p.scale(4,-4);
 p.fillStyle='#f8e9d9';p.fillRect(-24,-16,48,32);
 haze(0,5,31,7,'#4725389a');
 const circle=(x:number,y:number,r:number,c:string)=>{
  p.beginPath();p.arc(x,y,r,0,PI*2);p.fillStyle=c;p.fill();
 };
 circle(0,0,6.9,'#241821');
 circle(0,0,5.9,ink(cut.iris));
 for(let i=0;i<36;i++){
  const a=i*.175;
  p.strokeStyle=i%3?'#250e1e55':'#ffc67266';p.lineWidth=.35;
  p.beginPath();p.moveTo(cos(a)*3,sin(a)*3);p.lineTo(cos(a)*5.6,sin(a)*5.6);p.stroke();
 }
 haze(.25,-3.6,4,2,'#ffce7085');circle(0,.3,3.55,'#1b121a');
 haze(0,4,10,5,'#140e1bdd');
 circle(-2.2,2.4,1.4,'#fff7e4');circle(2.2,-2,.62,'#fff6cfcd');p.restore();

 p.save();p.beginPath();p.rect(386,175,183,326);p.clip();
 p.fillStyle='#ede9f1';p.fillRect(386,175,183,326);
 for(let i=0;i<220;i++){
  const x=385+roll()*190;
  p.strokeStyle=roll()<.6?'#1e142c40':'#ffffff87';
  p.lineWidth=i<28?3+roll()*4:.6+roll()*1.1;
  p.beginPath();p.moveTo(x,502);
  p.bezierCurveTo(x+12,418,x-22+roll()*10,246,x+1,168);p.stroke();
 }
 p.restore();

 // Cross-grain wear and fine warp threads. Mipmaps let this resolve to a
 // quiet, solid colour across a car without a noisy screen-space effect.
 const patch=p.createImageData(432,512);
 for(let j=0,k=0;j<512;j++)for(let i=0;i<432;i++){
  const tone=250-(i+j)%3*4-(j%4===0?6:0)+22*(roll()-.5);
  patch.data[k++]=tone;patch.data[k++]=tone;patch.data[k++]=tone;patch.data[k++]=255;
 }
 p.putImageData(patch,579,0);
 const path=(d:string,colour:string,width=0)=>{
  const shape=new Path2D(d);
  if(width){p.lineWidth=width;p.strokeStyle=colour;p.stroke(shape);}
  else {p.fillStyle=colour;p.fill(shape);}
 };
 const wrinkle=(x:number,y:number,angle:number,length:number,depth:number,opacity:number)=>{
  p.save();p.translate(x,y);p.rotate(angle);p.scale(length/100,depth/12);
  p.globalAlpha=opacity;
  const shade=p.createLinearGradient(0,-2,0,13);
  shade.addColorStop(0,'#23132000');shade.addColorStop(.33,'#160f24cf');
  shade.addColorStop(.52,'#3416268e');shade.addColorStop(1,'#38172600');
  p.fillStyle=shade;
  p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(34,-5,100,5);
  p.quadraticCurveTo(58,19,0,0);p.fill();
  p.globalAlpha=opacity*.37;
  path('M0 0Q60 -4 100 5Q42 -10 0 0','#ffedd5');
  p.restore();
 };
 p.save();p.translate(794,10);
 for(const side of [-1,1]){
  p.save();p.translate(side===1?0:211,0);p.scale(side,1);
  wrinkle(1,38,.63,42,8,.4);
  wrinkle(17,124,.34,37,8,.2);
  wrinkle(5,174,.58,73,11,.31);
  wrinkle(73,195,-.35,31,6,.2);
  wrinkle(6,220,.19,51,9,.3);
  wrinkle(36,235,-.54,57,12,.35);
  wrinkle(87,258,.08,18,9,.37);
  wrinkle(1,257,.57,74,11,.45);
  wrinkle(19,282,-.16,46,11,.43);
  wrinkle(9,299,.24,82,12,.28);
  wrinkle(98,302,-.38,20,7,.26);
  wrinkle(3,332,-.5,51,13,.3);
  wrinkle(6,415,-.86,60,10,.35);
  wrinkle(12,435,-.29,63,10,.29);
  wrinkle(63,410,.95,43,9,.37);
  wrinkle(31,447,-.43,42,7,.38);
  path('M7 0Q11 232 8 465','#2113286b',1.6);
  p.setLineDash([3,3]);path('M9 0Q13 232 10 465','#35273776',.95);
  p.restore();
 }
 for(let i=0;i<211;i+=3)path('M'+i+' 465v26','#36273453',1.2);
 p.restore();

 // A single worn screen print crosses both panels at the centre back.
 // The chest patch is a smaller woven version with a dark key line.
 p.fillStyle=ink(cut.shell);p.fillRect(0,520,w,490);
 const pennant=(x:number,y:number,size:number)=>{
  p.save();p.translate(x,y);p.scale(size,size);
  path('M-102 29L-64 -23L27 -40L66 -72L34 -18L-48 -3Z',ink(cut.tape));
  path('M-64 46L-40 15L51 -3L85 -29L60 12L-16 29Z',ink(cut.tape));
  p.restore();
 };
 if(cut.id===0){
  pennant(253,704,1.24);
  p.save();p.translate(852,605);p.rotate(-.085);
  p.fillStyle='#812b25';p.fillRect(-41,-25,82,50);
  p.setLineDash([3,2]);p.strokeStyle='#f07f55';p.lineWidth=1.6;p.strokeRect(-38,-22,76,44);
  pennant(1,4,.29);p.restore();
  p.fillStyle=ink(cut.yoke);p.fillRect(652,592,70,23);
  p.font='bold 13px Consolas, monospace';p.fillStyle=ink(cut.tape);p.fillText('PIER 06',659,608);
 }
 if(cut.id===1){
  // Waterproof facing below the drawcord and two heat-bonded seals.
  p.fillStyle=ink(cut.yoke);p.fillRect(0,822,w,188);
  p.fillStyle=ink(cut.tape);p.fillRect(0,832,w,8);p.fillRect(0,844,w,2);
  p.fillStyle=ink(cut.yoke);p.fillRect(823,593,81,29);
  p.fillStyle=ink(cut.tape);p.fillRect(832,599,15,16);
  p.fillStyle=ink(cut.shell);p.fillRect(836,603,7,8);
  p.font='bold 15px Consolas, monospace';p.fillStyle=ink(cut.tape);p.fillText('2 / 4',854,613);
  path('M685 593L677 711','#1d233afa',7);
  path('M685 593L677 711','#a6b5c3',1.7);
  p.fillStyle=ink(cut.tape);p.fillRect(678,590,13,7);
 }
 if(cut.id===2){
  // Envelope-corner mark. The flap wraps through a triangular notch.
  path('M820 590H909L894 640H806Z',ink(cut.yoke));
  path('M820 590L850 619L909 590M806 640L841 613M894 640L873 609',ink(cut.tape),4);
  path('M820 588H909',ink(cut.shell),4);
  p.fillStyle=ink(cut.yoke);p.fillRect(631,621,73,8);p.fillRect(646,634,58,4);
 }
 if(cut.id===3){
  // A broken carrier on the back. Matching bars on the left earcup.
  p.save();p.lineJoin='round';p.lineCap='round';
  path('M108 686H147L157 671L167 718L186 647L202 697L223 674L240 695L262 667L280 706L300 671L312 687H394',ink(cut.tape),8);
  p.restore();
  for(const y of [657,759,864,964]){
   path('M20 '+y+'H495M533 '+y+'H1000','#371f3a8e',2.5);
  }
  for(let i=0;i<5;i++){
   const h=[7,19,11,14,6][i];
   p.fillStyle=ink(cut.tape);p.fillRect(661+9*i,604-h,5,2*h);
  }
 }
 if(cut.id===4){
  for(const x of [254,765]){
   for(const sign of [-1,1]){
    p.save();p.translate(x,0);p.scale(sign,1);
    path('M222 550L85 634L43 907L53 948H238V550Z',ink(cut.yoke));
    path('M217 552L80 630L35 906','#8f8e8a',2.5);
    path('M216 541L62 599H0',ink(cut.tape),7);
    path('M188 649L149 890','#4e535b',12);
    p.restore();
   }
  }
  p.fillStyle=ink(cut.yoke);p.fillRect(199,651,110,34);
  for(let i=0;i<3;i++){
   p.save();p.translate(220+i*27,660);
   path('M0 0H21L10 18H-11Z',i===2?ink(cut.tape):ink(cut.shell));p.restore();
  }
 }
 for(const origin of [254,765])for(const s of [-1,1]){
  p.save();p.translate(origin,549);p.scale(s,1);
  wrinkle(225,16,2.49,77,21,.37);
  wrinkle(206,52,2.68,79,13,.42);
  wrinkle(119,111,-.57,86,10,.18);
  wrinkle(222,127,3.7,45,13,.35);
  wrinkle(190,133,2.16,84,15,.18);
  wrinkle(213,245,3.83,48,12,.28);
  wrinkle(209,259,2.71,89,17,.27);
  wrinkle(185,291,3.55,74,14,.29);
  wrinkle(224,296,2.75,121,16,.34);
  wrinkle(49,338,.29,94,13,.3);
  wrinkle(16,362,-.18,126,17,.37);
  wrinkle(186,366,3.48,115,16,.28);
  path('M221 0V410','#3514187a',1.5);
  if(origin===765){
   path('M6 0V410','#35141880',2);
   p.setLineDash([3,3]);
   path('M11 0V410','#fff0bb91',1.15);
   path('M14 0V410','#933b2f84',.8);
  }
  p.restore();
 }
 p.save();p.globalCompositeOperation='multiply';
 for(const x of [0,512])p.drawImage(canvas,579,0,193,511,x,520,512,493);
 p.restore();
 for(let i=0;i<(cut.id?86:690);i++){
  const x=125+roll()*258,y=612+roll()*156;
  p.fillStyle=ink(cut.shell)+'99';p.fillRect(x,y,roll()*2,roll()*1.9);
 }
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.name=cut.name+' · cut and dyed';
 return map;
}
