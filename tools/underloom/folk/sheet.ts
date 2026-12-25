/** Contact sheets for the townsfolk. Runs in the page, served by Vite; sheet.mjs opens it and saves the picture. */
import * as T from 'three';
import type { Entity, Game } from '../../../src/prototypes/underloom/game/types';
import { air, Skin } from '../../../src/prototypes/underloom/look/materials';
import { loadFigure } from '../../../src/prototypes/underloom/people/figure';
import type { Moment } from '../../../src/prototypes/underloom/people/acting';
import type { Who } from '../../../src/prototypes/underloom/people/bodies';

const models = import.meta.glob<string>('../../../src/prototypes/underloom/models/*.glb', { query: '?url', import: 'default', eager: true });

export interface Cell {
  yaw?: number;
  /** Camera height above the aim point, as a slope. */
  up?: number;
  /** For `who`: seconds lived before the picture, and what happens first. */
  t?: number;
  do?: string;
  /** Hero's place relative to the person, metres. */
  hero?: [number, number, number];
  black?: boolean;
  /** For `body`: whose (over the sheet's own), which variant, and what they are doing. Amounts are 0..1. */
  body?: Who;
  look?: string;
  act?: string;
  near?: number;
  talk?: number;
  say?: number;
  dread?: number;
  struck?: boolean;
  /** Change to this look half way. */
  wear?: string;
  /** Something solid this far off their left hand, metres. */
  wall?: number;
  /** For `model`: bones to leave out, by the start of their names. */
  hide?: string[];
  /** Framed as the talking portrait is. */
  face?: boolean;
  /** Over the sheet's own. */
  tall?: number;
  aim?: number | [number, number, number];
}
export interface Sheet {
  /** What to call the picture, when several are asked for at once. */
  name?: string;
  /** A bare GLB in its saved stance, or a living person. */
  model?: string;
  who?: Who;
  /** A body moved by its own acting and nothing else: works when the talking or the game doesn't. */
  body?: Who;
  /** Pixels per cell, metres of picture height, aim height, field of view. */
  size?: [number, number];
  tall?: number;
  aim?: number | [number, number, number];
  fov?: number;
  cols?: number;
  day?: 'hub' | 'violet';
  cells: Cell[];
}
const days = {
  hub: { fog: 0xbeab8a, ambient: 0x9a8c78, key: 0xffd9a0, power: 0.85, dir: [-0.55, 0.62, 0.45] },
  violet: { fog: 0xa3a0b8, ambient: 0x8f8a9c, key: 0xf3e9dc, power: 0.95, dir: [0.5, 0.72, 0.38] },
};

export async function sheet(o: Sheet) {
  const [w, h] = o.size ?? [360, 480],
    cols = o.cols ?? Math.min(5, o.cells.length),
    rows = Math.ceil(o.cells.length / cols),
    day = days[o.day ?? 'hub'],
    fov = o.fov ?? 26;
  const out = document.createElement('canvas');
  out.width = w * cols;
  out.height = h * rows;
  const c = out.getContext('2d')!,
    r = new T.WebGLRenderer({ preserveDrawingBuffer: true });
  r.setSize(w, h, false);
  air.uFog.value.setHex(day.fog);
  air.uFogRange.value.set(200, 900);
  const cam = new T.PerspectiveCamera(fov, w / h, 0.05, 200),
    log: string[] = [];
  const lamp = {
    at(_p: T.Vector3, a: T.Color, k: T.Color, d: T.Vector3) {
      a.setHex(0x5a4a3a).lerp(new T.Color(day.ambient), 0.6);
      k.setHex(day.key).multiplyScalar(day.power);
      d.fromArray(day.dir).normalize();
    },
  };
  for (const [i, cell] of o.cells.entries()) {
    const tall = cell.tall ?? o.tall ?? 2.8,
      aims = cell.aim ?? o.aim ?? tall * 0.45,
      aim = typeof aims === 'object' ? new T.Vector3(...aims) : new T.Vector3(0, aims, 0);
    const scene = new T.Scene();
    scene.background = new T.Color(cell.black ? 0xffffff : day.fog);
    const floor = new T.Mesh(new T.CircleGeometry(tall * 0.9, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cell.black ? 0xffffff : new T.Color(day.fog).multiplyScalar(0.72) }));
    floor.position.y = -0.005;
    scene.add(floor);
    let node: T.Object3D,
      close: { at: T.Vector3; half: number } | null = null;
    const yaw = ((cell.yaw ?? 0) * Math.PI) / 180;
    if (o.model) {
      const skin = new Skin(),
        fig = await loadFigure(models[`../../../src/prototypes/underloom/models/${o.model}.glb`], skin);
      node = fig.node;
      for (const k in fig.bones) if (cell.hide?.some((h) => k.startsWith(h))) fig.bones[k].scale.setScalar(1e-4);
      for (let k = 0; k < 30; k++) skin.light(lamp as never, new T.Vector3(), 0.1);
      node.rotation.y = yaw;
    } else if (cell.body ?? o.body) {
      const { bodies } = await import('../../../src/prototypes/underloom/people/bodies');
      const body = bodies[(cell.body ?? o.body)!],
        [url, make] = await body.load(cell.look),
        skin = new Skin(),
        fig = await loadFigure(url, skin, true);
      skin.uniforms.uLift.value = body.lift;
      node = fig.node;
      node.rotation.y = yaw;
      scene.add(node);
      const acting = make(fig, cell.look),
        { game } = stub(scene, lamp),
        live = { act: 0 };
      // Somebody else may be coming along in the same coat.
      if (cell.look) await new Promise((done) => setTimeout(done, 500));
      if (cell.wall) {
        const side = new T.Vector3(1, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), yaw),
          slab = new T.Mesh(new T.BoxGeometry(0.1, tall * 0.8, 1.2).translate(cell.wall + 0.05, tall * 0.4, 0), new T.MeshBasicMaterial({ color: 0x8a7c66 }));
        slab.rotation.y = yaw;
        scene.add(slab);
        game.solids.ray = ((o: T.Vector3, d: T.Vector3, far = 9) => {
          const k = (cell.wall! - o.dot(side)) / d.dot(side);
          return k > 0 && k < far ? { point: o.clone().addScaledVector(d, k), normal: side.clone().negate(), distance: k } : null;
        }) as never;
      }
      const hero = new T.Vector3(...(cell.hero ?? [0, 0, 2.2])).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
      game.player.pos.copy(hero);
      const m: Moment = { dt: 1 / 60, time: 40, game, yaw: 0, tilt: 0, near: 0, talk: 0, saying: 0, as: (k) => (k === cell.act ? live.act : 0), cross: 0, struck: false, dread: 0, blow: false, shut: 0 };
      const steps = Math.round((cell.t ?? 2) * 60),
        eye = new T.Vector3(),
        inv = new T.Quaternion();
      for (let k = 0; k < steps + 40; k++) {
        if (cell.wear && k === (steps >> 1) + 40) acting.wear?.(cell.wear);
        const on = k >= 40 ? 1 : 0,
          ease = (a: number, b: number) => a + (b - a) * 0.08;
        game.time = m.time += 1 / 60;
        fig.reset();
        acting.face.localToWorld(eye.copy(acting.at));
        eye.sub(hero).negate().add(new T.Vector3(0, 1.2, 0)).applyQuaternion(inv.copy(node.quaternion).invert());
        m.near = ease(m.near, cell.near ?? (cell.talk || cell.act ? 1 : 0));
        m.yaw = Math.atan2(eye.x, eye.z) * m.near;
        m.tilt = Math.atan2(-eye.y, Math.hypot(eye.x, eye.z) + 0.3) * m.near;
        m.talk = ease(m.talk, cell.talk ?? 0);
        m.saying = ease(m.saying, on * (cell.say ?? 0));
        m.dread = ease(m.dread, cell.dread ?? 0);
        live.act = ease(live.act, on);
        m.struck = !!cell.struck && k === 40;
        m.cross = m.struck ? 1 : Math.max(0, m.cross - m.dt / 2.6);
        acting.update(m);
        if (!k) for (let j = 0; j < 30; j++) skin.light(lamp as never, hero, 0.1);
      }
      node.updateMatrixWorld(true);
      if (cell.face) close = { at: acting.face.localToWorld(acting.at.clone()), half: acting.half };
    } else {
      const { person } = await import('../../../src/prototypes/underloom/people/people');
      const { game, step } = stub(scene, lamp);
      const e = await person(game, o.who!, new T.Vector3(), yaw);
      const hero = new T.Vector3(...(cell.hero ?? [0, 0, 3])).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
      game.player.pos.copy(hero);
      if (cell.do) step(e, 0.5);
      if (cell.do) new Function('e', 'g', 'T', cell.do)(e, game, T);
      step(e, cell.t ?? 2);
      node = e.node;
    }
    scene.add(node);
    if (cell.black) node.traverse((m) => m instanceof T.Mesh && (m.material = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide })));
    const half = close ? close.half * 1.12 : tall / 2,
      far = half / Math.tan((fov * Math.PI) / 360);
    const at = close?.at ?? aim.clone();
    if (typeof aims === 'object' && !close) at.applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    cam.position.set(at.x, at.y + far * (cell.up ?? 0.12), at.z + far);
    if (close) cam.position.set(at.x + Math.sin(yaw + 0.42) * far, at.y + close.half * 0.25, at.z + Math.cos(yaw + 0.42) * far);
    cam.lookAt(at);
    r.render(scene, cam);
    r.render(scene, cam);
    if (!i) log.push(`${r.info.render.calls} calls, ${r.info.render.triangles} triangles (floor included)`);
    c.drawImage(r.domElement, (i % cols) * w, ((i / cols) | 0) * h);
  }
  r.dispose();
  return { url: out.toDataURL('image/png'), log };
}

/** Just enough of the game for a person to live in. */
function stub(scene: T.Scene, light: unknown) {
  const quiet = new Proxy({}, { get: () => () => undefined });
  const ears = new Map<string, ((e: unknown) => void)[]>();
  const things: Entity[] = [];
  const game = {
    scene,
    light,
    time: 40,
    signal: new AbortController().signal,
    solids: { ray: () => null, addMover: (m: unknown) => m, removeMover() {} },
    fx: quiet,
    sound: quiet,
    ui: Object.assign(Object.create(null), { act: null, busy: false, talk: async () => {}, toast() {} }),
    camera: new T.PerspectiveCamera(),
    cycle: { phase: 'calm', force: 0, left: 99 },
    save: { flags: {}, commissions: {}, notions: {}, log: {}, lint: 0 },
    player: { pos: new T.Vector3(0, 0, 3), height: 1.4, notions: new Map(), carrying: null, food: 4, foodMax: 7, foodSleep: 4, hp: 5, hpMax: 5, tags: new Set(['player']) },
    bus: {
      on: (k: string, f: (e: unknown) => void) => (ears.set(k, [...(ears.get(k) ?? []), f]), () => {}),
      emit: (k: string, e: unknown) => ears.get(k)?.forEach((f) => f(e)),
    },
    things: { all: things, add: (e: Entity) => (things.push(e), (e.node.position.copy(e.pos)), e), near: () => [] },
  } as unknown as Game;
  return {
    game,
    step(e: Entity, seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 60) {
        game.time += 1 / 60;
        e.update(1 / 60, game);
      }
    },
  };
}
