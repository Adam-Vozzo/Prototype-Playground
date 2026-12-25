import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Kermes.glb?url';
import { Blink, Body, clamp, Pose, ramp } from './kit';

/** The Kermes: a pincushion while you look at it. When you don't, it goes up on its points and hurries. */
const kermes: RigMaker = async (seed, size) => {
  const body = await Body.make(url, seed, 0.4, size),
    { rand } = body,
    torso = body.joint('Body'),
    eyes = ['L', 'R'].map((k) => body.joint('Eye' + k)),
    legs = ['L', 'R'].flatMap((k, s) => [1, 2, 3].map((n) => ({ s: s ? -1 : 1, n, j: body.joint(`Leg${k}${n}`) })));
  const pose = new Pose(
    { up: 0, fat: 1, flat: 0, lean: 0, roll: 0, legs: 0 },
    { up: [16, 0.6], fat: [22, 0.35], flat: [18, 0.4], lean: [14, 0.6], roll: [14, 0.6], legs: [20, 0.8] },
  );
  const blink = new Blink(rand);
  // So red that it can be found in the dark.
  body.skin.uniforms.uLift.value = 1.7;
  let tick = rand() * 9,
    act = '';
  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Body', 0, 4, 15, 'mouth'),
    eye: body.point('Body', 0, 6, 14, 'eye'),
    size: { radius: 0.17 * body.scale, height: 0.27 * body.scale, length: 0.34 * body.scale },
    update(s: RigState) {
      const dt = Math.min(s.dt, 1 / 20),
        { act: a, actPhase: f, actTime: t } = s,
        dead = s.dead || a === 'dead',
        speed = Math.hypot(s.vel.x, s.vel.z),
        going = !dead && s.grounded && speed > 0.05;
      tick += dt * (going ? 1 + speed * 2 : 1);
      if (a !== act) {
        // Whatever happened to it, it wobbles.
        if (a === 'swell') pose.kick('fat', -5);
        act = a;
      }
      body.rest(s.dt);
      pose.clear();
      pose.set({ up: going ? 1 : 0, legs: going ? 1 : 0, fat: 1 + 0.018 * Math.sin(tick * 1.7) });
      if (going) pose.set({ lean: 0.1, roll: 0.09 * Math.sin(tick * 13) });
      let paddle = 0;
      if (a === 'swell') pose.set({ fat: 1 + 0.55 * ramp(f, 0, 0.9), up: 0.7, legs: 1, lean: 0.12 * Math.sin(t * 40) * f });
      if (a === 'struggle' || a === 'held' || (!s.grounded && !dead)) {
        pose.set({ legs: 1 });
        paddle = 1;
      }
      if (dead) pose.set({ flat: 1, fat: 1.12, legs: 1, up: 0, lean: 0.05 });
      pose.step(dt);
      const fat = pose.get('fat'),
        flat = clamp(pose.get('flat'), 0, 1.15),
        out = pose.get('legs');
      torso.move(0, 0.028 * pose.get('up') + (going ? 0.008 * Math.abs(Math.sin(tick * 13)) : 0) - 0.03 * flat).turn(pose.get('lean'), 0, pose.get('roll'));
      torso.o.scale.set(fat * (1 + 0.16 * flat), (fat > 1 ? fat : 2 - fat) * (1 - 0.72 * flat), fat * (1 + 0.16 * flat));
      const shut = dead ? 1 : a === 'swell' ? -0.4 : blink.step(dt, s.mood);
      for (const e of eyes) e.o.scale.set(1 + (a === 'swell' ? 0.3 * f : 0), 1 - 0.88 * Math.max(0, shut), 1);
      for (const { s: side, n, j } of legs) {
        const step = Math.sin(tick * 13 + (n % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI));
        // Drawn in, it has none.
        j.o.scale.setScalar(0.35 + 0.65 * clamp(out));
        j.move(0, 0.012 * (1 - clamp(out)));
        if (paddle) j.turn(0.35 * Math.sin(tick * 5 + n * 1.9), 0.25 * Math.cos(tick * 5 + n * 1.9));
        else if (going) j.turn(-0.28 * Math.max(0, step), 0.3 * Math.cos(tick * 13 + (n % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI)));
        else if (dead) j.turn(-0.4 + 0.1 * n);
      }
      body.tell(0, dt);
    },
    flash: (v) => (body.struck(v, 0.2), pose.kick('fat', -4)),
    dispose: () => body.dispose(),
  };
};
export default kermes;
