import * as T from 'three';
import type { Entity, Game, HitResult, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { thing } from '../game/registry';
import { Mover } from '../game/solids';
import { Skin } from '../look/materials';
import { blobShadow } from '../player/hero/shadow';
import type { MakeActing, Moment } from './acting';
import { loadFigure, toward } from './figure';
import { bark, card, converse, type Who } from './lines';
import { oakum } from './oakum';
import { quillon } from './quillon';
import { threes } from './threes';
import { hob } from './hob';
import oakumUrl from '../models/Oakum.glb?url';
import quillonUrl from '../models/Quillon.glb?url';
import threesUrl from '../models/Threes.glb?url';
import hobUrl from '../models/Hob.glb?url';

export type { Who } from './lines';

interface Part {
  name: string;
  url: string;
  make: MakeActing;
  radius: number;
  height: number;
  /** Room for the hero to stand and talk, beyond the body. */
  room: number;
  /** What a blow lands on: the sound it makes, and what flies off. */
  struck: [sound: string, pitch: number, burst: string, color: number];
  /** How it answers a blow, and whether you can bounce off it. */
  turned: HitResult;
  pogo: boolean;
  /** Extra light it catches, for dark coats in dark corners. */
  lift: number;
  /** Something of theirs to bump into: where it stands, how wide, how high. */
  prop?: [x: number, z: number, radius: number, height: number];
}
const cast: Record<Who, Part> = {
  oakum: { name: 'Mother Oakum', url: oakumUrl, make: oakum, radius: 1.15, height: 1.75, room: 1.5, struck: ['bell-low', 1.3, 'ember', 0xff8a3a], turned: 'clink', pogo: true, lift: 1.15, prop: [-0.04, 1.22, 0.29, 0.6] },
  quillon: { name: 'Quillon Tace', url: quillonUrl, make: quillon, radius: 0.36, height: 2.6, room: 1.9, struck: ['talk-quillon', 1.4, 'lint', 0xe2d8bd], turned: 'none', pogo: false, lift: 1.3 },
  threes: { name: 'The Ha’penny Three', url: threesUrl, make: threes, radius: 0.42, height: 1.45, room: 1.7, struck: ['nib-alarm', 1, 'lint', 0x62695f], turned: 'none', pogo: true, lift: 1.35 },
  hob: { name: 'Sexton Hob', url: hobUrl, make: hob, radius: 0.48, height: 2.3, room: 1.9, struck: ['bell-low', 0.8, 'dust', 0x9a8c78], turned: 'clink', pogo: true, lift: 1.6 },
};

/** Close enough to be company, and far enough to have left. */
const COMPANY = 6.5;
const manners = ['point', 'offer', 'shrug', 'laugh', 'sad', 'nod', 'shake', 'think', 'whisper', 'pull', 'mid', 'low'] as const;

/** One of the townsfolk, at home: living, looking, and ready to talk. */
export async function person(game: Game, who: Who, at: V3, yaw: number): Promise<Entity> {
  const part = cast[who],
    skin = new Skin();
  skin.uniforms.uLift.value = part.lift;
  const fig = await loadFigure(part.url, skin, true),
    { node } = fig,
    acting = part.make(fig),
    shadow = blobShadow(game.scene);
  const face = new T.Vector3(),
    to = new T.Vector3(),
    mid = new T.Vector3(),
    q = new T.Quaternion();
  const w = Object.fromEntries(manners.map((k) => [k, 0])) as Record<string, number>;
  const now: Moment = { dt: 0, time: 0, game, yaw: 0, tilt: 0, near: 0, talk: 0, saying: 0, as: (k) => w[k] ?? 0, cross: 0, struck: false, dread: 0, blow: false, shut: 0 };
  let blink = 2,
    lid = 0,
    wasForce = 0,
    here = false,
    /** Seconds before they'll speak up again, and seconds of mumbling left. */
    quiet = 3,
    mumble = 0,
    syllable = 0,
    warned = false,
    blows = 0;

  /** Said aloud to nobody in particular, or to you. */
  function speak(text: string | null) {
    if (!text) return;
    game.ui.toast(`${part.name}: ${text}`);
    mumble = Math.min(2.4, 0.5 + text.length * 0.025);
    quiet = 26;
  }
  node.position.copy(at);
  node.rotation.y = yaw;
  let prop: Mover | null = null;
  if (part.prop) {
    const [x, z, r, h] = part.prop,
      geo = new T.CylinderGeometry(r, r, h, 8).translate(x, h / 2, z);
    prop = game.solids.addMover(new Mover(node, geo, 'metal'));
    geo.dispose();
  }
  const off = game.bus.on('cycle', ({ phase }) => {
    if (phase === 'toll') warned = false;
  });

  const e: Entity = {
    ...thing(who, node, ['npc', 'interact'], at),
    name: who,
    yaw,
    radius: part.radius,
    height: part.height,
    skin,
    face: acting.half,
    pogo: part.pogo,
    lockable: false,
    mass: 900,
    focus: (out) => acting.face.localToWorld(out.copy(acting.at)),
    scan: () => card(game, who),
    interact: {
      label: `Talk to ${who === 'threes' ? 'the Ha’penny Three' : part.name}`,
      radius: part.room,
      ready: () => !game.ui.busy,
      use(g) {
        const { lines, after } = converse(g, who);
        void g.ui.talk(e, lines).then(() => !g.signal.aborted && after());
      },
    },
    hit(h, g) {
      now.cross = 1;
      now.struck = true;
      const [sound, pitch, burst, color] = part.struck;
      g.sound.play(sound, h.at, { pitch, gain: 0.8 });
      g.fx.burst(burst, h.at, { count: 6, color, dir: to.copy(h.dir).negate().setY(0.6) });
      if (h.from === g.player) {
        g.save.flags['hit.' + who] = (g.save.flags['hit.' + who] ?? 0) + 1;
        if (blows <= 0) speak(bark(g, who, h.kind === 'plunge' ? 'trodden' : 'struck'));
        blows = 1.6;
      }
      return part.turned;
    },
    update(dt, g) {
      node.position.copy(e.pos);
      node.rotation.y = e.yaw;
      const hero = g.player,
        flat = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z) - e.radius,
        level = Math.abs(hero.pos.y - e.pos.y) < 4;
      const act = g.ui.act?.who === who ? g.ui.act : null;
      if (flat > 45 && !act) {
        // Nobody can see them breathe from there.
        shadow.update(e.pos, part.radius * 1.15, g.solids);
        return;
      }

      acting.face.localToWorld(face.copy(acting.at));
      to.copy(hero.pos).setY(hero.pos.y + hero.height * 0.86).sub(face).applyQuaternion(q.copy(node.quaternion).invert());
      const aside = Math.atan2(to.x, to.z),
        close = level && flat < COMPANY && Math.abs(aside) < 2.1;
      now.dt = Math.min(dt, 0.05);
      now.time = g.time;
      now.near += ((close || act ? 1 : 0) - now.near) * toward(dt, 3);
      now.talk += ((act ? 1 : 0) - now.talk) * toward(dt, 4);
      now.yaw = aside * now.near;
      now.tilt = Math.atan2(-to.y, Math.hypot(to.x, to.z) + 0.3) * now.near;
      mumble -= dt;
      now.saying += ((act?.typing || mumble > 0 ? 1 : 0) - now.saying) * toward(dt, 14);
      if (mumble > 0 && !act && (syllable -= dt) < 0) {
        syllable = 0.15 + Math.random() * 0.08;
        g.sound.play('talk-' + who, face, { gain: 0.6, pitch: 0.92 + Math.random() * 0.16 });
      }
      for (const k of manners) w[k] += ((act?.act === k ? 1 : 0) - w[k]) * toward(dt, 6);
      now.cross = Math.max(0, now.cross - dt / 2.6);
      now.dread += ((g.cycle.phase === 'toll' || g.cycle.phase === 'beat' ? 1 : 0) - now.dread) * toward(dt, 2);
      now.blow = g.cycle.phase === 'beat' && g.cycle.force - wasForce > 0.12;
      wasForce = g.cycle.force;

      // Eyelids: quick down, slower up, now and then twice.
      if ((blink -= dt) < 0) {
        lid = 1;
        blink = Math.random() < 0.2 ? 0.3 : 1.8 + Math.random() * 3.6;
      }
      lid = Math.max(0, lid - dt / 0.17);
      now.shut = Math.min(1, Math.sin(lid * Math.PI) * 1.4);

      // A remark as you go by, a worse one when the bells start.
      quiet -= dt;
      blows -= dt;
      if (!g.ui.busy && level) {
        if (close && !here && quiet < 0 && flat > 1.2) speak(bark(g, who, 'pass'));
        else if (g.cycle.phase === 'toll' && !warned && flat < 11) {
          warned = true;
          speak(bark(g, who, 'toll'));
        }
      }
      if (close !== here && (close || flat > COMPANY + 2)) here = close;

      fig.reset();
      acting.update(now);
      now.struck = false;
      skin.light((g as Loom).light, mid.copy(e.pos).setY(e.pos.y + e.height * 0.6), dt);
      shadow.update(e.pos, part.radius * 1.15, g.solids);
    },
    dispose() {
      off();
      if (prop) game.solids.removeMover(prop);
      shadow.dispose();
      fig.dispose();
      skin.dispose();
    },
  };
  return game.things.add(e);
}
