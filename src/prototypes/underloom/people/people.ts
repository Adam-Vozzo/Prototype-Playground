import * as T from 'three';
import type { Entity, Game, TalkLine, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { thing } from '../game/registry';
import { Mover } from '../game/solids';
import { Skin } from '../look/materials';
import { blobShadow } from '../player/hero/shadow';
import type { Moment } from './acting';
import { loadFigure, toward } from './figure';
import { bodies, type Who } from './bodies';
import { torn } from '../sim/notions';
import { bark, card, converse } from './lines';
import { openShop } from '../sim/shop';

export type { Who } from './bodies';

/** Close enough to be company, and far enough to have left. */
const COMPANY = 6.5;

export interface Person extends Entity {
  /** Do something of theirs (a `TalkLine.act`) without a conversation: for `seconds`, or until told otherwise. '' stops it. */
  play(act: string, seconds?: number): void;
  /** Change how they are dressed or placed: a `look`, or none for the usual. */
  wear(look?: string): void;
  /** Somewhere in the world to face instead of the hero. */
  gaze: V3 | null;
}
/** One of the townsfolk, at home: living, looking, and ready to talk. */
export async function person(game: Game, who: Who, at: V3, yaw: number, look?: string): Promise<Person> {
  const part = bodies[who],
    skin = new Skin();
  skin.uniforms.uLift.value = part.lift;
  const [url, make] = await part.load(look),
    fig = await loadFigure(url, skin, true),
    { node } = fig,
    acting = make(fig, look),
    // Before anybody has moved: which way its own bone looks when the face looks straight ahead.
    ahead = (node.updateMatrixWorld(true), new T.Vector3(0, 0, 1).applyQuaternion(node.getWorldQuaternion(new T.Quaternion())).applyQuaternion(acting.face.getWorldQuaternion(new T.Quaternion()).invert())),
    shadow = blobShadow(game.scene);
  if (part.stand) {
    node.scale.setScalar(part.stand[0]);
    skin.uniforms.uTint.value.setHex(part.stand[1]).multiplyScalar(2);
  }
  const face = new T.Vector3(),
    to = new T.Vector3(),
    mid = new T.Vector3(),
    q = new T.Quaternion(),
    eye = new T.Vector3(),
    there = new T.Vector3(),
    seen = new T.Vector3();
  /** How far into each act they are. */
  const w: Record<string, number> = {};
  let doing = '',
    until = 0;
  const now: Moment = { dt: 0, time: 0, game, yaw: 0, tilt: 0, near: 0, talk: 0, saying: 0, as: (k) => w[k] ?? 0, cross: 0, struck: false, shut: 0 };
  let blink = 2,
    lid = 0,
    here = false,
    /** Seconds before they'll speak up again, and seconds of mumbling left. */
    quiet = 3,
    mumble = 0,
    syllable = 0,
    blows = 0;
  /** What they'll call after you when you walk off, what of it is still to come, and seconds until then. */
  let parting: (() => TalkLine[]) | null = null,
    calls: TalkLine[] = [],
    breath = 0;

  /** Said aloud to nobody in particular, or to you. */
  function speak(text: string | null, name = part.name) {
    if (!text) return;
    game.ui.toast(`${name}: ${text}`);
    mumble = Math.min(2.4, 0.5 + text.length * 0.025);
    quiet = 26;
  }
  node.position.copy(at);
  node.rotation.y = yaw;
  /** What of theirs is in the way: a pot beside them, and themselves. */
  const bulk: Mover[] = [];
  const stand = (geo: T.BufferGeometry, surface: 'metal' | 'cloth') => {
    bulk.push(game.solids.addMover(new Mover(node, geo, surface)));
    geo.dispose();
  };
  if (part.prop) {
    const [x, z, r, h] = part.prop;
    stand(new T.CylinderGeometry(r, r, h, 8).translate(x, h / 2, z), 'metal');
  }
  if (part.solid) {
    const [r, h] = part.solid,
      geo = new T.CylinderGeometry(r, r, h, 10, 2),
      at = geo.getAttribute('position');
    // Pointed at the top, too steep for anybody to stay up there.
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i);
      if (y > 0.01) at.setXYZ(i, at.getX(i) * 0.04, h, at.getZ(i) * 0.04);
      else at.setY(i, y < -0.01 ? 0 : h - r * 1.5);
    }
    stand(geo, 'cloth');
  }

  /** Nobody is spoken to through the back of their own shop. */
  const faced = () => {
    eye.copy(game.player.pos).setY(game.player.pos.y + 1.05);
    return [0.95, 0.75, 0.5].some((k) => game.solids.sight(eye, there.copy(e.pos).setY(e.pos.y + part.height * k)));
  };
  const e: Person = {
    ...thing(who, node, ['npc', 'interact'], at),
    name: who,
    yaw,
    radius: part.radius,
    height: part.height,
    skin,
    face: acting.half,
    faces: () => (seen.copy(ahead).applyQuaternion(acting.face.getWorldQuaternion(q)), Math.atan2(seen.x, seen.z)),
    crown: part.crown,
    pogo: part.pogo,
    lockable: false,
    mass: 900,
    gaze: null,
    play(act, seconds = Infinity) {
      doing = act;
      until = game.time + seconds;
    },
    wear: (l) => acting.wear?.(l),
    focus: (out) => {
      acting.face.localToWorld(out.copy(acting.at)).y += part.crown ?? 0;
      return out;
    },
    scan: () => card(game, who),
    interact: {
      label: who === 'threes' ? 'Shop with the Ha’penny Three' : `Talk to ${part.name}`,
      radius: part.room,
      ready: () => !game.ui.busy && (!part.solid || faced()),
      use(g) {
        // Whoever comes to her undone is seen to first, and told things afterwards.
        if (who === 'oakum' && torn(g.save))
          return void import('../story/scenes/sewn').then((m) => m.sewn(g, e)).then((whole) => whole && !g.signal.aborted && !torn(g.save) && e.interact?.use(g));
        // Browsing mustn't spend a greeting, a story flag or an errand payment.
        const talk = () => {
          const said = converse(g, who);
          parting = null;
          void g.ui.talk(e, said.lines).then(() => {
            if (g.signal.aborted) return;
            said.after();
            parting = said.parting;
          });
        };
        if (who !== 'threes') return talk();
        // The talk used to keep the hero safe at the counter. Keep that protection while browsing.
        g.player.freeze(true);
        void openShop(g, talk).finally(() => {
          if (!g.ui.talking) g.player.freeze(false);
        });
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
      // Whoever can't be spoken to is in a scene, and there everybody has their place.
      for (const m of bulk) m.solid = !!e.interact;
      const hero = g.player,
        flat = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z) - e.radius,
        level = Math.abs(hero.pos.y - e.pos.y) < 4;
      // Nobody stays on anybody's head: not even on the very point of it, where it slopes to no side at all.
      if (part.solid && e.interact && hero.grounded && flat < 0 && hero.pos.y > e.pos.y + part.solid[1] * 0.6) {
        to.set(hero.pos.x - e.pos.x, 0, hero.pos.z - e.pos.z);
        if (to.lengthSq() < 1e-4) to.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
        hero.pos.addScaledVector(to.normalize(), dt * 2.4);
      }
      const act = g.ui.act?.who === who ? g.ui.act : null;
      if (flat > 45 && !act) {
        // Nobody can see them breathe from there.
        shadow.update(e.pos, part.radius * 1.15, g.solids);
        return;
      }

      acting.face.localToWorld(face.copy(acting.at));
      if (e.gaze) to.copy(e.gaze);
      else to.copy(hero.pos).setY(hero.pos.y + hero.height * 0.86);
      to.sub(face).applyQuaternion(q.copy(node.quaternion).invert());
      const aside = Math.atan2(to.x, to.z),
        close = level && flat < COMPANY && Math.abs(aside) < 2.1;
      now.dt = Math.min(dt, 0.05);
      now.time = g.time;
      now.near += ((close || act ? 1 : 0) - now.near) * toward(dt, 3);
      now.talk += ((act ? 1 : 0) - now.talk) * toward(dt, 4);
      // Company is worth turning the head for, and so is whatever they were told to look at.
      const heed = e.gaze ? 1 : now.near;
      now.yaw = aside * heed;
      now.tilt = Math.atan2(-to.y, Math.hypot(to.x, to.z) + 0.3) * heed;
      mumble -= dt;
      now.saying += ((act?.typing || mumble > 0 ? 1 : 0) - now.saying) * toward(dt, 14);
      if (mumble > 0 && !act && (syllable -= dt) < 0) {
        syllable = 0.15 + Math.random() * 0.08;
        g.sound.play('talk-' + who, face, { gain: 0.6, pitch: 0.92 + Math.random() * 0.16 });
      }
      if (doing && g.time > until) doing = '';
      const does = act?.act ?? doing;
      if (does) w[does] ??= 0;
      for (const k in w) w[k] += ((does === k ? 1 : 0) - w[k]) * toward(dt, 6);
      now.cross = Math.max(0, now.cross - dt / 2.6);

      // Eyelids: quick down, slower up, now and then twice.
      if ((blink -= dt) < 0) {
        lid = 1;
        blink = Math.random() < 0.2 ? 0.3 : 1.8 + Math.random() * 3.6;
      }
      lid = Math.max(0, lid - dt / 0.17);
      now.shut = Math.min(1, Math.sin(lid * Math.PI) * 1.4);

      // A remark as you go by.
      quiet -= dt;
      blows -= dt;
      if (!g.ui.busy && level && close && !here && quiet < 0 && flat > 1.2) speak(bark(g, who, 'pass'));
      // And something they had nearly forgotten, over your shoulder. Whoever has gone further than that hears it next time.
      breath -= dt;
      if (parting && !g.ui.busy && flat > 2) {
        if (level && flat < 14) calls.push(...parting());
        parting = null;
      }
      if (calls.length && breath <= 0 && !g.ui.busy) {
        const l = calls.shift()!;
        speak(l.text, l.who);
        if (l.act) e.play(l.act, 1.6);
        l.run?.(g);
        // As long as it takes to read: the next one would push it off.
        breath = 1.3 + Math.min(6, (l.who.length + l.text.length) * 0.045);
      }
      if (close !== here && (close || flat > COMPANY + 2)) here = close;

      fig.reset();
      acting.update(now);
      now.struck = false;
      skin.light((g as Loom).light, mid.copy(e.pos).setY(e.pos.y + e.height * 0.6), dt);
      shadow.update(e.pos, part.radius * 1.15, g.solids);
    },
    dispose() {
      for (const m of bulk) game.solids.removeMover(m);
      shadow.dispose();
      fig.dispose();
      skin.dispose();
    },
  };
  for (const m of bulk) m.owner = e;
  return game.things.add(e);
}
