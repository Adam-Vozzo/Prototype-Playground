/** What moves in the Roll besides the people in it: the press, the dance, the lists, the first cloth, and the wheel that lets the beam go round by one tooth. */
import * as T from 'three';
import { known as inBook, recipe, sheet } from '../../../look/paint';
import type { Coat, P } from '../../kits/line';
import { beam, tau, tube } from '../../kits/line';
import type { Mark, P3, Room } from '../../types';
import { NIPS, onBelt } from './presser';
import { woven, type Crowd } from './woven';

/** A mark in the room's own numbers. */
export function local(r: Room, m: Mark): P3 {
  const o = r.p(0, 0, 0);
  return [m.at.x - o.x, m.at.y - o.y, m.at.z - o.z];
}
const loose = (tex: string, tint = 0xffffff, more: Coat = {}): Coat => ({ tex: tex as Coat['tex'], tint, solid: false, cell: 99, ...more });
/** Something drawn by hand on a sheet of its own, laid on a quad: wide, high, standing on y 0, facing south. */
const picture = (r: Room, name: string, w: number, h: number, u: [number, number] = [0, 1], x = 0, y = 0, z = 0) =>
  r.m.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], loose(name, 0xffffff, { double: true }), [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]]);

/* ---------- the press ---------- */

const STROKE = 3.3,
  /** Up, a shiver, down, held, up again: seconds from the start of a stroke. */
  UP = 1.25,
  SHIVER = 0.55,
  DROP = 0.3,
  HELD = 0.62;
/**
 * A roller as thick as a barrel, on a yoke, that comes down on the cloth and lifts. One can always see it think: the cloth where it is going to land is scorched, between
 * two bars, and that begins to glow; then it shivers and blows steam at both ends; then it comes. Its foot stays high enough to lie down under, which is a way through as well.
 */
export function press(r: Room, at: Mark, turn: number, nip: number) {
  const { game: g, m } = r,
    R = 0.85,
    LOW = 0.62,
    HIGH = 3.3,
    [x, y, z] = local(r, at),
    part = m.part(() => {
      tube(m, [[-3.3, R, 0], [3.3, R, 0]], R, { tex: 'plateiron', tint: 0xf08850, solid: 'metal', cell: 3 }, { n: 16 });
      for (const e of [-2.2, 0, 2.2]) tube(m, [[e - 0.06, R, 0], [e + 0.06, R, 0]], R + 0.03, { tex: 'plain', tint: 0xffd8a0, solid: false, cell: 99 }, { n: 16, caps: false });
      for (const s of [-1, 1]) {
        tube(m, [[s * 3.3, R, 0], [s * 3.62, R, 0]], R * 1.12, { tex: 'plateiron', tint: 0x7c4030, solid: 'metal', cell: 2 }, { n: 16 });
        m.box(s * 3.72, R, 0, 0.24, nip === 2 ? 3.6 : 6.5, 0.4, { tex: 'plateiron', tint: 0x9c5038, solid: 'metal', cell: 3 });
      }
    }, true),
    { belt, t: mid } = NIPS[nip],
    // As long as it is dangerous, along the cloth.
    half = (R + 0.4) / Math.abs(onBelt(belt, 1, 0)[2] - onBelt(belt, 0, 0)[2]),
    scorch = m.part(() => {
      // The warning is woven into the street. Leave the lane visible between
      // pairs of hot stitches, all the way through the nip, even when cold.
      const stitch = (x: number, t: number, width: number, length: number, bend: number, tint: number) => {
        const at = (u: number, v: number) => onBelt(belt, mid + half * (t + v * length + u * bend), x + u * width, 0.034);
        m.quad(at(0, 0), at(1, 0), at(1, 1), at(0, 1), loose('worsted', tint, { glow: 0.12, double: true }));
      };
      for (const side of [-1, 1]) {
        for (let j = -5; j <= 5; j++)
          stitch(0.92 * side, j * 0.17 - 0.06, 0.17 * side, 0.12, 0.05, 0xff832a);
        for (const end of [-1, 1]) {
          for (let j = 0; j < 8; j++)
            stitch(side * (0.035 + j * 0.39), 0.96 * end, 0.29 * side, -0.09 * end, -0.1 * end, 0xffc65c);
          stitch(0, 0.57 * end, side * 0.39, -0.09 * end, 0.16 * end, 0xff8228);
        }
      }
      // And upright at both ends of it, where one sees it from down the cloth: two irons on the frame, that go from black to yellow.
      for (const s of [-1, 1]) {
        const [px, py, pz] = onBelt(belt, mid, s * 3.36);
        m.box(px, py - 0.2, pz, 0.22, 2.7, 0.5, loose('plain', 0xff8420, { glow: 0.03 }));
        for (const e of [0.35, 1.2, 2.05]) m.box(px, py + e, pz, 0.3, 0.12, 0.6, loose('plain', 0xffd890, { glow: 0.03 }));
      }
    });
  m.place(part, x, y, z);
  m.place(scorch, 0, 0, 0);
  const base = part.node.position.y;
  let t = turn * STROKE,
    hit = false;
  part.node.position.y = base + HIGH;
  r.every((dt) => {
    const was = t;
    t = (t + dt) % STROKE;
    let h = HIGH;
    if (t < UP) h = HIGH;
    else if (t < UP + SHIVER) h = HIGH + Math.sin(t * 60) * 0.035 + 0.12;
    else if (t < UP + SHIVER + DROP) h = HIGH + (LOW - HIGH) * ((t - UP - SHIVER) / DROP) ** 2;
    else if (t < UP + SHIVER + DROP + HELD) h = LOW;
    else {
      const u = (t - UP - SHIVER - DROP - HELD) / (STROKE - UP - SHIVER - DROP - HELD);
      h = LOW + (HIGH - LOW) * u * u * (3 - 2 * u);
    }
    part.node.position.y = base + h;
    // It heats for more than a second and a half before it comes, and cools while it goes up.
    const down = UP + SHIVER + DROP,
      heat = t < down ? Math.max(0, Math.min(1, (t - UP + 0.8) / 1.2)) : Math.max(0, 1 - (t - down) / 1.1);
    part.node.userData.heat = heat;
    scorch.skin.uniforms.uLift.value = 0.16 + 2.6 * heat * heat;
    part.skin.uniforms.uLift.value = 0.5 + 1.2 * heat * heat;
    const passed = (q: number) => was < q && t >= q;
    if (passed(UP)) {
      g.sound.play('chain', at.at, { gain: 0.35, pitch: 0.8 });
      for (const s of [-1, 1]) g.fx.burst('steam', r.p(x + s * 3.4, y + HIGH + 0.4, z), { count: 5, size: 0.9 });
    }
    if (passed(UP + SHIVER)) hit = false;
    if (passed(UP + SHIVER + DROP)) {
      g.sound.play('steam', at.at, { gain: 0.8 });
      g.sound.play('land-hard', at.at, { gain: 0.6, pitch: 0.7 });
      g.shake(0.12, at.at);
      for (const s of [-1, 1]) g.fx.burst('dust', r.p(x + s * 2, y + 0.4, z), { count: 7, speed: 2.2, color: 0xf6ead8 });
      for (const s of [-1, 1]) g.fx.burst('steam', r.p(x + s * 3.2, y + 0.5, z), { count: 6, size: 1.3 });
    }
    // Whoever stands under it is flattened, a little, and put out on the side they were nearer; and it is an iron, so running into it while it is down is no better.
    if (hit || t < UP + SHIVER || t > UP + SHIVER + DROP + HELD) return;
    const p = g.player.pos,
      dx = p.x - at.at.x,
      dz = p.z - at.at.z,
      foot = base + h - p.y;
    if (Math.abs(dx) > 3.5 || Math.abs(dz) > R + 0.3 || foot > 1.35 || foot < -0.6 || g.player.move === 'slide') return;
    hit = true;
    const s = Math.sign(dz) || 1;
    g.player.hurt({ kind: 'slam', damage: 1, from: null, at: p.clone(), dir: new T.Vector3(0, 0.2, s).normalize(), knock: 9 }, g);
  });
}

/* ---------- the dance ---------- */

/**
 * Two lines of six, and one place too many. When nobody looks they all move up one, and the empty place with them. Be in it when they do, and you have been
 * danced one place up the room; at the top somebody is waiting. They are paper as dancers go, but the floor knows the tune.
 */
export function dance(r: Room, places: Mark[], won: () => void): Crowd {
  const { game: g } = r,
    n = places.length,
    // Up the one line and down the other, as sets go, and so the marks are made: 0 is the bottom of the first line, and the gap begins there.
    line = places,
    top = n / 2 - 1,
    crowd = woven(r, line.slice(1).map((q, i) => ({ at: q.at, yaw: q.yaw, act: 'dance' as const, kind: (i * 3) % 8, size: 1.02 }))),
    at = crowd.all.map((_, i) => i + 1);
  let gap = 0,
    unseen = 0,
    danced = r.get('danced') ? 99 : 0,
    t = 0,
    ring = 0;
  // Where the empty place is: two footprints in gilt on the floor, and the floor dark round them, or the rose would shout them down.
  const print = r.m.part(() => {
    const on = (i: number, R: number, y: number): P => [Math.sin((i / 18) * tau) * R, y, Math.cos((i / 18) * tau) * R];
    for (let i = 0; i < 18; i++) r.m.tri([0, 0, 0], on(i, 1.5, 0), on(i + 1, 1.5, 0), loose('plain', 0x180c14));
    for (const s of [-1, 1]) r.m.box(s * 0.22, 0, 0, 0.2, 0.02, 0.5, loose('plain', 0xf0c868, { glow: 0.55 }));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * tau;
      r.m.box(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9, 0.16, 0.02, 0.16, loose('plain', 0xf0c868, { glow: 0.45 }));
    }
  });
  const stand = () => {
    const [x, y, z] = local(r, line[gap]);
    r.m.place(print, x, y + 0.012, z, line[gap].yaw);
  };
  stand();
  /** Everybody goes on to the next place but one that is free: the one behind the gap steps into it, and so on down the line. */
  const move = (nobody: boolean) => {
    const you = g.player.pos.distanceTo(line[gap].at) < 1.7;
    gap = (gap + 1) % n;
    const from = at.map((q) => q);
    from.forEach((q, i) => {
      // Whoever stood where the gap now is goes back into the place it left: to the eye, the set has moved up one.
      if (q === gap) at[i] = (gap + n - 1) % n;
      crowd.put(crowd.all[i], line[at[i]].at, line[at[i]].yaw);
    });
    stand();
    g.sound.play('step-cloth', line[gap].at, { gain: 0.5, pitch: 0.8 });
    if (nobody || danced > 50) return;
    if (!you) return void (danced = gap === 0 ? 0 : danced);
    danced++;
    ring = 1;
    g.sound.play('bell-mid', line[gap].at, { gain: 0.45, pitch: [1, 1.125, 1.25, 1.5, 1.667, 2][Math.min(5, danced)] });
    g.fx.burst('ring', line[gap].at.clone().setY(line[gap].at.y + 0.1), { size: 2, color: 0xf0c868 });
    if (gap >= top || danced >= top) {
      danced = 99;
      r.set('danced');
      g.sound.play('chorister.sing', line[top].at, { gain: 0.6 });
      won();
    }
  };
  r.every((dt) => {
    t += dt;
    ring = Math.max(0, ring - dt);
    const lens = !!g.player.lens,
      seen = crowd.all.filter((o) => crowd.seen(o)).length;
    // With three or fewer of them in sight they think it safe. Through the Lens they keep time, and nobody is asked.
    unseen = lens || seen <= 3 ? unseen + dt : 0;
    if (unseen > (lens ? 1.5 : 0.7)) {
      unseen = lens ? 0 : -0.5;
      move(lens);
    }
    print.node.position.y = line[gap].at.y + 0.012 + Math.sin(t * 2) * 0.006;
  });
  crowd.gap = () => line[gap].at;
  crowd.won = () => danced > 50;
  return crowd;
}

/* ---------- the lists ---------- */

/** What each says. '+': goes on from the line above it. The first and the last also say what the whole of it is a list of. */
const LISTS = [
    ['THE FIRST', 'none', 'It was', '+only', '+small'],
    ['THE SECOND', 'Rag', 'Tuft', 'Odd', '+Length'],
    ['THE THIRD', 'Bit'],
    ['THE FOURTH', 'Shoddy', '+& Mungo', 'not to', '+be parted'],
    ['THE FIFTH', 'Wisp'],
    ['THE SIXTH', 'Bit', '+again', 'another', '+one'],
    ['THE SEVENTH', 'Oddment'],
    ['THE EIGHTH', 'a boy', '+who would', '+not say'],
    ['THE NINTH', 'a bell', 'under it', '+somebody'],
    ['THE TENTH', 'Ravel'],
  ],
  /** How wide each is on the sheet. The last is wider: it is read from further off. */
  STRIP = 128,
  LAST = 192,
  SHEET = STRIP * 9 + LAST;
const inks = ['#5a201c', '#1e2c48', '#3a3814', '#5a201c', '#2c1c38', '#1e2c48', '#5a201c', '#3a3814', '#2c1c38', '#a01c14'];
/** From the ledges one can still make out the lines, but the individual stitches have run together.
 * The long ends disappear between successive folds above the pit. Nothing hangs in the aisles. */
function register(r: Room) {
  const width = 64, height = 576, count = 9;
  if (!inBook('oldends'))
    recipe('oldends', () =>
      sheet(count * width, height, (c, rand) => {
        for (let i = 0; i < count; i++) {
          const x = width * i;
          c.fillStyle = ['#c9b898', '#9a9490', '#ada9a1', '#bbae9e'][i % 4];
          c.fillRect(x, 0, width, height);
          c.fillStyle = '#504456';
          c.fillRect(x + 4, 0, 2, height);
          for (let y = 0; y < height; y += 6) c.fillRect(x + 8, y, 2, 3);
          for (let y = 6; y < height; y += 14) {
            if (rand() < 0.13) {
              c.fillRect(x + 13, y, 44, 1);
              continue;
            }
            const end = x + 34 + rand() * 24;
            for (let u = x + 14; u < end; u += 4) {
              if (rand() < 0.18) continue;
              const h = Math.round(rand() * 5) + 3;
              c.fillRect(u, y - h, 2, h);
              c.fillRect(u, y - 3, 4, 2);
            }
          }
          c.fillStyle = 'rgba(62,38,42,.14)';
          for (let y = 0; y < height; y += 3) c.fillRect(x, y, width, 1);
        }
      }),
    );
  const m = r.m, pages = m.part(() => {
    const end = (x: number, z: number, yaw: number, l: number, n: number, top: number) => {
      const phase = n * 3.7, w = 0.65 + 0.14 * Math.sin(phase), steps = Math.ceil(l * 1.4),
        edge = (i: number, side: number): P => {
          const t = i / steps, turn = 0.06 + 0.28 * Math.sin(phase + t * 5) * t;
          return [side * w * Math.cos(turn) + t * 0.18 * Math.sin(phase), top - l * t + side * 0.09 * t * Math.sin(phase), side * w * Math.sin(turn) + 0.22 * Math.sin(t * 7 + phase) + 0.7 * t ** 9];
        },
        u = ((n * 7) % count) / count, v = (i: number) => 0.996 - (i / steps) * l / 14;
      m.at(x, 0, z, yaw, () => {
        for (let i = 0; i < steps; i++)
          m.quad(edge(i + 1, -1), edge(i + 1, 1), edge(i, 1), edge(i, -1),
            loose('oldends', 0xd4d6ff, { double: true, glow: 0.05 + 0.1 * i / steps }),
            [[u, v(i + 1)], [u + 1 / count, v(i + 1)], [u + 1 / count, v(i)], [u, v(i)]]);
      });
    };
    for (let i = 0; i < 17; i++) {
      const x = i * 1.87 - 15, wave = Math.sin(i * 2.74);
      end(x, -7.35, 0, 8.2 + wave * 2.1 - Math.max(0, -x) * 0.28, i, 19.08);
      if (i < 15) end(x + 0.74, -5.25, 0, 5 + Math.cos(i * 1.37) * 2.3, i + 17, 19.42);
    }
    for (let i = 0; i < 6; i++) {
      end(17.4, i * 1.65 - 5.8, -Math.PI / 2, i < 4 ? 8 + 2.7 * Math.sin(i * 1.72) : 2.2, i + 37, 19.08);
      end(-17.4, i * 1.65 - 4, Math.PI / 2, 4.3 + 1.1 * Math.sin(i * 2.65), i + 43, 19.08);
    }
  });
  // The old ends wind back into the fold as the people take their places. Leave the ten lists to be read again.
  m.place(pages, 0, 0, 0);
  let wound = r.flag('#truth') ? 1 : 0;
  const lift = () => (pages.node.position.y = r.p(0, 8.6 * T.MathUtils.smoothstep(wound, 0, 1), 0).y);
  lift();
  if (!wound) r.every((dt) => {
    if (!r.flag('#truth') || wound === 1) return;
    wound = Math.min(1, wound + dt / 3.6);
    lift();
  });
}

/** Ten strips cut from the edges of ten cloths, each worked in its own hand. */
export function lists(r: Room, at: Mark[]) {
  register(r);
  if (!inBook('selvedges'))
    recipe('selvedges', () =>
      sheet(SHEET, 256, (c, rand) => {
        LISTS.forEach((text, i) => {
          const x = i * STRIP,
            wide = i === 9 ? LAST : STRIP,
            // Between the stitches down the one side and the cut on the other.
            [l, w] = [x + 21, wide - 21 - 9],
            font = (px: number) => (c.font = `bold ${px}px Georgia, serif`),
            fit = (lines: string[], px: number) => {
              while (px > 9 && lines.some((s) => (font(px), c.measureText(s).width > w - 4))) px--;
              return px;
            },
            line = (s: string, y: number, px: number, lean = 0.04) => {
              font(px);
              c.save();
              c.translate(l + w / 2, y);
              c.rotate((rand() - 0.5) * lean);
              c.fillText(s, 0, 0);
              // The small ones doubled, or the bar of an H falls between two stitches.
              c.lineWidth = px < 30 ? 1.3 : 0.4;
              c.strokeStyle = inks[i];
              c.strokeText(s, 0, 0);
              c.restore();
            },
            run = (y: number) => {
              for (let k = l + 4; k < l + w - 6; k += 8) c.fillRect(k, y, 5, 3);
            };
          c.fillStyle = ['#d8cbb0', '#cdbf9e', '#c9c0a8', '#d2c6a4', '#cabd9c', '#d6cab0', '#cfc09a', '#c8c0ac', '#d4c8a8', '#ece2c8'][i];
          c.fillRect(x, 0, wide, 256);
          // The selvedge itself, down one side, and the cut on the other.
          c.fillStyle = inks[i];
          c.fillRect(x + 6, 0, 4, 256);
          for (let y = 0; y < 256; y += 5) c.fillRect(x + 14, y, 3, 2);
          c.fillStyle = 'rgba(60,44,36,.35)';
          for (let y = 0; y < 256; y += 3) c.fillRect(x + wide - 6 + rand() * 6, y, 6, 3);
          c.fillStyle = inks[i];
          c.textAlign = 'center';
          const [head, ...rest] = text;
          if (i === 9) {
            // Oakum's sampler. The last row is still on the needle.
            for (let y = 6; y < 256; y += 12) for (const col of [x + 3, x + wide - 12]) {
              c.fillStyle = '#682533';
              c.fillRect(col, y, 10, 4);
              c.fillRect(col + 3, y - 3, 4, 10);
              c.fillStyle = '#f2b553';
              c.fillRect(col + 3, y, 4, 4);
            }
            for (let j = 0; j < 9; j++) {
              const u = l + j * 17 + 10, h = j === 4 ? 19 : 9;
              c.fillStyle = j % 2 ? '#bd7130' : '#762333';
              for (let n = -h; n <= h; n += 2) {
                const dx = Math.round((h - Math.abs(n)) * 0.65);
                c.fillRect(u - dx, 226 + n, 2 * dx + 2, 2);
              }
            }
            c.fillStyle = '#45283c';
            line('ENDS', 38, 34, 0.02);
            line('LEFT OVER', 68, fit(['LEFT OVER'], 34), 0.02);
            c.fillStyle = '#995729';
            run(80);
            c.fillStyle = '#45283c';
            line(head, 112, 21, 0.02);
            c.fillStyle = '#af1715';
            line(rest[0], 180, fit(rest, 60), 0.08);
            run(196);
            return;
          }
          const words = rest.map((s) => s.replace('+', '')),
            px = fit(words, 28 - (i % 3)),
            step = (s: string) => (s[0] === '+' ? px : px + 13);
          // Low enough to be read from the step it hangs over.
          let y = i ? 206 - rest.reduce((sum, s) => sum + step(s), 0) : 30;
          if (!i) {
            line('ENDS', y, 23, 0.02);
            line('LEFT OVER', y + 21, fit(['LEFT OVER'], 23), 0.02);
            run(y + 29);
            y += 54;
          }
          line(head, y, fit([head], 17), 0.02);
          words.forEach((s, n) => line(s, (y += step(rest[n])), px));
        });
        // Worked, not written: every line of it is stitches.
        const { data, width, height } = c.getImageData(0, 0, SHEET, 256),
          img = c.createImageData(width, height);
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) {
            const p = (y * width + x) * 4,
              q = ((y & ~1) * width + (x & ~1)) * 4,
              k = (((x >> 1) + (y >> 1)) % 2 ? 0.93 : 1.03) / 4;
            for (let j = 0; j < 3; j++) img.data[p + j] = (data[q + j] + data[q + 4 + j] + data[q + width * 4 + j] + data[q + width * 4 + 4 + j]) * k;
            img.data[p + 3] = 255;
          }
        c.putImageData(img, 0, 0);
      }),
    );
  const part = r.m.part(() => {
    at.forEach((q, i) => {
      const [x, y, z] = local(r, q);
      r.m.at(x, y, z, q.yaw, () => {
        // The last hangs lower, clear of the turns that come in over it.
        const [w, h, y0] = i === 9 ? [3.1, 4.13, 0.8] : [2.7, 5.4, 0.5],
          u = (i * STRIP) / SHEET;
        // Fold the cut end back around the rail, with a little weight in its lower hem.
        for (const s of [-1, 1]) tube(r.m, [[s * (w / 2 + 0.1), y0 + h + 0.04, -0.5], [s * (w / 2 + 0.1), y0 + h + 0.04, 0.08]], 0.055, loose('plain', 0x977956), { n: 6 });
        tube(r.m, [[-w / 2, y0, 0.06], [w / 2, y0, 0.06]], 0.035, loose('plain', 0xb7a081), { n: 6 });
        // The paper-thin edge pulls in slightly under the weight of the bar.
        const nx = i === 9 ? 28 : 14, ny = 9,
          point = (a: number, b: number): P => {
            const fold = Math.sin(Math.PI * b);
            return [(a - 0.5) * (w - 0.085 * fold), y0 + b * h - 0.037 * fold * Math.sin(a * 8),
              0.06 + fold * (0.11 + 0.052 * Math.cos(18 * a + i + b) + 0.045 * Math.sin(24 * a - b))];
          },
          end = i === 9 ? 1 : u + STRIP / SHEET;
        for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
          const a = k / nx, b = j / ny, c = (k + 1) / nx, d = (j + 1) / ny,
            l = u + (end - u) * a, h = u + (end - u) * c;
          r.m.quad(point(a, b), point(c, b), point(c, d), point(a, d),
            loose('selvedges', i === 9 ? 0xffeed0 : 0xe8e2f0, { double: true, glow: i === 9 ? 0.46 : 0.08 }),
            [[l, b], [h, b], [h, d], [l, d]]);
        }
        for (let j = 1; j < 24; j++) {
          const [x, , z] = point(j / 24, 0), dy = 0.09 + 0.076 * Math.sin(j * 3.72 + i) + (j % 3 === 0 ? 0.11 : 0);
          r.m.bar([x, y0, z], [x + Math.sin(i + j) * 0.03, y0 - dy, z + 0.04], 0.022, loose('twist', j % 3 ? 0xdac599 : 0x97262a, { glow: 0.38 }), 4);
        }
        tube(r.m, [[-w / 2 - 0.2, y0 + h + 0.04, 0.08], [w / 2 + 0.2, y0 + h + 0.04, 0.08]], 0.07, loose('plain', 0xb99648), { n: 6 });
      });
    });
  });
  r.m.place(part, 0, 0, 0);
  // One end of the underline hasn't been sewn down. Let it come free
  // as the name comes into the light, on the side nearest Oakum's seat.
  const last = at[9], silk = loose('twist', 0xe22d21, { uv: 0.26, glow: 0.67 }),
    end = r.m.part(() => {
      tube(r.m, [[0, 0, 0], [0.28, -0.04, 0.05], [0.46, -0.21, 0.08], [0.44, -0.43, 0.16],
        [0.35, -0.6, 0.21], [0.46, -0.87, 0.24], [0.79, -1.16, 0.41], [1.09, -1.25, 0.62]], 0.027, silk, { n: 6 });
    });
  const [x, y, z] = local(r, last);
  r.m.place(end, x - 1.25, y + 1.75, z - 0.24, last.yaw);
  let time = r.flag('#truth') ? 30 : 0;
  r.every((dt) => {
    if (r.flag('#truth')) time = 30;
    else if (r.game.director?.on && r.game.player.pos.distanceTo(last.at) < 7) time += dt;
    const pull = Math.max(0, time - 5.2);
    end.node.rotation.z = Math.exp(-pull * 1.4) * Math.cos(pull * 5.2) * 0.46;
  });
}

/* ---------- the first cloth, and what holds everything up ---------- */

export function firstCloth(r: Room, at: Mark, up: Mark) {
  if (!inBook('firstcloth'))
    recipe('firstcloth', () =>
      sheet(128, 128, (c, rand) => {
        c.fillStyle = '#e6dcc2';
        c.fillRect(0, 0, 128, 128);
        c.strokeStyle = '#9c4038';
        c.lineWidth = 2;
        c.strokeRect(5, 4, 117, 121);
        c.textAlign = 'center';
        const row = (s: string, y: number, tone: string) => {
          c.fillStyle = tone;
          [...s].forEach((ch, i) => {
            c.font = `bold ${11 + Math.round(rand() * 3)}px Georgia, serif`;
            c.fillText(ch, 14 + (i * 100) / Math.max(1, s.length - 1), y + rand() * 4 - 2);
          });
        };
        row('ABCDEFGHIKL', 20, '#3c4c66');
        row('MNOPQRSTUW', 35, '#6a3a34');
        row('1234578', 50, '#5c5a34');
        // She ran out of room, and put the house on the tortoise.
        c.fillStyle = '#6c7446';
        c.beginPath();
        c.ellipse(62, 106, 36, 17, 0, Math.PI, 0);
        c.fill();
        c.fillRect(24, 104, 78, 5);
        c.fillStyle = '#8a8c54';
        c.fillRect(98, 96, 15, 10);
        for (const x of [32, 52, 72, 88]) c.fillRect(x, 108, 7, 9);
        c.fillStyle = '#2c211d';
        c.fillRect(107, 99, 2, 2);
        c.fillStyle = '#9c4038';
        c.fillRect(46, 66, 34, 24);
        c.beginPath();
        c.moveTo(41, 67);
        c.lineTo(62, 54);
        c.lineTo(85, 67);
        c.fill();
        c.fillStyle = '#e9c86c';
        c.fillRect(52, 72, 7, 7);
        c.fillStyle = '#4a3a34';
        c.fillRect(67, 76, 8, 14);
        c.fillRect(74, 52, 5, 10);
        c.fillStyle = '#4a4e58';
        c.fillRect(52, 84, 8, 5);
        const img = c.getImageData(0, 0, 128, 128);
        for (let y = 127; y >= 0; y--)
          for (let x = 127; x >= 0; x--) {
            const p = (y * 128 + x) * 4,
              q = ((y & ~1) * 128 + (x & ~1)) * 4,
              k = ((x >> 1) + (y >> 1)) % 2 ? 0.94 : 1.03;
            for (let j = 0; j < 3; j++) img.data[p + j] = img.data[q + j] * k;
          }
        c.putImageData(img, 0, 0);
      }),
    );
  const [x, y, z] = local(r, at),
    [, top] = local(r, up),
    S = 0.95,
    cloth = r.m.part(() => picture(r, 'firstcloth', S, S, [0, 1], 0, -S)),
    thread = r.m.part(() => {
      // A length of the gold from the Run, with a pale silk laid round it.
      const length = top - y - S * 0.7;
      tube(r.m, [[0, 0, 0], [0, length, 0]], 0.078, loose('plain', 0xffb225, { glow: 1 }), { n: 9 });
      tube(r.m, Array.from({ length: 257 }, (_, i): P => [
        0.072 * Math.cos(i * tau / 8), length * i / 256, 0.072 * Math.sin(i * tau / 8),
      ]), 0.021, loose('plain', 0xfff5b0, { glow: 1 }), { n: 4, caps: false });
    });
  r.m.place(cloth, x, y + S * 0.7, z);
  r.m.place(thread, x, y + S * 0.7, z);
  r.m.lamp(x, y + 1.6, z + 2.2, 0xffe2b0, 8, 0.3);
  // Its face to the way one comes down, and to the door up there.
  const face = -1;
  const corner = new T.Vector3(S / 2, 0, 0);
  let t = 0,
    gone = r.flag('#row') ? 1 : 0;
  r.every((dt) => {
    t += dt;
    // White from his door, and up close no whiter than one can read.
    cloth.skin.uniforms.uLift.value = 0.5 + 0.6 * T.MathUtils.smoothstep(r.game.player.pos.distanceTo(at.at), 5, 18);
    // One corner is held, so it hangs from that one, and turns.
    cloth.node.rotation.set(0, face + Math.sin(t * 0.31) * 0.2, Math.sin(t * 0.9) * 0.03);
    if (r.flag('#row') && gone < 1) gone = Math.min(1, gone + dt * 0.4);
    cloth.node.rotation.z += Math.sin(gone * tau) * Math.sin(gone * Math.PI) * 0.42;
    // Follow the moving corner at the foot of the thread. The other end stays in the light.
    corner.set(S / 2, 0, 0).applyQuaternion(cloth.node.quaternion);
    thread.node.position.copy(cloth.node.position).add(corner);
    thread.node.position.y += gone * gone * 30;
    thread.node.scale.y = Math.max(0.001, 1 - gone * gone * 30 / (top - y - S * 0.7));
    thread.node.visible = thread.node.scale.y > 0.002;
  });
}

/** The great ratchet on the beam's axis. When the loom takes its step it goes round by one tooth, and that is all that has moved here for as long as anybody knows. */
export function ratchet(r: Room, at: Mark) {
  const { m, game: g } = r,
    [x, y, z] = local(r, at),
    R = 13 - y,
    N = 40,
    iron = loose('reediron', 0x9a8c7c, { cell: 4 }),
    // Only a third of it is ever above the floor.
    wheel = m.part(() => {
      // Deep, iron-bound heartwood behind the spokes. The whole end grain
      // goes round with the tooth. Only this arc can rise above the floor.
      const oak = loose('blackoak', 0xb28263, { cell: 3, glow: 0.14 }),
        steel = loose('reediron', 0x475168, { glow: 0.18 }),
        gold = loose('plain', 0xdb9d58, { glow: 0.36 }),
        end = (a: number, radius: number, depth: number): P => [depth, Math.cos(a) * radius, Math.sin(a) * radius];
      for (let j = -38; j < 16; j++) {
        const a = j * tau / 160, b = (j + 1) * tau / 160;
        for (const [lo, hi, depth, coat] of [
          [9.8, 14.2, 0.68, oak], [14.2, 14.95, 0.54, steel],
          [14.95, 18.4, 0.68, oak], [18.4, 19.45, 0.54, steel], [19.45, R - 0.8, 0.68, oak],
        ] as const) {
          m.quad(end(a, lo, depth), end(b, lo, depth), end(b, hi, depth), end(a, hi, depth), coat);
          if (coat === steel) {
            for (const q of [lo, hi]) beam(m, end(a, q, depth), end(b, q, depth), 0.18, 0.082, gold);
            if (!(j % 2)) m.bar(end(a, (lo + hi) / 2, 0.59), end(a, (lo + hi) / 2, 0.35), 0.11, gold, 7);
          }
        }
        if (j % 2 === 0) beam(m, end(a, 10, 0.66), end(a, R - 1.4, 0.66), 0.08, 0.09, steel);
      }
      for (let i = 0; i < N; i++) {
        const a = (i / N) * tau,
          b = ((i + 1) / N) * tau,
          at2 = (q: number, s: number): P => [0, Math.cos(q) * s, Math.sin(q) * s];
        beam(m, at2(a, R - 0.7), at2(b, R - 0.7), 1.1, 1.4, iron);
        // A wedge let into the hoop. The steep face takes the pawl and the
        // long face lifts it. A shiny bevel marks where they rub.
        const corners = [[a, R - 0.54], [a + (b - a) * 0.61, R + 0.78], [a + (b - a) * 0.79, R + 0.78], [a + (b - a) * 0.84, R - 0.54]],
          tooth = (j: number, x: number): P => [x, ...at2(corners[j][0], corners[j][1]).slice(1)] as P;
        for (let j = 0; j < 3; j++) m.quad(tooth(j, -0.47), tooth(j, 0.47), tooth(j + 1, 0.47), tooth(j + 1, -0.47),
          { ...iron, double: true, tint: j === 1 ? 0xffce8a : 0xb79475, glow: j === 1 ? 0.3 : 0.12 });
        for (const s of [-0.47, 0.47]) m.quad(tooth(0, s), tooth(1, s), tooth(2, s), tooth(3, s),
          { ...iron, double: true, tint: 0xbc8e65, glow: 0.13 });
        // The glancing light on the worn iron dies away on the far side of the wheel.
        const catchLight = 0.13 + 0.33 * Math.max(0, Math.cos(a + 0.72)),
          lip = loose('plain', 0xc5a984, { glow: catchLight }),
          edge = (t: number, q: number, x: number, offset = 0): P => [x, q * Math.cos(t) - offset * Math.sin(t), q * Math.sin(t) + offset * Math.cos(t)];
        beam(m, edge(a, R - 0.24, -0.56), edge(b, R - 0.24, -0.56), 0.064, 0.12, lip);
        beam(m, edge(a, R - 1.16, -0.56), edge(b, R - 1.16, -0.56), 0.08, 0.13, { ...lip, glow: catchLight * 0.6 });
        m.bar(edge(a, R - 0.72, -0.54), edge(a, R - 0.72, -0.67), 0.12, lip, 7);
        if (i % 4 === 0) {
          for (const q of [14.55, 18.93]) {
            beam(m, edge(a, q, -0.47, -0.71), edge(a, q, -0.47, 0.71), 0.28, 0.82, steel);
            m.bar(edge(a, q, -0.54), edge(a, q, -0.79), 0.23, gold, 8);
          }
          beam(m, at2(a, 0), at2(a, R - 1), 0.8, 0.9, loose('blackoak', 0xd6b796, { cell: 3, glow: catchLight * 0.24 }));
          beam(m, edge(a, 0, -0.41, -0.36), edge(a, R - 1.4, -0.41, -0.36), 0.05, 0.12, { ...lip, glow: catchLight * 0.72 });
          for (const q of [R - 0.62, R - 1.06])
            m.bar(edge(a, q, -0.54), edge(a, q, -0.64), 0.105, lip, 8);
        }
      }
    }),
    pawl = m.part(() => {
      beam(m, [0, 0, 0], [0, -0.84, 5.2], 0.9, 0.9, iron);
      beam(m, [0, -0.7, 4.72], [0, -1.52, 4.38], 0.89, 0.75, iron);
      for (const s of [-1, 1]) beam(m, [0.45 * s, 0, 0], [0.45 * s, -0.83, 5.04], 0.1, 0.24, loose('plain', 0xb78951, { glow: 0.36 }));
      m.bar([-0.81, 0, 0], [-1.06, 0, 0], 0.34, loose('reediron', 0x604342), 8);
      tube(m, [[-0.84, 0, 0], [1.93, 0, 0]], 0.6, { ...iron, tint: 0xc8b698 }, { n: 10 });
    });
  m.place(wheel, x, y, z);
  m.place(pawl, x, 14.6, z - 4.6);
  // Tension travels from the wheel to the door. The light goes out
  // between the folds as each length of warp settles back in place.
  const warp = Array.from({ length: 6 }, (_, i) => {
    const section = m.part(() => {
      for (let j = -4; j <= 4; j++) {
        if (i === 1 && j > -2) continue;
        const x = j * 0.43, bend = Math.abs(j) * 0.07;
        const thread = loose('twist', j ? 0x95735b : 0xeeb35e, { uv: 0.6 });
        tube(m, [[x, 0, -14.43], [x, 16, -14.24], [x, 19.6, -12.2], [x, 21.5, -8.4],
          [x, 23.3, -3.4], [x, 24.6 - bend, 3.5], [x, 25 - bend, 9.7], [x, 24.2, 14.26], [x, 0, 14.48]],
          j % 4 ? 0.032 : 0.067, thread, { n: 5, caps: false });
      }
    });
    m.place(section, 11.94 - i * 4.68, 0, 0);
    return section;
  });
  let turn = r.flag('#row') ? 1 : 0;
  const set = () => {
    // It creeps, sticks, and then goes all at once.
    const u = turn < 0.55 ? turn * 0.12 : 0.066 + 0.934 * Math.min(1, ((turn - 0.55) / 0.2) ** 2);
    wheel.node.rotation.x = u * (tau / N);
    pawl.node.rotation.x = -Math.sin(Math.min(1, u) * Math.PI) * 0.22;
    const strike = (turn - 0.75) * 4.5;
    wheel.skin.uniforms.uLift.value = 1.04 + 1.5 * Math.exp(-Math.abs(strike) * 5);
    warp.forEach((section, i) => {
      const t = strike - i * 0.105;
      section.node.scale.z = 1 - (t <= 0 ? 0 : Math.sin(t * 25) * Math.exp(-t * 8) * 0.032);
      section.skin.uniforms.uLift.value = 0.68 + 4.4 * Math.exp(-Math.abs(t) * 12);
    });
  };
  set();
  r.every((dt) => {
    if (!r.flag('#row') || turn >= 1) return;
    const was = turn;
    turn = Math.min(1, turn + dt / 4.5);
    set();
    if (was < 0.1 && turn >= 0.1) g.sound.play('creak', at.at.clone().setY(r.box.min.y + 8), { gain: 1, pitch: 0.5 });
    if (turn < 0.55) g.shake(0.05 + turn * 0.12);
    if (was < 0.75 && turn >= 0.75) {
      g.sound.play('beat', null, { gain: 1, pitch: 0.4 });
      g.sound.play('bell-low', null, { gain: 0.9, pitch: 0.5 });
      g.shake(1);
      // Dust packed under the pawl, then shaken loose all along the rim.
      for (let i = 0; i < 7; i++) {
        const a = -0.67 + 0.14 * i;
        g.fx.burst('dust', r.p(x - 0.94, y + R * Math.cos(a), z + R * Math.sin(a)), { count: 11, speed: 1.8, color: 0xf3cd8b });
      }
    }
  });
}
