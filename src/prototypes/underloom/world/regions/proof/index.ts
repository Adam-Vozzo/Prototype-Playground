/** The living half of the proof region. */
import * as T from 'three';
import { thing } from '../../../game/registry';
import type { Lives } from '../../types';

const lives: Lives = {
  porch(r) {
    const bed = r.mark('bed');
    r.bed(bed.at, { yaw: bed.yaw });
    r.item('proof-lint', r.mark('lint').at);
    r.prop('brazier', r.p(5.5, 0, -3.5));
  },
  async gallery(r) {
    r.prop('crate', r.p(8, 0.9, -3));
    r.read('proof-board', r.p(-9, 1.6, 5), { title: 'A Board', text: 'Somebody has written NORTH on it, and somebody else has written ARE YOU SURE.' });
    await r.life({ dens: { nib: r.marks('den').map((d) => d.at) }, haunts: r.marks('crumbs').map((c) => c.at) });
  },
  async yard(r) {
    r.prop('crate', r.mark('crate').at);
    r.prop('water', r.p(5.4, 0, -10));
    // A platform that goes back and forth over the hole. Moving parts are made here, not in the shape.
    const [x, y, z] = r.doors['proof-drop'].at,
      raft = r.m.part(() => r.m.box(0, 0, 0, 2.4, 0.25, 2.4, { tex: 'plank', tint: 0x9a7a54, solid: 'wood' }), true);
    r.m.place(raft, x + 6, y + 1.6, z);
    const home = raft.node.position.clone();
    let t = 0;
    r.every((dt) => {
      t += dt;
      raft.node.position.z = home.z + Math.sin(t * 0.6) * 3;
    });
    await r.life({ dens: { nib: r.marks('nibs').map((n) => n.at) }, perches: r.marks('perch').map((p) => p.at) });
  },
  async well(r) {
    r.item('proof-key', r.mark('key').at);
    await r.life({ dens: { shuttlejaw: [r.mark('den').at] } });
  },
  stairs(r) {
    // The quick way up and down. It waits where you left it, or comes to the door you come in by.
    r.ride({ id: 'hoist', at: [0, 0, -1.6], size: [2.6, 2.6], stops: [0.3, 12], speed: 4, calls: [[1.9, 0, -1.6], [2.2, 12, -4.2]], names: ['Down', 'Up'] });
  },
  loft(r) {
    const at = r.mark('bell').at,
      bell = r.m.part(() => {
        r.m.lathe(0, 1.4, 0, [[0, 0.5], [0.12, 0.46], [0.6, 0.34], [0.8, 0.1]], 12, { tex: 'iron', tint: 0xc09a50, solid: false });
        r.m.bar([0, 0, -0.7], [0, 2.5, -0.7], 0.07, { tex: 'plank', tint: 0x8a7050, solid: false });
        r.m.bar([0, 2.4, -0.7], [0, 2.3, 0], 0.05, { tex: 'plank', tint: 0x8a7050, solid: false });
      });
    let swing = 0;
    r.add({
      ...thing('proof-bell', bell.node, ['interact'], at),
      radius: 0.6,
      height: 2.4,
      skin: bell.skin,
      interact: {
        label: 'Ring the bell',
        radius: 2,
        use: (g) => {
          swing = 1;
          g.sound.play('bell-mid', at);
          r.done('proof-bell');
        },
      },
      update(dt, g) {
        swing *= Math.exp(-dt * 1.4);
        bell.node.rotation.x = Math.sin(g.time * 7) * swing * 0.2;
        bell.skin.light(r.game.light, at, dt);
      },
      dispose() {
        for (const o of bell.node.children) (o as T.Mesh).geometry.dispose();
        bell.skin.dispose();
      },
    });
  },
  vault(r) {
    r.item('proof-patch', r.mark('patch').at);
    r.onEnter(() => r.done('proof-end'));
  },
  hollow() {},
  nook() {},
  cellar() {},
};
export default lives;
