export interface Shape {
  kind: number;
  label: string;
  // Body ends, half width, floor return, axle centres and tyre radius.
  front: number;
  rear: number;
  w: number;
  sill: number;
  axles: number[];
  radius: number;
  // Glazing trapezoid in side view, front to rear.
  screen: number;
  brow: number;
  crown: number;
  hatch: number;
  waist: number;
  height: number;
  inset: number;
  nose: number;
  deck: number;
}

const base = {
  front:-2.2, rear:2.2, w:.90, sill:.175, axles:[-1.31,1.26], radius:.31,
  screen:-1.08, brow:-.41, crown:.80, hatch:1.53,
  waist:.915, height:1.44, inset:.168, nose:.795, deck:.889,
};

export const shapes: Shape[] = [
  { ...base, kind:0, label:'Liftback', axles:[-1.30,1.32],
    screen:-1.16, brow:-.39, crown:1.18, hatch:2.035, waist:.888, height:1.43, nose:.756, deck:.882 },
  { ...base, kind:1, label:'Sedan' },
  { ...base, kind:2, label:'Cab', screen:-1.16, brow:-.59, crown:.87, hatch:1.55,
    waist:.942, height:1.52, inset:.144, nose:.837, deck:.91 },
  { ...base, kind:3, label:'Estate', axles:[-1.30,1.28], radius:.32,
    screen:-1.11, brow:-.37, crown:1.61, hatch:2.04, waist:.925, height:1.51, inset:.156, deck:.919 },
  { kind:4, label:'Courier', front:-2.4, rear:2.4, w:.975, sill:.213, axles:[-1.53,1.45], radius:.34,
    screen:-2.05,brow:-1.39,crown:2.15,hatch:2.314,waist:1.115,height:2.11,inset:.107,nose:.94,deck:1.10 },
  { kind:5, label:'Box truck', front:-3.7, rear:-1.82, w:1.078, sill:.328, axles:[-2.71,1.93], radius:.43,
    screen:-3.543,brow:-3.28,crown:-2.00,hatch:-1.90,waist:1.32,height:2.57,inset:.091,nose:1.295,deck:1.30 },
];

export function lengthOf(s: Shape) {
  return s.kind===5?7.4:s.rear-s.front;
}
