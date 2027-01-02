import * as T from 'three';
import { printPosters } from './posters.ts';
import { printWrappers } from './wrappers.ts';
import type { Print } from '../stations/print.ts';
import { districts, type District, type Yard } from './joinery.ts';

export const sign=(d:District):Print=>[6,districts.indexOf(d)*116+6,506,102];
export const badge=(d:District):Print=>[528,districts.indexOf(d)*116+6,314,102];
export const story=(d:District):Print=>[856+384*(districts.indexOf(d)%3),332*Math.floor(districts.indexOf(d)/3)+6,370,316];
export const notice=(i:number):Print=>[856+i*96,999,84,48];
const cream='#fff2ce',ink='#122330';
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');

// The lower two rows hold a footprint for each platform. Project the low
// fittings from the actual mesh. A stool casts a small dark contact at
// each foot, then a softer pool under its seat. Both directions share it.
export function printGround(sheet:HTMLCanvasElement,d:District,model:Yard){
  const i=districts.indexOf(d),x=200+400*(i%5),y=1106+100*Math.floor(i/5);
  const tile=document.createElement('canvas');
  tile.width=400;tile.height=100;
  const c=tile.getContext('2d')!;
  c.fillStyle='white';c.fillRect(0,0,400,100);
  c.setTransform(19,0,0,19,200,50);
  c.globalCompositeOperation='darken';
  const p=model.xyz,ix=model.indices;
  for(let j=0;j<ix.length;j+=3){
    const a=ix[j]*3,b=ix[j+1]*3,e=ix[j+2]*3;
    const h=Math.max(p[a+1],p[b+1],p[e+1]);
    if(h>.81||Math.min(p[a+1],p[b+1],p[e+1])<0)continue;
    const area=(p[b]-p[a])*(p[e+2]-p[a+2])-(p[b+2]-p[a+2])*(p[e]-p[a]);
    // Ignore vertical faces and the wide boards of the deck itself.
    if(Math.abs(area)<.00015||(h<.01&&Math.abs(area)>.16))continue;
    c.fillStyle=h<.17?'#575757':h<.36?'#bdbdbd':'#dcdcdc';
    c.beginPath();c.moveTo(p[a],p[a+2]);c.lineTo(p[b],p[b+2]);c.lineTo(p[e],p[e+2]);c.fill();
  }
  const pen=sheet.getContext('2d')!;
  pen.save();
  pen.beginPath();pen.rect(x-200,y-50,400,100);pen.clip();
  pen.fillStyle='white';pen.fillRect(x-200,y-50,400,100);
  pen.filter='blur(3px)';pen.drawImage(tile,x-200,y-50);
  pen.restore();
  return new T.Vector2(x,y);
}

export function makeSigns(){
  const image=document.createElement('canvas');image.width=2016;image.height=2024;
  const pen=image.getContext('2d')!;
  function box(x:number,y:number,w:number,h:number,c:string){
    pen.fillStyle=c;pen.fillRect(x,y,w,h);
  }
  function text(t:string,x:number,y:number,w:number,h:number,c:string){
    pen.save();pen.font='900 '+h+'px "Arial Black", Arial, sans-serif';
    pen.fillStyle=c;pen.textAlign='center';
    const m=pen.measureText(t);
    pen.translate(x,y);pen.scale(w/m.width,1);
    pen.fillText(t,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
    pen.restore();
  }
  function path(s:string,c:string){
    pen.fillStyle=c;pen.fill(new Path2D(s));
  }
  function cell([x,y,w,h]:Print,bg:string,draw:()=>void){
    pen.save();pen.translate(x,y);box(-4,-4,w+8,h+8,bg);
    pen.beginPath();pen.rect(0,0,w,h);pen.clip();draw();pen.restore();
  }
  const menu=[
    ['BLACK GARLIC','780','GINGER PORK','820','MISO EGG','680'],
    ['MIKAN','220','YUZU','340','MELON','480'],
    ['BLACK COFFEE','120','SODA','100','COLD TEA','130'],
    ['FREIGHT','04:30','EAST ISLAND','05:30','OLD TOWN','06:10'],
  ];
  for(const [i,d] of districts.entries()){
    const accent=hex(d.accent),base=hex(d.color);
    cell(sign(d),base,()=>{
      box(6,7,494,3,accent);box(6,92,494,3,accent);
      text(d.banner,253,50,451,69,cream);
    });
    cell(badge(d),ink,()=>{
      box(0,0,72,104,accent);
      text(String(d.id).padStart(2,'0'),36,51,53,48,ink);
      text(d.name.toUpperCase(),191,36,210,32,cream);
      text(d.small,191,74,192,20,accent);
    });
    cell(story(d),ink,()=>{
      box(0,0,370,53,base);
      text(i===3?'SAILINGS':i===4?'ZINC  /  TIDES':i<5?'TONIGHT':d.banner,185,27,296,36,cream);
      if(i===4){
        for(let x=30;x<=342;x+=52)box(x,68,1.7,122,'#2f5669');
        for(let y=73;y<=194;y+=30)box(30,y,312,1.7,'#2f5669');
        path('M30 109 C93 117 99 179 167 179 S272 76 342 81 V194 H30 Z','#134351');
        pen.strokeStyle='#95ede3';pen.lineWidth=5;
        pen.stroke(new Path2D('M30 109 C93 117 99 179 167 179 S272 76 342 81'));
        box(164,70,4,114,accent);
        pen.fillStyle=accent;pen.beginPath();pen.arc(166,179,9,0,Math.PI*2);pen.fill();
        text('00',43,213,26,16,cream);text('04',184,213,26,16,cream);text('08',334,213,26,16,cream);
        box(21,233,328,3,base);
        text('LOW  TIDE',105,275,154,31,cream);
        text('03:40',271,275,127,46,accent);
        return;
      }
      if(i<4){
        const rows=menu[i];
        for(let j=0;j<3;j++){
          text(rows[2*j],119,106+j*70,190,26,cream);
          text(rows[2*j+1],301,106+j*70,78,33,accent);
          box(20,140+j*70,330,2,base);
        }
        return;
      }
      // Four horizon drawings share the same scale, caption and sea wash.
      box(0,54,370,168,'#337183');
      pen.fillStyle=accent;pen.beginPath();pen.arc(268,117,35,0,Math.PI*2);pen.fill();
      path('M0 192L0 139 59 116 119 157 174 186 275 200 370 177 370 244 0 244Z','#1a4054');
      if(i===5){
        for(let j=0;j<12;j++)box(95+j*16,196-(j*17)%62,14,46+(j*17)%62,ink);
        path('M148 201 L161 70 174 201ZM139 109H182V114H139Z',cream);
      }
      if(i===6){
        path('M50 198L64 130H87L101 200ZM56 123V103H95V123Z',cream);
        box(60,151,32,18,base);box(63,108,25,10,accent);
        path('M46 103L76 83 105 103Z',ink);
      }
      if(i===7){
        box(0,181,370,6,cream);
        for(const x of [68,291])box(x,91,10,146,cream);
        pen.strokeStyle=cream;pen.lineWidth=3;
        pen.stroke(new Path2D('M0 171L73 98Q185 226 296 98L370 171'));
        for(let x=90;x<290;x+=16){
          const t=(x-74)/222,top=98+256*t*(1-t);box(x,top,2,181-top,cream);
        }
      }
      if(i===8){
        path('M0 207 Q60 196 163 217 T370 192V232H0Z',accent);
        for(let k=0;k<3;k++){
          pen.save();pen.translate(62+k*63,97+(k%2)*33);
          path('M0 0Q18 -2 26 7Q35 -4 53 -6Q32 4 27 16Q16 5 0 0',cream);pen.restore();
        }
      }
      for(let j=0;j<22;j++)box((j*71)%368,224+(j*11)%33,16+j%4*5,2,j%3===0?accent:'#3b9aa4');
      text(d.small,185,287,282,29,cream);
    });
  }
  const labels=['220','340','480','120','100','130','BAIT','NETS','COIN','PUSH','OPEN','24'];
  labels.forEach((label,i)=>cell(notice(i),i<6?cream:ink,()=>{
    text(label,42,24,65,i<6?31:24,i<6?'#922f23':cream);
  }));
  printWrappers(pen);printPosters(pen);
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;map.name='Night counters and harbour panoramas';
  return map;
}
