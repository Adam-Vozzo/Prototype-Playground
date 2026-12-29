// Paint on the same low-resolution grid as the scenery. The canvas stays
// outside normal flow, so framing a new zone never displaces the board.
export function themeFrame(layout: HTMLElement, zone: number, signal: AbortSignal) {
  if (layout.dataset.frame === String(zone)) return;
  // The departing squares keep their own color until the flip reaches them.
  if (layout.dataset.frame) layout.style.setProperty('--previous-well', getComputedStyle(layout).getPropertyValue('--well'));
  layout.dataset.frame = String(zone);
  let frame = layout.querySelector<HTMLCanvasElement>('.cs-trim');
  if (!frame) {
    frame = document.createElement('canvas');
    frame.className = 'cs-trim';
    frame.setAttribute('aria-hidden','true');
    layout.append(frame);
    const observer = new ResizeObserver(([entry]) => paint(entry.target as HTMLCanvasElement, Number(layout.dataset.frame)));
    observer.observe(frame);
    signal.addEventListener('abort', () => observer.disconnect(), { once:true });
  }
  paint(frame,zone);
}

// The four material colors are the polished lip, main rail, bevel, and underside.
const materials = [
  ['#ffcc88','#bd7652','#854051','#492444'], // pine pier
  ['#ffc9d8','#dd729b','#aa447d','#632858'], // lacquered cherry
  ['#b7edf8','#62afc8','#417397','#23446a'], // painted iron
  ['#fff293','#ffb03c','#cd6031','#7a333b'], // honey
  ['#f4ffff','#a2deff','#6c96de','#405289'], // frosted ice
  ['#a6ffee','#49dcd2','#5d86d9','#583396'], // prismatic crystal
];

const lantern = [
  '...hhh...', '..p###p..', '..#ppp#..', '.pphhppp.', 'hpssssssp',
  's#oyyyo#s', '.#ywwwy#.', '.#ywwwy#.', '.#oywyo#.', '.#ooyoo#.', 'psssssssp', '.pphhhpp.', '..sssss..',
];
const reeds = [
  '...L..........', '...G...L......', '...GL.GG...y..', '.L.GG.Gk..yyy.',
  '.GLkGGGk...o..', '..GGkGGk...G.L', '...GkkkL.LLGGG', '....kGGLGGGGkk', '......kkkkkk..',
];
const blossom = [
  '...wh..wh..', '...hhppph..', '.whhhppphhp', 'whhhhyhhppl', 'phhpywyppps',
  '.pphhyppls.', '..phhhppp..', '.whhhpphhp.', '.hhppspppl.', '..pss..ls..',
];
const bud = ['.hh.', 'hhyp', '.ppp', '..s.'];
const sprig = ['..L...LGL.', '..LG.LGG..','L.GGkGkk..','GGGkkk.GGL','..kkggGG..','....gkk...'];
const buoy = [
  '...rrrrr...', '..wrrrrrw..', '.wwrRRRrww.', 'wwi.....iww', 'wrR.....Rrw', 'rRr.....rRr',
  'rrr.....rrr', 'wwi.....iww', '.iwRRRRRwi.', '..rrrrrrR..', '...RRRRR...',
];
const wave = [
  '....www.......', '...wiiiw......', '..wiBB..i.....', '..iBb........w', '.wiBbv......wi',
  '.iBbbv...wiiBv', 'wBbbvvwwwiBBvv', 'ibbvvviBBbbvv.', '.vvvvbbbbvv...',
];
const sunflower = [
  '....ywy....', '..wyoyoyy..', '.yyoyyyoyy.', '.oyasssayo.', 'yyosdssdoyy', 'woyssdssyoy',
  'yyosdssdoyy', '.oyasssayo.', '.yyoyyyoyy.', '..yooyooy..', '....yay....',
];
const wheat = [
  '..w.........', '..y.........', '.wyh........', '..yy..w.....', '.wy...y...w.',
  '..yy.why..y.', '.wy...yy.wyh', '..ay.wy..yy.', '...a..ayyy..', '....aaaa....',
];
const holly = ['..L....LG...', '..GL.LGGk...', '.GGGkkk..LGL', '..kGk.rGGGkk', 'LGGkrRrRkk..', '..kRrrrR....', '...RrrR.....', '....RR......'];
const pine = ['..w..','.wiw.','.ivi.','wwwii','iivvi','..v..'];
const fir = ['...w...', '..wiw..', '..ivi..', '.wwwiw.', '.ivBvi.', '..vvv..', '.wwwiw.', 'wwwiiiw', 'ivBvBvi', '.vvvvv.', '...d...'];
const shard = ['..w..', '.iBB.', '.iBb.', 'uBbvv', 'uvbUv'];
const gleam = [
  '.....w.....', '.....y.....', '....ywy....', '....ywy....', '..yywwwyy..',
  'wywwwwwwwyw', '..yywwwyy..', '....ywy....', '....ywy....', '.....y.....', '.....w.....',
];
const prism = [
  '....w.......', '...wBB......', '..wBBb......', '..iBBv.w....', '..iBbv.iu...',
  'w.iBbv.uuU..', 'uiBBbvuuU..w', 'uuivvvuU..wi', 'uUibvvuU.iiB', '.UvUvuU.BBbb', '..UUuvvBbbv.',
];

// Each rail is drawn at the board's actual aspect ratio. The texture and
// ornaments use square pixels regardless of where the controls wrap.
function paint(canvas: HTMLCanvasElement, zone: number) {
  const { clientWidth, clientHeight } = canvas;
  if (!clientWidth || !clientHeight) return;
  const unit = Math.min(2, Math.max(1.6, Math.min(clientWidth, clientHeight) / 190));
  const w = canvas.width = Math.round(clientWidth / unit);
  const h = canvas.height = Math.round(clientHeight / unit);
  const ctx = canvas.getContext('2d')!;
  const [lip, face, shade, base] = materials[zone-1];
  const ink = '#18142f';
  const palette: Record<string,string> = {
    '#':ink,h:lip,p:face,s:shade,d:base,w:'#fffdf3',y:'#ffdf55',a:'#f58b37',o:'#ed6324',
    r:'#f95b50',R:'#ad2948',l:'#f794c3',G:'#5cb85c',g:'#379868',L:'#bafa83',k:'#1a5954',
    i:'#b1f3fe',B:'#5df5e6',b:'#24adc4',v:'#345b9b',u:'#ba86ff',U:'#754fc8',
  };
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,width,height);
  }
  function stamp(sprite: string[], x: number, y: number) {
    // The dark stepped silhouette keeps foliage distinct from the background.
    for (const outline of [true,false]) {
      sprite.forEach((row,j) => {
        for (let i = 0; i < row.length; i++) {
          const c = row[i];
          if (c === '.') continue;
          if (outline) {
            rect(x+i-1,y+j,3,1,ink);
            rect(x+i,y+j-1,1,3,ink);
          } else rect(x+i,y+j,1,1,palette[c]);
        }
      });
    }
  }

  // Profile of one corner, reflected along both axes.
  for (const flip of [false,true]) {
    ctx.setTransform(flip ? -1 : 1,0,0,flip ? -1 : 1,flip ? w : 0,flip ? h : 0);
    [ink, lip, face, face, shade, base, ink].forEach((c,i) => {
      const inset = i+2, corner = Math.max(1,5 - Math.floor(i/2));
      const color = flip && i === 1 ? shade : flip && i === 4 ? lip : c;
      rect(inset+corner,inset,w-2*(inset+corner),1,color);
      rect(inset,inset+corner,1,h-2*(inset+corner),color);
      rect(inset+1,inset+1,corner,corner,color);
      rect(w-inset-corner-1,inset+1,corner,corner,color);
    });
  }
  function nail(x: number,y: number) {
    rect(x-1,y-1,3,3,base);
    rect(x-1,y-1,2,2,lip);
    rect(x,y,1,1,face);
  }
  for (const right of [false,true]) {
    ctx.setTransform(right ? -1 : 1,0,0,1,right ? w : 0,0);
    const run = Math.floor((h-40)/4);
    for (let i=0; i<=4; i++) {
      const y = 20+i*run;
      rect(3,y,5,1,base);
      rect(3,y+1,4,1,lip);
      if (i < 4 && (zone === 1 || zone === 4)) {
        rect(5,y+5,1,run-12,shade);
        rect(4,y+10,1,6,lip);
      }
      if (zone === 2 || zone === 6) {
        rect(3,y+5,2,6,lip);
        rect(6,y-5,1,3,face);
      }
      if (zone === 3) nail(5,y+5);
    }
    for (const top of [true,false]) {
      const y = top ? 3 : h-8;
      for (let x=26; x<=w/2-18; x+=42) {
        rect(x,y,1,5,base);
        rect(x+1,y,1,4,lip);
        if (zone === 1) {
          for (const dx of [-1,2]) {
            rect(x+dx,y-2,3,9,base);
            rect(x+dx+1,y-1,2,6,'#d89566');
            rect(x+dx+1,y,1,4,'#ffdc9c');
          }
        } else if (zone === 3) nail(x+5,y+2);
        else rect(x+6,y+1,11,1,lip);
      }
    }
    switch (zone) {
      case 1:
        stamp(lantern,1,1);
        stamp(reeds,1,h-11);
        break;
      case 2:
        stamp(sprig,11,1);
        stamp(sprig,1,9);
        stamp(bud,15,2);
        stamp(blossom,1,1);
        stamp(sprig,1,h-15);
        stamp(sprig,10,h-8);
        stamp(blossom,1,h-11);
        stamp(bud,3,right ? h-29 : 25);
        stamp(bud,5,right ? h-35 : 31);
        break;
      case 3:
        rect(4,4,5,5,base);
        stamp(buoy,1,1);
        stamp(wave,1,h-10);
        stamp(wave.slice(2),14,h-8);
        break;
      case 4:
        stamp(sprig,10,1);
        stamp(sprig,1,9);
        stamp(sunflower,1,1);
        stamp(wheat,1,h-11);
        stamp(wheat,12,h-11);
        for (const x of [18,29,30]) {
          rect(x,6,2,4,base);
          rect(x,5,1,4,face);
        }
        break;
      case 5:
        for(let x=6; x < w/2-12; x+=29) {
          rect(x,1,19,2,ink);
          rect(x+1,2,17,3,lip);
          rect(x+4,3,6,4,face);
          rect(x+2,3,11,2,lip);
          rect(x+5,6,2,3,lip);
          rect(x+6,8,1,2,lip);
          rect(x+9,6,1,2,lip);
          rect(x+3,h-9,15,4,face);
          rect(x+5,h-10,11,2,lip);
        }
        stamp(holly,1,3);
        stamp(pine,9,h-9);
        stamp(fir,2,h-13);
        break;
      case 6:
        stamp(gleam,1,1);
        stamp(shard,13,h-10);
        stamp(prism,1,h-12);
        for (let y=21; y<h-21; y+=25) {
          for (let i=0; i<4; i++) rect(3+i,y-i,1,4,i<2 ? '#87ffc6' : '#bc99ff');
        }
        break;
    }
  }
}
