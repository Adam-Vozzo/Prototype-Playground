/** The strings come into the court through two soundboards. From
 * the door you see their mouths on either side of the judge. */
import { beam, deco, timber, tube, type Mason, type P } from './office';

const ebony = deco({ ...timber, tint: 0x251c34, glow: 0.12 });
const bronze = deco({ tex: 'bellmetal', tint: 0xbc813d, glow: 0.32 });
const gold = deco({ tex: 'bellmetal', tint: 0xffcf78, glow: 0.59 });
const wire = deco({ tex: 'twist', tint: 0xcea760, glow: 0.45 });

function rose(m: Mason) {
  // The boards are oblique to the door. The long axis follows the
  // wall so that both rims appear round from the last stair.
  const p = (a: number, r: number, z: number): P => [Math.sin(a) * r * 0.84, 8.27 + Math.cos(a) * r * 0.61, z];
  const step = Math.PI / 32;
  // Paired ribs divide a folded damper the colour of peacock feathers.
  for (let i = 0; i < 64; i++) {
    const a = i * step, b = a + step;
    const fold = (i: number) => i % 2 ? 0.54 : 0.16;
    // Light passes through the thin outer ends of each pleat. The
    // pairs of scallops measure out eight beats around the dark throat.
    const edge = (j: number) => 6.2 + 2.1 * Math.cos(j * Math.PI / 4);
    const lip = (j: number, d: number) => p(j * step, edge(j) + d, 0.77 + (fold(j) - 0.77) * (edge(j) + d - 1.8) / 8.2);
    const dark = deco({ tex: 'wool', double: true, tint: i % 2 ? 0x123588 : 0x166bc4, glow: 0.86 });
    const sky = deco({ double: true, tint: i % 2 ? 0x187ac8 : 0x46d8ff, glow: 0.97 });
    m.quad(p(a, 1.8, 0.77), p(b, 1.8, 0.77), lip(i + 1, 0), lip(i, 0), dark);
    m.quad(lip(i, 0), lip(i + 1, 0), lip(i + 1, 0.32), lip(i, 0.32), { ...sky, tint: 0xa6f5ff });
    m.quad(lip(i, 0.32), lip(i + 1, 0.32), p(b, 10, fold(i + 1)), p(a, 10, fold(i)), sky);
    if (!(i % 2)) m.bar(p(a, 1.65, 0.99), p(a, 9.8, 0.68), i % 4 ? 0.043 : 0.084, i % 4 ? bronze : gold, 6);
    if (i % 4 === 0) {
      m.bar(p(a, 9.8, 0.22), p(a, 9.8, 1.16), 0.21, bronze, 8);
      m.bar(p(a, 9.8, 1.1), p(a, 9.8, 1.26), 0.12, gold, 8);
    }
  }
  for (const [radius, z, thick] of [[10, 0.1, 0.41], [9.74, 0.64, 0.156], [8.82, 0.62, 0.109], [2.14, 0.84, 0.24], [1.51, 1.12, 0.077]])
    tube(m, Array.from({ length: 65 }, (_, i) => p(i * step, radius, z)), thick, thick > 0.3 ? ebony : gold, { n: 7, caps: false });
  // A dark throat and a substantial lip. Four hanks pass over the pegs at the crown.
  for (let i = 0; i < 32; i++) {
    const a = 2 * i * step, b = a + 2 * step;
    m.tri(p(a, 0, 0.9), p(b, 1.94, 0.9), p(a, 1.94, 0.9), ebony);
    m.quad(p(a, 1.94, 0.9), p(b, 1.94, 0.9), p(b, 1.94, 0), p(a, 1.94, 0), bronze);
  }
  for (const s of [-1, 1]) {
    for (const n of [3, 6]) for (let j = -2; j <= 2; j++) {
      const at = p(s * n * step, 9.8, 0.84);
      const x = at[0] + 0.105 * j;
      m.bar([x, at[1], at[2]], [x * 1.58, 31.7, 1.54], 0.049, wire, 5);
    }
    for (const x of [3.5, 6.2]) {
      m.box(s * x, 2.42, -0.107, 0.54, 29.12, 0.63, ebony);
      beam(m, [s * x, 2.65, 0.1], [s * x * 0.63, 4.3, 0.15], 0.47, 0.42, ebony);
    }
    beam(m, [s * 6.2, 2.54, 0], [s * 3.5, 2.54, 0], 0.4, 0.44, ebony);
  }
}

export function soundboards(m: Mason) {
  m.at(-22.48, 0, 6.4, Math.PI / 2, () => rose(m));
  m.at(-7.4, 0, 22.01, Math.PI, () => rose(m));
  // Return the lower voices behind the empty stalls in the east.
  for (let i = -10; i <= 10; i++) {
    const z = 0.5 + i * 1.19, h = 9 + 7 * Math.abs(i / 10) ** 1.4;
    m.bar([22.34, 4.14, z], [22.34, 31.61, z], 0.056, wire, 5);
    m.bar([22.34, h - 1.68, z], [22.34, h, z], 0.235, bronze, 8);
    for (const y of [h - 1.6, h - 0.17]) m.bar([22.34, y, z], [22.34, y + 0.12, z], 0.27, gold, 8);
  }
  m.lamp(-18.8, 9, 6.4, 0x38aeff, 14, 3.4);
  m.lamp(-7.4, 9, 18.5, 0x38aeff, 14, 3.4);
}

// The stalls are empty. Keep the bells above them lit and the wood dark.
export function choirShadow(m: Mason, build: () => void) {
  const quad = m.quad;
  const shadow = (coat: Parameters<Mason['quad']>[4]) => coat.tex === 'bellmetal' ? coat : { ...coat, tint: 0x392743, glow: 0.09 };
  m.quad = (a, b, c, d, coat, uv, soft) => quad.call(m, a, b, c, d, shadow(coat), uv, soft);
  try { build(); } finally { m.quad = quad; }
}


// Under the flight, a pair of graduated arches. The old stair rises
// exactly eighteen metres in fifty steps along the northern wall.
export function tribune(m: Mason) {
  const position = (u: number, y: number, z = -20.16): P => [5.6 - u, y, z];
  const soffit = (u: number) => u * 18 / 22 - 0.55;
  const stone = deco({ tex: 'washedoak', tint: 0x4d3853, double: true });
  const piers = [6.36, 13.74, 21.5];
  for (const u of piers) {
    m.box(5.6 - u, 0, -20.27, 0.61, soffit(u), 0.66, { ...timber, tint: 0x453247 }, 'b');
    m.box(5.6 - u, 0, -20.27, 0.84, 0.48, 0.9, ebony, 'b');
    m.box(5.6 - u, 0.44, -20.27, 0.86, 0.13, 0.93, bronze);
  }
  for (let j = 0; j < 2; j++) {
    const a = piers[j], b = piers[j + 1], base = soffit(a) - 1.82;
    const arch = (t: number, z: number): P => position(a + (b - a) * t, base + Math.sqrt(Math.max(0, 4 * t * (1 - t))) * 3.04, z);
    for (let i = 0; i < 24; i++) {
      const t = i / 24, v = (i + 1) / 24;
      const head = (t: number) => position(a + (b - a) * t, soffit(a + (b - a) * t) + 0.09);
      m.quad(arch(t, -20.16), arch(v, -20.16), head(v), head(t), stone);
      m.quad(arch(t, -20.16), arch(t, -20.57), arch(v, -20.57), arch(v, -20.16), stone);
    }
    tube(m, Array.from({ length: 25 }, (_, i) => arch(i / 24, -20.08)), 0.133, bronze, { n: 6 });
    m.lamp(5.6 - (a + b) / 2, base + 0.5, -22.33, 0x669fff, 6, 2.7);
  }
  // The bronze line returns into the post of the upper landing.
  for (let i = 0; i <= 10; i++) {
    const u = i * 2.2;
    m.bar(position(u, i * 1.8 + 0.22, -19.82), position(u, i * 1.8 + 1.16, -19.82), 0.072, bronze, 7);
    if (i) m.bar(position(u - 2.2, i * 1.8 - 0.69, -19.82), position(u, i * 1.8 + 1.11, -19.82), 0.065, gold, 7);
  }
  m.bar([-16.4, 18.94, -19.82], [-16.4, 19.14, -19.82], 0.14, bronze, 8);
  m.bar([-16.4, 19.08, -19.82], [-16.67, 19.08, -19.82], 0.075, bronze, 8);
}
