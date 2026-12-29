import { journey, type Course, type Point } from './course';
import { isSliding, STEP, touchesGem, type firstContact, type Shot } from './physics';
import { landscape, settlement } from './setting';
import { wildlife } from './wildlife';
import { zones } from './zones';
import type { HubWorld } from './hub';
import { terrainFor, type Terrain } from './terrain';
import { Valley } from './valley';
import { Camera, clamp, hiddenAt, random, surface, TAU } from './stack';
import { star, confetti, weather, reflections } from './sky';
import { character, pinkFriend } from './block';
import { friendIcon } from './models';
import { contact, imprint, signatures, trail } from './signatures';
import { burstRing, diamond, drawGem, flag, oval } from './sprites';

export type Aim = { x: number; y: number; power: number; shot: Shot; preview: ReturnType<typeof firstContact> };
export type Flight = { shot: Shot; frame: number; caught?: boolean };
type Impact = 'fruit' | 'gem' | 'dust' | 'launch' | 'win' | 'spring' | 'miss' | 'pad' | 'warp' | 'catch';
export type Scene = {
  next?: Point; locked?: boolean; model?: number; facing?: number;
  feet: Point; aim?: Aim; flight?: Flight; collected: Set<number>; won: boolean; held: boolean; saved: boolean;
};
const ink = '#000';
const duration = (kind: Impact) => kind === 'win' || kind === 'fruit' ? 1.6 : kind === 'launch' ? .35 : .52;
export const MIN_ZOOM = .45;
export const MAX_ZOOM = 2.2;

export class Stage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  camera = new Camera();
  private hero = character();
  private yaw?: number;
  private friend = pinkFriend();
  private friendMarker = friendIcon(21);
  private gem = diamond();
  private focus!: Point;
  private world!: ReturnType<typeof settlement>;
  private fauna!: ReturnType<typeof wildlife>;
  land!: Terrain;
  private valley!: Valley;
  private ground = surface(1, 1);
  private depth = new Float32Array(1);
  private depthWidth = 1;
  private liveDepth = new Float32Array(1);
  private cached = new Camera();
  private magnification = 1;
  private rescaling = false;
  private preference = 1;
  get zoom() { return this.preference; }
  set zoom(value: number) {
    if (Number.isFinite(value)) this.preference = clamp(value, MIN_ZOOM, MAX_ZOOM);
  }
  private top = 96;
  private bottom = 76;
  insets(top: number, bottom: number) {
    this.top = Math.max(top, 0);
    this.bottom = Math.max(bottom, 0);
  }
  private tx = 0;
  private ty = 0;
  hiddenBeads = 0;
  private course!: Course;
  private garden?: HubWorld;
  private idle = 0;
  private impacts: { p: Point; age: number; kind: Impact; strength: number; phase: number }[] = [];
  private impactIndex = 0;
  private recenter = false;
  private tracks: Point[] = [];
  private seeds = Array.from({ length: 90 }, (_, i) => {
    const rnd = random(311 + i * 23);
    return { t: rnd() * TAU, d: rnd(), h: rnd(), r: rnd() };
  });
  portrait = false;
  reduced = false;
  target = Math.PI / 4;
  home = this.target;
  ratio = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  load(course: Course, garden?: HubWorld) {
    if (course !== this.course || this.garden !== garden) {
      this.garden = garden;
      this.land = garden?.land ?? terrainFor(course, journey);
      this.valley = new Valley(course, this.land, !!garden);
      this.world = garden
        ? landscape(this.land, garden.props, garden.water, undefined, 'home' in garden ? zones[garden.zone].hazard : undefined)
        : settlement(course, this.land, this.valley);
      this.fauna = wildlife(course, this.land, !!garden);
    }
    this.course = course;
    this.yaw = undefined;
    this.focus = { ...course.stops[0] };
    this.impacts = [];
    this.tracks = [];
    this.resize(true);
  }

  resize(reset = false) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    // All twelve island numbers must stay legible, including on tall phones.
    const resolution = this.garden && 'home' in this.garden ? Math.min(w / 480, h / 350) : Math.max(w / 580, h / 400);
    const pixel = clamp(Math.round(resolution), 1, 5);
    const width = this.canvas.width = Math.round(w / pixel);
    const height = this.canvas.height = Math.round(h / pixel);
    this.ctx.imageSmoothingEnabled = false;
    this.ratio = w / width;
    this.ground = surface(width + 128, height + 128);
    this.depth = new Float32Array((width + 128) * (height + 128));
    this.liveDepth = new Float32Array(width * height);
    this.cached.angle = NaN;
    const portrait = w / h < .87;
    if (reset || portrait !== this.portrait) {
      this.portrait = portrait;
      const [a, b] = this.course.stops;
      // The first shot points up the screen on a phone and across the
      // diagonal of a landscape view, wherever the designer put the flag.
      const forward = -Math.PI / 2 - Math.atan2(b.z - a.z, b.x - a.x);
      // Look past the tall return lanes near these three tees.
      let offset = portrait ? .12 : Math.PI / 4;
      if (!portrait && this.course.name === 'Cuckoo Clock') offset = .60;
      if (!portrait && this.course.name === 'Treehouse') offset = 0;
      if (portrait && this.course.name === 'Kite String') offset = .67;
      this.home = this.garden ? (reset ? Math.PI / 4 : this.home) : forward + offset;
      this.target = this.camera.angle = this.home;
    }
    this.frame(1);
  }

  // A travel cut begins with all four gates in view at the new location.
  // Reuse the same terrain and voxel caches throughout the hub visit.
  faceGrove(feet: Point, angle: number) {
    this.focus = { ...feet };
    this.home = this.target = this.camera.angle = angle;
    this.zoom = 1;
    this.yaw = undefined;
    this.tracks = [];
    this.impacts = [];
    this.frame(1);
  }

  // Track a patch of ground around the sprout. Look ahead a little toward
  // the beacon and widen the shot only if the predicted arc needs more room.
  private frame(follow: number, aim?: Aim, next?: Point, arrival = false) {
    const { camera: cam, canvas, focus } = this;
    const { width: w, height: h } = canvas;
    cam.c = Math.cos(cam.angle);
    cam.s = Math.sin(cam.angle);
    const island = this.garden && 'home' in this.garden ? this.garden : undefined;
    cam.tilt = island ? (this.portrait ? .74 : .62) : this.portrait ? .69 : this.garden ? .59 : .54;
    cam.lift = Math.sqrt(1 - cam.tilt ** 2);
    const local = (p: Point) => {
      const x = p.x - focus.x, z = p.z - focus.z;
      return { x: x * cam.c - z * cam.s, y: (x * cam.s + z * cam.c) * cam.tilt - (p.y - focus.y) * cam.lift };
    };
    const first = this.course.stops[0];
    const onTee = Math.hypot(focus.x - first.x, focus.z - first.z) < .6;
    const goal = local(onTee ? this.course.stops[1] : next ?? this.course.stops.at(-1)!);
    const opening = this.portrait && this.course === journey[0];
    const base = this.portrait ? Math.min(w / (opening ? 16.2 : 14.3), h / 18.6) : Math.min(w / 22.5, h / 14.8);
    let scale = (this.garden ? Math.min(w / 16.05, h / 16.75) : base) * this.zoom;
    // Leave room to see the whole crown of the tree during the last clear.
    if (arrival) scale = Math.min(scale, base * (this.portrait ? .75 : .63));
    // At close range keep the player within reach of the middle of the screen.
    const lead = Math.min(2.42, .15 * w / scale);
    const bend = onTee && this.portrait ? local(opening ? this.course.cache : this.course.stops[2]) : goal;
    let x = clamp(goal.x * (onTee ? .27 : .15) + bend.x * (opening && onTee ? .135 : .07), -lead, lead);
    let y = clamp(goal.y * (onTee ? .32 : .22) - .92, -.144 * h / scale, .07 * h / scale);
    if (island) {
      // Fit the perimeter around a fixed centre. Follow the sprout only
      // near the shoreline, or as the player deliberately zooms in.
      const bars = Math.min(h * .34, (h * this.ratio <= 450 ? 108 : 152) / this.ratio);
      scale = Math.min(w / 25.4, (h - bars) / (18 * cam.tilt + 5.2)) * this.zoom;
      const centre = local(island.home);
      const fixed = clamp(2.2 - this.zoom * 1.2, 0, 1);
      x = clamp(centre.x * fixed, -.39 * w / scale, .39 * w / scale);
      y = clamp((centre.y - .68) * fixed, -.32 * h / scale, .32 * h / scale);
    } else if (this.garden) {
      // Look toward the gates on arrival, then centre the traveller as
      // they move inwards so the path back to the plaza stays in view.
      const radius = Math.hypot(focus.x, focus.z);
      const outward = clamp((radius - 19) / 5.6, 0, 1);
      x = 0;
      y = -Math.min(1.15 + 2.4 * outward, h * .22 / scale);
    }
    if (arrival) y = -1.76;
    if (aim) {
      let x0 = -.9, x1 = .9, y0 = -1.55, y1 = .5;
      for (const p of aim.preview.frames) {
        const q = local(p);
        x0 = Math.min(x0, q.x - .7); x1 = Math.max(x1, q.x + .7);
        y0 = Math.min(y0, q.y - .65); y1 = Math.max(y1, q.y + .45);
      }
      const top = Math.min(h * .29, (this.top + 8) / this.ratio);
      const bottom = Math.min(h * .25, (this.bottom + 6) / this.ratio);
      scale = Math.min(scale, w * .96 / (x1 - x0), (h - top - bottom) / (y1 - y0));
      const rx = .48 * w / scale;
      x = clamp(x, x1 - rx, x0 + rx);
      y = clamp(y, y1 - (.5 * h - bottom) / scale, y0 + (.5 * h - top) / scale);
    }
    // Ease in camera space so the sprout stays anchored while rotating.
    const anchor = cam.point(focus);
    const ease = (a: number, b: number) => Math.abs(b - a) < .04 ? b : a + (b - a) * follow;
    const ax = ease(anchor.x, w / 2 - x * scale), ay = ease(anchor.y, h / 2 - y * scale);
    cam.scale = follow === 1 ? scale : ease(cam.scale, scale);
    this.rescaling = cam.scale !== scale;
    cam.cx = ax - (focus.x * cam.c - focus.z * cam.s) * cam.scale;
    cam.cy = ay - ((focus.x * cam.s + focus.z * cam.c) * cam.tilt - focus.y * cam.lift) * cam.scale;
  }

  animate(dt: number, game: Scene) {
    if (!this.reduced) this.idle += dt;
    if (game.facing !== undefined) {
      const from = this.yaw ?? this.home - Math.PI / 6;
      const turn = game.facing - from;
      this.yaw = this.reduced || Math.abs(Math.sin(turn / 2)) < .002 ? game.facing :
        from + Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-24 * dt));
    }
    const cam = this.camera;
    const follow = this.reduced ? 1 : 1 - Math.exp(-12 * dt);
    const feet = game.feet;
    // At 120 Hz an entrance event and the first sample at the far door
    // can straddle display ticks. Detect the jump in the sampled position.
    if ((feet.x - this.focus.x) ** 2 + (feet.z - this.focus.z) ** 2 > 36) this.recenter = true;
    const ground = this.land.height(feet.x, feet.z);
    // Follow more of a high bounce when zoomed close so the cube stays in frame.
    const rise = feet.y - ground;
    const headroom = Math.max(.5, this.canvas.height * .29 / cam.scale - 1.05);
    this.focus = { x: feet.x, z: feet.z, y: feet.y - Math.min(rise * .66, headroom) };
    // Ease toward the stop during descent so the sprout slides across the
    // ground in frame. Never lead through a bounce or across a portal.
    if (game.flight && !this.reduced) {
      const { shot, frame } = game.flight;
      const lookahead = .6 / STEP;
      const slide = shot.slides.find(s => frame < s.end + 1 && frame > s.start - lookahead);
      if (slide) {
        let begin = Math.max(0, slide.start - lookahead);
        for (const e of shot.events) if (e.frame < slide.start) begin = Math.max(begin, e.frame);
        const t = clamp((frame - begin) / (slide.start - begin), 0, 1);
        const start = shot.frames[slide.start], end = shot.frames[slide.end];
        const dx = end.x - feet.x, dz = end.z - feet.z;
        // Use less lead for a short skid or a close-up.
        const travel = Math.hypot(end.x - start.x, end.z - start.z);
        const room = Math.min(4, .2 * Math.min(this.canvas.width, this.canvas.height) / cam.scale);
        const lead = Math.min(.88, travel, room / Math.max(1, Math.hypot(dx, dz)));
        const amount = lead * t * t * (3 - 2 * t);
        this.focus.x += dx * amount;
        this.focus.z += dz * amount;
      }
    }
    const d = this.target - cam.angle;
    const angle = this.reduced || Math.abs(d) < .001 ? this.target : cam.angle + d * (1 - Math.exp(-18 * dt));
    if (angle !== cam.angle) {
      const p = cam.point(this.focus);
      cam.angle = angle; cam.c = Math.cos(angle); cam.s = Math.sin(angle);
      const q = cam.point(this.focus);
      cam.cx += p.x - q.x; cam.cy += p.y - q.y;
    }
    // A portal or respawn has no physical journey to follow. Cut to the
    // new lie on the same frame so the next drag is immediately reachable.
    const arrival = !this.reduced && game.won && this.course === journey.at(-1);
    this.frame(this.recenter ? 1 : arrival ? follow * .35 : follow, game.aim, game.next, arrival);
    this.recenter = false;
    for (const p of this.impacts) p.age += dt;
    this.impacts = this.impacts.filter(v => v.age < duration(v.kind));
  }

  private hidden = (x: number, y: number, height: number) =>
    hiddenAt(this.depth, this.depthWidth, (x - this.tx) / this.magnification, (y - this.ty) / this.magnification, height);

  // Animated sprites stamp their opaque spans into a separate, temporary
  // map. Keep them out of the static cache when they flutter or turn.
  private cover(p: Point) {
    const { width, height } = this.canvas;
    const base = this.camera.point(p).y, up = this.camera.scale * this.camera.lift;
    return (x: number, y: number, w: number, h: number) => {
      for (let j = Math.max(0, y); j < Math.min(y + h, height); j++) {
        const front = p.y + (base - j) / up;
        for (let i = Math.max(0, x); i < Math.min(x + w, width); i++) {
          const k = j * width + i;
          this.liveDepth[k] = Math.max(front, this.liveDepth[k]);
        }
      }
    };
  }

  private behind = (x: number, y: number, height: number) =>
    this.hidden(x, y, height) || hiddenAt(this.liveDepth, this.canvas.width, x, y, height);

  private landscape(feet: Point, won: boolean) {
    const { camera: cam, ctx, cached, ground, world, idle: t, valley } = this;
    const { width, height } = ctx.canvas;
    if (cam.angle !== this.target) {
      // While orbiting, every pixel changes on the next frame. Skip the
      // offscreen margin and blit, then rebuild the cache when we settle.
      this.tx = this.ty = 0;
      this.magnification = 1;
      this.depthWidth = width;
      this.cached.angle = NaN;
      valley.draw(ctx, cam, this.depth);
    } else {
      // The extra border lets us track a jump by moving the finished
      // image and depth map together between scenery updates.
      this.depthWidth = ground.canvas.width;
      // During wheel/pinch easing, transform the cache and its depth map
      // together. Repaint at native resolution once the zoom settles.
      let factor = cam.scale / cached.scale;
      let x = Math.round(cam.cx - cached.cx * factor), y = Math.round(cam.cy - cached.cy * factor);
      if (cam.angle !== cached.angle || (!this.rescaling && factor !== 1) || factor > 1.55 ||
          x > 0 || y > 0 || x + this.depthWidth * factor < width || y + ground.canvas.height * factor < height) {
        Object.assign(cached, cam, { cx: cam.cx + 64, cy: cam.cy + 64 });
        valley.draw(ground, cached, this.depth);
        x = y = -64;
        factor = 1;
      }
      this.tx = x;
      this.ty = y;
      this.magnification = factor;
      ctx.drawImage(ground.canvas, x, y, this.depthWidth * factor, ground.canvas.height * factor);
    }
    if (this.garden) reflections(ctx, cam, t);
    this.liveDepth.fill(-Infinity);
    world.draw(ctx, cam, feet, t, this.hidden, this.liveDepth, won && !this.reduced, this.reduced);
  }

  effect(p: Point, kind: Impact, strength = .7) {
    if (kind === 'miss') this.recenter = true;
    if ((kind === 'dust' || kind === 'launch') && !this.land.wet(p.x, p.z)) {
      if (this.tracks.length === 8) this.tracks.shift();
      this.tracks.push({ ...p });
    }
    if (this.impacts.length === 7) this.impacts.shift();
    this.impacts.push({ p, age: 0, kind, strength: clamp(strength, 0, 1), phase: ++this.impactIndex * 2.39 });
  }

  private effects() {
    const { ctx, camera } = this;
    const u = camera.scale;
    for (const { p, age, kind, phase } of this.impacts) {
      if (kind === 'dust' || kind === 'launch') continue;
      const { x, y } = camera.point(p);
      const win = kind === 'win';
      const t = age / duration(kind);
      if (kind === 'fruit') {
        // A short glint draws the eye to the new fruit as the curtain lifts.
        if (!this.reduced) for (let i = 0; i < 5; i++) {
          const f = (t - .15 - i * .12) * 3;
          if (f <= 0 || f >= 1) continue;
          const r = Math.ceil(Math.sin(f * Math.PI) * u * .105);
          const dx = Math.cos(i * 2.4) * .78, dy = Math.sin(i * 2.4) * .57 - f * .6;
          star(ctx, x + u * dx, y + u * dy, r, i % 2 ? '#fff' : '#ffda45');
        }
        continue;
      }
      if (this.reduced) {
        if (t < .4) oval(ctx, x, y, .82 * u, .36 * u, '#fff', 1, 9);
        continue;
      }
      if (kind === 'catch') {
        // The open skid marks snap shut around the sprout's feet.
        if (t < .55) {
          const r = u * (.75 + .57 * (1 - t / .55) ** 3);
          oval(ctx, x, y, r, r * camera.tilt, t < .24 ? '#fff' : '#6effc4', 2, 4);
        }
        continue;
      }
      if (kind === 'warp' || kind === 'pad') {
        const tint = kind === 'warp' ? '#ce8cff' : '#8affd4';
        for (let j = 0; j < 3; j++) {
          const r = u * (.9 - .6 * t + .07 * j);
          oval(ctx, x, y - u * (t + .18 * j), r, camera.tilt * r, tint, 1, 10);
        }
      }
      if (kind === 'spring') burstRing(ctx, x, y, u, t, '#ff9bdf');
      const count = win ? 56 : 20;
      for (let i = 0; i < count; i++) {
        const s = this.seeds[i];
        const r = (.2 + s.d) * u * (win ? 6 : 1.85) * Math.sqrt(t);
        const dx = Math.cos(s.t + phase) * r;
        const dy = Math.sin(s.t + phase) * r * .54 - t * ((s.h + .3) * (win ? 17 : 4) - t * (win ? 20 : 5)) * u;
        const sz = Math.max(1, Math.round(u * (.055 + s.r * .14) * (1 - t)));
        ctx.fillStyle = kind === 'gem' ? ['#14ccff', '#50ffdb', '#ffffff'][i % 3] : confetti[i % 6];
        ctx.fillRect(Math.round(x + dx), Math.round(y + dy), sz, sz);
      }
    }
  }

  private guide(aim: Aim, feet: Point) {
    const { x: pullX, y: pullY, preview } = aim;
    const { camera: cam, ctx } = this;
    const u = cam.scale, p = cam.point(feet);
    const { frames } = preview;
    const end = cam.point(frames.at(-1)!);
    const hit = !preview.miss, colour = hit ? '#ffffff' : '#ff767e';
    // Keep the pull tether continuous and draw the predicted arc as beads.
    const length = Math.ceil(Math.hypot(pullX, pullY));
    for (let i = 0; i < length; i++) {
      const x = Math.round(p.x + pullX * i / length), y = Math.round(p.y - u * .45 + pullY * i / length);
      ctx.fillStyle = ink; ctx.fillRect(x - 1, y - 1, 3, 3);
    }
    for (let i = 0; i < length; i++) {
      ctx.fillStyle = '#e1ff38';
      ctx.fillRect(Math.round(p.x + pullX * i / length), Math.round(p.y - u * .45 + pullY * i / length), 1, 1);
    }
    oval(ctx, p.x + pullX, p.y - u * .45 + pullY, 4, 4, ink);
    oval(ctx, p.x + pullX, p.y - u * .45 + pullY, 3, 3, '#e1ff38', 2);
    // Sample in screen space so dots stay evenly spaced as the arc bends.
    const step = Math.max(8, u * .27), radius = Math.max(2, Math.round(u * .063));
    let next = .6 * u + (this.idle * 2.3 % 1) * step;
    let prev = p;
    for (let i = 1; i < frames.length; i++) {
      const q = cam.point(frames[i]);
      const span = Math.hypot(q.x - prev.x, q.y - prev.y);
      while (next < span) {
        const k = next / span;
        const x = prev.x + k * (q.x - prev.x);
        const y = prev.y + k * (q.y - prev.y) - u * .5 * cam.lift;
        const height = frames[i - 1].y + k * (frames[i].y - frames[i - 1].y) + .5;
        const behind = this.behind(x, y, height);
        const r = behind ? radius + 1 : radius;
        oval(ctx, x, y, r + 1, r + 1, ink);
        oval(ctx, x, y, r, r, behind ? '#53f8ff' : !hit && i > frames.length * .69 ? colour : '#ffffff', behind ? 1 : 0);
        if (behind) this.hiddenBeads++;
        next += step;
      }
      next -= span;
      prev = q;
    }
    if (hit) {
      oval(ctx, end.x, end.y, u * .61, u * .61 * cam.tilt, ink, 3);
      const behind = this.behind(end.x, end.y, frames.at(-1)!.y);
      const rim = behind ? '#53f8ff' : colour;
      oval(ctx, end.x, end.y, u * .56, u * .56 * cam.tilt, rim, 2, behind ? 10 : 0);
      oval(ctx, end.x, end.y, 2, 2, rim);
    } else {
      for (let i = -4; i <= 4; i++) {
        ctx.fillStyle = colour;
        ctx.fillRect(Math.round(end.x + i - 1), Math.round(end.y + i), 3, 1);
        ctx.fillRect(Math.round(end.x + i - 1), Math.round(end.y - i), 3, 1);
      }
    }
  }

  draw({ feet, aim, flight, collected, won, held, saved, next, locked, model }: Scene) {
    const { ctx, camera: cam, course, idle: t } = this;
    const u = cam.scale;
    this.landscape(feet, won);
    this.fauna(ctx, cam, this.behind, feet, t, this.reduced);
    const player = cam.point(feet);
    this.hiddenBeads = 0;
    for (const [i, p] of this.tracks.entries()) {
      const loc = cam.point(p);
      if (!this.hidden(loc.x, loc.y, p.y + .05))
        oval(ctx, loc.x, loc.y, u * .45, u * .45 * cam.tilt, i + 3 >= this.tracks.length ? '#ffffff65' : '#ffffff30', 1, 7);
    }
    const finish = course.stops.at(-1)!;
    if (!this.reduced) weather(ctx, Math.floor(course.world / 4), t);
    // Keep costume effects below pickups, friends, the guide and the player.
    const mark = signatures[model ?? 0] ?? signatures[0];
    if (flight && !this.reduced) trail(ctx, cam, this.behind, mark, flight.shot, flight.frame);
    for (const { p, age, kind, strength, phase } of this.impacts) {
      if (kind !== 'dust' && kind !== 'launch') continue;
      if (this.reduced) {
        if (age < .21) imprint(ctx, cam, this.behind, mark, p);
      } else contact(ctx, cam, this.behind, mark, p, age / duration(kind), strength, phase, kind === 'launch');
    }
    const goal = cam.point(finish);
    const marker = cam.point(next ?? finish);
    const gemIndex = next ? course.gems.indexOf(next) : -1;
    const isFriend = next === course.cache;
    const { width, height } = ctx.canvas;
    const top = Math.min(height * .4, this.top / this.ratio + 24);
    const bottom = Math.max(height * .61, height - 24 - this.bottom / this.ratio);
    const inView = marker.x >= 8 && marker.x <= width - (locked ? 8 : u) &&
      marker.y > top && marker.y - (locked ? 0 : u * 2) < bottom;
    if (!this.garden && goal.x >= -u * 1.5 && goal.x <= width + u && goal.y > 0 && goal.y - u * 2.5 < height) {
      flag(ctx, goal.x, goal.y + u * .23, u, t, aim ? this.cover(finish) : undefined);
      if (locked) {
        const x = Math.round(goal.x), y = Math.round(goal.y - u * 1.34);
        oval(ctx, x, y, 9, 9, '#000');
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 6, 7, 6);
        ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 4, 3, 4);
        ctx.fillStyle = '#ffb543'; ctx.fillRect(x - 5, y - 1, 11, 7);
        ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y + 1, 3, 3);
      }
    }
    for (const p of course.stops) {
      if (p.kind !== 'fan' && p.kind !== 'portal' && p.kind !== 'ice') continue;
      const loc = cam.point(p);
      if (loc.x < -u || loc.x > width + u || loc.y < 0 || loc.y > height + u * 2) continue;
      const fan = p.kind === 'fan';
      for (let i = 0; i < 6; i++) {
        const f = (i * .37 + t * (fan ? .82 : .52)) % 1;
        const a = 2.4 * i + t * .86;
        const elevated = p.y + .15 + f * (fan ? 1.4 : .64);
        const { x, y } = cam.point({ x: p.x + Math.cos(a) * .85, z: p.z + Math.sin(a) * .85, y: elevated });
        if (this.hidden(x, y, elevated)) continue;
        if (p.kind === 'ice') {
          if (f < .2) star(ctx, x, y, 1, '#fff');
        } else {
          ctx.fillStyle = f > .5 ? '#fff' : fan ? '#51ffc9' : '#c585ff';
          ctx.fillRect(Math.round(x), Math.round(y), 1, fan ? Math.ceil(.24 * u) : 2);
        }
      }
    }
    course.gems.forEach((gem, i) => {
      if (collected.has(i)) return;
      const pos = cam.point(gem);
      const groundY = this.land.height(gem.x, gem.z);
      const base = cam.point({ ...gem, y: groundY });
      if (!this.hidden(base.x, base.y, groundY + .1))
        oval(ctx, base.x, base.y, u * .26, u * .26 * cam.tilt, '#000');
      const later = course.goal === 'relay' && i !== gemIndex;
      if (!later && aim && aim.preview.frames.some(p => touchesGem(p, gem))) {
        const radius = u * (.64 + .045 * Math.sin(t * 6));
        oval(ctx, pos.x, pos.y, radius, radius, '#50ffdb', 2, 6);
        star(ctx, pos.x, pos.y - u * .67, 2, '#ffffff');
      }
      if (later) ctx.globalAlpha = .52;
      drawGem(ctx, this.gem, pos.x, pos.y, u, t + i * 1.85, aim ? this.cover(gem) : undefined);
      ctx.globalAlpha = 1;
      if (course.goal === 'relay') {
        const x = Math.round(pos.x), y = Math.round(pos.y - u * .78);
        oval(ctx, x, y, 7, 7, ink);
        const digit = [0b010110010010111, 0b111001111100111, 0b111001111001111][i];
        ctx.fillStyle = later ? '#bbb' : '#75ffff';
        for (let j = 0; j < 15; j++) if (digit & 1 << (14 - j))
          ctx.fillRect(x - 3 + j % 3 * 2, y - 5 + Math.floor(j / 3) * 2, 2, 2);
      } else if (i === gemIndex) {
        oval(ctx, base.x, base.y, u * .67, u * .67 * cam.tilt, '#8cfaff', 1, 8);
      }
    });

    const under = this.land.height(feet.x, feet.z);
    if (this.garden) {
      for (const [i, p] of this.garden.friends.entries()) {
        const { x, y } = cam.point(p);
        if (x < -u || x > width + u || y < 0 || y > height + u || this.behind(x, y - .25 * u, p.y + .4)) continue;
        oval(ctx, x, y, u * .29, cam.tilt * u * .29, '#000');
        // The nearest residents turn towards a visitor and hop to greet them.
        const dx = feet.x - p.x, dz = feet.z - p.z;
        const near = this.reduced ? 0 : clamp((4.4 - Math.hypot(dx, dz)) / 2, 0, 1);
        const glance = clamp((dx * Math.cos(this.home) - dz * Math.sin(this.home)) / 1.6, -1, 1);
        const facing = this.home + near * (Math.PI / 6 + glance * .82);
        this.friend(ctx, cam, x, y, t + 1.71 * i, .9, facing, false, aim ? this.cover(p) : undefined,
          this.reduced ? 0 : .24 + near);
      }
    } else if (!saved) {
      const { x, z } = course.cache;
      const ground = { x, y: this.land.height(x, z), z };
      const pos = cam.point(ground);
      oval(ctx, pos.x, pos.y, u * .33, cam.tilt * u * .33, '#0009');
      this.friend(ctx, cam, pos.x, pos.y, t, 1, this.home, true, aim ? this.cover(ground) : undefined);
    }
    if (saved) this.friend(ctx, cam, player.x - u * .94, player.y - u * .08, t, .78, this.home);
    const sliding = isSliding(flight);
    const floor = cam.point({ ...feet, y: under });
    if (!this.hidden(floor.x, floor.y, under + .08)) {
      oval(ctx, floor.x, floor.y, u * .66, cam.tilt * u * .66, '#0009');
      if (sliding) {
        oval(ctx, floor.x, floor.y, u * .88, cam.tilt * u * .88, '#fff', 1, 4);
      } else if (!flight && !won) {
        oval(ctx, floor.x, floor.y, u * .87, cam.tilt * u * .87, '#000', 2, 8);
        oval(ctx, floor.x, floor.y - 1, u * .87, cam.tilt * u * .87, '#ffffff', 1, 8);
      }
    }
    if (aim) this.guide(aim, feet);
    let squash = held ? .12 + (aim?.power ?? 0) * .2 : .03 * Math.sin(t * 3.7);
    if (flight && !sliding) {
      squash = -.06;
    } else if (!held && !this.reduced) {
      const impact = this.impacts.find(v => v.kind === 'dust' && v.age < .28);
      if (impact) squash += .29 * Math.cos(impact.age * 27) * (1 - impact.age / .28);
    }
    this.hero(ctx, cam, player.x + (aim?.x ?? 0) * .07, player.y + (aim?.y ?? 0) * .04,
      t, squash, !held && !flight && !won, this.reduced ? undefined : flight, this.yaw ?? this.home - Math.PI / 6, model);
    this.effects();
    // Keep the next beacon's bearing visible when exploring away from the trail.
    if (!this.garden && !won && !inView) {
      const dx = marker.x - player.x, dy = marker.y - player.y;
      const edge = Math.max(0, Math.min(1, dx ? (dx > 0 ? width - 24 - player.x : 24 - player.x) / dx : Infinity,
        dy ? (dy > 0 ? bottom - player.y : top - player.y) / dy : Infinity));
      const x = clamp(player.x + dx * edge, 24, width - 24), y = clamp(player.y + dy * edge, top, bottom);
      oval(ctx, x, y, 15, 15, ink);
      oval(ctx, x, y, 14, 14, '#fff', 1);
      if (gemIndex >= 0) drawGem(ctx, this.gem, x, y, 14, t);
      else if (isFriend) ctx.drawImage(this.friendMarker, Math.round(x) - 10, Math.round(y) - 11, 21, 21);
      else flag(ctx, x - 4, y + 9, 6.4, t);
      const length = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = isFriend ? '#ff75dc' : gemIndex >= 0 ? '#5aeaff' : '#ff7827';
        const r = Math.floor(3 - i / 2);
        ctx.fillRect(Math.round(x + (16 + i) * dx / length) - r, Math.round(y + (16 + i) * dy / length) - r, 2 * r + 1, 2 * r + 1);
      }
    }
  }
}
