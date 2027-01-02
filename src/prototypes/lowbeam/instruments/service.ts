import { clamp } from '../route.ts';
import { collar } from './faces.ts';
import { panel } from './hardware.ts';
import { black, dot, hot, label, line, mint, paper, rad, ring, shape, sodium, stops, type Ink } from './ink.ts';
import { numeral } from './type.ts';

// Petrol blue repeats the forecourt canopy and the marks on the full map.
const petrol='#82ebff',steel='#dfecff';

function pump(c:Ink,tone:string,cut:string){
  shape(c,tone,-9,8,-9,-7,-7,-9,1,-9,3,-7,3,8,5,8,5,10,-11,10,-11,8);
  c.fillStyle=cut;c.fillRect(-6.6,-6.6,7.2,5.1);
  c.beginPath();c.moveTo(2,1);c.lineTo(5,1);c.lineTo(5,5);
  c.bezierCurveTo(5,8,9,8,9,5);c.lineTo(9,-4);c.lineTo(5,-8);
  c.lineWidth=2.3;c.strokeStyle=tone;c.stroke();
  shape(c,tone,6,-6.5,9,-4,9,-1,6,-1);
}

function wrench(c:Ink,tone:string,cut:string){
  c.rotate(.74);
  shape(c,tone,-2.1,8,-2.1,-1,-5.5,-4,-5.5,-8,-2.1,-11,-2.1,-5,
    2.1,-5,2.1,-11,5.5,-8,5.5,-4,2.1,-1,2.1,8);
  dot(c,0,8,3.9,tone);dot(c,0,8,1.5,cut);
}

export function station(c:Ink,x:number,y:number,selected:boolean,tiny:boolean){
  c.save();c.translate(x,y);if(tiny)c.scale(1.2,1.2);
  const edge=selected?mint:petrol;
  shape(c,black,-11,-9,-8,-12,9,-12,12,-9,12,9,9,12,-8,12,-11,9);
  shape(c,edge,-10,-8,-8,-10,8,-10,10,-8,10,8,8,10,-8,10,-10,8);
  const back=selected?mint:'#094e73';
  c.fillStyle=back;c.fillRect(-8.5,-8.5,17,17);
  c.scale(.7,.7);pump(c,selected?black:'#d1fbff',back);c.restore();
}

function symbol(c:Ink,x:number,y:number,fuel:boolean,alert:boolean,tone:string){
  c.save();c.translate(x,y);
  if(alert)shape(c,tone,-13,-9,-10,-11,12,-11,12,9,10,11,-13,11);
  c.scale(.85,.85);
  (fuel?pump:wrench)(c,alert?black:tone,alert?tone:black);c.restore();
}

function pod(c:Ink,fuel:boolean,n:number,alert:boolean,tone:string,word:string){
  const from=146*rad,sweep=248*rad;
  dot(c,0,2,45,'#0306129c');collar(c,43,tone);
  ring(c,34,from,from+sweep,4.5,'#303b45');
  if(n){
    c.shadowBlur=3;c.shadowColor=tone+'90';
    ring(c,34,from,from+sweep*n/100,4.5,tone);
    c.shadowBlur=0;
  }
  for(let i=1;i<20;i++){
    const a=from+sweep*i/20,x=Math.cos(a),y=Math.sin(a);
    line(c,x*31,y*31,x*37,y*37,1.25,'#0b1119');
  }
  const threshold=from+sweep*(fuel?.2:.5);
  c.save();c.rotate(threshold);
  shape(c,fuel?sodium:hot,41,-2.8,41,2.8,36,0);c.restore();
  if(alert)ring(c,38,from,from+sweep,1.6,tone);
  symbol(c,0,-17,fuel,alert,tone);
  const digits=String(n),advance=digits.length===3?13.4:14;
  const start=-(digits.length-1)*advance*.5-5;
  for(let i=0;i<digits.length;i++)numeral(c,Number(digits[i]),start+i*advance,13,18.5,alert?tone:paper,.12);
  label(c,'%',start+advance*digits.length+.4,12,11.5,tone,'center',10,.1);
  label(c,word,0,27,11.4,tone,'center',48,.1);
}

function cell(c:Ink,w:number,fuel:boolean,n:number,alert:boolean,tone:string,word:string){
  const bezel=stops(c.createLinearGradient(0,0,0,38),'#99a7b0','#313c4b','#080b11','#1d242b');
  panel(c,.5,.5,w-1,37,5,bezel);
  panel(c,1.5,1.5,w-3,35,4,'#060a10');
  const face=stops(c.createLinearGradient(0,2,0,34),'#1e3038','#0e1c25','#07111a');
  panel(c,3,3,w-6,32,3,face);
  if(alert)line(c,6,2,w-6,2,1.4,tone);
  const x=w<78?27:33;
  symbol(c,x*.49,16,fuel,alert,tone);
  const ink=tone===hot?'#ff9b88':tone;
  label(c,word,x,14,11.5,ink,'left',w-x-6,.09);
  label(c,n+'%',x,29,18,alert?ink:paper,'left',w-x-5,.13);
  line(c,6,32.5,w-6,32.5,2.5,'#3e4851');
  if(n)line(c,6,32.5,6+(w-12)*n/100,32.5,2.5,tone);
}

/** Both values are amounts left. Cache the glass at its displayed size.
 * The warning is driven by the simulation value, independent of rounding. */
export function createService(){
  const glass=document.createElement('canvas');
  let lastTank=-1,lastBody=-1,lastLow=false,lastHurt=false,ready=false;
  return (c:Ink,fuel:number,damage:number,pixels:number,cockpit:boolean,width=0,byMap=false)=>{
    const low=fuel<=.2,hurt=damage>=.5;
    const tank=Math.ceil(clamp(fuel)*100-1e-8),body=Math.ceil(clamp(1-damage)*100-1e-8);
    const w=width?width*.5:96,h=width?38:96;
    const px=Math.ceil(w*pixels),py=Math.ceil(h*pixels);
    const loaded=document.fonts.status==='loaded';
    if(lastTank!==tank||lastBody!==body||lastLow!==low||lastHurt!==hurt||
       glass.width!==px*2||glass.height!==py||ready!==loaded){
      lastTank=tank;lastBody=body;lastLow=low;lastHurt=hurt;ready=loaded;
      glass.width=px*2;glass.height=py;
      const a=glass.getContext('2d')!;a.scale(px/w,py/h);
      for(let i=0;i<2;i++){
        const isFuel=i===0,n=isFuel?tank:body,alert=isFuel?low:hurt;
        const tone=isFuel?(low?n?sodium:hot:petrol):hurt?hot:steel;
        const word=isFuel?(low?n?'LOW':'EMPTY':'FUEL'):hurt?'REPAIR':'COND.';
        a.save();a.translate(i*w,0);
        if(width)cell(a,w,isFuel,n,alert,tone,word);
        else{a.translate(48,48);pod(a,isFuel,n,alert,tone,word);}
        a.restore();
      }
    }
    if(width)c.drawImage(glass,0,0,width,h);
    else{
      c.drawImage(glass,0,0,px,py,byMap?0:cockpit?-187:-54,cockpit?-32:0,96,96);
      c.drawImage(glass,px,0,px,py,byMap?0:cockpit?-98:-73,cockpit?-29:88,96,96);
    }
  };
}
