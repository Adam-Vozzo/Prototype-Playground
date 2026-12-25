/**
 * Contact sheets for Underloom's animals. Runs in the page, served by Vite; fauna-sheet.mjs opens it and saves the picture.
 * The real rigs run on real collision geometry; only the brain is faked.
 */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Rig, RigState, Species } from '../../src/prototypes/underloom/game/types';
import { Solids } from '../../src/prototypes/underloom/game/solids';
import { air, Skin } from '../../src/prototypes/underloom/look/materials';
import { rigs } from '../../src/prototypes/underloom/fauna/rigs';

export interface Cell {
  label?: string;
  /** Camera turned round the animal and up, degrees; distance in body lengths. */
  turn?: number;
  up?: number;
  far?: number;
  /** Aim height, metres. */
  aim?: [number, number, number];
  act?: string;
  /** Seconds simulated before the picture. */
  t?: number;
  /** Length of a timed act: phase = t / dur. */
  dur?: number;
  speed?: number;
  yaw?: number;
  /** Turning, rad/s. */
  steer?: number;
  look?: [number, number, number] | null;
  mood?: number;
  /** Where it stands. 'wall' and 'ceiling' cling; 'slope' is 25 degrees; 'step' walks over kerbs. */
  on?: 'floor' | 'slope' | 'wall' | 'ceiling' | 'steps' | 'air';
  black?: boolean;
  /** Which individual. */
  seed?: number;
  /** For kinds that come in sizes. */
  grown?: number;
  /** Extra fields for the rig itself: what a Tangle holds, how far an Ermine is under. */
  rig?: Record<string, unknown>;
  /** Acts played before this one, to see the blend: [act, seconds, speed]. */
  before?: [string, number, number?][];
}
export interface SheetOptions {
  species?: Species;
  /** A bare GLB in its rest pose instead of a rig. */
  model?: string;
  seed?: number;
  size?: number;
  cols?: number;
  far?: number;
  up?: number;
  fov?: number;
  cells: Cell[];
}

const surf = (g: T.BufferGeometry) => {
  g.setAttribute('surf', new T.Uint8BufferAttribute(new Uint8Array(g.getAttribute('position').count), 1));
  return g;
};
/** One lump of ground per kind of footing. */
function ground(kind: NonNullable<Cell['on']>) {
  const list: T.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) =>
    list.push(new T.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z));
  if (kind === 'slope') box(60, 2, 60, 0, -1 / Math.cos(0.44), 0, -0.44);
  else if (kind === 'wall') {
    box(60, 2, 60, 0, -1, -30);
    box(60, 60, 2, 0, 20, 1);
  } else if (kind === 'ceiling') box(60, 2, 60, 0, 5, 0);
  else box(80, 2, 80, 0, -1, 0);
  if (kind === 'steps') for (let i = -8; i < 40; i++) box(5, 0.3, 0.6, (i % 3) * 0.4, 0.02 + (i % 2) * 0.13, i * 1.35);
  const pos: number[] = [],
    index: number[] = [],
    nrm: number[] = [];
  for (const g of list) {
    const at = pos.length / 3;
    pos.push(...g.getAttribute('position').array);
    nrm.push(...g.getAttribute('normal').array);
    index.push(...[...g.index!.array].map((i) => i + at));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  g.setIndex(index);
  return surf(g);
}

/** Play a cell on a rig with a pretend brain. Leaves `pos` where it ended up; returns how its ground lies. */
function perform(rig: Rig, cell: Cell, pos: T.Vector3, each?: (s: RigState) => void) {
  const { node } = rig,
    on = cell.on ?? 'floor';
  Object.assign(rig, cell.rig);
  const up = new T.Vector3(0, 1, 0),
    fwd = new T.Vector3(),
    vel = new T.Vector3();
  if (on === 'slope') up.set(0, Math.cos(0.44), -Math.sin(0.44));
  if (on === 'wall') (up.set(0, 0, -1), pos.set(0, 1.5, 0));
  if (on === 'ceiling') (up.set(0, -1, 0), pos.set(0, 4, 0));
  if (on === 'air') pos.set(0, 5, 0);
  let yaw = cell.yaw ?? 0,
    time = 3;
  const turnUp = new T.Quaternion(),
    turnYaw = new T.Quaternion(),
    y = new T.Vector3(0, 1, 0);
  if (on === 'ceiling') turnUp.setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI);
  else turnUp.setFromUnitVectors(y, up);
  const steps: { act: string; t: number; speed: number; dur?: number }[] = [
    ...(cell.before ?? []).map(([act, t, speed]) => ({ act, t, speed: speed ?? 0 })),
    { act: cell.act ?? 'idle', t: cell.t ?? 1.2, speed: cell.speed ?? 0, dur: cell.dur },
  ];
  const dt = 1 / 60;
  for (const st of steps)
    for (let t = 0; t < st.t; t += dt) {
      yaw += (cell.steer ?? 0) * dt;
      turnYaw.setFromAxisAngle(y, yaw);
      node.quaternion.copy(turnUp).multiply(turnYaw);
      fwd.set(0, 0, 1).applyQuaternion(node.quaternion);
      vel.copy(fwd).multiplyScalar(st.speed);
      pos.addScaledVector(vel, dt);
      node.position.copy(pos);
      const s: RigState = {
        dt,
        time: (time += dt),
        pos,
        vel,
        yaw,
        up,
        grounded: on !== 'air',
        act: st.act,
        actPhase: Math.min(1, t / (st.dur ?? st.t)),
        actTime: t,
        look: cell.look ? new T.Vector3(...cell.look).applyQuaternion(node.quaternion).add(pos) : null,
        mood: cell.mood ?? 0,
        dead: st.act === 'dead',
        carrying: st.act === 'carry' || st.act === 'drag',
      };
      rig.update(s);
      each?.(s);
    }
  return turnUp;
}

/**
 * How honestly the feet stand: plays each cell on a floor and reports planted feet that slip, in centimetres a second and as a
 * share of the animal's own speed, with steps a second and what an update costs.
 */
export async function gait(o: SheetOptions): Promise<string[]> {
  const rows: string[] = [];
  for (const cell of o.cells) {
    const rig = await rigs[o.species!](cell.seed ?? o.seed ?? 5, cell.grown),
      feet = rig.feet ?? [];
    const solids = new Solids();
    solids.setStatic(ground('floor'));
    rig.world?.(solids);
    const tracks = feet.map(() => [] as T.Vector3[]);
    let steps = 0,
      cost = 0,
      frames = 0,
      mark = 0;
    rig.onStep = () => steps++;
    mark = performance.now();
    perform(rig, cell, new T.Vector3(), (s) => {
      cost += performance.now() - mark;
      frames++;
      rig.node.updateMatrixWorld(true);
      if (s.actTime > 0.8) feet.forEach((f, i) => tracks[i].push(f.getWorldPosition(new T.Vector3())));
      mark = performance.now();
    });
    let sum = 0,
      worst = 0,
      n = 0,
      all = 0;
    for (const t of tracks) {
      const low = Math.min(...t.map((p) => p.y));
      for (let i = 1; i < t.length; i++) {
        all++;
        if (t[i].y > low + 0.014 || t[i - 1].y > low + 0.014) continue;
        const v = Math.hypot(t[i].x - t[i - 1].x, t[i].z - t[i - 1].z) * 60;
        sum += v;
        worst = Math.max(worst, v);
        n++;
      }
    }
    const pace = Math.abs(cell.speed || 1);
    n ||= 1;
    all ||= 1;
    rows.push(
      `${o.species} ${cell.act} ${cell.speed ?? 0} m/s: slip mean ${((sum / n) * 100).toFixed(1)} cm/s (${((sum / n / pace) * 100).toFixed(1)} %), worst ${(worst * 100).toFixed(1)}; ` +
        `down ${((n / all) * 100).toFixed(0)} %; ${(steps / (cell.t ?? 1.2)).toFixed(1)} steps/s; update ${(cost / frames).toFixed(3)} ms`,
    );
    rig.dispose();
  }
  return rows;
}

export async function sheet(o: SheetOptions): Promise<{ url: string; log: string[] }> {
  const size = o.size ?? 260,
    cols = o.cols ?? Math.min(6, o.cells.length),
    rows = Math.ceil(o.cells.length / cols);
  const out = document.createElement('canvas');
  out.width = cols * size;
  out.height = rows * size;
  const c = out.getContext('2d')!;
  const r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  r.setSize(size, size, false);
  air.uFog.value.setHex(0xa3a0b8);
  air.uFogRange.value.set(200, 900);
  const cam = new T.PerspectiveCamera(o.fov ?? 32, 1, 0.02, 400);
  const log: string[] = [];

  for (const [i, cell] of o.cells.entries()) {
    const scene = new T.Scene();
    scene.background = new T.Color(cell.black ? 0xffffff : 0xa3a0b8);
    const on = cell.on ?? 'floor',
      geo = ground(on),
      solids = new Solids();
    solids.setStatic(geo);
    const chalk = document.createElement('canvas');
    chalk.width = chalk.height = 64;
    const k = chalk.getContext('2d')!;
    k.fillStyle = '#77727f';
    k.fillRect(0, 0, 64, 64);
    k.fillStyle = '#6c6775';
    k.fillRect(0, 0, 32, 32);
    k.fillRect(32, 32, 32, 32);
    const tex = new T.CanvasTexture(chalk);
    tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.NearestFilter;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    // Checks of 25 cm, laid on by world position.
    const floor = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { map: { value: tex } },
        vertexShader: `varying vec3 w, n; void main(){ w = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `varying vec3 w, n; uniform sampler2D map; void main(){ vec2 u = abs(n.y) > .5 ? w.xz : w.xy; gl_FragColor = vec4(texture2D(map, u * 2.).rgb * (.8 + .2 * n.y), 1.);
          #include <colorspace_fragment>
        }`,
      }),
    );
    floor.visible = on !== 'air' && !cell.black;
    scene.add(floor);

    let node: T.Object3D,
      rig: Rig | null = null,
      skin: Skin,
      length = 1;
    const pos = new T.Vector3(),
      mid = new T.Vector3();
    if (o.model) {
      const g = await new GLTFLoader().loadAsync(o.model);
      node = g.scene;
      skin = new Skin();
      skin.dress(node);
      node.traverse((m) => {
        if (m.name === 'glow') m.visible = !!cell.mood;
        m.frustumCulled = false;
      });
      const b = new T.Box3().setFromObject(node);
      length = b.getSize(new T.Vector3()).length() * 1.05;
      b.getCenter(mid);
      if (!i) log.push(`box ${b.min.toArray().map((v) => v.toFixed(2))} .. ${b.max.toArray().map((v) => v.toFixed(2))}`);
      scene.add(node);
    } else {
      rig = await rigs[o.species!](cell.seed ?? o.seed ?? 5, cell.grown);
      node = rig.node;
      skin = rig.skin;
      length = Math.max(rig.size.length, rig.size.height);
      rig.world?.(solids);
      scene.add(node);
      const turnUp = perform(rig, cell, pos);
      mid
        .set(0, rig.size.height * 0.5, 0)
        .applyQuaternion(turnUp)
        .add(pos);
    }
    if (cell.aim) mid.copy(pos).add(new T.Vector3(...cell.aim));
    skin.uniforms.uAmbient.value.setHex(0x8f8a9c).lerp(new T.Color(0x4e4858), 0.4);
    skin.uniforms.uKey.value.setHex(0xf3e9dc).multiplyScalar(0.95);
    skin.uniforms.uKeyDir.value.set(0.5, 0.72, 0.38).normalize();
    if (cell.black) {
      skin.uniforms.uMark.value.set(0, 0, 0, 1);
    }
    const a = ((cell.turn ?? 35) * Math.PI) / 180 + (o.model ? 0 : (cell.yaw ?? 0)),
      e = ((cell.up ?? o.up ?? 12) * Math.PI) / 180,
      far = (cell.far ?? o.far ?? 2.4) * length;
    cam.position.set(mid.x + Math.sin(a) * Math.cos(e) * far, mid.y + Math.sin(e) * far, mid.z + Math.cos(a) * Math.cos(e) * far);
    cam.lookAt(mid);
    scene.updateMatrixWorld(true);
    r.render(scene, cam);
    const x = (i % cols) * size,
      yy = ((i / cols) | 0) * size;
    c.imageSmoothingEnabled = false;
    c.drawImage(r.domElement, x, yy);
    c.fillStyle = cell.black ? '#000' : '#fff';
    c.font = '11px monospace';
    c.fillText(cell.label ?? `${cell.act ?? ''} ${cell.act ? (cell.t ?? 1.2).toFixed(2) : (cell.turn ?? '')}`, x + 5, yy + 13);
    rig?.dispose();
  }
  r.dispose();
  return { url: out.toDataURL('image/png'), log };
}
