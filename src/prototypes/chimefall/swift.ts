import { DARK, R, line, poly, rect, sprite, type Ctx } from './ink.ts';
import type { Foundry } from './world.ts';

// A little red-capped swift divides its time between the flue and the gantry.
const head = [
  '....aa..',
  '...arr#.',
  '..#oppp#',
  '.#wp#pp#',
  '.#pwpp#o',
  '..#ww#..',
];
const plumage = { a:'#ffbf57', r:'#d44739', p:'#fdf2cf', w:'#acd5d1', o:'#ff8b40', '#':DARK };

function perch(c: Ctx, t: number) {
  const bob = R(Math.sin(t * 3.2) * .55);
  const peek = t % 5.9 < .4 ? 2 : 0;
  rect(c, '#c27746',-1,-2,1,2);
  rect(c, '#e7a85a',2,-2,1,2);
  rect(c, DARK,-2,0,3);
  rect(c, DARK,2,0,3);
  c.translate(0,bob);
  line(c,DARK,-2,-5,-8,-5+R(2*Math.sin(t*4)),2);
  line(c,'#47a2a4',-2,-5,-7,-5+R(2*Math.sin(t*4)));
  rect(c,DARK,-5,-7,9,5);
  rect(c,DARK,-3,-6,8,5);
  rect(c,'#bd5650',-3,-6,7,4);
  rect(c,'#fed384',0,-4,4,2);
  rect(c,'#397586',-5,-6,6,3);
  rect(c,'#76c7ba',-3,-6,4);
  sprite(c,head,plumage,-1+peek,-11+peek);
  if (t % 3.71 < .1) rect(c,'#fcdeb5',3+peek,-8+peek);
}

function fly(c: Ctx,t: number) {
  const wing = R(Math.sin(t * 23) * 6);
  poly(c, '#1d3353', [[-2,0],[-7,-wing-1],[-4,-wing+1],[1,-1]]);
  line(c,DARK,-2,0,-9,-2,2);
  line(c,DARK,-3,1,-9,3);
  rect(c,DARK,-4,-2,10,5);
  rect(c,'#f5d39b',-2,0,7,2);
  rect(c,'#df6041',1,-2,4,2);
  rect(c,'#ffdf7a',6,-1,2);
  poly(c,'#24576a',[[-4,0],[-4,-wing],[-2,-wing*1.5],[2,0]]);
  line(c,'#8fddd1',-2,-wing*1.5,2,0);
  rect(c,'#fcfcd1',4,-1);
}

export class Swift {
  private lastAge = -1;
  private tookOff = -30;
  private east = false;
  onTakeoff?: (x: number) => void;

  paint(c: Ctx, w: Foundry, t: number, reduced: boolean) {
    if (w.age < this.lastAge) {
      this.east = false;
      this.tookOff = -30;
    }
    if (!reduced && w.age - this.tookOff > 13 && (w.flare > .95 || (w.manualBlow && w.thump > .35))) {
      this.tookOff = w.age;
      this.onTakeoff?.(this.east ? 297 : 100);
      this.east = !this.east;
    }
    this.lastAge = w.age;
    const age = reduced ? 10 : w.age - this.tookOff;
    const flight = Math.min(1,age / 2.3);
    const ease = flight * flight * (3 - 2 * flight);
    const p = this.east ? ease : 1-ease;
    const x = 100 + 197 * p, y = 84 - 53 * p;
    const lift = Math.sin(flight * Math.PI) ** .72;
    c.save();
    if (flight === 1) {
      c.translate(R(x),R(y)-1);
      c.scale(this.east ? -1 : 1,1);
      perch(c,t);
    } else {
      c.translate(R(x),R(y - 5 - lift * (31 + Math.cos(t * 4.8) * 5)));
      c.scale(this.east ? 1 : -1,1);
      fly(c,t);
    }
    c.restore();
    if (age < 2.6) {
      const x0 = this.east ? 100 : 297;
      const xx = x0 - age * 12 + Math.sin(age*9) * 3, yy = (this.east ? 79 : 28) + age * 20;
      c.globalAlpha = 1 - age / 2.6;
      rect(c,'#ffedbc',xx,yy,2,1);
      rect(c,'#ea9657',xx+1,yy-1);
      c.globalAlpha=1;
    }
  }
}
