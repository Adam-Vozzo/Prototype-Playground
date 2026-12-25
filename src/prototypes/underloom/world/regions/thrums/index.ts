/** The living half of the Thrums. See docs/underloom/regions.md. */
import type { Lives, P3, Room } from '../../types';
import { lintWall } from './lintwall';
import * as k from '../../kits/thrums';
import type { Coat } from '../../../areas/mason';

/** The planned things that need nothing but to stand where their mark is. */
const lay = (r: Room, items: Record<string, string>) => {
  for (const [id, mark] of Object.entries(items)) r.item(id, r.mark(mark).at);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
const local = (r: Room, name: string, i = 0): P3 => {
  const o = r.p(0, 0, 0),
    a = r.marks(name)[i].at;
  return [a.x - o.x, a.y - o.y, a.z - o.z];
};
const rings = (r: Room) => {
  for (const q of r.marks('ring')) r.prop('ring', q.at);
};

const lives: Lives = {
  heap() {},
  combings(r) {
    lay(r, { 'th-lint-1': 'lint' });
  },
  stair(r) {
    bed(r);
    lay(r, { 'th-page-stair': 'page' });
  },
  knot() {},
  slipway(r) {
    lay(r, { 'th-notion-felt': 'notion' });
    r.ride({
      id: 'cage',
      at: local(r, 'cage'),
      size: [3.2, 3.2],
      stops: [local(r, 'cage'), local(r, 'cage', 1)],
      speed: 6,
      lever: [1.2, 1.2],
      calls: [[28.6, 0, 3.4], [-30.4, 32, 3.4]],
      names: ['Go up', 'Go down'],
      build: () => {
        const wood: Coat = { ...k.wood, solid: 'wood' };
        r.m.box(0, -0.25, 0, 3.2, 0.25, 3.2, wood);
        for (const s of [-1, 1]) for (const t of [-1, 1]) r.m.bar([s * 1.45, 0, t * 1.45], [0, 3.1, 0], 0.05, { ...k.wood, solid: false }, 5);
        r.m.lathe(0, 2.9, 0, [[0, 0.2], [0.1, 0.3], [0.3, 0.3], [0.4, 0.2]], 8, { tex: 'iron', tint: 0x6a655c, solid: false });
      },
    });
    const [end, more] = r.marks('lintwall');
    lintWall(r, 'end', end, 5, 3.6);
    lintWall(r, 'more', more, 5, 3.6);
  },
  tollroad(r) {
    lay(r, { 'th-page-road': 'page' });
  },
  ropewalk(r) {
    bed(r);
    lay(r, { 'th-patch-bob': 'patch' });
  },
  warrens(r) {
    lay(r, { 'th-pocket-warren': 'pocket' });
  },
  fringe(r) {
    lay(r, { 'th-lint-2': 'lint' });
  },
  garden(r) {
    lay(r, { 'th-spool-garden': 'spool', 'th-page-garden': 'page' });
  },
  jawrun(r) {
    lay(r, { 'th-temper-den': 'temper' });
  },
  westfray(r) {
    lay(r, { 'th-lint-3': 'lint', 'th-patch-rag': 'patch' });
    rings(r);
  },
  gallery(r) {
    bed(r);
    lay(r, { 'th-pin-gallery': 'hoard' });
    rings(r);
  },
  weights(r) {
    bed(r);
    lay(r, { 'th-page-weights': 'page' });
    rings(r);
  },
  bellpull(r) {
    lay(r, { 'th-notion-whistle': 'notion', 'th-page-jars': 'page' });
  },
  pipe() {},
  longdrop(r) {
    lay(r, { 'th-notion-button': 'notion' });
    rings(r);
  },
  landing(r) {
    bed(r);
    lay(r, { 'th-lint-4': 'lint' });
  },
};
export default lives;
