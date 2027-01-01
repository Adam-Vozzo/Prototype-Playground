import { stag } from './rime.ts';
import { lateCoat, snout as rootNose } from './dawn-art.ts';
import { glintsaw } from './saw-art.ts';
import { needlebill } from './heron-art.ts';
import { chargedPore, cinderfox, footfall, launchWings, riverWarning, throatSac } from './motion-art.ts';
import { budHorn, featherPair, forkTail, leafVeil, lights, lotus, pinkCurl, riverFan, silkCurls, silkEyes, silkFringe, thornFan } from './growth-art.ts';
import { Brush, ink, paint, sheet } from './ink.ts';
import type { Build, Family, Part } from './traits.ts';
import { mantle } from './wild-art.ts';
import type { Fruit, Species } from './game.ts';

export const WHITE = '#fffce5', GOLD = '#ffca58', SUN = '#ff994e', DARK = '#87414b', PINK = '#ff8073';
const umber = '#523149';
const bright = '#fff1b4';
const blush = '#ffc698';
const worm = '#ff746e';
const lemon = '#ffde65';

function ear(b: Brush, x: number, y: number, r: number) {
  b.oval(ink, x, y, r + 1);
  b.oval('#f88c53', x, y, r);
  b.oval(blush, x - 1, y - 1, r - 2);
  b.oval('#ac515f', x, y + 1, r - 1, r - 1.5);
  b.oval(PINK, x - 1, y + 1, r - 2);
}
function eye(b: Brush, x: number, y: number, blink: boolean) {
  if (blink) { b.stroke(ink, 1, x - 1, y + 1, x, y, x + 1, y + 1); return; }
  b.oval('#271b33', x, y, 1, 2);
  b.dot(WHITE, x, y - 1);
  b.dot('#85404a', x, y + 1);
}
function leftWing(b: Brush, y: number, flap: number, tier: number) {
  const top = y - 8 + flap;
  if (tier===2) silkFringe(b,y,flap);
  b.poly(ink, -6, y, -8, top + 1, -15, top - 3, -21, top - 2, -18, y + 1, -21, y + 5, -18, y + 8, -11, y + 6);
  b.poly(tier > 1 ? '#8261ca' : '#c07fed', -7, y, -11, top + 2, -19, top, -16, y + 1, -19, y + 5, -13, y + 5);
  b.poly('#ffd0f9', -9, y, -14, top + 2, -18, top + 1, -15, y - 1);
  b.oval(WHITE, -15, top + 3, 1);
  b.line('#8546ae', -18, y + 2, -9, y);
  b.dot('#ffcff2', -16, y + 4);
  if (tier===2) silkEyes(b,y,flap);
}
function burr(b: Brush, x: number, y: number, color: string, tip: string) {
  b.poly(ink, x, y, x - 4, y - 5, x + 3, y - 3, x + 4, y + 1);
  b.poly(color, x, y - 1, x - 2, y - 4, x + 3, y - 2);
  b.dot(tip, x - 2, y - 4);
}
function sprout(b: Brush, x: number, y: number, tilt: number, crown: number) {
  b.line(ink, x, y, x + tilt, y - 4, 3);
  b.line('#fab646', x, y, x + tilt, y - 4);
  x += tilt;
  b.poly(ink, x, y - 3, x - 5, y - 4, x - 7, y - 8, x - 3, y - 8, x, y - 6, x + 4, y - 9, x + 7, y - 9, x + 6, y - 5);
  b.poly('#ffd75c', x, y - 4, x - 4, y - 5, x - 5, y - 7, x - 3, y - 7);
  b.poly('#ffed88', x, y - 4, x + 4, y - 8, x + 6, y - 8, x + 5, y - 6);
  b.line(WHITE, x + 4, y - 8, x + 5, y - 8);
  if (crown===2) {
    b.stroke(ink,3,x-4,y-6,x,y-11,x+4,y-6);
    b.stroke(GOLD,2,x-4,y-6,x,y-11,x+4,y-6);
    for (const side of [-1,1]) {
      const u=x+side*6;
      b.oval('#973f66',u,y-9,2);
      b.oval('#ff8074',u,y-10,1.5);
      b.dot(WHITE,u-1,y-10);
    }
    lotus(b,x,y-10);
  } else if (crown) {
    for (let i = 0; i < 5; i++) b.oval('#ff85a6', x + Math.cos(i * 1.26) * 2.5, y - 7 + Math.sin(i * 1.26) * 2.5, 1.5);
    b.oval(GOLD, x, y - 7, 1.4);
  }
}

/** Five bearings, mirrored for eight directions. Each adaptation has an anatomical seam. */
export type Bearing = 'north' | 'uphill' | 'across' | 'downhill' | 'south';
export function rye(parts: Build, pose = 0, running = false, jumping = false, blink = false, bite = false,
  bearing: Bearing = 'across', landing = false, form?:Family|null) {
  const b = new Brush(64, 52, 32, 46);
  const wiggle = [0, -1, -2, -1, 0, 1, 2, 1][pose % 8];
  const bob = jumping ? 0 : running ? Math.min(0, wiggle) : Math.min(0, Math.round(wiggle * .4));
  const rear = bearing === 'north' || bearing === 'uphill';
  const front = bearing === 'south';
  const y = -10 + bob + (landing ? 1 : 0);
  const head = y - (jumping ? 0 : 1) + (landing ? 1 : rear ? -2 : 0);
  const t = y + 2 - wiggle + (rear ? 3 : front ? -2 : 0);
  if(form)mantle(b,form,pose,jumping);
  // Tail, tail plumage and far limbs.
  if (parts.tail===2) forkTail(b,y,t,pose);
  else if (parts.tail) {
    b.poly('#9a5539', -5, y + 4, -14, t, -12, t - 3, -21, t - 7, -20, t - 3, -24, t + 1, -17, t + 2, -18, t + 5, -8, y + 7);
    b.poly('#ffce39', -7, y + 5, -15, t + 1, -14, t - 2, -20, t - 5, -18, t - 2, -22, t, -15, t + 1, -16, t + 4);
    b.line(WHITE, -20, t - 5, -14, t - 2);
  } else {
    b.poly(DARK, -5, y + 5, -11, t, -17, t - 1, -20, t + 2, -19, t + 6, -15, t + 4, -10, t + 7, -5, y + 7);
    b.poly(SUN, -6, y + 4, -12, t, -17, t, -19, t + 3, -16, t + 3, -8, t + 5);
    b.poly(WHITE, -16, t, -18, t, -20, t + 2, -19, t + 5, -15, t + 3);
    b.line(GOLD, -15, t, -11, t + 1);
  }
  if (parts.fin===2) riverFan(b,y,wiggle);
  else if (parts.fin) {
    b.poly('#198a9b', -8, y + 6, -16, y + 3, -19, y + 6, -14, y + 8, -19, y + 10, -14, y + 11);
    b.stroke('#74ecdc', 2, -10, y + 6, -15, y + 5, -17, y + 6);
    b.line('#82faee', -11, y + 7, -16, y + 10);
  }
  if (parts.moth) leftWing(b, y - 1, wiggle * 2, parts.moth);
  if (parts.shell) {
    for (let i = 0; i < 3; i++) {
      b.oval('#a14580', -10, y + 3 - i * 4, 5, 5);
      b.oval('#f383b9', -11, y + 2 - i * 4, 4, 3);
      b.oval('#ffcee1', -12, y - i * 4, 2, 1);
    }
  }
  if (parts.thorn===2) thornFan(b,y);
  else if (parts.thorn) {
    burr(b, -12, y + 4, '#9bda68', WHITE);
    burr(b, -12, y, '#92be4b', WHITE);
    burr(b, -11, y - 5, '#c4ea73', WHITE);
  }
  const foot = running ? wiggle : 0;
  b.oval('#973849', -5 + foot, jumping ? -4 : -1 + Math.min(0, foot), 3, 1.55);
  b.oval('#f58050', -4 + foot, jumping ? -4 : -1 + Math.min(0, foot), 2, 1);
  b.oval('#b94b45', 5 - foot + (jumping ? 3 : 0), jumping ? -5 : -1 - Math.max(0, foot), 3, 1.55);
  b.oval(SUN, 5 - foot, jumping ? -5 : -1 - Math.max(0, foot), 2, 1);
  ear(b, 6, head - 5 + (front ? foot : 0), 4);
  b.oval('#a54b55', -1, y + 2, 10.3, 7);
  b.oval('#e26943', -1, y + 1, 10, 7);
  b.oval(SUN, 0, y, 9, 7);
  b.oval('#ffe9ab', 3, y + 5, 6, 3);
  b.oval(ink, 1, head, jumping ? 11 : 10, jumping ? 6 : 8);
  b.oval('#fc964a', 1, head, jumping ? 10 : 9, jumping ? 5 : 7);
  b.oval('#ffbd61', 1, head - 3, 7, jumping ? 2 : 4);
  b.line('#ffe599', -2, head - 6, 3, head - 6);
  const snout = front ? 0 : bearing === 'downhill' ? 3 : 4;
  if (rear) {
    for (const dx of [-3, 0, 3]) b.line('#e67846', dx, head + 2, dx + 1, head + 4, 2);
    b.oval('#ffe6ae', -1, y + 4, 7, 3);
    b.stroke('#ffc15b', 2, -5, y + 5, -2, y + 6, 3, y + 5);
    if (bearing === 'uphill') {
      b.oval(WHITE, 8, head + 2, 3, 3);
      b.oval(PINK, 6, head + 2, 1.5, 1);
      eye(b, 9, head, blink);
      b.dot(ink, 11, head);
      if (parts.whisker) {
        b.line(WHITE, 8, head + 2, 14, head);
        b.line(WHITE, 8, head + 3, 14, head + 5);
      }
    } else {
      ear(b, 7, head - 5 + foot, 4);
      b.oval(GOLD, 7, head - 5 + foot, 3);
      b.dot(WHITE, 8, head - 7 + foot);
    }
  } else {
    b.oval('#fff7d5', snout - 1, head + 3, 8, 4);
    b.oval(WHITE, snout + 3, head + 2, 4, 2.8);
    b.oval(WHITE, snout - 3, head + 2, 4, 2.8);
    b.oval(PINK, snout - 7, head + 2, 2, 1);
    b.oval(PINK, snout + 6, head + 2, front ? 2 : 1, 1);
  }
  ear(b, -7, head - 5 - (front || bearing === 'north' ? foot : 0), 4);
  if (rear) b.oval(GOLD, -7, head - 5 - (bearing === 'north' ? foot : 0), 3);
  if (parts.sail===2) featherPair(b,head,wiggle);
  else if (parts.sail) {
    b.poly('#4d8abd', -6, head - 5, -13, head - 13, -18, head - 13, -16, head - 8, -12, head - 6, -15, head - 5);
    b.stroke('#afeafa', 2, -7, head - 6, -12, head - 9, -16, head - 12);
    b.line('#fffce4', -16, head - 12, -13, head - 11);
  }
  if (parts.hood===2) leafVeil(b,head,wiggle);
  else if (parts.hood) {
    b.poly('#256456', -8, head - 5, -5, head - 10, 0, head - 12, 9, head - 8, 7, head - 4, 0, head - 6);
    b.poly('#62c477', -7, head - 6, -1, head - 11, 5, head - 9, 8, head - 6, 1, head - 7);
    b.line('#c2ee7c', -5, head - 7, 0, head - 10);
  }
  if (parts.horn) {
    for (const dir of [-1, 1]) {
      const x = dir * 6 + 1;
      b.stroke(ink, 3, x, head - 6, x + dir * 4, head - 10, x + dir * 5, head - 15);
      b.stroke(ink, 3, x + dir * 4, head - 10, x + dir * 8, head - 11);
      b.stroke('#ffcd84', 1, x, head - 6, x + dir * 4, head - 10, x + dir * 5, head - 15);
      b.line('#fff8cf', x + dir * 4, head - 10, x + dir * 8, head - 11);
      if (parts.horn===2) budHorn(b,x,dir,head,pose);
    }
  }
  sprout(b, 0, head - 7, jumping ? -4 : Math.round(wiggle * .5), parts.crown);
  if (!rear) {
    b.ox += snout - 4;
    eye(b, 0, head, blink);
    eye(b, 8, head, blink);
    if (jumping) {
      b.line(ink, -2, head - 3, 1, head - 2);
      b.line(ink, 8, head - 2, 10, head - 3);
    }
    b.box(ink, 3, head + 1, 3, 1);
    b.dot(ink, 4, head + 2);
    if (bite || jumping) {
      b.oval('#632343', 5, head + 4, 2, 1.5);
      b.line(worm, 4, head + 5, 6, head + 5);
    } else b.stroke(ink, 1, 3, head + 3, 4, head + 4, 6, head + 3);
    if(parts.snout)rootNose(b,head,parts.snout,pose,bite||jumping);
    if (parts.tongue===2) pinkCurl(b,head,wiggle);
    else if (parts.tongue) {
      b.stroke(ink, 3, 5, head + 5, 9, head + 6, 11, head + 4);
      b.stroke('#f97897', 1, 5, head + 5, 9, head + 6, 11, head + 4);
    }
    if (parts.whisker===2) silkCurls(b,head,pose);
    else if (parts.whisker) {
      for (const dir of [-1, 1]) {
        const x = 4 + dir * 6;
        b.line(WHITE, x, head + 2, x + dir * 6, head);
        b.line(WHITE, x, head + 3, x + dir * 5, head + 5);
      }
    }
    b.ox -= snout - 4;
  }
  if (rear && parts.shell) {
    b.oval('#a14580', -1, y + 3, 6, 4);
    for (const x of [-4, -1, 2]) {
      b.oval('#f383b9', x, y + 3 - (x === -1 ? 1 : 0), 2, 3);
      b.dot('#ffcee1', x, y + 1);
    }
  }
  if (parts.shell===2) lotus(b,rear?-1:-12,rear?y+3:y);
  if (parts.glow===2) lights(b,head,pose,rear);
  else if (parts.glow) {
    b.oval('#176372', -7, head + 5, 3, 2);
    b.oval('#69f5ea', -7, head + 5, 2, 1);
    b.dot(WHITE, -8, head + 4);
  }
  if(parts.thread || parts.scale || parts.heel)lateCoat(b,parts,y,foot,rear,front,jumping);
  for (const side of front || bearing === 'north' ? [-1, 1] : [-1]) {
    const paw = side * (front ? 8 : bearing === 'north' ? 7 : 5) - foot;
    b.oval(ink, paw, y + 5, 2.2, 1.4);
    b.oval('#ffc26e', paw, y + 5, 1.5, 1);
  }
  b.outline(ink);
  return b.finish();
}

export function beeSprite(wing: number, carrying = false) {
  const b = new Brush(22, 24, 11, 17);
  const phase = wing % 4;
  // The smaller far wing trails the near wing by one beat.
  const fy = [-3, -6, -5, -3][phase], fx = [4, 2, 3, 5][phase];
  const ny = [-8, -5, -2, -5][phase], nx = [-3, -5, -6, -4][phase];
  b.line('#83b6df', 0, -2, fx, fy, 3);
  b.oval('#a2d4ed', fx, fy, 2, 2);
  b.line('#67c6df', 0, -2, nx, ny, 4);
  b.oval('#defbff', nx, ny, 2, 2);
  b.line('#c7f8f4', 0, -2, nx, ny);
  b.dot(WHITE, nx, ny - 1);
  b.stroke(ink, 1, 3,-2, 4,-5, 6,-6);
  b.dot(ink, 7, -6);

  b.oval('#bd593c', -1, 0, 5, 3);
  b.oval('#ffbb31', -1, -1, 5, 2);
  b.line('#532d46', -4, -2, -4, 2);
  b.line('#532d46', -1, -3, -2, 2, 2);
  b.oval('#ffd64e', 3, -1, 3, 3);
  b.oval('#261931', 4, -1, 1, 2);
  b.dot(WHITE, 4, -2);
  b.dot(WHITE, 1, -3);
  b.dot('#dc6c41', 6, 0);
  b.line(ink, 3, 2, 4, 3);
  if (carrying) {
    // Both feet hook the fruit, keeping it behind the dark, round eye.
    b.stroke(ink, 1, 1,1, 2,4, 0,5);
    b.stroke(ink, 1, -3,1, -6,3, -5,5);
    b.oval('#ff8d27', -5, 3, 1, 1);
    b.dot('#ffe765', -5, 2);
  } else {
    b.line(ink, -1, 2, -4, 3);
    b.oval('#f99127', -4, 3, 1, 1);
    b.dot('#ffeb63', -4, 2);
  }
  b.outline('#49273e');
  return b.finish();
}

export function portrait(parts: Build, part?: Part, pose = 1, form?:Family|null) {
  const out = sheet(60, 48);
  const p = out.getContext('2d')!;
  const next = { ...parts };
  if (part) next[part]++;
  if (part && next.crown) {
    for (let i = 0; i < next.crown; i++) {
      const side = i === 0 ? -1 : 1;
      const a = pose * Math.PI * .25 + i * Math.PI;
      const x = 30 + side * (20 + Math.sin(a) * 3);
      paint(p, beeSprite((pose + i) % 4), x, 17 + Math.cos(a) * 4, -side, 7);
    }
  }
  paint(p, rye(next,pose,false,false,false,false,'across',false,form), 31, 37, 1, 6);
  return out;
}

function legs(b: Brush, x: number, y: number, amount: number, phase: number, color: string) {
  for (const sign of [-1, 1]) {
    const u = x + sign * amount;
    b.line(ink, u, y - 1, u + sign * phase, y + 2, 3);
    b.line(color, u, y - 2, u + sign * phase, y + 1, 2);
    b.line(ink, u + sign * phase, y + 3, u + sign * phase + 2, y + 3);
  }
}
function predatorEye(b: Brush, x: number, y: number, glare: boolean) {
  b.oval(ink, x, y, 3, 2);
  b.box(glare ? '#ff6549' : '#fff9af', x - 1, y, 4, 2);
  b.line(ink, x + 1, y, x + 1, y + 1);
  b.line(ink, x - 3, y - 2, x + 2, y);
}
function spot(b: Brush, x: number, y: number, r: number) {
  b.oval(DARK, x, y, r + 1, r);
  b.oval(bright, x, y - 1, r);
  b.line(WHITE, x - 1, y - r, x, y - r);
}

export function creature(kind: Species, pose: number, glare: boolean, sleeping: boolean, action = 0) {
  if (kind === 'saw') return glintsaw(pose);
  if (kind === 'heron') return needlebill(pose,glare,sleeping,action);
  if (kind === 'stag') return stag(pose, glare, sleeping, action);
  const b = new Brush(88, 74, 44, 68);
  const step = [0, 1, 2, 1, 0, -1, -2, -1][pose];
  const t = Math.abs(step);
  const y = -9 - t + (glare ? 2 : sleeping ? 3 : 0);
  switch (kind) {
    case 'peep': {
      legs(b, 0, -4, 2, step, '#e6a246');
      b.poly('#325978', -4, y + 1, -10, y - 1, -8, y + 3, -11, y + 4, -5, y + 5);
      b.oval('#237998', 0, y + 2, 7, 6);
      b.oval('#52c6d2', 0, y + 1, 6, 6);
      b.oval('#9defe1', 1, y, 5, 5);
      b.oval('#fff3ba', 2, y + 3, 4, 3);
      b.oval('#2b84ad', -4, y + 3 - t, 3, 3);
      b.line('#5de4d2', -6, y + 2 - t, -3, y + 1 - t);
      b.poly('#88e3d1', 1, y - 3, -1, y - 7, -5, y - 7, -3, y - 5);
      b.line('#fff6c9', 0, y - 4, 3, y - 4);
      eye(b, 3, y, sleeping);
      b.poly('#e99b38', 5, y + 1, 9, y + 2, 5, y + 3);
      b.line(lemon, 6, y + 1, 7, y + 1);
      break;
    }
    case 'snail': {
      b.oval('#bd6e3e', 0, -2, 10, 2);
      b.oval('#ffca62', 0, -3, 9, 2);
      b.oval('#915041', -3, -8, 7, 7);
      b.oval('#eda543', -3, -9, 6, 6);
      b.oval('#ffd85d', -4, -10, 5, 4);
      b.stroke('#a75441', 2, -8, -8, -6, -11, -2, -11, 0, -8, -2, -6, -4, -6, -4, -8);
      b.line(WHITE, -6, -13, -4, -13);
      b.line('#98d667', 5, -4, 7, -7, 5);
      b.oval('#bcec84', 7, -7, 3, 3);
      b.line('#80ba5c', 6, -8, 5 + step, -13);
      b.line('#80ba5c', 9, -7, 10 + step, -12);
      b.oval(ink, 5 + step, -13, 1);
      b.oval(ink, 10 + step, -12, 1);
      b.line(ink, 7, -6, 8, -6);
      break;
    }
    case 'hare': {
      const z = action ? -10 : y - (sleeping ? 0 : t);
      // White dandelion haunches, green ear leaves and a cottontail behind the far leg.
      b.oval('#65974b', -9, z + 1, 4, 4);
      b.oval('#ebefad', -10, z, 3, 3);
      b.line(WHITE, -11, z - 2, -10, z - 2);
      b.oval('#7c743d', -3, z + 4, 7, 5);
      b.oval('#c1da71', -4, z + 3, 6, 5);
      b.oval('#f9eca1', 0, z + 5, 6, 3);
      b.oval('#fffad3', -5, z + 3, 4, 4);
      for (const dir of [-1, 1]) {
        const x = dir < 0 ? 1 : 6;
        const lean = dir * 3 - 2 - t;
        const tip = z - (sleeping ? 8 : 16) - dir * step;
        b.stroke('#285750', 4, x, z - 3, x + lean, tip + 4, x + lean + dir, tip);
        b.stroke('#85cc53', 3, x, z - 4, x + lean, tip + 4, x + lean + dir, tip + 1);
        b.line('#f3fa9c', x, z - 3, x + lean, tip + 3);
      }
      b.oval('#a8bf65', 4, z, 7, 6);
      b.oval('#fff5c6', 4, z + 1, 6, 5);
      b.oval(WHITE, 5, z + 2, 5, 3);
      b.line('#e8ed86', 0, z - 3, 6, z - 4);
      b.oval('#feac83', 2, z + 2, 2, 1);
      eye(b, 5, z, sleeping);
      b.dot('#80354e', 10, z + 1);
      b.dot('#593545', 8, z + 3);
      if (action) { footfall(b,action); break; }
      b.oval('#bc934b', -5 - step, -1, 4, 1.5);
      b.oval('#fff2bd', -5 - step, -2, 3, 1);
      b.oval(WHITE, 5 + step, -2 - t, 2, 1.4);
      break;
    }
    case 'ray': {
      const z = y + 1;
      b.stroke('#516190', 2, -3, z + 2, -12, z + 1, -17, z + step, -20, z - 2);
      b.line('#ffbcd9', -14, z + 1, -19, z - 2);
      b.oval('#ffffc4', -20, z - 2, 1);
      for (const side of [-1, 1]) {
        const tip = z + side * (8 - step * 2);
        b.poly('#45416f', 5, z + side * 2, -11, tip, -9, z, 1, z - side * 3);
        b.poly('#e778ae', 3, z + side * 2, -9, tip - side, -7, z);
        b.line('#ffbfcd', 1, z + side * 2, -8, tip - side);
      }
      b.oval('#4b477a', 1, z + 1, 10, 5);
      b.oval('#a46baf', 0, z, 9, 5);
      b.oval('#f59ebd', 1, z, 8, 4);
      b.oval('#fff3d4', 4, z + 2, 6, 3);
      b.oval('#fffce3', 7, z + 2, 4, 2);
      for (let i = -1; i <= 1; i++) {
        const x = -2 + i * 3;
        b.oval('#af3e84', x, z - 5 + Math.abs(i), 3, 4);
        b.oval('#ff80ae', x, z - 6 + Math.abs(i), 2, 3);
        b.dot('#ffeacc', x, z - 8 + Math.abs(i));
      }
      b.oval(GOLD, -2, z - 4, 3, 2);
      b.line(WHITE, -3, z - 5, -1, z - 5);
      eye(b, 6, z, sleeping);
      b.oval('#ff91a5', 3, z + 2, 2, 1);
      b.dot(ink, 10, z + 2);
      break;
    }
    case 'mole': {
      const z = y - 1;
      b.oval('#693541', -2, z + 1, 11, 8);
      for (let j = 0; j < 4; j++) {
        const x = -11 + j * 4;
        b.poly('#ac3f35', x, z - 3, x - 1, z - 8 - j % 2 * 2, x + 4, z - 7, x + 5, z - 2);
        b.line('#ffcf58', x, z - 6 - j % 2 * 2, x + 3, z - 4, 2);
        b.dot(WHITE, x, z - 7 - j % 2 * 2);
      }
      b.oval('#773c4a', 0, z + 2, 10, 7);
      b.oval('#a45a4a', 3, z, 8, 6);
      b.oval('#5e354b', 4, z - 1, 8, 4);
      b.oval('#d88052', 8, z + 2, 6, 3);
      b.oval('#412843', 12, z + 1, 3, 2);
      b.dot('#ffe892', 12, z);
      predatorEye(b, 5, z - 2, glare);
      for (const side of [-1, 1]) {
        const x = side * 7 - 1;
        const yy = z + 5 + side * step;
        b.oval('#54253c', x, yy, 5, 3);
        b.oval('#e66e37', x, yy - 1, 4, 2);
        for (let k = 0; k < 3; k++) {
          const xx = x + k * 3 - 1;
          b.poly('#ffc961', xx, yy, xx + 1, yy + 4, xx + 3, yy + 1);
          b.line('#fff6d9', xx, yy, xx + 1, yy + 2);
        }
      }
      break;
    }
    case 'bat': {
      const z = y;
      for (const dir of [-1, 1]) {
        const tip = z - 5 + dir + (sleeping ? 4 : step * 4);
        const p = dir * (sleeping ? 11 : 16);
        b.poly('#452d65', dir * 3, z + 5, p, tip + 7, p + dir * 4, tip - 5, p - dir * 2, tip - 2, dir * 3, z - 4);
        b.poly('#7541a5', dir * 4, z + 3, p - dir, tip + 4, p + dir * 2, tip - 2, dir * 8, z - 2);
        b.line('#f792bf', dir * 5, z, p + dir * 2, tip - 3, 2);
        b.oval('#db6bb4', dir * 10, z + 3 + step, 2);
        b.dot('#ffdc8d', dir * 10, z + 2 + step);
      }
      b.oval('#442459', 0, z, 6, 7);
      b.oval('#9c4c89', 1, z + 3, 4, 3);
      b.poly('#66358e', -5, z, -6, z - 10, 0, z - 6, 7, z - 9, 6, z);
      b.line('#d885df', -4, z - 8, -2, z - 5);
      b.line('#d885df', 5, z - 7, 3, z - 5);
      for (const x of [-2, 4]) {
        b.oval(ink, x, z, 2.5, 2.5);
        b.line(glare ? '#ff5247' : '#ffcb50', x - 1, z, x + 1, z, 2);
        b.dot(ink, x, z);
        b.line(ink, x - 2, z - 2, x + 1, z);
        b.line(WHITE, x, z + 3, x, z + 4);
      }
      b.dot('#fe8f9c', 1, z + 1);
      break;
    }
    case 'fox': {
      if (action) { cinderfox(b,action); break; }
      legs(b, 0, -4, 6, step, '#8b4557');
      b.poly('#a33250', -6, y - 2, -14, y - 2, -20, y - 7 - step, -19, y + 1, -13, y + 5, -6, y + 4);
      b.poly('#f16444', -6, y, -14, y - 1, -19, y - 5 - step, -14, y + 2);
      b.poly('#ffe996', -20, y - 7 - step, -15, y - 3, -18, y);
      b.oval('#942b4b', -2, y + 2, 9, 5);
      b.oval('#ea5440', -2, y, 8, 4);
      b.line('#ff9650', -6, y - 3, -1, y - 3);
      b.poly('#d94048', 0, y - 2, -1, y - 10, 6, y - 5, 11, y - 8, 11, y - 3, 14, y + 3, 7, y + 6, 1, y + 3);
      b.poly(SUN, 1, y - 3, 0, y - 8, 6, y - 4, 10, y - 7, 10, y - 2, 12, y + 1, 5, y - 1);
      b.poly(ink, 1, y - 7, 4, y - 4, 2, y - 3);
      b.poly('#ffdfac', -2, y + 1, 3, y + 2, 5, y + 1, 13, y + 2, 9, y + 5, 2, y + 6);
      predatorEye(b, 6, y - 1, glare);
      b.oval(ink, 13, y + 2, 1);
      b.line(ink, 8, y + 4, 12, y + 4);
      b.line(WHITE, 9, y + 4, 9, y + 6);
      break;
    }
    case 'newt': {
      if (action && action < 4) { riverWarning(b,action); break; }
      const color = '#199184';
      legs(b, 0, -4, 7, step, color);
      b.stroke('#0c574e', 5, -3, y + 3, -14, y + 4, -20, y + step, -23, y + step);
      b.stroke('#48c797', 2, -3, y + 2, -14, y + 3, -20, y + step, -23, y + step);
      for (let x = -11; x < 4; x += 4) b.poly('#ef5b55', x - 2, y + 1, x - 3, y - 4, x + 2, y);
      b.oval('#18536d', 0, y + 3, 10, 5);
      b.oval(color, 0, y + 2, 10, 5);
      b.oval('#38c5ab', 6, y, 7, 5);
      b.oval('#61d6ab', 10, y + 1, 6, 3);
      b.oval('#ffeca7', 8, y + 4, 7, 2);
      b.line(ink, 5, y + 2, 16, y + 2);
      for (let x = 6; x < 15; x += 3) b.line(WHITE, x, y + 2, x, y + 4);
      predatorEye(b, 6, y - 2, glare);
      b.dot(ink, 14, y);
      b.line('#a9ea73', -7, y + 1, -5, y);
      break;
    }
    case 'spitter': {
      legs(b, 0, -4, 4, step, '#764157');
      b.oval('#77325c', 0, y + 2, 6, 5);
      b.oval('#b766a2', 2, y + 1, 5, 4);
      b.oval(ink, 7, y + 3, 4, 3);
      b.oval('#ffa18d', 10, y + 3, 2, glare ? 4 : 2);
      b.oval(ink, 11, y + 3, 1);
      b.oval('#7a2c62', -1, y - 4, 9, 5);
      b.oval('#b44282', -1, y - 6, 7, 5);
      b.oval('#e769af', -1, y - 7, 6, 4);
      b.line('#ffb8d0', -3, y - 10, 0, y - 10);
      spot(b, -5, y - 6, 1);
      spot(b, 3, y - 7, 1);
      if (action) chargedPore(b,action,y);
      predatorEye(b, 3, y, glare);
      break;
    }
    case 'boar': {
      const z = y - 9;
      legs(b, 0, -6, 15, step, '#a7464d');
      b.oval(umber, -4, z, 23, 15);
      b.oval('#8d384a', -3, z - 3, 22, 14);
      b.oval('#b64c42', -3, z - 4, 21, 13);
      for (let i = 0; i < 6; i++) {
        const xx = -23 + i * 6;
        b.poly('#eb7344', xx, z - 6, xx - 4, z - 15 - i % 3 * 3, xx + 6, z - 10);
        b.line('#ffd571', xx - 3, z - 13 - i % 3 * 3, xx + 2, z - 9);
      }
      b.oval('#74334a', 14, z, 14, 13);
      b.poly('#bc474a', 7, z - 6, 3, z - 17, 17, z - 10, 24, z - 13, 26, z + 3, 18, z + 12, 8, z + 7);
      b.oval('#642840', 23, z + 5, 9, 6);
      b.oval('#f58770', 24, z + 4, 7, 5);
      b.oval(DARK, 22, z + 4, 1, 2);
      b.oval(DARK, 27, z + 4, 1, 2);
      b.poly('#ffc875', 12, z + 5, 6, z + 3, 7, z + 9, 14, z + 12, 21, z + 10, 23, z + 5, 15, z + 8);
      b.poly(WHITE, 15, z + 5, 17, z + 9, 11, z + 8, 7, z + 5, 8, z + 10, 16, z + 11, 20, z + 8, 19, z + 2);
      predatorEye(b, 18, z - 4, glare);
      b.stroke('#ffcb64', 2, 10, z - 8, 14, z - 8, 19, z - 6);
      for (let k = 0; k < 3; k++) {
        const xx = -18 + k * 7, yy = z - 13 - (k % 2) * 6;
        b.line(bright, xx, yy + 4, xx + 1, yy - 6, 3);
        b.oval('#9c244a', xx, yy - 6, 6, 3);
        b.oval('#ff5c3e', xx, yy - 8, 5, 3);
        b.line(WHITE, xx - 3, yy - 9, xx - 1, yy - 9);
      }
      break;
    }
    case 'owl': {
      const z = y - 13;
      if(action) launchWings(b,z,action);
      else for (const side of [-1, 1]) {
        const tip = z - 2 + step * 6;
        b.poly('#462f64', side * 11, z + 10, side * 27, tip + 13, side * 37, tip - 5, side * 22, tip - 2, side * 12, z - 7);
        for (let i = 0; i < 4; i++) {
          const yy = tip + 9 - 3 * i;
          b.poly(i % 2 ? '#7b64bd' : '#614896', side * 10, z + 5, side * (23 + i * 4), yy + 4, side * (25 + i * 4), yy - 3);
          b.line('#db95fb', side * (22 + i * 4), yy, side * (24 + i * 4), yy - 2);
        }
      }
      b.oval('#543970', 0, z, 16, 17);
      b.oval('#8565b0', 1, z, 15, 15);
      b.oval('#e3c3db', 2, z + 6, 10, 10);
      for (let s = -1; s <= 1; s += 2) {
        const xx = 2 + s * 8;
        b.poly('#634481', xx - s * 7, z - 10, xx + s * 9, z - 21, xx + s * 6, z - 3);
        b.oval('#e3c4f3', xx, z - 3, 8, 8);
        b.oval(ink, xx, z - 3, 6, 6);
        b.oval(glare ? '#ff5746' : '#ffc453', xx, z - 3, 4, 4);
        b.oval(ink, xx, z - 3, 2, 3);
        b.dot(WHITE, xx - 1, z - 5);
        b.stroke('#c694fb', 3, xx + s * 9, z - 12, xx - s * 6, z - 7);
        b.oval('#f79854', xx, z + 15, 3, 2);
      }
      b.poly('#ff794b', -1, z, 5, z, 2, z + 6);
      b.line('#ffeb8d', -1, z, 4, z);
      break;
    }
    case 'toad': {
      const z = y - 8;
      b.oval('#155564', 0, z + 4, 25, 13);
      b.oval('#267565', 0, z, 25, 14);
      b.oval('#54b568', 0, z - 4, 22, 11);
      for (const side of [-1, 1]) {
        b.oval('#174d50', side * 15, z - 11, 9, 9);
        b.oval('#70c66c', side * 15, z - 12, 8, 8);
        b.oval('#fbda71', side * 15 + 2, z - 11, 6, 5);
        b.oval(ink, side * 15 + 2, z - 11, 5, glare ? 3 : 1);
        b.dot(WHITE, side * 15, z - 13);
        b.oval('#215567', side * 21, z + 9, 9, 6);
        b.oval('#75c864', side * 21, z + 7, 8, 5);
        b.line('#95cb72', side * 16, z + 10, side * 16, z + 15, 5);
        for (let i = 0; i < 3; i++) b.oval('#b7e978', side * (13 + i * 4), z + 16 - i % 2, 2, 2);
      }
      b.oval('#d5e786', 1, z + 7, 18, 8);
      if(action) throatSac(b,z,action);
      b.oval('#471f41', 2, z + 5, 18, glare ? 8 : 4);
      b.oval('#c54764', 2, z + (glare ? 10 : 7), 10, glare ? 3 : 1);
      if(action) {
        b.line('#408d62',24,z+11,21,z+15,3);
        for(let i=0;i<3;i++)b.oval('#b7e978',13+i*4,z+16-i%2,2,2);
      }
      for (let i = 0; i < 6; i++) b.poly(WHITE, -11 + i * 5, z + 2 - (glare ? 4 : 0), -8 + i * 5, z + 2 - (glare ? 4 : 0), -10 + i * 5, z + 5 - (glare ? 3 : 0));
      for (let i = 0; i < 5; i++) b.oval('#e3baff', Math.round(Math.cos(i * 1.257) * 5), z - 15 + Math.round(Math.sin(i * 1.257) * 4), 3, 3);
      b.oval('#ffcc4f', 0, z - 15, 3);
      break;
    }
  }
  b.outline(ink);
  return b.finish();
}

export function food(kind: Fruit['kind']) {
  const b = new Brush(24, 24, 12, 20);
  const [dark, mid, high] = {
    sun: ['#ad4435', '#ff9940', '#ffdf52'], rose: ['#982953', '#ff4279', '#ff9c9a'],
    moon: ['#bf6085', '#e8bbf5', '#fff6ac'], plum: ['#7a325d', '#c868cf', '#ff9ee2'],
    pear: ['#137a7e', '#3bd4b2', '#adfb92'],
  }[kind];
  if (kind === 'rose') {
    b.line('#356f49', 0, -9, -2, -15, 2);
    for (const dir of [-1, 1]) {
      b.poly('#2c855b', 0, -12, dir * 2, -16, dir * 7, -17, dir * 5, -13);
      b.line('#abec69', dir * 2, -14, dir * 5, -16);
    }
    b.poly(dark, 0, 1, -7, -6, -7, -10, -5, -12, -2, -12, 0, -10, 2, -12, 5, -12, 7, -10, 7, -6);
    b.poly(mid, 0, -1, -6, -7, -6, -10, -4, -11, -2, -11, 0, -9, 3, -11, 5, -11, 6, -9, 6, -7);
    b.line(high, -5, -9, -3, -10, 2);
    b.dot(WHITE, -4, -10);
    b.box(WHITE, -3, -7, 7, 2); b.box(WHITE, -1, -9, 2, 6);
    b.outline('#5a2347');
    return b.finish();
  }
  const r = kind === 'moon' ? 7 : 4;
  b.line('#58402f', 0, -2 * r + 2, 1, -2 * r - 2, 2);
  b.poly('#3d7b4a', 1, -2 * r, 2, -2 * r - 3, 5, -2 * r - 3, 4, -2 * r - 1);
  b.line('#b6e765', 2, -2 * r - 2, 4, -2 * r - 3);
  b.oval(dark, 0, -r, r, r);
  b.oval(mid, 0, -r - 1, r - .5, r - 1);
  b.oval(high, -1, -r - 2, r - 1.5, r - 2);
  b.line(WHITE, -2, -r - 2, -1, -r - 3);
  b.outline('#55304b');
  return b.finish();
}
