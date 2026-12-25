/**
 * Glims find the water, stay in it and light it; line up and point away from what they fear while it is far off, get out of its way when it is
 * near and go out when it is very near; come to look at somebody who keeps still; and leave nothing, their lamp included.
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/glim.js     (`failed` should say 'nothing')
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {},
  expect = (ok, what) => void (ok || failed.push(what));
const s = await pen(g, { high: 14, half: 26, build: (m) => m.zone('water', 0, 0, 0, 50, 12, 50) });
const bare = new Set(g.scene.children),
  lamps = g.light.lamps.length;
const a = await spawn(g, 'glim', V(-10, 4, 0), { den: V(-10, 5, 0) });
let wet = 0,
  steps = 0,
  far = 0;
s.tally.ms = s.tally.steps = 0;
await run(g, 30, () => {
  steps++;
  wet += a.around.pool(a.pos) ? 1 : 0;
  far = Math.max(far, a.pos.distanceTo(V(-10, 5, 0)));
});
Object.assign(out, { wet: wet / steps, far: +far.toFixed(1), cost: cost(g) });
expect(wet / steps > 0.95, 'leaves the water');
expect(far < 9, 'does not stay where it belongs');
expect(g.light.lamps.length === lamps + 1 && g.light.lamps.at(-1).on > 0.9, 'does not light the water');
expect(out.cost < 0.35, `costs ${out.cost} ms`);

// Something that eats fish, made of nothing.
const eel = { id: 9e6, kind: 'eel', tags: new Set(['creature']), node: new T.Object3D(), pos: V(14, 5, 0), vel: V(0, 0, 0), yaw: 0, radius: 0.5, height: 0.6, mass: 40, hp: 5, dead: false, update() {} };
g.things.add(eel);
g.run(3);
const away = a.pos.clone().sub(eel.pos).normalize();
out.points = a.rig.aim ? +away.dot(a.rig.aim).toFixed(2) : null;
out.tight = +a.rig.tight.toFixed(2);
out.farOff = { doing: a.doing, lit: +a.rig.lit.toFixed(2), d: +a.pos.distanceTo(eel.pos).toFixed(1) };
expect(out.points > 0.9 && out.tight > 0.8, 'does not point away from an eel');
expect(a.rig.lit > 0.9, 'goes out too early to be read');
eel.pos.copy(a.pos).add(V(4, 0, 0));
const at = a.pos.clone();
g.run(1.2);
out.close = { doing: a.doing, lit: +a.rig.lit.toFixed(2), went: +a.pos.distanceTo(at).toFixed(1) };
expect(out.close.lit < 0.3 || a.pos.distanceTo(eel.pos) > 7, 'does not go out');
expect(out.close.went > 1.5, 'does not get out of the way');
eel.gone = true;
g.run(12);
expect(a.rig.lit > 0.8 && !a.rig.aim, 'does not come on again');

// Somebody who keeps still.
g.player.place(V(-10, 0, 6), 0);
g.run(1);
let near = 99;
for (let k = 0; k < 40; k++) (g.run(0.5), (near = Math.min(near, a.pos.distanceTo(g.player.pos))));
out.company = +near.toFixed(1);
expect(near < 3.5, 'takes no interest in somebody who keeps still');

a.hit({ kind: 'strike', damage: 1, from: g.player, at: a.pos.clone(), dir: V(0, 0, 1), knock: 1 }, g);
g.run(0.6);
expect(a.rig.lit < 0.2, 'does not go out when it is hit');
a.hit({ kind: 'strike', damage: 99, from: g.player, at: a.pos.clone(), dir: V(0, 0, 1), knock: 1 }, g);
g.player.place(V(0, 300, 0), 0);
await run(g, 30, () => !leftover(g, bare).length);
out.left = leftover(g, bare);
expect(a.gone && !out.left.length, 'something of it is left');
expect(g.light.lamps.length === lamps, 'its lamp is still there');
out.failed = failed.length ? failed : 'nothing';
return out;
