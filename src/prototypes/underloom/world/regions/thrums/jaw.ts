/**
 * The one Shuttlejaw of the Warrens and the Jaw Run (score/thrums.md: "first hunting Nibs, then living at home"). Through the gap at th-12 one sees both places at once, so there is
 * never more than one of it: it is where the hero is. If somebody can see it as they change places, it gets up and goes there by the worn way, under whoever is on the lip.
 * Otherwise it has simply been there for a while.
 */
import { Vector3 } from 'three';
import type { V3 } from '../../../game/types';
import { societyOf } from '../../../fauna/society';
import type { Creature } from '../../../fauna/creature';
import type { Room } from '../../types';
import { TRACK } from './cuff';

const WARRENS = 'thrums.warrens',
  /** This far from the line the hero has gone over to the other side: once up on the lip, and not before the ramp is behind them again. */
  UP = -7,
  BACK = -9.5;

/** Called by the Jaw Run, which is awake whenever the Warrens are. `at`: the middle of the gap. */
export function oneJaw(r: Room, at: V3, den: V3, rounds: V3[]) {
  const { game } = r,
    world = game.world!,
    society = societyOf(game),
    line = new Vector3(at.x, at.y, at.z + TRACK),
    /** Well in, on either side. */
    ends = [line.clone().setX(at.x - 7), line.clone().setX(at.x + 5)],
    eye = new Vector3(),
    minded = new WeakSet<Creature>();
  /** Where it lived before it went home: the Warrens' own mark. */
  let burrow: V3 | null = null,
    /** 0 the Warrens, 1 the Jaw Run. */
    side = 0,
    wait = 0,
    about = 0;
  const box = (s: number) => world.sites.get(s ? r.id : WARRENS)?.box ?? null,
    lives = (c: Creature, s: number) => !!c.home?.containsPoint(ends[s]),
    sideOf = (c: Creature) => (c.pos.x > at.x ? 1 : 0),
    /** How far it is over the line, on the side where it should be. */
    inside = (c: Creature) => (c.pos.x - at.x) * (side ? 1 : -1),
    seen = (p: V3, high: number) => {
      const d = game.camera.position.distanceTo(p);
      return d < 6 || (d < 70 && game.solids.sight(game.camera.position, eye.copy(p).setY(p.y + high)));
    },
    /** It belongs over there from now on. */
    lodge = (c: Creature, s: number) => {
      const b = box(s);
      if (!b || lives(c, s)) return;
      c.home = b;
      c.den = (s ? den : (burrow ?? ends[0])).clone();
      c.haunts = s ? rounds : [];
    },
    over = (c: Creature) => {
      const near = () => c.target === game.player && c.pos.distanceTo(game.player.pos) < 8;
      let going = false;
      c.behaviours.push({
        name: 'going home',
        want: () => {
          if (lives(c, side) && inside(c) > (going ? 4 : -1)) return (going = false), 0;
          return c.hold || near() ? 0 : 0.86;
        },
        enter: () => void (going = true),
        run() {
          c.doing = 'on its way';
          // Each room has a map of its own, and they overlap by a metre on either side of the line.
          lodge(c, inside(c) > -0.8 ? side : 1 - side);
          const to = lives(c, side) ? ends[side] : line;
          if (c.go(to, 4.4, 0.6, 'run') === 'there' && to === line) lodge(c, side);
        },
      });
    };
  r.every((dt) => {
    let many = 0;
    for (const c of society.creatures) if (c.species === 'shuttlejaw') many++;
    // One more has just come in, as they do later in the game: it goes again before there is a picture with it.
    if ((wait -= dt) > 0 && many <= about) return;
    wait = 0.25;
    about = many;
    const u = game.player.pos.x - at.x,
      ours = society.creatures.filter((c) => c.species === 'shuttlejaw' && !c.dead && !c.gone && !c.carriedBy && (lives(c, 0) || lives(c, 1)));
    side = u > (side ? BACK : UP) ? 1 : 0;
    for (const c of ours) {
      if (!burrow && lives(c, 0) && c.den) burrow = c.den.clone();
      if (minded.has(c)) continue;
      minded.add(c);
      // Its bad leg: it runs, and gets over what is no higher than itself and a half. So the lip and the shelves are safe.
      Object.assign(c, { nature: { ...c.nature, body: { ...c.nature.body, climb: false, up: 1.6 } } });
      over(c);
    }
    // The sums (world/life.ts) reckon with one in each room and more by and by. While it lives, nobody is to come and it is not to go.
    if (ours.length) for (const id of [WARRENS, r.id]) {
      const site = world.sites.get(id);
      if (site) delete world.life.due(site).shuttlejaw;
    }
    if (ours.length > 1) {
      // The one on the wrong side goes first, and nobody sees it go.
      const spare = ours.sort((a, b) => Math.abs(sideOf(a) - side) - Math.abs(sideOf(b) - side)).slice(1);
      for (const c of spare) if (!c.hold && (game.time - c.born < 0.2 || !seen(c.pos, c.height * 0.6))) c.gone = true;
      return;
    }
    const [c] = ours,
      to = side ? den : burrow;
    if (!c || (lives(c, side) && inside(c) > -1) || !box(side) || !to || c.hold || c.target === game.player) return;
    if (seen(c.pos, c.height * 0.6) || seen(to, 0.6)) return;
    lodge(c, side);
    c.halt();
    c.pos.copy(to).y += 0.05;
    c.vel.set(0, 0, 0);
  });
}
