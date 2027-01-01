import { DARK, LIGHT, R, halo, line, oval, poly, rect, star, type Ctx } from './ink.ts';
import { knobs } from './settings.ts';
import { CAR_Y, RETURN_END, SIGNAL_X, cabX, loading, wagons } from './rail.ts';
import { conveyor, wagon } from './orecar.ts';
import { FLOOR, LIP, type Foundry } from './world.ts';

function rail(c: Ctx) {
  rect(c, DARK, 114, CAR_Y - 1, 228, 3);
  rect(c,'#686175',114,CAR_Y-1,228);
  rect(c,'#ae8268',114,CAR_Y-2,228);
  for (let i = 0; i < 39; i++) {
    rect(c,'#2c243d', 114 + 6 * i, CAR_Y, 2, 3);
    rect(c,'#825352', 114 + 6 * i, CAR_Y, 1);
  }
}

function siding(c:Ctx,x:number,facing:number,occupied:boolean){
  c.save();
  c.translate(x,CAR_Y);
  c.scale(facing,1);
  // An iron door recessed beneath the bridge. The dark opening is
  // continuous with the clipping plane at either end of the visible rail.
  rect(c,DARK,-14,-19,16,22);
  rect(c,'#48364a',-13,-18,11,19);
  for(let j=0;j<4;j++) {
    const y=-17+j*5;
    rect(c,'#241c33',-13,y,12);
    rect(c,'#73535a',-12,y+1,10);
    rect(c,'#1b152b',-5-4*(j%2),y,1,5);
  }
  rect(c,'#130e20',-6,-16,8,17);
  for(let i=0;i<3;i++){
    const y=-13+i*5;
    line(c,'#9d5540',-5,y+2,-2,y,2);
    line(c,'#ffba60',-5,y+2,-2,y);
  }
  rect(c,'#291a2b',1,-13,2,13);
  rect(c,'#a4654f',1,-14,1,13);
  rect(c,DARK,-15,0,19,4);
  rect(c,'#a4614e',-13,0,15);
  rect(c,'#665369',-10,1,12);
  rect(c,DARK,-15,-19,19,4);
  rect(c,'#9b6862',-14,-19,17);
  rect(c,'#4b3446',-14,-18,16,2);
  line(c,DARK,1,-13,6,-18,2);
  line(c,'#af7256',1,-13,6,-18);
  rect(c,'#302333',-14,-15,7,9);
  rect(c,'#a66643',-14,-15,6);
  rect(c,'#150e22',-13,-14,5,6);
  rect(c,occupied?'#ff9467':'#6edbc7',-12,-13,3,3);
  rect(c,LIGHT,-12,-13,2);
  halo(c,-11,-12,8,occupied?'#ff8448':'#52dcc7',occupied?.5:.21);
  c.restore();
}

function hopper(c: Ctx, w: Foundry, t: number) {
  if (!w.gate && !w.hopper) return;
  const left = SIGNAL_X - 47;
  const ratio = w.hopper / w.carriage;
  rect(c, '#130e27',left-3,FLOOR+1,101,7);
  rect(c, '#776069',left-2,FLOOR+2,99);
  rect(c, '#264055',left-2,FLOOR+3,99,4);
  for(let i=0;i<16;i++){
    const x = left+i*6;
    const filled = Math.min(1,Math.max(0,16*ratio-i));
    const h = R(filled*4);
    if (h) {
      rect(c,'#d87437',x,FLOOR+7-h,5,h);
      rect(c,'#ffcf59',x,FLOOR+7-h,4);
      if(i%5===0)rect(c,'#fff4b2',x+1,FLOOR+7-h);
    }
    rect(c,'#181528',x-1,FLOOR+2,1,5);
    rect(c,'#7ca3a3',x,FLOOR+2,1,2);
  }
  for (const x of [left-4,left+95]) {
    rect(c,DARK,x,FLOOR,5,9);
    rect(c,'#557076',x+1,FLOOR+1,3,5);
    rect(c, w.gate ? '#91f5cd' : '#d1754b',x+1,FLOOR+2,3,2);
    if (w.gate) halo(c,x+2,FLOOR+3,8,'#44d3a7',.27+Math.cos(t*3)*.09);
  }
}

const fareGlyphs: Record<string,number[]> = {
  '1':[2,6,2,2,7], '4':[5,5,7,1,1], '7':[7,1,2,2,2], '8':[7,5,7,5,7], '×':[0,5,2,5,0],
};

export function fare(c:Ctx,w:Foundry){
  if(!w.trainBoost||w.railTime>=RETURN_END)return;
  // The hanging post cable must pass behind the fare. In the completed
  // town the ticket rides between lamp pairs as the train approaches.
  const x=Math.min(w.journey.town.post.active>=0?226:331,Math.max(182,cabX(w.railTime)));
  const exact = w.trainBoost === 2;
  const digits = String(w.railPay) + '×';
  const width = 4 * digits.length + 4;
  const left = R(x-width/2), y=CAR_Y+4;
  const gold = exact ? '#8affce' : '#ffe179';
  rect(c,DARK,left-1,y-1,width+2,11);
  rect(c,gold,left,y,width,9);
  rect(c,gold,x-1,y-2,3,2);
  for (let i=0;i<digits.length;i++) {
    const glyph = fareGlyphs[digits[i]];
    if (!glyph) continue;
    for (let yy=0;yy<5;yy++) {
      for (let xx=0;xx<3;xx++) {
        if (glyph[yy] & (4 >> xx)) rect(c,DARK,left+3+i*4+xx,y+2+yy);
      }
    }
  }
}

export function locomotive(c: Ctx, w: Foundry, t: number, reduced: boolean) {
  rail(c);
  hopper(c,w,t);
  const x = cabX(w.railTime), inbound = loading(w.railTime) || w.railTime >= RETURN_END;
  const boosted = !!w.trainBoost;
  const loaded = w.freight / Math.max(1,w.carriage);
  if (inbound && w.railTime < RETURN_END && x > 144 && x < 327) {
    // A moving sluice grate just below the walking surface.
    rect(c,'#1b1428',x-10,FLOOR+2,21,4);
    for (let i=0;i<=10;i++) rect(c,w.cargoFlash ? '#ffe08b' : '#765659',x-10+2*i,FLOOR+2,1,3);
    if (w.cargoFlash && loaded>0) {
      // A short moving spout follows the first unfilled wagon. The fork
      // feeds the tail car as soon as the forward hold reaches its rim.
      const last=loaded>.5;
      const begin=R(x+7), end=Math.min(329,R(x+(last?38:19)));
      const fill=last?loaded*2-1:loaded*2;
      const top=FLOOR+4, bottom=CAR_Y-10-R(5*fill);
      line(c,DARK,begin,top,end,bottom,2,4);
      line(c,'#875242',begin,top+1,end,bottom+1,2,2);
      line(c,'#e5924f',begin,top,end,bottom);
      rect(c,DARK,begin-4,top-1,7,3);
      rect(c,'#ffd36b',begin-2,top,3);
      for(let i=0;i<4;i++){
        const k=(i/4+t*4.8)%1;
        rect(c,LIGHT,begin+k*(end-begin),top+k*k*(bottom-top),2,2);
      }
      halo(c,end,bottom,12,boosted?'#4fe3c8':'#ff9028',.38);
    }
  }
  const ready = w.canSignal;
  if (ready) {
    const shine = reduced ? .72 : .64 + Math.sin(t*12)*.25;
    c.globalAlpha = shine;
    for (const dir of [-1,1]) {
      const xx = SIGNAL_X + dir * (knobs['train.distance'] + 2);
      for (let i=0;i<9;i++) {
        const y = LIP + 8 + (i*7 + t*28)%53;
        rect(c,'#77ead0',xx,y,1,3);
      }
      line(c,'#aeffde',xx-3,FLOOR-4,xx,FLOOR-1);
      line(c,'#aeffde',xx+3,FLOOR-4,xx,FLOOR-1);
    }
    c.globalAlpha = 1;
    halo(c, SIGNAL_X, FLOOR, 52, '#49cdb9', shine * .36);
    halo(c, SIGNAL_X, LIP - 29, 36, '#6bffc9', shine * .31);
  }
  c.save();
  c.beginPath();
  c.rect(126,CAR_Y-24,205,25);
  c.clip();
  const sign=inbound?1:-1;
  const gilded=w.journey.town.complete;
  rect(c,DARK,x+(inbound?0:-47),CAR_Y-5,48,2);
  for(let i=0;i<2;i++){
    const axle=R(x+sign*wagons[i]);
    if(axle>=115&&axle<=342)wagon(c,axle,i,loaded,w.railTime,t+i*.4,boosted,gilded,reduced);
  }
  c.translate(R(x),CAR_Y);
  c.scale(inbound ? -1 : 1,1);
  // Compact brass locomotive, lit firebox at the back, white stack at the nose.
  rect(c,DARK,-10,-11,21,9);
  rect(c,'#903d36',-9,-10,18,6);
  rect(c,'#d36c3e',-6,-10,14,2);
  rect(c,'#572234',-4,-7,12);
  rect(c,DARK,-9,-15,10,11);
  rect(c,'#4b4756',-8,-14,8,8);
  rect(c,'#faad50',-8,-13,7,5);
  rect(c,'#ffc96a',-7,-13,6,3);
  // A driver peers past the window mullion. His cap moves with the cab.
  const bounce=reduced?0:R(Math.sin(x*.38)*.63);
  rect(c,DARK,-6,-12+bounce,4,5-bounce);
  rect(c,'#91dbc6',-6,-12+bounce,5);
  rect(c,LIGHT,-4,-11+bounce,1,2);
  rect(c,'#67363f',-9,-8,9);
  rect(c,'#af7049',-8,-8,7);
  rect(c,'#ffb761',-8,-8,4);
  rect(c,'#0e132a',-10,-16,12,2);
  rect(c,'#6a786d',-9,-16,10);
  rect(c,'#2d1a2e',4,-14,4,5);
  rect(c,'#c48251',4,-13,2,3);
  rect(c,'#15152b',3,-15,6,2);
  rect(c,boosted||ready ? '#69efce' : '#a96f48',3,-15,6);
  if(gilded){
    rect(c,'#ffc650',-9,-16,11,2);rect(c,LIGHT,-8,-16,6);
    rect(c,'#9c5835',1,-10,8,6);
    rect(c,'#ffd15d',0,-10,9,3);
    rect(c,LIGHT,1,-10,6);
    rect(c,'#ffc455',4,-13,4,3);
    rect(c,'#fea341',-9,-7,9,2);
    for(let i=0;i<4;i++)rect(c,['#83ead3','#ffad75','#bbccff','#ffdb72'][i],-9+i*2,-7,1,2);
    halo(c,-2,-10,12,'#ffbf46',.3);
  }
  const spin=(inbound?-x:x)/3;
  const pin=R(1.55*Math.cos(spin)),height=-4+R(1.55*Math.sin(spin));
  for (const xx of [-6,1,7]) {
    oval(c,DARK,xx,-4,3);
    rect(c,'#7d605d',xx-1,-5,3,3);
  }
  rect(c,gilded?'#ffdc78':'#b47044',pin-6,height,14);
  for(const xx of [-6,1,7])rect(c,'#ffd78a',xx+pin,height);
  c.globalAlpha=.16*Math.min(1,Math.max(0,(350-x)/22),Math.max(0,(x-92)/20));
  poly(c,boosted?'#73fbd2':'#ffce78',[[12,-9],[34,-14],[37,-3],[12,-7]]);
  c.globalAlpha=1;
  rect(c,'#d88d50',10,-9,2,4);
  rect(c,boosted ? '#aaffd2' : '#fffac6',11,-9,2,3);
  halo(c,13,-8,14,boosted ? '#49dfcf' : '#ffac39',.39);
  if(ready){
    const pulse=reduced?1:.5+.5*Math.sin(t*10);
    halo(c,-4,-15,18,'#36f3be',.34+.26*pulse);
    rect(c,'#a4ffe7',-10,-16,12,1);
    star(c,'#caffe8',-4,-17,3+pulse);
    rect(c,'#fffcea',-5,-18,3,3);
  }
  if (!reduced) for (let i=0;i<4;i++) {
    const f=(i*.25+t*1.34)%1;
    c.globalAlpha=.57*(1-f);
    oval(c,boosted?'#6fe7ce':'#cdc0af',5-f*11,-15-f*6,1+f*3,1+f*2);
  }
  c.restore();
  siding(c,124,1,x<144);siding(c,332,-1,x>311);
  conveyor(c,w,t,reduced);
}
