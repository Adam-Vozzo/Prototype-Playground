import * as T from 'three';
import type { Solids } from '../../game/solids';
import type { RigMaker, RigState } from '../../game/types';
import { air } from '../../look/materials';
import url from '../../models/Shears.glb?url';
import { Folds } from './folds';
import { Body, Chain, clamp, Gaze, Legs, Pose, ramp, smooth, Spring } from './kit';

const UP = [0, 1, 0] as const;
/** Arm, forearm, three wires. */
const folds = new Folds(
  [[46, 0, 7], [1, 0, 0], [84, 0, -8], [76, 0, -36], [54, 0, -58]],
  {
    spread: [[[1, 0.13, 0.16], UP], [[1, 0.02, -0.08], UP], [[1, -0.03, -0.16], UP], [[0.86, -0.02, -0.52], UP], [[0.6, 0, -0.8], UP]],
    // Falling: elbows out, hands back.
    stoop: [[[0.72, 0.16, 0.34], UP], [[0.42, 0.02, -0.9], UP], [[0.14, 0.04, -1], UP], [[0.02, 0.02, -1], UP], [[-0.1, 0, -1], UP]],
    // Put away, like a folded umbrella with somebody still inside.
    fold: [
      // Turned over at the elbow, as a bird's is, so that both halves hang.
      [[0.26, -0.2, -0.94], [-0.95, 0.1, 0]],
      [[0.1, -0.1, 0.99], [1, 0.16, 0]],
      [[0.1, -0.72, -0.72], [1, 0.1, 0]],
      [[0.06, -0.6, -0.82], [1, 0.1, 0]],
      [[0.02, -0.5, -0.9], [1, 0.1, 0]],
    ],
    // Both wings up and round in front: the umbrella itself.
    canopy: [
      [[0.8, 0.56, 0.4], [-0.4, 0.9, 0.1]],
      [[0.5, 0.12, 0.86], [0.24, 0.94, 0.3]],
      [[-0.12, -0.42, 0.9], [0.4, 0.75, 0.45]],
      [[0.42, -0.62, 0.72], [0.62, 0.6, 0.3]],
      [[0.78, -0.62, 0.3], [0.7, 0.66, 0]],
    ],
    flat: [[[1, -0.08, 0.1], UP], [[0.9, -0.02, 0.35], UP], [[0.92, 0, 0.12], UP], [[0.96, 0.02, -0.3], UP], [[0.6, 0, -0.8], UP]],
  },
);

const D = Math.PI / 180;
/** The neck's four bones, degrees forward of upright, then how far the beak dips. */
const necks = {
  rest: [70, -20, -24, 50, 6],
  tall: [24, 4, -6, 14, -4],
  fly: [84, -46, -44, 76, 2],
  stoop: [78, 66, 74, 84, 20],
  look: [70, 10, 40, 100, 48],
  bow: [58, 72, 116, 146, 76],
  peck: [84, 104, 128, 136, 62],
  sleep: [76, -64, 24, 112, 58],
  back: [18, -52, -36, 60, -14],
  limp: [96, 92, 96, 92, 6],
};
type Neck = keyof typeof necks;
const FORE = new T.Vector3(0, 0, 1);

export function shadowMaterial(map: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: { ...air, map: { value: map }, k: { value: 0 }, fold: { value: 1 } },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -6,
    vertexShader: /* glsl */ `
      varying vec2 vU; varying float vFar; uniform float fold;
      void main(){ vU = uv; vec3 p = position; p.x *= fold; vec4 w = modelMatrix * vec4(p, 1.); vFar = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      varying vec2 vU; varying float vFar; uniform sampler2D map; uniform float k; uniform vec3 uFog; uniform vec2 uFogRange;
      void main(){
        float a = texture2D(map, vU).a * k * (1. - smoothstep(uFogRange.x, uFogRange.y, vFar));
        if(a < .01) discard;
        gl_FragColor = vec4(uFog * .008, a);
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Its shadow, which gets there first. Not an oval: wings, neck and beak, laid on whatever is under it from any height.
 * Pale and wide when it is high up, small and hard when it is nearly on you.
 */
class Shade {
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private from = new T.Vector3();
  private n = new T.Vector3();
  private q = new T.Quaternion();
  private k = 0;
  constructor() {
    outline ??= draw();
    plane ??= new T.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2);
    this.mesh = new T.Mesh(
      plane,
      shadowMaterial(outline),
    );
    this.mesh.renderOrder = 1;
    this.mesh.name = 'shade';
  }
  step(node: T.Object3D, s: RigState, solids: Solids | null, spread: number, dead: boolean) {
    const { mesh } = this;
    if (mesh.parent !== node.parent && node.parent) node.parent.add(mesh);
    const hit = solids && !dead && !s.grounded ? solids.ray(this.from.copy(s.pos).setY(s.pos.y + 0.3), DOWN, 40) : null,
      high = hit ? hit.distance : 0;
    const want = hit ? smooth((high - 0.6) / 1.6) * (0.78 - 0.3 * clamp(high / 16)) : 0;
    this.k += (want - this.k) * (1 - Math.exp(-s.dt * 10));
    mesh.visible = this.k > 0.02 && node.visible;
    if (!hit || !mesh.visible) return;
    this.n.copy(hit.normal);
    if (this.n.y < 0) this.n.negate();
    mesh.position.copy(hit.point).addScaledVector(this.n, 0.02);
    mesh.quaternion.setFromUnitVectors(node.up, this.n).multiply(this.q.setFromAxisAngle(node.up, s.yaw));
    mesh.scale.setScalar(0.9 + 0.35 * clamp(high / 14));
    mesh.material.uniforms.k.value = this.k;
    mesh.material.uniforms.fold.value = 0.34 + 0.66 * spread;
  }
}
const DOWN = new T.Vector3(0, -1, 0);
let outline: T.CanvasTexture | null = null,
  plane: T.PlaneGeometry | null = null;
/** Seen from above, beak at the bottom of the picture. */
function draw() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  for (const [w, alpha] of [[5, 0.35], [2, 0.5], [0, 1]] as const) {
    g.fillStyle = g.strokeStyle = `rgba(0,0,0,${alpha})`;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.beginPath();
    const half = [[0, 62], [1, 50], [2, 44], [3, 38], [10, 36], [20, 37], [31, 34], [30, 30], [26, 26], [18, 26], [9, 25], [4, 24], [4, 18], [7, 8], [2, 14]];
    half.forEach(([x, y]) => g.lineTo(32 + x, y));
    for (const [x, y] of half.slice().reverse()) g.lineTo(32 - x, y);
    g.closePath();
    g.fill();
    if (w) g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.magFilter = T.NearestFilter;
  return t;
}

/** The Shears: a heron in mourning. The wings carry it, the neck does the thinking, the legs do the harm. */
const shears: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 2.6),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const torso = j('Body'),
    neck = [j('Neck1'), j('Neck2'), j('Neck3'), j('Neck4')],
    head = j('Head'),
    upper = j('Upper'),
    lower = j('Lower'),
    grip = j('Grip');
  const wings = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return {
      s,
      arm: j('Arm' + k),
      fore: j('Fore' + k),
      wires: [1, 2, 3].map((n) => j(`Wire${k}${n}`)),
      hems: [j(`Hem${k}1`), j(`Hem${k}2`)],
      eye: j('Eye' + k),
      claws: [j(`Claw${k}A`), j(`Claw${k}B`)],
      twirl: new Spring(),
      turns: 0,
    };
  });
  const legs = new Legs(
    body,
    wings.map(({ s }, i) => {
      const k = s > 0 ? 'L' : 'R';
      return { hip: j('Leg' + k), knee: j('Shin' + k), foot: j('Foot' + k), flat: true, home: new T.Vector3(s * 0.075, 0, 0.02), pole: new T.Vector3(s * 0.1, 0, -1), group: i, sole: 0.062 };
    }),
    0.7,
  );
  const loose = [
    new Chain(body, [j('BandL1'), j('BandL2'), j('BandL3')], 0.21, { stiff: [26, 14, 9], damp: 3.2, gravity: 6 }),
    new Chain(body, [j('BandR1'), j('BandR2'), j('BandR3')], 0.28, { stiff: [22, 12, 7], damp: 2.8, gravity: 6 }),
    new Chain(body, [j('TailL1'), j('TailL2')], 0.4, { stiff: [70, 34], damp: 6, gravity: 4 }),
    new Chain(body, [j('TailR1'), j('TailR2')], 0.4, { stiff: [62, 30], damp: 5.5, gravity: 4 }),
  ];
  const pose = new Pose(
    {
      air: 0, // 1 the legs belong to the sky
      pitch: 0,
      y: 0,
      flap: 0,
      open: 0.02,
      reach: 0, // legs swung forward to take something
      hang: 0, // legs straight down under a weight
      claw: 0, // claws: 0 as they stand, 1 wide, -1 shut
      lift: 0, // one foot tucked up
      tell: 0,
      spread: 0,
      stoop: 0,
      fold: 0,
      canopy: 0,
      flat: 0,
      n1: necks.rest[0],
      n2: necks.rest[1],
      n3: necks.rest[2],
      n4: necks.rest[3],
      nod: 0,
      dead: 0,
    },
    {
      air: [7, 0.9],
      pitch: [6, 0.75],
      y: [8, 0.8],
      open: [30, 0.45],
      reach: [13, 0.7],
      hang: [8, 0.7],
      claw: [26, 0.6],
      lift: [5, 0.9],
      spread: [8, 0.9],
      stoop: [12, 0.9],
      fold: [6, 0.9],
      canopy: [4.6, 0.7],
      flat: [6, 0.7],
      // Each bone follows the one below it.
      n1: [10, 0.8],
      n2: [9, 0.75],
      n3: [8, 0.7],
      n4: [7.4, 0.66],
      nod: [9, 0.6],
      dead: [4, 0.8],
    },
  );
  const hold = (k: Neck, quick = 0) => {
    const [n1, n2, n3, n4, nod] = necks[k];
    pose.set({ n1, n2, n3, n4, nod: nod + quick });
  };
  const gaze = new Gaze(rand),
    bank = new Spring(),
    heading = new T.Vector3(),
    level = new T.Vector3(),
    wind = new T.Vector3(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    q0 = new T.Quaternion(),
    q1 = new T.Quaternion(),
    middle = new T.Vector3(0, 1.0, 0);
  const grabbed = new T.Vector3(),
    home = new T.Vector3();
  let beat = rand() * 9,
    tick = rand() * 9,
    act = '',
    favourite = rand() < 0.5 ? 0 : 1,
    force = 0,
    footing = 0,
    was = false;

  const tails = [j('TailL1'), j('TailR1')],
    shade = new Shade();

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      { act: a, actPhase: f, actTime: t } = s;
    const dead = s.dead || a === 'dead',
      standing = (footing = s.grounded ? 0.2 : footing - dt) > 0 && !dead,
      speed = s.vel.length();
    tick += dt;
    if (a !== act) {
      if (a === 'alert' || a === 'cry') pose.kick('open', 4);
      if (a === 'perch') favourite = rand() < 0.5 ? 0 : 1;
      act = a;
    }
    body.rest(s.dt);
    pose.clear();
    if (standing && !was) {
      legs.plant();
      pose.kick('y', -2.2);
    }
    was = standing;

    const climb = !standing && speed > 0.6 ? Math.asin(clamp(s.vel.y / speed, -1, 1)) : 0;
    if (dead) {
      hold('limp');
      pose.set({ dead: 1, flat: 1, air: 1, y: s.grounded ? -0.98 : -0.3, open: 0.35 });
    } else if (standing) {
      hold('rest');
      pose.set({ fold: 1, y: -0.07 });
      if (speed > 0.3) pose.set({ y: -0.13, pitch: 0.12 });
    } else {
      hold('fly');
      // Beats when it has to climb or hurry; otherwise lies on the air.
      const work = clamp(0.24 + s.vel.y * 0.16 + (speed < 3 ? 0.5 : 0) + Math.max(0, speed - 9) * 0.06, 0.05, 1);
      pose.set({ spread: 1, air: 1, claw: -0.7, flap: work, pitch: -climb * 0.55 - (speed < 2.5 ? 0.3 : 0), y: -0.45 });
    }
    switch (a) {
      case 'loom':
        // Stalls over you, wings up, both feet down and open: this is what the shadow was about.
        hold('look');
        pose.set({ spread: 1, flap: 0.5, pitch: -0.62, hang: 1, reach: 0.35, claw: 1, tell: ramp(f, 0, 0.25), open: 0.5 });
        break;
      case 'stoop':
        hold('stoop');
        pose.set({ spread: 0, stoop: 1, flap: 0, pitch: -climb * 0.85, reach: 0.25, claw: 1, tell: 1, open: 0.04 });
        break;
      case 'snatch':
        hold('look');
        pose.set({ spread: 1, stoop: 0, flap: 0.9, pitch: -0.5, reach: 1, claw: f < 0.4 ? 1 : -1, tell: f < 0.6 ? 1 : 0 });
        break;
      case 'carry':
        // It looks at what it has got.
        hold('look', 14 * Math.sin(t * 1.3));
        pose.set({ flap: 1, hang: 1, claw: -1, pitch: -0.34, open: 0.04 });
        break;
      case 'drop':
        hold('look', 10);
        pose.set({ flap: 0.4, hang: 1, claw: 1, pitch: -0.3, open: 0.6 });
        break;
      case 'cry':
        hold('tall');
        pose.set({ open: 0.42 + 0.12 * Math.sin(t * 34) });
        break;
      case 'alert':
        hold('tall');
        pose.set({ open: 0.1, fold: 0.85, spread: standing ? 0.15 : 1 });
        break;
      case 'perch':
        hold('rest');
        pose.set({ lift: 1 });
        break;
      case 'bow':
        hold('bow', 3 * Math.sin(t * 0.8));
        pose.set({ canopy: 1, fold: 0, pitch: 0.22, open: 0 });
        break;
      case 'eat': {
        const jab = Math.sin(t * 5.2);
        hold(jab > -0.2 ? 'peck' : 'back');
        pose.set({ pitch: jab > -0.2 ? 0.55 : 0.2, open: 0.16 + 0.16 * Math.sin(t * 17), y: -0.16, spread: 0.12, fold: 0.88 });
        break;
      }
      case 'stuck':
        // Both points in the floor, and pulling.
        hold('peck', 3 * Math.sin(t * 19));
        pose.set({ pitch: 0.55, open: 0, y: -0.16 + 0.02 * Math.sin(t * 19), spread: 0.35, fold: 0.7 });
        break;
      case 'sleep':
        hold('sleep', 2 * Math.sin(tick * 1.1));
        pose.set({ lift: 1, y: -0.1 + 0.008 * Math.sin(tick * 1.1), open: 0 });
        break;
      case 'stagger':
        hold(f < 0.3 ? 'back' : 'tall', Math.sin(t * 16) * 14);
        pose.set({ spread: 0.6, flat: 0.5, fold: 0, flap: 0.5, pitch: -0.3, open: 0.5 * (1 - f) });
        break;
      case 'held':
      case 'struggle':
        hold('tall', Math.sin(t * 10) * 12);
        pose.set({ spread: 0.8, flap: 1, open: 0.2 + 0.2 * Math.sin(t * 20), hang: 1 });
        break;
      case 'flee':
      case 'run':
        if (!standing) pose.set({ flap: 1 });
        break;
    }
    pose.step(dt, a === 'snatch' ? 1.7 : a === 'stoop' || a === 'loom' ? 1.25 : 1);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);

    // Bank into turns: measured from the way it is really going round.
    level.set(0, 0, 1).applyQuaternion(body.node.quaternion);
    const spin = heading.lengthSq() ? clamp(heading.x * level.z - heading.z * level.x, -0.2, 0.2) / Math.max(dt, 1e-3) : 0;
    heading.copy(level);
    bank.to(standing || dead ? 0 : clamp(spin * 0.55, -0.75, 0.75), dt, 3.2, 0.8);

    // The beat: a quick press down and a longer reach up. Nothing in the wing moves at the same time as anything else.
    beat += dt * (3.4 + 6.4 * clamp(g('flap')));
    const glide = a === 'fly' && speed > 3 ? smooth(Math.sin(tick * 0.55) * 2.2 + 0.4) : 0;
    force += (clamp(g('flap'), 0, 1.2) * (1 - glide * 0.9) - force) * (1 - Math.exp(-dt * 7));
    const wave = (lag: number) => Math.sin(beat - lag + 0.4 * Math.sin(beat - lag));
    const down = wave(0);

    const aloft = clamp(g('air')),
      gone = clamp(g('dead')),
      lean = g('pitch');
    torso.o.position.y += g('y') - down * 0.085 * force * aloft + legs.ground.y * (1 - aloft);
    torso.turn(lean, 0, -bank.x + gone * 0.5);

    /* neck and head */
    const n = [g('n1'), g('n2'), g('n3'), g('n4')].map((v) => v * D);
    gaze.step(body.node, p.set(0, 1.9, 0.6).multiplyScalar(body.scale), dead || a === 'sleep' || a === 'bow' ? null : s.look, dt, 1.5, 0.7, standing && a !== 'sleep' ? 0.8 : 0.3, 6);
    const yaw = gaze.yaw.x * (1 - gone);
    let at = 30 * D;
    neck.forEach((b, i) => {
      // Leaning the body carries the neck with it; the first two bones take most of that back.
      const rock = i === 0 ? lean * 0.55 : i === 1 ? lean * 0.3 : 0;
      b.turn(at - n[i] + rock, -yaw * 0.16, 0);
      if (i === 0) b.swing(0, yaw * 0.12, 0);
      at = n[i];
    });
    // Eyes stay level while the rest of it works. That is how you know it is looking at you.
    head.turn(30 * D - n[3] - lean * 0.15 + g('nod') * D + gaze.pitch.x * 0.7 * (a === 'fly' ? 0.4 : 1), yaw * 0.5, (bank.x + down * 0.02 * force) * 0.8);
    const open = clamp(g('open'), -0.01, 0.9);
    upper.turn(-open * 0.5, 0, 0);
    lower.turn(open * 0.62, 0, 0);

    /* wings */
    const spread = clamp(g('spread'));
    wings.forEach((w, i) => {
      if (rand() < dt * 0.22 && !dead) w.turns++;
      w.eye.turn(0, 0, w.twirl.to(w.turns * (Math.PI / 2) * w.s, dt, 14, 0.6));
      const flutter = (k: number) => Math.sin(tick * (aloft > 0.5 ? 7.5 : 2.1) + k * 1.9 + i) * (dead ? 0 : aloft > 0.5 ? 0.05 + 0.006 * speed : 0.03);
      const beatOf = (lag: number, size: number) => w.s * wave(lag) * size * force * spread;
      const set = (part: number, angle: number) => folds.mix(q, i, part, (k) => g(k)).premultiply(q1.setFromAxisAngle(FORE, angle));
      // Laid out in the body's space, so each has to undo the one it hangs from.
      const arm = beatOf(0, 0.52) + w.s * 0.1 * force;
      w.arm.o.quaternion.copy(set(0, arm));
      q0.copy(w.arm.o.quaternion);
      const fore = arm * 0.7 + beatOf(0.55, 0.5);
      set(1, fore);
      w.fore.o.quaternion.copy(q0).invert().multiply(q);
      q0.copy(q);
      w.wires.forEach(({ o }, k) => {
        set(k + 2, fore * 0.7 + beatOf(1.15 + k * 0.14, 0.62 - k * 0.1) + w.s * flutter(k) * (0.6 + 0.3 * k));
        o.quaternion.copy(q0).invert().multiply(q);
      });
      // Cloth last of all.
      w.hems[0].turn(wave(1.5) * 0.3 * force * spread + flutter(4) * 1.2, 0, 0);
      w.hems[1].turn(wave(1.9) * 0.36 * force * spread + flutter(5) * 1.4, 0, 0);
      const c = g('claw');
      w.claws[0].turn(c > 0 ? -0.55 * c : -1.15 * c, 0, 0);
      w.claws[1].turn(c > 0 ? 0.7 * c : 1.25 * c, 0, 0);
    });

    /* legs */
    const reachOut = clamp(g('reach')),
      hang = clamp(g('hang'));
    legs.legs.forEach((l, i) => {
      const w = wings[i],
        up = i === favourite ? clamp(g('lift')) * (1 - aloft) : 0;
      l.free = Math.max(aloft, up);
      // Trailing, hanging, reaching; the tucked one folds against the skirt.
      l.local.set(w.s * 0.05, 0.94 + g('y'), -1.04);
      l.local.lerp(home.set(w.s * 0.13, 0.16 + g('y'), -0.1 + 0.05 * Math.sin(beat - 1.4) * force), hang);
      l.local.lerp(home.set(w.s * 0.15, 0.2 + g('y'), 0.42), reachOut);
      if (gone > 0) l.local.lerp(home.set(w.s * 0.34, 0.1, i ? -0.72 : -0.5), gone);
      if (up > 0) l.local.lerp(home.set(w.s * 0.07, 0.62, 0.1), up * (1 - aloft));
      // Toes point where the leg does when nothing is underneath.
      const point = aloft * (1 - Math.max(hang, reachOut)) * 2.5 + up * 1.0;
      j(w.s > 0 ? 'FootL' : 'FootR').turn(point, 0, 0);
    });
    if (aloft < 0.98) legs.walk(s, { stance: 0.72, duty: 0.66, lift: 0.3, swing: [0.24, 0.6] }, middle);
    legs.place();

    // What it carries hangs a little under the claws.
    grabbed.set(0, 0, 0);
    for (const l of legs.legs) grabbed.add(p.setFromMatrixPosition(l.spec.foot.o.matrixWorld));
    torso.o.worldToLocal(grabbed.multiplyScalar(0.5));
    grip.o.position.copy(grabbed);
    grip.o.position.y -= 0.34;

    // Coat tails hang when it stands and stream when it doesn't.
    for (const c of tails) c.turn(0.85 * (1 - aloft), 0, 0);
    body.tell(g('tell'), dt);
    shade.step(body.node, s, legs.solids, spread, dead);
    torso.o.updateWorldMatrix(true, true);
    wind.copy(s.vel).multiplyScalar(-0.7);
    wind.y += Math.sin(tick * 5) * 1.5 * aloft;
    for (const c of loose) c.step(dt, wind, dead ? 0.2 : 1);
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Grip', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 2, 10, 'eye'),
    size: { radius: 0.55 * body.scale, height: 1.7 * body.scale, length: 2.4 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.08),
    world: (solids) => void (legs.solids = solids),
    feet: legs.legs.map((l) => l.spec.foot.o),
    get onStep() {
      return legs.onStep;
    },
    set onStep(f) {
      legs.onStep = f;
    },
    dispose: () => {
      shade.mesh.removeFromParent();
      shade.mesh.material.dispose();
      body.dispose();
    },
  };
};
export default shears;
