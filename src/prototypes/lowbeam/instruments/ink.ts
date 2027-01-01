import type { Drive } from '../drive.ts';

export type Ink = CanvasRenderingContext2D;
export const paper='#fff8eb', mute='#bac6ce', sodium='#ffd166', mint='#92f8d4', hot='#ff6354';
export const black='#090e19', rad=Math.PI/180;
export type Paint=string|CanvasGradient;

/** Labels are printed on an alphabetic baseline. Slant the actual face so
 * italic and upright text share the game's locally bundled Oxanium. */
export function label(c:Ink,text:string,x:number,y:number,size:number,colour=paper,
    align:CanvasTextAlign='left',width=500,slant=0,mono=false){
  c.fillStyle=colour;
  c.font='700 '+size+'px '+(mono?'ui-monospace,"SFMono-Regular",Consolas,"Liberation Mono",monospace':'Lowbeam,Arial,sans-serif');
  c.textAlign=align;
  if(!slant){c.fillText(text,x,y,width);return;}
  c.save();c.transform(1,0,-slant,1,x,y);c.fillText(text,0,0,width);c.restore();
}

export function line(c:Ink,x:number,y:number,u:number,v:number,w:number,ink:Paint){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}

export function ring(c:Ink,r:number,from:number,to:number,w:number,ink:Paint){
  c.beginPath();c.arc(0,0,r,from,to);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}

export function dot(c:Ink,x:number,y:number,r:number,ink:Paint){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=ink;c.fill();
}

export function shape(c:Ink,ink:Paint,...xy:number[]){
  c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fillStyle=ink;c.fill();
}

export function stops(g:CanvasGradient,...colours:string[]){
  colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v));
  return g;
}

export function stamp(c:Ink,x:number,y:number,colour:string,size=1){
  c.save();c.translate(x,y);c.transform(size,0,-.43*size,size,0,0);
  c.fillStyle=colour;
  c.fillRect(0,-10,3,10);c.fillRect(5,-10,3,10);c.fillRect(10,-10,6,10);
  c.restore();
}

export function messageTone(d:Drive){
  if(d.hot||d.recovery>0||d.tag.includes('CONTACT')||d.tag.startsWith('IMPACT')||d.tag.startsWith('EMPTY'))return hot;
  return d.tag.startsWith('LOW FUEL')?sodium:mint;
}

export const speedUnit=(imperial:number)=>imperial?'MPH':'KM/H';
export const velocity=(v:number,imperial:number)=>Math.round(v*(imperial?2.236936:3.6));
export const range=(m:number,imperial:number)=>Math.ceil(Math.max(0,m)*(imperial?3.28084:1))+(imperial?' FT':' M');
export const trip=(m:number,imperial:number)=>(m/(imperial?1609.344:1000)).toFixed(2)+(imperial?' MI':' KM');
