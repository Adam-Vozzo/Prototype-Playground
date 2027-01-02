import * as THREE from 'three';
import type { Rect } from './mesh';

// Pixels count from the top. Leave gutters around each panel for mip filtering.
export function tile(x: number, y: number, w: number, h: number): Rect {
  return [(x+4)/1024,(y+4)/1024,(x+w-4)/1024,(y+h-4)/1024];
}
export const plateTile = (kind: number) => tile((kind%4)*256,Math.floor(kind/4)*128,256,128);
export const cabTile = tile(0,640,256,96);
export const vanTile = tile(256,640,768,176);
export const freightTile = tile(256,832,768,192);
export const crestTile = tile(0,752,256,256);
// The round wheel stamps leave four unused corners per cell. Keep these
// small inspection marks outside the swept footprint of the spinning disc.
export const permitTile=(kind:number)=>tile((kind%4)*256,kind<4?384:608,32,32);

export function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  const rect = (x:number,y:number,w:number,h:number,color:string) => {
    c.fillStyle = color;
    c.fillRect(x,y,w,h);
  };
  const text = (str:string,x:number,y:number,size:number,color:string,font='Arial',weight='bold') => {
    c.fillStyle = color;
    c.font = weight+' '+size+'px '+font;
    c.textAlign = 'center';
    c.fillText(str,x,y);
  };
  function disk(x:number,y:number,r:number,color:string) {
    c.beginPath();
    c.arc(x,y,r,0,2*Math.PI);
    c.fillStyle = color;
    c.fill();
  }
  const teal='#144a45', paper='#e1e5d5', navy='#14334b', sand='#f8efce', orange='#ef932b';
  rect(0,0,1024,1024,'#10131a');
  const numbers = ['31-08','42-71','67-29','90-54','08-22','55-13','63-03','87-51','48-12','20-90','19-93','36-70'];
  numbers.forEach((num, i)=>{
    c.save();
    c.translate((i%4)*256,Math.floor(i/4)*128);
    const work = i%6===2 || i%6===5;
    const bg = work ? teal : paper, fg=work ? paper : teal;
    rect(0,0,256,128,bg);
    c.strokeStyle = fg;
    c.lineWidth = 2;
    c.strokeRect(8,8,240,112);
    for (const x of [33,223]) {
      disk(x,27,6,'#6c7268');
      disk(x,25,4,'#c5c7b7');
    }
    text((work ? '港南 5' : '浜北 3') + (i+23),128,39,29,fg,'sans-serif');
    text('おなえまいこ'[i%6],34,96,28,fg,'sans-serif');
    c.translate(142,109);
    c.scale(.79,1);
    text(num,0,0,80,fg,'Arial');
    c.restore();
  });

  // Four inset wheel designs. The tyres, rolled lips, barrels and centre hubs are geometry.
  for(let style=0;style<4;style++) {
    c.save();
    c.translate(128+256*style,512);
    disk(0,0,128,'#a1a4a3');
    disk(0,0,124,'#525a60');
    disk(0,0,116,'#b2b3b0');
    disk(0,0,110,style===3?'#9c9c92':'#161a20');
    disk(0,0,95,style===3?'#a2a399':'#484b4d');
    disk(0,0,74,style===3?'#737872':'#32363b');
    const n = [5,9,7,8][style];
    for(let j=0;j<n;j++) {
      c.rotate(Math.PI*2/n);
      if (style===3) {
        disk(0,86,18,'#c0c1b8');
        disk(0,87,15,'#1e2123');
        continue;
      }
      const w = [27,14,22][style];
      c.beginPath();
      c.moveTo(-w*1.15,23);
      c.lineTo(-w*.72,89);
      c.lineTo(-w*1.35,112);
      c.lineTo(w*1.35,112);
      c.lineTo(w*.67,88);
      c.lineTo(w*1.18,25);
      c.closePath();
      const g = c.createLinearGradient(-w,0,w,0);
      g.addColorStop(0,'#778085'); g.addColorStop(.23,'#cccfc9');
      g.addColorStop(.73,'#aab0b0'); g.addColorStop(1,'#60666c');
      c.fillStyle=g;
      c.fill();
      if(style===2) rect(-3,61,6,41,'#424649');
    }
    disk(0,0,47,'#b7b8b2');
    const studs = style===3?6:5;
    for(let j=0;j<studs;j++) {
      c.rotate(2*Math.PI/studs);
      disk(0,34,8,'#3b4042');
      disk(0,34,5,'#96938f');
    }
    disk(0,0,22,'#4e5559');
    disk(0,0,17,'#a1a8ab');
    c.restore();
  }
  [7,9,3,5,2,8].forEach((digit,kind)=>{
    const x=(kind%4)*256,y=kind<4?384:608;
    const stock=['#72989f','#94a299','#a49572'][kind%3];
    rect(x+1,y+1,30,30,stock);
    rect(x+5,y+5,22,22,'#bbc1ac');
    rect(x+6,y+6,20,3,stock);
    text(String(digit),x+16,y+24,16,'#32494d');
  });
  rect(0,640,256,96,sand);
  text('T A X I',128,712,68,navy,'Arial','900');
  rect(0,752,256,256,navy);
  disk(128,880,105,sand);
  disk(128,880,93,navy);
  text('港',128,900,98,sand,'sans-serif');
  text('T A X I',128,944,32,sand);
  // Two fictional port operators. The three inclined strokes form the same wave on both sides.
  for(const freight of [false,true]) {
    c.save();
    c.translate(256,freight?832:640);
    const bg=freight?'#143d4c':'#efe9d9', fg=freight?'#eee7d8':navy;
    rect(0,0,768,192,bg);
    c.save();
    // The van's sliding door divides the decal at 53% of the tile.
    // Keep the emblem on one panel and both lines of type on the other.
    c.transform(freight?1:1.33,0,-.4,1,freight?57:150,0);
    for(let i=0;i<3;i++) rect(i*48,34+(2-i)*20,34,73+i*20,freight?'#49c2af':orange);
    c.restore();
    text(freight?'汐 路 運 輸':'浜 風 便',freight?465:580,106,freight?90:84,fg,'sans-serif','900');
    text(freight?'S H I O J I    •    F R E I G H T':'HAMAKAZE   •   EXPRESS',freight?464:580,148,freight?24:22,fg);
    c.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY=false;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=2;
  texture.name='Lowbeam traffic • stamped details';
  return texture;
}
