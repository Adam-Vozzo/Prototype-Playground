// Looks for the bare world: node tools/underloom/pink.mjs <region>[.room] ...
// Stands in every door of a room and in the middle of its floor, at the height of the game's camera, and looks at the room as it is built with the whole outside round it
// (land, lake, loom, every other room from without). Two things are written down:
//   bare    how much of the picture below the horizon has nothing in it at all. The most is 0. Sky above the horizon is welcome.
//   thin    edges of floors with a drop beside them that are less than 0.6 m thick, so that they look like a sheet of card. Planks, shelves and rafters may be.
//   --out a.png     the worst view (or --view 3) with what is bare in pink; --wide 480
//   --sheet a.png   all of them on one sheet, three looks each (in from the first door and the last, and the middle), one room to a row and two rows side by side
//   --all           rooms that are fine as well
// No browser and no queue: a second or two for each room. Ends with 1 if anything is bare.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  HOME = '/src/prototypes/underloom/',
  args = {},
  names = [];
for (let i = 2; i < process.argv.length; i++) {
  const s = process.argv[i];
  if (!s.startsWith('--')) names.push(s);
  else args[s.slice(2)] = s === '--all' || !process.argv[i + 1] || process.argv[i + 1].startsWith('--') ? true : process.argv[++i];
}
const vite = await createServer({
  root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-pink'), optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule(HOME + p),
  UP = new T.Vector3(0, 1, 0),
  W = 128,
  H = 72,
  // One look on a sheet.
  SW = 320,
  SH = 180,
  sheet = [];

/** Faces to shoot at. `rgb` one per corner, `skip` which room a corner stands in for. */
function target(pos, index, rgb, sides, room) {
  if (!index.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(new T.BufferAttribute(index, 1));
  return { bvh: new MeshBVH(g), rgb, sides, room };
}
const ray = new T.Ray(),
  hits = [];
function shoot(list, from, dir, own = []) {
  let best = null;
  ray.origin.copy(from);
  ray.direction.copy(dir);
  for (const o of list) {
    if (!o) continue;
    let hit = o.bvh.raycastFirst(ray, o.sides, 0.05, best ? best.distance : 6000);
    // The stand-in of the room one is in is not there: look on behind it.
    if (hit && o.room && own.includes(o.room[hit.face.a])) {
      hits.length = 0;
      hit = o.bvh.raycast(ray, o.sides, 0.05, best ? best.distance : 6000).filter((h) => !own.includes(o.room[h.face.a])).sort((a, b) => a.distance - b.distance)[0];
    }
    if (hit && (!best || hit.distance < best.distance)) best = { distance: hit.distance, face: hit.face, o };
  }
  return best;
}

let wrong = 0;
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { sketch } = await load('world/vistas/sketch.ts'),
    it = sketch(atlas);
  let s = it.next();
  while (!s.done) s = it.next();
  const { brush, ids } = s.value,
    tone = brush.tone.done(),
    misc = brush.misc.done(),
    pos = brush.pos.done(),
    room = new Uint8Array(pos.length / 3),
    rgb = new Float32Array(pos.length);
  for (let i = 0; i < room.length; i++) {
    room[i] = misc[i * 4];
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = (tone[i * 4 + k] / 255) ** 2.2 * 0.6;
  }
  const outside = target(pos, brush.index.done(), rgb, T.FrontSide, room),
    lake = target(new Float32Array([-190, -137, 420, 190, -137, 420, 190, -137, -226, -190, -137, -226, -420, -137, 2400, 420, -137, 2400, 420, -137, 420, -420, -137, 420]), new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]), new Float32Array(24).fill(0.12), T.FrontSide);
  const wanted = [...atlas.rooms.keys()].filter((id) => (names.length ? names.some((n) => id === n || id.startsWith(n + '.')) : !id.startsWith('proof.')));
  if (!wanted.length) throw new Error(`No room is called ${names.join(' or ')}.`);
  let looked = 0;
  for (const id of wanted) {
    const placed = atlas.rooms.get(id);
    if (!placed.plan.at) continue;
    const make = makeShape(id, []);
    let step = await make.next();
    while (!step.done) step = await make.next();
    const shape = step.value;
    if (shape.bare || shape.broken) {
      if (args.all) console.log(`${id}  ${shape.broken ? 'its shape fails' : 'not built yet'}`);
      continue;
    }
    looked++;
    const own = [false, true].map((double) => {
        const list = shape.meshes.filter((m) => m.double === double),
          n = list.reduce((a, m) => a + m.pos.length, 0),
          p = new Float32Array(n),
          c = new Float32Array(n),
          index = [];
        let at = 0;
        for (const m of list) {
          p.set(m.pos, at);
          c.set(m.rgb, at);
          for (const i of m.index) index.push(i + at / 3);
          at += m.pos.length;
        }
        return target(p, new Uint32Array(index), c, double ? T.DoubleSide : T.FrontSide);
      }),
      all = [...own, outside, lake],
      me = [id, id + '+', id + '!', id.split('.')[0] + '!'].map((k) => ids.get(k)),
      [ox, oy, oz] = placed.plan.at,
      [w, h, d] = placed.plan.size,
      ways = Object.values(atlas.doorways(id)),
      down = new T.Vector3(0, -1, 0),
      floor = (x, y, z) => {
        const g = shoot(own, new T.Vector3(x, y, z), down);
        return g ? y - g.distance : null;
      },
      /** Does this look leave through a door? What is behind it is that room's business. */
      door = (eye, dir) =>
        ways.some((q) => {
          const level = q.face === 'up' || q.face === 'down',
            axis = level ? 1 : q.face === 'n' || q.face === 's' ? 2 : 0,
            at = [q.at[0] + ox, q.at[1] + oy, q.at[2] + oz],
            t = (at[axis] - eye.getComponent(axis)) / dir.getComponent(axis);
          if (!(t > 0)) return false;
          const p = eye.clone().addScaledVector(dir, t),
            side = axis === 0 ? 2 : 0;
          return Math.abs(p.getComponent(side) - at[side]) < q.wide / 2 + 0.1 && (level ? Math.abs(p.z - at[2]) < q.high / 2 + 0.1 : p.y > at[1] - 0.1 && p.y < at[1] + q.high + 0.1);
        });
    // Views: in from every door, and from the middle to all four sides and down its longest.
    const views = [];
    for (const q of ways) {
      if (q.face === 'up' || q.face === 'down') continue;
      const x = Math.sin(q.yaw),
        z = Math.cos(q.yaw),
        eye = new T.Vector3(q.at[0] + ox + x * 0.8, q.at[1] + oy + 2.4, q.at[2] + oz + z * 0.8);
      views.push({ name: q.id, eye, to: new T.Vector3(eye.x + x * 10, eye.y - 1.2, eye.z + z * 10) });
    }
    // The point of its floor nearest the middle with room above it: the highest one the hero's camera could be over. In a room with a lid, under the lid.
    let mid = null;
    for (let r = 0; r < Math.max(w, d) / 2 && !mid; r += 2)
      for (let a = 0; a < 8 && !mid; a++) {
        const x = ox + Math.cos((a * Math.PI) / 4) * r,
          z = oz + Math.sin((a * Math.PI) / 4) * r;
        for (let y = oy + h - 0.5, k = 0; k < 8 && !mid; k++) {
          const top = y;
          y = floor(x, y, z) ?? -1e9;
          if (y < oy - 2) break;
          const lid = shoot(own, new T.Vector3(x, y + 0.2, z), UP);
          if ((lid || placed.plan.open) && (lid?.distance ?? 99) > 3) mid = new T.Vector3(x, y + 2.6, z);
          y = Math.min(top, y) - 0.4;
        }
      }
    if (mid) for (const [n, x, z] of [['north', 0, -1], ['east', 1, 0], ['south', 0, 1], ['west', -1, 0]]) views.push({ name: 'the middle, ' + n, eye: mid, to: new T.Vector3(mid.x + x * 10, mid.y - 2.4, mid.z + z * 10) });
    const cam = new T.PerspectiveCamera(62, W / H, 0.1, 6000),
      dir = new T.Vector3(),
      aim = (v, x, y, wide, high) => {
        cam.position.copy(v.eye);
        cam.up.copy(UP);
        cam.lookAt(v.to);
        cam.updateMatrixWorld();
        return dir.set((x / wide) * 2 - 1, 1 - (y / high) * 2, 0.5).unproject(cam).sub(v.eye).normalize();
      };
    let bare = 0,
      below = 0,
      worst = null;
    for (const v of views) {
      v.bare = 0;
      v.first = null;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          aim(v, x + 0.5, y + 0.5, W, H);
          if (dir.y > -0.004) continue;
          below++;
          // Past four kilometres there is only haze, on the ground as in the sky.
          if (shoot(all, v.eye, dir, me) || door(v.eye, dir) || (v.eye.y + 40) / -dir.y > 4000) continue;
          v.bare++;
          v.first ??= dir.clone();
        }
      bare += v.bare;
      if (!worst || v.bare > worst.bare) worst = v;
    }
    // Edges that look like card.
    const thin = [];
    let edges = 0;
    const G = w * d > 3000 ? 1 : 0.5,
      o = new T.Vector3(),
      out = new T.Vector3();
    for (let x = ox - w / 2 + 0.6; x < ox + w / 2 - 0.6; x += G)
      for (let z = oz - d / 2 + 0.6; z < oz + d / 2 - 0.6; z += G) {
        let y = oy + h - 0.2;
        for (let k = 0; k < 6; k++) {
          o.set(x, y, z);
          const g = shoot(own, o, down);
          if (!g) break;
          y -= g.distance;
          if (y < oy + 1.4) break;
          for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const qx = x + i * 0.5,
              qz = z + j * 0.5;
            if (Math.abs(qx - ox) > w / 2 - 0.4 || Math.abs(qz - oz) > d / 2 - 0.4) continue;
            const f = shoot(own, o.set(qx, y + 0.35, qz), down);
            if (f && f.distance < 1.9) continue;
            // How far down from its top does one still meet something, looking back at it?
            out.set(-i, 0, -j);
            const deep = (dy) => {
              const e = shoot(own, o.set(qx, y - dy, qz), out);
              return e && e.distance < 0.9;
            };
            if (!deep(0.08)) continue;
            // A plank, a rafter or a shelf may be thin. A floor, two metres deep and wide and with room to stand, may not.
            const flat = (a, b) => {
              const e = shoot(own, o.set(x - i * a + j * b, y + 0.4, z - j * a + i * b), down);
              return e && Math.abs(e.distance - 0.4) < 0.3;
            };
            if (!flat(1, 0) || !flat(1.9, 0) || !flat(0.4, 1) || !flat(0.4, -1) || shoot(own, o.set(x - i * 0.5, y + 0.1, z - j * 0.5), UP)?.distance < 1.7) continue;
            edges++;
            if (!deep(0.5) && !deep(0.58)) thin.push([qx - ox, y - oy, qz - oz]);
          }
          y -= 0.3;
        }
      }
    const share = (100 * bare) / Math.max(1, below),
      spots = [];
    for (const p of thin) {
      const near = spots.find((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 6);
      if (near) near[3]++;
      else spots.push([...p, 1]);
    }
    spots.sort((a, b) => b[3] - a[3]);
    // One look in thousands slips between two faces.
    const holes = bare > 6;
    if (holes) wrong++;
    if (holes || thin.length || args.all || names.length) {
      console.log(`${id}  ${holes ? `bare ${share.toFixed(share < 1 ? 2 : 1)} % below the horizon` : 'nothing bare'}; ${thin.length ? `thin edges ${Math.round(thin.length * G)} m of ${Math.round(edges * G)} m, most at ${spots.slice(0, 3).map((p) => p.slice(0, 3).map((n) => n.toFixed(1)).join(', ')).join(' | ')}` : 'no thin edges'}`);
      for (const v of views.filter((q) => holes && q.bare).sort((a, b) => b.bare - a.bare).slice(0, 4)) {
        const p = v.eye.clone().addScaledVector(v.first, 20).sub(new T.Vector3(ox, oy, oz));
        console.log(`    from ${v.name}: ${((100 * v.bare) / (W * H)).toFixed(1)} % of the picture; first past ${p.toArray().map((n) => n.toFixed(0)).join(', ')} (the room's own metres)`);
      }
    }
    const picture = (v, wide, high) => {
      const px = Buffer.alloc((wide * 3 + 1) * high);
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          aim(v, x + 0.5, y + 0.5, wide, high);
          const hit = shoot(all, v.eye, dir, me);
          let c = dir.y > -0.004 ? [0.62, 0.6, 0.52] : door(v.eye, dir) ? [0.2, 0.2, 0.25] : [1, 0, 0.5];
          if (hit) {
            const f = Math.exp(-hit.distance / 700),
              k = [0, 1, 2].map((i) => (hit.o.rgb[hit.face.a * 3 + i] + hit.o.rgb[hit.face.b * 3 + i] + hit.o.rgb[hit.face.c * 3 + i]) / 3),
              lit = 0.7 + 0.4 * Math.max(0, hit.face.normal.y) + 0.2 * hit.face.normal.x;
            c = k.map((q, i) => q * lit * f + [0.6, 0.57, 0.48][i] * (1 - f));
          }
          for (let i = 0; i < 3; i++) px[y * (wide * 3 + 1) + 1 + x * 3 + i] = 255 * Math.min(1, Math.max(0, c[i])) ** 0.4545;
        }
      return px;
    };
    if (args.sheet && views.length) {
      const doors = views.filter((v) => !v.name.startsWith('the middle')),
        deep = views.filter((v) => v.name.startsWith('the middle')).sort((p, q) => Math.abs(q.to.x - q.eye.x) * w + Math.abs(q.to.z - q.eye.z) * d - Math.abs(p.to.x - p.eye.x) * w - Math.abs(p.to.z - p.eye.z) * d);
      sheet.push({ id, looks: [doors[0] ?? views[0], doors.length > 1 ? doors[doors.length - 1] : (deep[1] ?? views[0]), deep[0] ?? views[0]].map((v) => picture(v, SW, SH)) });
    }
    if (args.out) {
      const v = args.view !== undefined ? views[+args.view] : worst,
        wide = +(args.wide ?? 480),
        high = Math.round((wide * 9) / 16);
      writeFileSync(String(args.out), png(picture(v, wide, high), wide, high));
      console.log(`    picture from ${v.name}: ${args.out}`);
      break;
    }
  }
  if (args.sheet && sheet.length) {
    const rows = Math.ceil(sheet.length / 2),
      wide = SW * 6 + 8,
      px = Buffer.alloc((wide * 3 + 1) * rows * (SH + 4));
    sheet.forEach(({ looks }, n) =>
      looks.forEach((p, k) => {
        for (let y = 0; y < SH; y++) p.copy(px, ((n >> 1) * (SH + 4) + y) * (wide * 3 + 1) + 1 + ((n % 2) * (SW * 3 + 8) + k * SW) * 3, y * (SW * 3 + 1) + 1, (y + 1) * (SW * 3 + 1));
      }),
    );
    writeFileSync(String(args.sheet), png(px, wide, rows * (SH + 4)));
    console.log(`${args.sheet}, from the top, left and right: ${sheet.map((s) => s.id).join(', ')}`);
  }
  console.log(`${looked} room${looked === 1 ? '' : 's'} looked at. ${wrong ? `${wrong} with bare places` : 'Nothing bare'}`);
} finally {
  await vite.close();
}
process.exit(wrong ? 1 : 0);

function png(px, w, h) {
  const part = (type, data) => {
      const b = Buffer.alloc(12 + data.length);
      b.writeUInt32BE(data.length, 0);
      b.write(type, 4, 'latin1');
      data.copy(b, 8);
      b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
      return b;
    },
    head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(px)), part('IEND', Buffer.alloc(0))]);
}
