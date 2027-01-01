import { allLinks } from '../layout/index.ts';
import type { Place } from '../navigation.ts';
import type { Site } from './plan.ts';

type Paint=CanvasRenderingContext2D;
export type Rect=[number,number,number,number];
const white='#fffef0', green='#005d3f', ink='#082e2d', amber='#ffc33e', blue='#052954';
const jp:Record<string,string>={
  'Foundry':'鋳物町','Glass Mile':'硝子街','Kiln Cut':'窯切通','West Terminal':'西埠頭',
  'High Channel':'高水道','Salt Market':'塩市場','Quay Return':'北埠頭','Longwater':'長浜',
  'Cape Road':'岬通り','Tideway':'潮路','Cape Zinc':'亜鉛岬','Tern Point':'鯵刺岬',
  'Lantern':'灯籠','Dock Ramp':'船渠口','Breakwater':'防波堤','Freight Loop':'貨物環状',
  'North Flyover':'北高架','Channel Spur':'水道支線','Quay Line':'北埠頭線','Glass Return':'硝子環状',
  'Tidal Flats':'干潟','Ferry Flyover':'渡船高架','Salt Marsh':'塩沢','Customs Cut':'税関口',
  'Mill Hill':'工場丘','Market Slip':'市場道','Outer Bar':'外洲','Ferry Slip':'渡船口',
  'West Bluff':'西の崖','Zinc Inlet':'亜鉛入江','Dock Spur':'船渠支線','Hotel Bend':'ホテル街',
  'Furnace Road':'溶鉱炉通り','Signal Ridge':'信号峠','Salt Road':'塩街道','Old Customs':'旧税関',
  'Beacon Hill':'灯台丘','East Cut':'東切通','Lantern Bridge':'灯籠橋','Dock Basin':'船渠港',
  'Ferry Road':'渡船通り','Hotel Row':'ホテル通り','South Pier':'南桟橋','Basin Wall':'防潮岸',
  'Market Wharf':'市場埠頭','Ferry Rise':'渡船坂','Crown Rise':'王冠坂','Beacon Spur':'灯台支線',
  'Promenade':'遊歩道',
  'Island Tunnel':'島隧道','Crown Ramp':'王冠坂','Marsh Tunnel':'沼隧道','Canal Road':'運河通り',
};
const accents:Record<string,string>={
  W:'#ffc556',E:'#64dfff',Q:'#bef1cf',X:'#cca4ff',S:'#ff9974',N:'#8ee4bb',J:'#ff8fba',
};

function word(c:Paint,s:string,x:number,y:number,size:number,width:number,color=white) {
  c.fillStyle=color;
  c.font='bold '+size+'px Arial, "Yu Gothic", Meiryo, "Noto Sans CJK JP", sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillText(s,x,y,width);
}
function line(c:Paint,color:string,w:number,...points:number[]) {
  c.lineWidth=w;c.lineJoin='round';c.strokeStyle=color;c.fillStyle=color;
  c.beginPath();
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  if (w) c.stroke(); else c.fill();
}
function rim(c:Paint,w:number,h:number,color=white,stroke=4) {
  c.strokeStyle=color;c.lineWidth=stroke;
  c.beginPath();c.roundRect(7,7,w-14,h-14,9);c.stroke();
}

// A keel-shaped route plate, the coloured cap is redundant with the
// letter. Both survive monochrome. The lettering never depends on colour.
function badge(c:Paint,code:string,x:number,y:number,scale=1) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  line(c,white,0,-45,-35,45,-35,45,20,29,35,0,40,-29,35,-45,20);
  c.fillStyle=accents[code[0]]??white;c.fillRect(-45,-35,90,10);
  word(c,code,0,7,54,78,ink);
  c.restore();
}
function arrow(c:Paint,left:boolean) {
  c.save();
  if (!left) { c.translate(400,0);c.scale(-1,1); }
  line(c,white,0,76,172,76,109,45,75,27,91,23,25,88,33,68,51,103,95,103,172);
  c.restore();
}
function supportsJapanese() {
  const a=document.createElement('canvas');
  a.width=96;a.height=48;
  const c=a.getContext('2d')!;
  word(c,'港',24,24,32,45);word(c,'灯',72,24,32,45);
  const pixels=c.getImageData(0,0,96,48).data;
  for (let i=3;i<pixels.length;i+=4) {
    if (i%384<192 && pixels[i]!==pixels[i+192]) return true;
  }
  return false;
}
// On a system without CJK fonts, replace the top line with a silhouette
// from the port. Testing two glyphs catches a repeated missing-character box.
function skyline(c:Paint,x:number,code:string) {
  c.save();c.translate(x,61);
  c.fillStyle=white;
  if (code[0]==='W') {
    line(c,white,0,-66,30,-66,-3,-36,-18,-36,-3,-6,-18,-6,0,16,0,19,-31,30,-31,33,0,45,0,48,-23,58,-23,61,30);
    c.fillStyle=green;
    for (const u of [-55,-35,-15,5]) c.fillRect(u,9,11,9);
  } else if (code[0]==='X'||code[0]==='J') {
    for (const u of [-35,35]) {
      c.fillRect(u-4,-30,8,65);
      line(c,white,5,u-31,15,u,-27,u+31,15);
    }
    c.fillRect(-70,12,140,9);
  } else if (code[0]==='E') {
    for (const [u,h] of [[-62,37],[-36,52],[-9,66],[18,31],[43,47]]) {
      c.fillStyle=white;c.fillRect(u,33-h,20,h);
      c.fillStyle=green;
      for (let y=39-h;y<24;y+=12) c.fillRect(u+5,y,10,5);
    }
  } else {
    line(c,white,0,-64,1,65,1,43,25,-47,25);
    c.fillRect(-38,-15,66,18);c.fillRect(-22,-28,34,14);
    line(c,white,5,-68,34,-37,30,0,34,34,30,67,34);
  }
  c.restore();
}
function landmark(c:Paint,kind:Place['kind']) {
  c.save();c.translate(186,78);c.scale(.8,.8);
  c.fillStyle=white;
  if (kind==='fuel') {
    c.beginPath();c.roundRect(-23,-24,30,46,4);c.fill();
    c.fillRect(-27,18,38,6);
    c.fillStyle=blue;c.fillRect(-18,-18,20,14);
    line(c,white,5,6,0,14,0,14,11,17,14,21,14,24,11,24,-11,14,-21);
    line(c,white,0,17,-17,24,-10,24,-4,17,-6);
  } else if (kind==='rest') {
    line(c,white,7,11,0,23,0,23,10,10,10);
    line(c,white,0,-22,-5,15,-5,12,16,-18,16);
    c.fillRect(-24,20,42,4);
    for (const x of [-12,0,12]) line(c,white,4,x,-11,x-2,-18,x,-25);
  } else if (kind==='vista') {
    line(c,white,0,-27,19,-8,-15,4,2,11,-8,28,19);
    c.beginPath();c.arc(13,-17,6,0,Math.PI*2);c.fill();
  } else {
    if (kind==='garage') {
      line(c,white,6,-25,20,-25,-11,0,-23,25,-11,25,20);
      c.translate(0,6);c.scale(.72,.78);
    } else for (const k of [-1,0,1]) line(c,white,4,k*9,-16,k*13,-24);
    line(c,white,0,-20,0,-13,-10,12,-10,19,0,23,3,23,18,14,18,14,13,-14,13,-14,18,-23,18,-23,3);
    c.fillStyle=blue;c.fillRect(-18,3,11,6);c.fillRect(7,3,11,6);
  }
  c.restore();
}

// Give the name the full width. Leave extra room below letters with
// descenders so the tail of Zinc Quay clears the steam from the cup.
function service(c:Paint,place:Place,distance:number) {
  rim(c,224,110,'#cde6ff',3);
  const descenders=/[gjpqy]/.test(place.name);
  word(c,place.name,112,descenders?33:35,descenders?42:45,192);
  // Each directed road has its own left apron, including the drive-through
  // entrances. The distance is to the stop, beyond the start of the taper.
  line(c,white,0,17,60,45,62,37,70,52,84,52,96,41,96,41,88,29,77,20,86);
  const km=distance>=1000;
  word(c,String(km?distance/1000:distance),94,81,41,68);
  word(c,km?'km':'m',145,84,30,29);
  landmark(c,place.kind);
}

export function key(p:Site) {
  switch (p.kind) {
    case 'fork':return 'distance'+p.distance;
    case 'advance':return 'advance'+p.link.next.map(id=>allLinks[id].code).join('-')+'-'+p.distance;
    case 'route':return 'route'+p.link.code+'-'+p.link.name;
    case 'place':return 'place'+p.place!.kind+'-'+p.place!.name+'-'+p.distance;
    case 'km':return p.link.code+'-'+p.distance;
    default:return p.kind+p.side;
  }
}

// Draw only the plates that have somewhere to go. Each fork pair is used
// twice, each route number and kilometre combination as often as necessary.
export function* signSheet(sites:Site[]) {
  const japanese=supportsJapanese();
  yield;
  type Art={name:string,w:number,h:number,base:string,paint:(c:Paint)=>void,x:number,y:number};
  const art=new Map<string,Art>();
  function plate(name:string,w:number,h:number,base:string,paint:Art['paint']) {
    if (art.has(name)) return;
    const k=w===400?.83:.72;
    art.set(name,{name,w:Math.round(w*k),h:Math.round(h*k),base,paint(c){ c.scale(k,k);paint(c); },x:0,y:0});
  }
  for (const p of sites) {
    const {link,side,kind,distance}=p,name=key(p);
    if (art.has(name)&&kind!=='fork') continue;
    if (kind==='fork') {
      link.next.forEach((id,i)=>plate('exit'+id,400,200,green,c=>{
        const {code,name}=allLinks[id], left=i===0;
        rim(c,400,200);arrow(c,left);
        badge(c,code,left?164:236,61);
        if (japanese&&jp[name]) word(c,jp[name],left?299:101,63,62,155);
        else skyline(c,left?299:101,code);
        word(c,name,left?250:150,141,67,260);
      }));
      plate(name,242,78,distance===100?amber:'#ecf1dc',c=>{
        rim(c,242,78,ink,3);
        word(c,distance+' m',121,42,63,212,ink);
      });
    } else if (kind==='advance') {
      plate(name,192,150,green,c=>{
        rim(c,192,150,white,3);
        badge(c,allLinks[link.next[0]].code,53,38,.66);
        badge(c,allLinks[link.next[1]].code,139,38,.66);
        line(c,white,9,96,103,96,88,68,68);
        line(c,white,9,96,88,124,68);
        word(c,distance/1000+' km',96,126,36,140);
      });
    } else if (kind==='merge') {
      plate(name,138,182,amber,c=>{
        rim(c,138,182,'#1c211c');
        c.save();c.translate(69,0);c.scale(side,1);
        line(c,'#151a17',0,-25,118,-25,51,-43,51,-14,17,15,51,-3,51,-3,118);
        line(c,'#151a17',16,-11,67,27,96,27,118);
        c.restore();
        word(c,'300 m',69,150,36,106,'#151a17');
      });
    } else if (kind==='route') {
      plate(name,204,76,green,c=>{
        rim(c,204,76,white,3);badge(c,link.code,42,37,.57);
        word(c,link.name,131,40,36,115);
      });
    } else if (kind==='place') {
      plate(name,224,110,blue,c=>service(c,p.place!,distance));
    } else if (kind==='km') {
      plate(name,80,104,green,c=>{
        badge(c,link.code,40,29,.65);
        word(c,String(distance),27,80,53,34);
        word(c,'km',59,89,19,31);
      });
    } else {
      plate(name,144,88,'#e9431c',c=>{
        c.translate(72,44);c.scale(-side,1);
        for (const x of [-67,-3]) line(c,white,0,x,-40,x+28,-40,x+68,0,x+28,40,x,40,x+40,0);
      });
    }
  }
  const sheet=document.createElement('canvas'),width=2048,pad=4;
  let x=0,y=0,row=0;
  const cards=[...art.values()].sort((a,b)=>b.h-a.h);
  for (const card of cards) {
    if (x+card.w+pad*2>width) { y+=row;x=row=0; }
    card.x=x+pad;card.y=y+pad;
    x+=card.w+2*pad;row=Math.max(row,card.h+2*pad);
  }
  sheet.width=width;sheet.height=y+row;
  const c=sheet.getContext('2d',{alpha:false})!;
  const rects=new Map<string,Rect>();
  for (const card of cards) {
    if (rects.size%10===0) yield;
    const {x,y,w,h}=card;
    c.save();c.translate(x,y);
    c.fillStyle=card.base;c.fillRect(-pad,-pad,w+2*pad,h+2*pad);
    card.paint(c);c.restore();
    rects.set(card.name,[x/width,1-(y+h)/sheet.height,w/width,h/sheet.height]);
  }
  return {sheet,rect:(name:string)=>rects.get(name)!};
}
