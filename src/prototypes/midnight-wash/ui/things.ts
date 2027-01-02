import { Rng } from '../core/rng';
import { INK, sheet } from './paper';

type P = [number, number];
const RED = '#c8402c', GOLD = '#eab23c', BLUE = '#4f86c6', SEA = '#3f9aa0', GREEN = '#5c9a6c', GREY = '#a9afc2', DARK = '#3a4068', CREAM = '#fbf1d9', PINK = '#e58f8a', WOOD = '#b98352', ORANGE = '#e88445', GLASS = '#cfe2ee';

/** A felt tip, a box of paints and a page 100 by 72. */
class Pen {
  private r: Rng;
  constructor(private x: CanvasRenderingContext2D, seed: number) { this.r = new Rng(seed); x.lineCap = x.lineJoin = 'round'; }
  /** Fills whatever's been traced: thin in the light, pooled in the shade, then inked. */
  private done(p: Path2D, col: string, ink = 2.2): this {
    const { x, r } = this; x.save(); x.fillStyle = col; x.fill(p); x.clip(p); x.strokeStyle = 'rgba(27,33,69,.22)'; x.lineWidth = 6; x.stroke(p);
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? 'rgba(255,252,240,.2)' : 'rgba(27,33,69,.1)'; x.beginPath(); x.arc(r.range(10, 90), i % 2 ? r.range(4, 34) : r.range(36, 72), r.range(10, 22), 0, 7); x.fill(); }
    x.restore(); x.strokeStyle = INK; x.lineWidth = ink; x.stroke(p); return this;
  }
  /** A flat shape, corner by corner. */
  b(col: string, ...p: P[]): this { const g = new Path2D(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); return this.done(g, col); }
  o(col: string, a: number, b: number, rx: number, ry = rx, turn = 0): this { const g = new Path2D(); g.ellipse(a, b, rx, ry, turn, 0, 7); return this.done(g, col); }
  q(col: string, a: number, b: number, w: number, h: number, round = 3): this { const g = new Path2D(); g.roundRect(a, b, w, h, round); return this.done(g, col); }
  /** A curve through the points. */
  l(col: string, w: number, ...p: P[]): this {
    const x = this.x, n = p.length; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(...p[0]!); if (n === 2) x.lineTo(...p[1]!);
    for (let i = 1; i < n - 1; i++) { const [a, b] = p[i]!, [c, d] = p[i + 1]!, end = i === n - 2; x.quadraticCurveTo(a, b, end ? c : (a + c) / 2, end ? d : (b + d) / 2); } x.stroke(); return this;
  }
  /** The same with an ink line either side: a pipe, a cable, a scarf. */
  tube(col: string, w: number, ...p: P[]): this { return this.l(INK, w + 4, ...p).l(col, w, ...p); }
  s(w: number, ...p: P[]): this { const x = this.x; x.strokeStyle = INK; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); return this; }
  arcs(a: number, b: number, from: number, to: number, ...rs: number[]): this { const x = this.x; x.strokeStyle = INK; x.lineWidth = 2.2; for (const r of rs) { x.beginPath(); x.arc(a, b, r, from, to); x.stroke(); } return this; }
  drop(a: number, b: number, s = 1): this { const x = new Path2D(); x.moveTo(a, b - 8 * s); x.quadraticCurveTo(a + 7 * s, b + s, a, b + 5 * s); x.quadraticCurveTo(a - 7 * s, b + s, a, b - 8 * s); return this.done(x, BLUE, 1.6); }
  spark(a: number, b: number, s = 8, col = GOLD): this { const x = new Path2D(); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4, d = i % 2 ? s * 0.38 : s; x.lineTo(a + Math.sin(t) * d, b - Math.cos(t) * d); } x.closePath(); return this.done(x, col, 1.6); }
  tyre(col = DARK, cx = 50, cy = 36, r = 29): this { return this.o(col, cx, cy, r).o(CREAM, cx, cy, r * 0.5).o(GREY, cx, cy, r * 0.16); }
  /** Grooves round the edge of a tyre. */
  tread(n: number, col: string, w = 3, cx = 50, cy = 36, r0 = 19, r1 = 27): this { for (let i = 0; i < n; i++) { const t = (i / n) * 6.283, u = t + 0.16; this.l(col, w, [cx + Math.cos(t) * r0, cy + Math.sin(t) * r0], [cx + Math.cos(u) * r1, cy + Math.sin(u) * r1]); } return this; }
  /** A little brocade bag from a shrine, `left` of the page and standing on its bottom edge. `tall`: how many dots high it will be, so a small one is drawn with fewer, fatter lines and not shrunk. */
  omamori(left: number, tall: number): this {
    const { x } = this, big = tall > 84, ink = Math.max(2, 88 / tall); x.save(); x.translate(left, 0);
    // The cord: up through the finger loop, and the bow that says nobody's opened it.
    const loop = (a: number, b: number, c: number, d: number): P[] => [[25, 20], [a, b], [c, d], [25, 20]], cord: P[][] = [[[24, 20], [13, 4], [25, 1], [37, 4], [26, 20]], loop(3, 12, 8, 27), loop(47, 12, 42, 27)];
    const bag = new Path2D(); bag.moveTo(7, 32); bag.quadraticCurveTo(8, 28, 15, 21.5); bag.quadraticCurveTo(17, 19.5, 20, 19.5); bag.lineTo(30, 19.5); bag.quadraticCurveTo(33, 19.5, 35, 21.5); bag.quadraticCurveTo(42, 28, 43, 32); bag.lineTo(43.5, 66); bag.quadraticCurveTo(43, 70, 39, 70); bag.lineTo(11, 70); bag.quadraticCurveTo(7, 70, 6.5, 66); bag.closePath();
    x.save(); x.fillStyle = '#c93626'; x.fill(bag); x.clip(bag);
    if (big) { x.strokeStyle = 'rgba(255,204,110,.5)'; x.lineWidth = 1; for (let j = 0; j < 9; j++) for (let i = -1; i < 7; i++) { const a = 1 + i * 8.6 + (j % 2) * 4.3, b = 30 + j * 5.4; for (const r of [4.3, 2.4]) { x.beginPath(); x.arc(a, b + 3, r, Math.PI, 0); x.stroke(); } } } // waves, woven in gold
    const lit = x.createLinearGradient(5, 20, 44, 72); lit.addColorStop(0, 'rgba(255,150,100,.55)'); lit.addColorStop(0.4, 'rgba(255,150,100,0)'); lit.addColorStop(1, 'rgba(60,8,40,.5)'); x.fillStyle = lit; x.fillRect(0, 15, 50, 60);
    x.fillStyle = GOLD; x.fillRect(4, 29.5, 42, big ? 2.4 : 3.4); x.fillRect(4, 64, 42, big ? 2.4 : 3.4); x.restore();
    x.strokeStyle = INK; x.lineWidth = ink; x.stroke(bag);
    // What it's for, on its own slip.
    const slip = new Path2D(); slip.roundRect(16, 35, 18, 26, 1.5); x.fillStyle = '#fff4d8'; x.fill(slip); x.strokeStyle = big ? '#a8701c' : INK; x.lineWidth = big ? 1.5 : ink * 0.72; x.stroke(slip);
    if (big) { x.fillStyle = INK; x.font = '11.5px "MW Ink", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('御', 25, 42.5); x.fillText('守', 25, 54); } else this.l(INK, ink * 1.1, [25, 41], [25, 55]);
    for (const c of cord) this.l(INK, 2.6 + ink * 1.5, ...c); for (const c of cord) this.l('#fff7e2', 2.8, ...c); x.fillStyle = GOLD; x.beginPath(); x.ellipse(25, 20, 4.6, 3.8, 0, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = ink * 0.8; x.stroke();
    x.restore(); return this;
  }
  coil(col: string, a: number, top: number, n: number, w: number, gap: number): this { for (let i = 0; i < n; i++) this.tube(col, 4, [a - w, top + (i + 0.5) * gap], [a + w, top + i * gap]); return this; }
}

const THINGS: Record<string, (d: Pen) => unknown> = {
  cams: (d) => { d.q(GREY, 6, 32, 88, 9); for (const [x, y] of [[20, 30], [41, 42], [62, 29], [82, 42]] as P[]) d.o(ORANGE, x, y, 8, 14); },
  diesel: (d) => d.q(DARK, 22, 12, 10, 14).q(DARK, 38, 12, 10, 14).q(DARK, 54, 12, 10, 14).q(GREEN, 16, 24, 56, 38, 4).o(GREY, 76, 44, 15).o(DARK, 76, 44, 4).s(2, [24, 38], [54, 38]).s(2, [24, 48], [54, 48]),
  redpaint: (d) => d.tube(WOOD, 5, [58, 28], [86, 6]).q(GREY, 24, 24, 44, 40, 4).o(RED, 46, 24, 22, 7).l(RED, 7, [34, 28], [33, 40], [35, 46]),
  stroke: (d) => d.q(ORANGE, 45, 20, 10, 36, 3).q(GREY, 30, 4, 40, 22, 4).s(2, [30, 11], [70, 11]).s(2, [30, 16], [70, 16]).o(GREY, 50, 58, 12).o(CREAM, 50, 58, 5),
  lastbreath: (d) => d.q(CREAM, 38, 34, 24, 30, 3).s(2.5, [50, 34], [50, 27]).b(ORANGE, [50, 6], [58, 20], [50, 29], [42, 20]).b(GOLD, [50, 15], [54, 22], [50, 28], [46, 22]),
  raincarb: (d) => d.b(ORANGE, [26, 40], [20, 24], [44, 24], [40, 40]).b(ORANGE, [60, 40], [56, 24], [80, 24], [74, 40]).q(GREY, 24, 40, 52, 24, 4).drop(30, 12).drop(51, 14, 1.2).drop(72, 11),
  wired: (d) => d.s(3, [50, 56], [50, 67], [62, 67]).q(CREAM, 42, 6, 16, 26, 3).q(GREY, 36, 32, 28, 12, 2).q(GREY, 44, 44, 12, 14, 2).b(GOLD, [22, 14], [32, 14], [26, 28], [34, 28], [14, 54], [19, 35], [12, 35]).b(GOLD, [78, 14], [88, 14], [82, 28], [90, 28], [70, 54], [75, 35], [68, 35]),
  second: (d) => { for (const [x, c] of [[29, RED], [71, GREY]] as const) d.q(c, x - 2, 8, 20, 15, 2).o(c, x, 42, 20).o(DARK, x, 42, 8).arcs(x, 42, 3.4, 6, 14); },
  megaphone: (d) => d.q(GREY, 6, 30, 34, 12, 3).b(GREY, [38, 28], [80, 10], [80, 62], [38, 44]).o(DARK, 80, 36, 8, 26),
  radiator: (d) => { d.q(GOLD, 42, 5, 14, 9, 2).q(DARK, 14, 12, 72, 48, 4).q(GREY, 20, 19, 60, 34, 2); for (let x = 27; x < 78; x += 7) d.s(1.8, [x, 20], [x, 52]); },
  snorkel: (d) => d.tube(ORANGE, 8, [50, 60], [84, 66], [82, 34], [82, 7]).q(BLUE, 10, 24, 54, 30, 13).q(GLASS, 17, 30, 40, 18, 8),
  washers: (d) => { for (const [x, y] of [[28, 24], [64, 18], [42, 51], [78, 47]] as P[]) d.o(GREY, x, y, 15, 12).o(CREAM, x, y, 6, 5); },
  icebox: (d) => d.b(ORANGE, [44, 30], [28, 4], [46, 12], [62, 4], [58, 30]).q(BLUE, 14, 32, 72, 32, 4).q(CREAM, 10, 26, 80, 11, 3).spark(50, 51, 9, CREAM),
  screamer: (d) => d.tube(GREY, 13, [8, 56], [30, 58], [46, 32]).o(DARK, 48, 28, 9, 6, 0.9).arcs(52, 24, -1.5, 0.2, 18, 27, 36),
  whistle: (d) => d.q(RED, 40, 20, 48, 15, 3).o(RED, 36, 42, 21).o(DARK, 36, 42, 8).q(DARK, 56, 20, 9, 9, 1).arcs(36, 42, 3.4, 4.5, 28, 35),
  echobox: (d) => d.q(WOOD, 20, 8, 42, 56, 5).o(DARK, 41, 42, 15).o(GREY, 41, 42, 5).o(DARK, 41, 18, 5).arcs(58, 38, -0.8, 0.8, 16, 25, 34),
  fever: (d) => d.q(CREAM, 42, 4, 16, 50, 8).o(RED, 50, 55, 13).q(RED, 46, 18, 8, 34, 3).s(2, [64, 14], [72, 14]).s(2, [64, 24], [70, 24]).s(2, [64, 34], [72, 34]),
  bald: (d) => d.tyre().l('rgba(255,255,255,.6)', 4, [29, 24], [36, 13], [50, 11]),
  ribbed: (d) => d.tyre(DARK, 42).tread(18, GREY, 3, 42).drop(84, 20, 1.3).drop(86, 48),
  retread: (d) => d.tyre().tread(14, GOLD, 5),
  bricks: (d) => d.tyre(DARK, 50, 26, 23).q(RED, 14, 50, 34, 15, 2).q(ORANGE, 52, 50, 34, 15, 2),
  soft: (d) => d.o(PINK, 50, 38, 36, 27).o(CREAM, 50, 36, 15, 12).o(GREY, 50, 36, 5).l('rgba(255,255,255,.7)', 4, [25, 30], [32, 19], [45, 16]),
  chalk: (d) => d.tyre(DARK, 40).l('#fffdf5', 5, [17, 26], [23, 14], [38, 10]).l('#fffdf5', 5, [63, 48], [56, 58], [43, 62]).tube('#fffdf5', 7, [74, 60], [90, 34]),
  monsoon: (d) => d.tyre(SEA, 50, 30, 25).tread(10, CREAM, 3, 50, 30, 15, 22).l(BLUE, 7, [6, 62], [20, 52], [34, 62], [50, 70], [64, 60], [80, 52], [94, 62]),
  cut: (d) => d.coil(RED, 30, 10, 5, 15, 11).b(GREY, [54, 22], [94, 30], [93, 42], [54, 32]).s(2, [54, 32], [60, 36], [64, 33], [70, 39], [74, 35], [80, 41], [84, 37], [93, 42]),
  bigbrakes: (d) => d.o(GREY, 44, 36, 30).o(DARK, 44, 36, 11).tread(9, DARK, 3, 44, 36, 17, 21).b(RED, [62, 8], [86, 22], [86, 50], [62, 64], [57, 48], [64, 36], [57, 24]),
  rack: (d) => d.o(DARK, 50, 36, 31).o(CREAM, 50, 36, 23).b(DARK, [27, 30], [73, 30], [57, 42], [54, 59], [46, 59], [43, 42]).o(RED, 50, 37, 6),
  welded: (d) => d.o(GREY, 38, 38, 22).tread(14, INK, 5, 38, 38, 23, 29).o(DARK, 38, 38, 9).spark(76, 22, 17, ORANGE),
  swan: (d) => d.b(CREAM, [22, 46], [48, 34], [88, 24], [78, 50], [60, 62], [32, 60]).tube(CREAM, 8, [30, 50], [12, 34], [36, 24], [27, 12]).b(ORANGE, [22, 7], [9, 14], [22, 17]).l(BLUE, 4, [10, 66], [34, 61], [60, 69], [92, 64]),
  grindrail: (d) => d.q(DARK, 20, 24, 8, 42, 1).q(DARK, 74, 24, 8, 42, 1).q(GREY, 4, 28, 92, 10, 2).q(GREY, 4, 43, 92, 10, 2).spark(50, 32, 17, ORANGE).spark(68, 13, 7).spark(33, 12, 6),
  pendulum: (d) => d.q(WOOD, 24, 4, 52, 8, 2).s(2.6, [50, 12], [74, 46]).o(GOLD, 76, 50, 14).arcs(50, 12, 1.5, 2.4, 50),
  towbar: (d) => d.tube(RED, 6, [50, 40], [50, 56], [62, 66], [68, 50]).q(GREY, 6, 20, 88, 20, 5).q(GOLD, 18, 20, 12, 20, 0).q(GOLD, 44, 20, 12, 20, 0).q(GOLD, 70, 20, 12, 20, 0),
  speedtape: (d) => d.q(GREY, 44, 50, 50, 14, 1).o(GREY, 42, 36, 28).o(WOOD, 42, 36, 15).o(CREAM, 42, 36, 11),
  lacquer: (d) => d.q(DARK, 26, 22, 48, 42, 4).q(RED, 30, 36, 40, 18, 2).o(GOLD, 50, 22, 24, 7).spark(82, 14, 9).spark(16, 20, 6),
  longtail: (d) => d.b(BLUE, [4, 50], [8, 36], [30, 32], [44, 16], [62, 15], [96, 32], [96, 48], [90, 54], [6, 54]).b(GLASS, [36, 31], [46, 20], [60, 20], [70, 31]).o(DARK, 24, 54, 10).o(DARK, 64, 54, 10),
  /** Not a part: a door with a new weld across it. */
  weld: (d) => d.b('#d4583a', [20, 66], [18, 36], [38, 8], [78, 8], [80, 48], [62, 66]).b(GLASS, [26, 34], [42, 14], [72, 14], [72, 34]).l(DARK, 9, [20, 56], [36, 46], [50, 56], [74, 44]).l(GOLD, 4, [20, 56], [36, 46], [50, 56], [74, 44]).s(2.4, [84, 34], [92, 27]).s(2.4, [86, 44], [96, 44]).s(2.4, [84, 54], [91, 61]),
  paper: (d) => d.b(CREAM, [20, 64], [18, 34], [38, 8], [78, 8], [80, 46], [62, 64]).b(GLASS, [26, 34], [42, 14], [72, 14], [72, 34]).s(2, [60, 42], [71, 42]).b('#e6d6b2', [80, 46], [66, 48], [62, 64]),
  wing: (d) => d.q(DARK, 24, 26, 8, 36, 1).q(DARK, 68, 22, 8, 40, 1).b(RED, [6, 16], [94, 10], [92, 28], [8, 34]).b(DARK, [2, 10], [11, 10], [11, 40], [2, 40]).b(DARK, [89, 4], [98, 4], [98, 34], [89, 34]),
  plate: (d) => d.q(RED, 24, 18, 8, 48, 1).q(RED, 68, 18, 8, 48, 1).q(RED, 16, 29, 68, 7, 1).b(RED, [6, 7], [50, 13], [94, 7], [89, 20], [11, 20]),
  gold: (d) => d.q(BLUE, 16, 8, 68, 56, 6).l(GOLD, 5, [17, 20], [38, 30], [46, 24], [54, 40], [83, 46]).l(GOLD, 4, [46, 27], [56, 9]).l(GOLD, 4, [52, 36], [40, 63]),
  dodgem: (d) => d.s(3, [78, 40], [78, 6]).b(RED, [14, 50], [20, 36], [46, 34], [52, 22], [66, 24], [86, 34], [88, 50]).q(DARK, 6, 48, 88, 14, 7).o(GOLD, 24, 42, 5).spark(78, 9, 8),
  dice: (d) => { d.s(2.4, [34, 22], [50, 4], [68, 28]).q(CREAM, 14, 20, 36, 36, 6).q(PINK, 54, 30, 36, 36, 6); for (const [x, y] of [[23, 29], [41, 47], [32, 38], [63, 39], [81, 57], [81, 39], [63, 57]] as P[]) d.o(INK, x, y, 2.4); },
  coffee: (d) => d.q(RED, 32, 12, 36, 54, 5).q(CREAM, 32, 28, 36, 21, 0).o(GREY, 50, 12, 18, 5).b(WOOD, [50, 31], [57, 38], [50, 46], [43, 38]).l(INK, 2.2, [78, 24], [84, 15], [77, 6]),
  cat: (d) => d.tube(CREAM, 9, [66, 50], [82, 34], [78, 16]).o(CREAM, 50, 52, 21, 17).b(CREAM, [33, 24], [32, 3], [47, 14]).b(CREAM, [67, 24], [68, 3], [53, 14]).o(CREAM, 50, 28, 20, 16).tube(RED, 3, [36, 42], [50, 47], [64, 42]).o(GOLD, 50, 49, 4).o(INK, 42, 28, 1.6).o(INK, 58, 28, 1.6).l(INK, 2, [45, 34], [50, 38], [55, 34]),
  grudge: (d) => d.b(CREAM, [20, 8], [82, 13], [78, 64], [16, 59]).l(RED, 5, [32, 20], [66, 44]).l(RED, 5, [66, 20], [32, 44]).l(INK, 2.2, [28, 54], [40, 50], [52, 57], [66, 52]),
  badge: (d) => d.b(DARK, [50, 4], [80, 13], [76, 48], [50, 69], [24, 48], [20, 13]).spark(50, 35, 20),
  umbrella: (d) => d.tube(WOOD, 3, [50, 30], [50, 56], [58, 70], [64, 56]).b(SEA, [8, 38], [18, 18], [50, 6], [82, 18], [92, 38], [72, 32], [50, 38], [28, 32]).s(2, [50, 6], [50, 37]).s(2, [50, 6], [28, 31]).s(2, [50, 6], [72, 31]),
  stetho: (d) => d.tube(DARK, 5, [28, 6], [28, 44], [47, 46], [66, 44], [66, 6]).tube(DARK, 5, [47, 44], [47, 64], [76, 68], [80, 46]).o(GREY, 80, 40, 11).o(CREAM, 80, 40, 5),
  tape: (d) => d.q(DARK, 12, 10, 76, 52, 5).q(ORANGE, 20, 17, 60, 26, 2).o(CREAM, 35, 30, 8).o(CREAM, 65, 30, 8).b(GREY, [30, 62], [34, 49], [66, 49], [70, 62]),
  mirror: (d) => d.s(3.6, [50, 24], [50, 8], [62, 5]).q(DARK, 6, 20, 88, 34, 14).q(GLASS, 13, 26, 74, 22, 9).o(GOLD, 41, 38, 4.5).o(GOLD, 57, 38, 4.5),
  fork: (d) => d.tube(GREY, 6, [40, 7], [40, 38], [50, 42]).tube(GREY, 6, [60, 7], [60, 38], [50, 42]).tube(GREY, 6, [50, 42], [50, 66]).arcs(50, 16, -0.6, 0.6, 24, 33).arcs(50, 16, 2.55, 3.75, 24, 33),
  lighthouse: (d) => d.b('#ffe9a8', [40, 22], [3, 6], [3, 40]).b('#ffe9a8', [60, 22], [97, 6], [97, 40]).b(CREAM, [40, 30], [60, 30], [66, 67], [34, 67]).b(RED, [38, 41], [62, 41], [64, 54], [36, 54]).q(GOLD, 40, 14, 20, 17, 2).b(RED, [36, 14], [50, 3], [64, 14]),
  invoice: (d) => d.q(CREAM, 24, 5, 52, 62, 2).q(BLUE, 24, 5, 52, 10, 1).s(2, [33, 23], [67, 23]).s(2, [33, 31], [67, 31]).s(3, [42, 38], [50, 48], [58, 38]).s(3, [50, 48], [50, 62]).s(3, [43, 51], [57, 51]),
  wrongside: (d) => d.b(CREAM, [6, 14], [36, 7], [64, 16], [94, 7], [94, 57], [64, 65], [36, 57], [6, 63]).b('#bcd9b4', [36, 7], [64, 16], [64, 65], [36, 57]).l(RED, 4, [15, 50], [38, 18], [56, 54], [78, 30]).s(3.4, [76, 16], [90, 30]).s(3.4, [90, 16], [76, 30]),
  gloves: (d) => d.b('#fffdf5', [30, 64], [28, 38], [14, 27], [23, 20], [34, 29], [33, 8], [42, 6], [45, 25], [48, 4], [57, 4], [57, 25], [63, 8], [71, 10], [67, 32], [66, 64]).s(2, [30, 53], [66, 53]).o(RED, 48, 58, 2.4),
  starmap: (d) => { const s: P[] = [[22, 48], [36, 24], [56, 34], [78, 18], [70, 52]]; d.q(DARK, 6, 5, 88, 62, 5).l(CREAM, 1.8, s[0]!, s[1]!).l(CREAM, 1.8, s[1]!, s[2]!).l(CREAM, 1.8, s[2]!, s[3]!).l(CREAM, 1.8, s[2]!, s[4]!); s.forEach(([x, y], i) => d.spark(x, y, i === 3 ? 10 : 7)); },
  scarf: (d) => d.tube(RED, 12, [52, 34], [66, 54], [92, 50]).tube(RED, 12, [8, 24], [34, 6], [58, 36], [92, 20]).l(CREAM, 3, [74, 20], [77, 32]).l(CREAM, 3, [77, 44], [79, 57]).l(CREAM, 3, [20, 11], [25, 23]),
  // Only in the garage.
  coins: (d) => d.o(GOLD, 36, 54, 26, 10).o(GOLD, 36, 44, 26, 10).o(GOLD, 36, 34, 26, 10).o(CREAM, 36, 34, 9, 3.5).o(GOLD, 74, 40, 20).o(CREAM, 74, 40, 6),
  bottle: (d) => d.q(GREY, 42, 3, 16, 9, 2).q(DARK, 45, 11, 10, 7, 1).b(BLUE, [36, 18], [64, 18], [72, 28], [72, 68], [28, 68], [28, 28]).q(CREAM, 34, 36, 32, 20, 2).b(ORANGE, [50, 38], [57, 48], [50, 54], [43, 48]).spark(82, 16, 9, BLUE),
  parcel: (d) => d.b(WOOD, [18, 26], [50, 12], [84, 26], [50, 40]).b('#d9a566', [18, 26], [50, 40], [50, 68], [18, 52]).b('#b98045', [84, 26], [50, 40], [50, 68], [84, 52]).b(RED, [32, 20], [40, 16.5], [74, 30.5], [66, 34]).b(RED, [66, 34], [74, 30.5], [74, 42], [66, 45]),
  // What the kiosk and the forecourt have.
  patch: (d) => d.q(WOOD, 46, 28, 9, 40, 3).q(GREY, 28, 8, 44, 22, 4).q(DARK, 28, 8, 12, 22, 3).o(ORANGE, 78, 54, 13).o(CREAM, 78, 54, 6),
  full: (d) => d.b(RED, [6, 52], [12, 36], [32, 33], [44, 17], [64, 17], [76, 33], [94, 38], [94, 54]).b(GLASS, [38, 32], [47, 21], [60, 21], [68, 32]).o(DARK, 28, 54, 10).o(DARK, 74, 54, 10).spark(84, 15, 10).spark(18, 18, 7),
  coolant: (d) => d.q(RED, 40, 4, 16, 11, 2).b(BLUE, [32, 16], [64, 16], [74, 28], [74, 67], [26, 67], [26, 28]).q(CREAM, 32, 36, 36, 20, 2).spark(50, 46, 9, BLUE),
  espresso: (d) => d.tube(CREAM, 5, [66, 34], [86, 34], [80, 52], [62, 52]).b(CREAM, [24, 26], [70, 26], [64, 62], [30, 62]).o(WOOD, 47, 26, 23, 6).l(INK, 2.2, [38, 17], [32, 11], [40, 4]).l(INK, 2.2, [54, 17], [48, 11], [56, 4]),
  rumour: (d) => d.b(CREAM, [8, 8], [70, 8], [70, 42], [34, 42], [22, 56], [22, 42], [8, 42]).q(RED, 30, 15, 18, 20, 1).b(GOLD, [50, 50], [88, 50], [88, 68], [50, 68]).l(INK, 2.4, [57, 59], [70, 59], [81, 59]),
  more: (d) => d.q(CREAM, 8, 12, 60, 44, 4).b(CREAM, [68, 24], [84, 24], [94, 40], [94, 56], [68, 56]).b(GLASS, [72, 28], [82, 28], [89, 40], [72, 40]).q(WOOD, 14, 30, 20, 20, 1).q(ORANGE, 36, 36, 16, 14, 1).o(DARK, 26, 58, 9).o(DARK, 78, 58, 9),
};

/** A part, the way you'd draw it for somebody over coffee. Decoration: its name is always written next to it. */
export function partSketch(id: string, width: number): HTMLCanvasElement {
  const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), [c, x] = sheet(width * dpr, width * 0.72 * dpr); x.scale((width * dpr) / 100, (width * dpr) / 100);
  const d = new Pen(x, id.length * 31 + id.charCodeAt(0)); if (id === 'charm') d.omamori(25, width * 0.72); else THINGS[id]?.(d); c.style.width = `${width}px`; c.style.height = `${width * 0.72}px`; c.className = 'mw-thing'; c.setAttribute('aria-hidden', 'true'); return c;
}
/** The charm by itself, `tall` CSS pixels high and seven tenths as wide, drawn for that size: crisp beside a number, woven and lettered when it's big. */
export function charmSketch(tall: number): HTMLCanvasElement {
  const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), k = (tall * dpr) / 72, [c, x] = sheet(50 * k, tall * dpr); x.scale(k, k);
  new Pen(x, 7).omamori(0, tall); c.style.width = `${(tall * 50) / 72}px`; c.style.height = `${tall}px`; c.className = 'mw-thing'; c.setAttribute('aria-hidden', 'true'); return c;
}
