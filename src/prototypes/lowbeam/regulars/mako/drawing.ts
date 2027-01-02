import * as T from 'three';
import {sides} from '../pattern.ts';

// Brush work in millimetres, viewed from in front. The upper-right corner
// is reserved for a watch and a small embroidered ferry on the left arm.
export function transfers(){
 const paper=document.createElement('canvas');
 paper.width=paper.height=1024;
 const ctx=paper.getContext('2d')!;
 ctx.fillStyle='white';ctx.fillRect(0,0,1024,1024);
 function fill(colour:string,path:string){
  ctx.fillStyle=colour;ctx.fill(new Path2D(path));
 }
 function dot(x:number,y:number,rx:number,ry:number,colour:string){
  ctx.fillStyle=colour;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill();
 }
 function wash(x:number,y:number,rx:number,ry:number,colour:string){
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 const black='#321521';
 ctx.save();ctx.translate(361,450);ctx.scale(4,-4);
 ctx.fillStyle='#f6b87d';ctx.fillRect(-90,-112,180,248);
 for(const side of sides){
  ctx.save();ctx.scale(side,1);
  wash(39,-16,36,20,'#d861424c');
  wash(69,11,19,78,'#6b252342');
  wash(37,7,32,11,'#b4563361');
  // Curved blade, taper on the temporal end. The right brow is a
  // touch higher beneath the fringe.
  ctx.save();if(side<0)ctx.translate(0,2.5);
  fill('#39151d','M10 16 Q11 20 17 21 C28 23 39 34 57 25 C38 29 31 22 20 18 Q14 16 10 16');
  fill('#71332b','M12 17.4 C25 23 40 31 51 26 C36 27 31 23 18 19Z');
  ctx.restore();
  fill('#a553308c','M11 7 Q18 16 27 15 Q19 13 12 3Z');
  fill('#75352cc7','M11 4 Q21 18 46 12 C35 12 22 16 11 4');
  fill('#fff5d367','M18 5 Q31 13 42 10 Q28 8 18 5');
  for(const [x,y,r] of [[27,-18,1.13],[36.3,-15,1.55],[46,-12.5,1.29]]){
   dot(x,y,r,r*1.15,'#923c25');
  }
  for(const [x,y] of [[6,-18],[14,-20],[18,-16],[22,-19],[31,-21],[35,-18],[44,-18],[51,-12],[43,-10],[30,-10.9]]){
   dot(x,y,.42,.44,'#b653347a');
  }
  fill('#73332a','M4 -32 Q6.6 -30 9.9 -32.5 Q8 -31.8 4 -32');
  ctx.restore();
 }
 wash(0,-27,12,10,'#d771474d');
 fill('#9d493166','M-3 -26 Q-3 -31 1 -30 L-1 -33 Q-6 -30 -3 -26');
 fill('#fff1ce','M-2 -25 Q-.9 -23 1.4 -24.2 L-.9 -25.5Z');
 // No lip sticker or flat teeth beyond the face. The mouth shares the
 // jaw projection and a very small smile warp driven by the cheek joint.
 wash(1,-54,25,9,'#c05d4348');
 fill('#b75b42','M-19 -50 Q-16 -53 -4 -48.6 L-.5 -49.2 L3 -48.2 Q13 -50.7 18 -47.8 Q5 -54 -11 -52Z');
 fill('#df8055','M-14 -52 Q-4 -65 12 -51 L1 -52Z');
 fill('#8c462a90','M-7 -61 Q1 -62 6 -59 Q2 -65 -7 -61');
 fill(black,'M-20 -49.3 C-15 -53 -11 -50 -2 -50 C3 -50 13 -50.5 20 -46 Q18 -49.7 12 -51 Q-4 -57 -17 -51.4Z');
 dot(-19.3,-49.9,1.13,1.03,black);dot(19.4,-46.8,1,1.4,black);
 fill('#fff3d6','M-12 -51.4 Q-9 -50.9 11 -50.2 Q-1 -54.3 -12 -51.4');
 fill('#ffd193','M-5 -55.2 L3 -54.6 Q2 -56.1 -5 -55.2');
 ctx.restore();

 const patch='#9f361f';
 ctx.save();ctx.translate(875,123);
 function box(x:number,y:number,w:number,h:number,r:number,c:string){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();
 }
 box(-139,-111,278,222,19,'#dfab83');
 box(-135,-107,270,214,17,'#f8e6c0');
 box(-124,-96,248,192,13,patch);box(-120,-92,240,184,10,'#f7dfb3');
 box(-29,-70,51,17,5,patch);box(-58,-51,116,22,3,patch);
 box(-81,-24,162,25,3,patch);
 fill(patch,'M-101 6 L101 6 L77 43 Q46 32 0 44 Q-28 34 -81 43Z');
 fill(patch,'M-92 67 Q-54 42 -4 56 T90 57 Q47 84 -3 69 T-92 67');
 for(let row=0;row<3;row++){
  for(let k=-row-2;k<=row+2;k++)box(k*17-5.5,-45+row*29,11,9,1,'#fbe3b8');
 }
 ctx.restore();
 ctx.save();ctx.translate(876,413);
 dot(0,0,126,126,'#24212a');dot(0,0,102,102,'#443a38');
 for(let i=0;i<60;i++){
  box(-2,-94,4,i%5===0?17:7,1,'#efc185');ctx.rotate(Math.PI/30);
 }
 fill('#ebe2c3','M-4 1L-27 -51L3 -2L63 -44L4 3Z');
 dot(0,0,10,10,'#f7994d');ctx.restore();
 const plate=new T.CanvasTexture(paper);
 plate.colorSpace=T.SRGBColorSpace;plate.anisotropy=4;
 plate.name='Mako / flesh, ferry thread and luminous dial';
 return plate;
}
