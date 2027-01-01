import { DARK, LIGHT, R, halo, line, oval, rect, sprite, rope, star, type Ctx } from './ink.ts';
import { basket, teams, partners, returnY } from './traffic.ts';
import { knobs } from './settings.ts';
import type {Beam} from './striker.ts';
import { BELL, FLOOR, HEARTH, MOTH_DOCK, slotX, towerSpacing, type Carrier, type Foundry } from './world.ts';

const body = [
  '....###....',
  '..##bbb##..',
  '.#bggggbb#.',
  '.#bgggddd#.',
  '#bgdddhhdd#',
  '#gbdddhhdd#',
  '#gbddddddd#',
  '.#bbdddddd#',
  '..########.',
];
const tuft = [
  '....w.',
  '...ww.',
  '.awow.',
  'wwoo..',
  '.oo...',
];
const soot = { '#': '#0e0d21', d: '#171328', g: '#51456a', b: '#322844', h: '#221b34' };
const bands = ['#f7573d','#28b7bc','#f5ac40','#a17ce8','#87bf62','#f57489'];
const rims = ['#ffc072','#88f9e6','#fff4a6','#eeb0ff','#ddfc95','#ffd4a1'];

function runner(c: Ctx, x: number, y: number, dir: number, phase: number, time: number, id: number, load: number, rest: boolean, upgraded: number, wood = false, reach = 0, unload = 0, watch = 0, pickup=0, after=Infinity) {
  const shade = id % 6, band = bands[shade], rim = rims[shade];
  const hop = rest ? 0 : R(Math.abs(Math.sin(phase)) * 1.35);
  const stride = rest ? 0 : R(2 * Math.cos(phase));
  const blowback=after<.21?Math.sin(Math.PI*after/.21):0;
  const brace=unload>0?Math.cos(unload*6.28)*unload:0;
  const bob = (rest ? (Math.sin(time * 3 + id) > .36 ? 1 : 0) : hop) - R(2 * reach+brace);
  c.save();
  c.translate(R(x), R(y));
  c.scale(dir,1);
  // Phase advances .42 radians per travelled pixel. The foot in contact
  // retreats that exact distance in local coordinates while the other lifts.
  for(let i=0;i<2;i++){
    const k=(phase/(Math.PI*2)+i*.5)%1;
    const planted=rest||k<.5;
    const xx=rest?i*5-3:R((planted?.25-k:k-.75)*2*Math.PI/.42);
    const yy=planted?0:-R(Math.sin((k-.5)*6.28)*2.35);
    line(c,DARK,i*3-2,-4-bob,xx-1,yy-2,2);
    rect(c,DARK,xx-1,yy-2,3,2);
    if(!rest&&planted)rect(c,'#986850',xx,yy-1,2);
  }
  c.translate(0,-bob);
  if (!wood) {
    const yy=-5+R(Math.sin(phase)-blowback*4);
    line(c,band,-8,yy,-4,-5,1,2);
    rect(c,rim,-8,yy,2);
  }
  sprite(c, body, soot, -5, -10);
  rect(c, '#181121', -1, -8, 6, 5);
  const blink = after<.072||time>0 && watch<.2 && (time + id * 1.641) % 4.59 < .11;
  const gaze=watch>.36?1:0;
  for (const xx of [0,3]) {
    rect(c, blink ? '#c49366' : '#fff8be', xx, blink ? -5 : -7-gaze, 1, blink ? 1 : 3);
    if (!blink) rect(c, '#ffce80', xx + 1, -6-gaze);
  }
  rect(c, band, -4, -4, 8, 2);
  rect(c, rim, -3, -4, 6);
  if (wood) {
    rect(c, '#773639', -4, -11, 7, 3);
    rect(c, '#e68a47', -4, -11, 5, 2);
    rect(c, '#fff09a', -2, -11, 2);
    rect(c, '#c95938', -5, -9, 10);
    return c.restore();
  }
  if(watch>.18) {
    const tip=R(-4-watch*6);
    line(c,DARK,4,-4,6,tip,2);
    rect(c,'#e9a760',6,tip,2,2);
    rect(c,LIGHT,7,tip-1);
  } else if (reach > .2) {
    const xx = 5 + R(3 * reach);
    line(c, DARK, 3, -4, xx, -2, 2, 2);
    rect(c, '#e4b36a', xx, -3, 2, 2);
  }
  if (load||after<.065) {
    const heat=Math.max(0,Math.min(1,1-(x-HEARTH)/28));
    basket(c,load,upgraded,rim,unload,heat,pickup,after);
    if(heat>0) {
      c.globalAlpha=heat*.94;
      rect(c,'#ff8432',4,-8,1,5);
      rect(c,'#ffd262',3,-8,2);
      rect(c,'#ffcf60',3,-4,1,2);
      c.globalAlpha=1;
    }
  } else {
    sprite(c, tuft, { w: '#fff9de', a: rim, o: band }, -4, -14 + (rest ? 0 : R(Math.sin(phase))) - R(blowback*2));
    rect(c, '#372745', -6, -6 + (stride > 0 ? 1 : 0), 2, 3);
  }
  c.restore();
}

// Render the same runner on the purchase controls. The little jewelled
// headband belongs to the ram crew, the feather to the walking crew.
export function crewFace(c:Ctx,wood=false){
  runner(c,9,16,1,0,0,0,0,true,0,wood);
  if(wood) {
    rect(c,'#ffc353',6,5,4);
    rect(c,'#ffe090',11,7,2);
  }else{
    rect(c,'#ff8556',2,11,4);
    rect(c,'#b290a4',5,8,2);
    rect(c,'#6b597c',4,9,2,2);
  }
}

function glint(c:Ctx,x:number,y:number,f:number){
  if(f>=1||f<=0)return;
  const k=Math.sin(Math.PI*f);
  halo(c,x,y,15,'#ffe682',.49*k);
  star(c,LIGHT,x+2-5*f,y-12*f,1+R(2*k));
}

function moth(c: Ctx, w:Foundry, creature: Carrier, t: number, moving: boolean) {
  const x = R(creature.x), loaded = creature.cargo>0;
  const target=creature.slot>=0?slotX(creature.slot):x+80;
  const distance=Math.abs(target-creature.x);
  const glide = Math.max(0,Math.min(1,(x-MOTH_DOCK)/28));
  const stop = Math.max(0,Math.min(1,creature.rest/knobs['crew.rest']));
  const reach = !moving?0:loaded
    ? Math.max(0,1-(distance+14*(1-stop))/24)
    : Math.max(0,1-distance/26);
  const crest=reach>0?FLOOR-w.height(creature.slot,creature.cargo)-1:FLOOR;
  const home=105+2*Math.max(0,1-Math.abs(x-138)/25);
  const high=loaded?home+(118-home)*reach:118;
  const wingbeat=Math.sin(t*4+creature.id)*1.55+creature.lane*.41;
  const lane=111+(high-111+wingbeat)*glide;
  const y=R(lane+reach*Math.min(0,crest-9-lane));
  // The glint on the tip of the silk line reaches the top of the heap at
  // pickup. The load rises above the empty moths on its way to the hatch.
  if(loaded || reach>0){
    const h=R(y+5+Math.max(0,crest-y-6)*reach*reach);
    const swing=R((target-x)*reach*.8);
    const hook=x+swing;
    if(h>y+6){
      line(c,DARK,x,y+2,hook,h,2,1);
      line(c,'#78c6b5',x,y+2,hook,h);
    }
    if(loaded) {
      rect(c,DARK,hook-3,h-1,7,5);
      rect(c,'#d96a31',hook-2,h,5,3);
      rect(c,'#ffcb55',hook-2,h,5,2);
      rect(c,LIGHT,hook-1,h,3);
    }else {
      rect(c,'#b2ffe0',hook-1,h,3);
      rect(c,LIGHT,hook,h-1,1,3);
    }
  }
  wings(c,x,y,moving ? Math.cos(t*18+creature.id) : .8,w.choices[1]===0);
  if(moving)glint(c,x,y-5,w.arrival('moth',creature.id));
}

export function wings(c:Ctx,x:number,y:number,flap:number,gold:boolean){
  for(const s of [-1,1]){
    const xx=x+s*(7-R(Math.abs(flap))),yy=y-R(flap*5);
    line(c,DARK,x,y,xx-s,yy,3,3);
    line(c,'#317984',x,y,xx-s,yy,2,2);
    line(c,gold?'#e7bb55':'#aaf4bf',x+s,y-1,xx,yy-1);
    rect(c,DARK,xx-1,yy-2,3,4);
    rect(c,gold?'#ffd06a':'#7cd9bd',xx-1,yy-1,3,2);
    rect(c,'#fff7bb',xx,yy-1);
    line(c,DARK,x,y-1,x+s*2,y-4);
  }
  oval(c,DARK,x,y,3,4);
  rect(c,'#503558',x-2,y+2,5);
  rect(c,'#92e7c7',x-2,y-1,1,2);
  rect(c,'#92e7c7',x+1,y-1,1,2);
}

// Open capstan scaffold. Pairs plant their feet, lean back from the common
// rope, row through a full stroke, then let the counterweight draw them in.
function hauler(c: Ctx, x: number, base: number, id: number, pull: number) {
  const dx=R(-2+4*pull), dip=R(3*pull);
  const face=x+dx, y=base-10+dip;
  const band=bands[id%6], rim=rims[id%6];
  line(c,DARK,x-3,base-1,face-2,y+4,2,2);
  line(c,DARK,x+2,base-1,face+1,y+4,2,2);
  rect(c,'#9a6758',x-4,base-1,3);
  rect(c,'#694859',x+1,base-1,3);
  rect(c,DARK,face-4,y-1,9,7);
  rect(c,DARK,face-3,y-2,7,9);
  rect(c,'#382746',face-3,y,7,5);
  rect(c,'#191328',face-3,y,6,4);
  rect(c,'#fff2ad',face-3,y,1,3);
  rect(c,'#fff2ad',face,y+dip%2,1,2);
  rect(c,band,face-2,y+4,6,2);
  rect(c,rim,face-2,y+4,4);
  rect(c,'#642d37',face-3,y-4,7,3);
  rect(c,'#d96b37',face-3,y-4,6,2);
  rect(c,'#ffc255',face-2,y-5,3);
  rect(c,'#e4853c',face-5,y-2,9);
  rect(c,'#fff1a0',face-3,y-3,2);
}

function pulley(c: Ctx, x: number, y: number, turn: number) {
  oval(c,DARK,x,y,5);
  oval(c,'#a45b42',x,y,4);
  oval(c,'#3a263e',x,y,3);
  for(let i=0;i<4;i++) {
    const a=turn+i*Math.PI*.5;
    rect(c,'#ed9c4e',x+R(3*Math.cos(a)),y+R(3*Math.sin(a)));
  }
  rect(c,'#ffa851',x-1,y-1,2,2);
}

function tower(c: Ctx, w: Foundry, t: number, reduced: boolean) {
  const crew=w.levels.ram-2;
  if(crew<1)return;
  const tiers=Math.ceil(crew/4);
  const spacing=towerSpacing(w.levels.ram);
  const deck=FLOOR-1, high=deck-tiers*spacing;
  const run=t*Math.min(9,4.3+w.levels.ram*.19);
  rope(c,DARK,[329,39],[380,high-2],9);
  for(const x of [335,381]) {
    rect(c,DARK,x,high-5,5,deck-high+5);
    rect(c,'#6c4044',x+1,high-4,3,deck-high+2);
    rect(c,'#ab7253',x+1,high-3,1,deck-high);
  }
  for(let i=0;i<tiers;i++) {
    const y=deck-i*spacing;
    rect(c,'#17152bc7',339,y-spacing,42,spacing);
    line(c,'#37243c',340,y-1,380,y-spacing,2);
    line(c,'#2c2340',380,y-1,340,y-spacing,2);
  }
  rect(c,DARK,331,high-4,56,5);
  rect(c,'#835041',332,high-3,53,2);
  rect(c,'#cc8750',334,high-4,51);
  // The two vertical runs are pulled through the drive as each row works.
  rect(c,DARK,334,high-6,49,3);
  rect(c,'#9b623e',334,high-5,49);
  for(const axle of [334,383]) {
    const x=axle+(axle===334?-4:4);
    rect(c,DARK,x-1,high,3,deck-high);
    rect(c,'#9b623e',x,high,1,deck-high);
    for(let j=0;j<deck-high;j+=6)rect(c,'#ffd48a',x,high+j+((R(run*(axle===334?3:-3))%6)+6)%6,1,2);
    pulley(c,axle,high-1,-run*.7);
    pulley(c,axle,deck-1,-run*.7);
  }
  for(let i=0;i<tiers;i++) {
    const y=deck-i*spacing;
    const wave=run-i*1.04;
    const pull=reduced?.45:.5-.5*Math.cos(wave);
    const n=Math.min(4,crew-i*4);
    const ropeY=y-6+R(pull*2);
    rect(c,DARK,332,y-1,56,3);
    rect(c,'#7c5041',337,y-1,45,2);
    rect(c,'#c38960',339,y-1,41);
    for(let j=0;j<n;j++){
      const x=345+j*10,id=2+i*4+j;
      hauler(c,x,y-1,id,pull);
      if(!reduced)glint(c,x,y-13,w.arrival('ram',id));
    }
    const hand=R(pull*4);
    // Both ends stay fixed at their pulleys. The middle deflects under load.
    const mid=(x:number) => R(y-7+(ropeY-y+7+Math.sin((x-334)*.59)*(1-pull))*Math.sin((x-334)/49*Math.PI));
    for(let x=334;x<=383;x++) {
      const yy=mid(x);
      rect(c,DARK,x,yy-1,1,3);
      rect(c,(x-hand)%4===0?'#6a4544':'#d4935b',x,yy);
    }
    for(let j=0;j<n;j++) {
      const x=340+j*10+hand;
      const yy=mid(x);
      rect(c,'#24172d',x-1,yy-1,4,3);
      rect(c,'#cc8e5b',x,yy-1,2,2);
      rect(c,'#ffcd77',x,yy-1,2);
      if (j===0 && pull>.83) rect(c,'#ffc052',x-4,yy-2,2);
    }
    pulley(c,334,y-11,-run*.74);
    rect(c,DARK,381,y-10,5,5);
    rect(c,'#98604a',382,y-9,3,3);
    rect(c,'#ebbd68',382,y-9,2);
  }
  if(high<125) {
    line(c,'#351e39',331,126,341,126,2);
    rect(c,'#b47355',331,125,8);
  }
}

// The two riders grip the suspension lines. Their boots stay on the same
// two planks throughout the pull. At impact their caps lag behind.
function rider(c:Ctx,b:Beam,t:number,i:number,arrival:number){
  const d=i?26:6,boot=b.x+(i?21:11);
  const y=b.y-7-R(Math.sin(arrival*Math.PI)*5);
  const x=boot+R(b.lean),face=y-10+R(b.dip);
  const band=bands[i],rim=rims[i];
  for(const s of [-1,1]){
    line(c,DARK,boot+3*s-1,y-1,x+2*s-1,face+4,2);
    rect(c,DARK,boot+3*s-2,y-1,4);
    rect(c,'#b56e46',boot+3*s-2,y-1,2);
  }
  sprite(c,body,soot,x-5,face);
  rect(c,'#171126',x-4,face+2,6,4);
  const blink=b.hit>.82||t>0&&(t+i*1.69)%4.22<.09;
  for(const k of [-4,-1]){
    rect(c,'#fff3b9',x+k,face+(blink?5:3),1,blink?1:3);
    if(!blink)rect(c,'#feb869',x+k+1,face+4);
  }
  rect(c,band,x-4,face+6,8,2);
  rect(c,rim,x-3,face+6,6);
  const hat=face-2-R(b.hat*(i?.78:1));
  rect(c,DARK,x-4,hat-1,9,5);
  rect(c,'#89403d',x-4,hat,8,3);
  rect(c,'#e78144',x-4,hat,6,2);
  rect(c,'#fff1a1',x-3,hat,3);
  rect(c,'#cd5e3c',x-6,hat+2,11);
  rect(c,'#ffb956',x-5,hat+2,4);
  const hand=R(b.x+d+(271-b.x)*.29);
  const height=y-6-R(b.grip*2);
  line(c,DARK,x+(i?3:-3),face+6,hand-1,height,2);
  rect(c,DARK,hand-1,height-1,4,4);
  rect(c,'#bc6c44',hand,height,2,2);
  rect(c,LIGHT,hand,height,2);
  glint(c,boot,face,arrival);
}

export function workers(c: Ctx, game: Foundry, t: number, beam: Beam, reduced: boolean) {
  tower(c, game, t, reduced);
  for (const loaded of [false,true]) {
    for (const team of teams(game,false,loaded)) {
      const k=team.lead;
      const waiting = k.slot < 0 && !loaded;
      const upper = loaded && game.raised;
      const y = upper ? returnY(k.x) : FLOOR;
      const stop=Math.max(0,Math.min(1,k.rest/knobs['crew.rest']));
      const lift = upper ? stop : 0;
      const after=loaded||reduced?Infinity:game.sinceTip(k.id);
      const falling=game.raised&&after<.176;
      // Spring off the shutter. A short free fall fits the pause before
      // the next trip. Their feet come down on the empty lane below.
      const fall=falling?Math.max(0,(after-.032)/.144):1;
      const gap=R(17*(1-fall*fall));
      const x=game.raised&&!loaded?Math.max(k.x,HEARTH+R(5*Math.min(1,fall*1.88))):k.x;
      const pickup=!reduced&&loaded&&k.slot>=0
        ? Math.max(0,1-(Math.abs(k.x-slotX(k.slot))+7*(1-stop))/14):0;
      const yy = y + R((FLOOR - y) * lift) - (k.lane % 2 ? 0 : 1)-gap;
      const reach = !loaded && k.slot >= 0 ? Math.max(0, 1 - Math.abs(k.x - slotX(k.slot)) / 8) : 0;
      const unload=after<.065?1:loaded?Math.max(0,1-(k.x-HEARTH)/(game.runSpeed===2?26:21)):0;
      if(!gap)rect(c, '#201629', x - 5, yy, 10);
      if(!falling)partners(c,k,yy,team.count);
      const direction=loaded || after<.065 || (waiting ? k.x>BELL : k.x>slotX(k.slot)) ? -1 : 1;
      // The two founders point to the shell in turn, then hop out of the
      // way of the first falling beads. They turn toward a nearby pickup.
      let watch=0,jump=0;
      if(waiting && !reduced && k.id<2 && game.strikes<3) {
        if(!game.strikes) {
          const beat=(t+8.3-k.id*1.36)%9;
          if(beat<1.24)watch=Math.sin(Math.PI*beat/1.24);
        } else {
          const u=(game.age-game.lastBlow-k.id*.057)/.35;
          if(u>=0&&u<=1) {
            watch=Math.sin(Math.PI*u);
            jump=R(watch*3);
          }
        }
      }
      const arrival=reduced?1:game.arrival('porter',k.id);
      if(arrival<1)jump+=R(Math.sin(arrival*Math.PI)*5);
      if(game.raised&&after>=.176&&after<.30){
        const land=(after-.176)/.124;
        jump+=R(Math.sin(land*Math.PI)*2);
        for(const d of [-1,1])rect(c,'#ecaa69',x+d*(5+6*land),FLOOR-1-3*land,2-land);
      }
      runner(c,x,yy-jump,direction,k.phase,t,k.id,team.load,waiting||falling||reduced,
        game.levels.basket,false,reach,unload,watch,pickup,after);
      if(falling&&fall>.39&&x<139){
        const hand=R(Math.max(146,yy-5-4*fall));
        line(c,DARK,x+3,yy-4,138,hand,2);
        rect(c,'#9f583c',137,hand,3,3);
        rect(c,'#ffdc7c',137,hand,2);
      }
      glint(c,x,yy-jump-11,arrival);
    }
  }
  for(const loaded of [false,true]) {
    for(const team of teams(game,true,loaded)) moth(c,game,team.lead,t,!reduced);
  }
  for (let i = 0; i < Math.min(2,game.levels.ram); i++) {
    rider(c,beam,t,i,reduced?1:game.arrival('ram',i));
  }
}
