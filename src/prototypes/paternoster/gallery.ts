/**
 * A lineup for judging models at the size and angle they're played at, and close up.
 *   #/paternoster?gallery=head|back|arm|legs|tool|gun|device|foes|bosses|props|hero
 *   &page=0 &per=8 &yaw=0.5 (turn) &pitch=0.92 &dist=9 &walk=1 &clay=1 &ids=stewpot,wrench
 * Drag to turn. `window.__pn.png()` works here too.
 */
import * as THREE from 'three';
import { dist } from './core/math';
import type { Foe, Hero, KitModel, Slot } from './core/types';
import { SLOTS } from './core/types';
import { FOES } from './foes/registry';
import { HeroView } from './hero/view';
import { itemsFor, itemDef } from './kit/registry';
import { propGallery } from './land/gallery';
import { Shape } from './look/mesh';
import { Stage } from './look/stage';
import { freshProfile } from './sim/profile';
import { Wear } from './sim/wear';

export function openGallery(shell: HTMLElement, canvas: HTMLCanvasElement, what: string, q: URLSearchParams, signal: AbortSignal): () => void {
  const num = (k: string, d: number) => Number(q.get(k) ?? d);
  const stage = new Stage(canvas);
  const w = stage.world;
  w.uFog.value.set(0.13, 0.11, 0.13);
  w.uFogR.value.set(40, 60);
  w.uSky.value.set(0.62, 0.62, 0.68);
  w.uGround.value.set(0.36, 0.32, 0.32);
  w.uSun.value.set(0.55, 0.5, 0.42);
  w.uHead.value.set(0, -50, 0, 0.1);
  const per = num('per', 8);
  const page = num('page', 0);
  const ids = q.get('ids')?.split(',');
  const walk = num('walk', 0);
  const cells: { o: THREE.Object3D; tick(dt: number, t: number): void; name: string }[] = [];
  const hero = (over: Partial<Hero>): Hero =>
    ({ x: 0, y: 0, z: 0, vx: 0, vz: walk * 4.5, kx: 0, kz: 0, r: 0.36, h: 1.9, yaw: 0, hp: 1, hpMax: 1, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 }, act: 'free', st: 0, swing: null, combo: 0, dodgeDir: { x: 0, z: 1 }, ammo: 9, ammoMax: 9, soupCd: 0, soupMax: 1, dodgeCd: 0, dodgeMax: 1, charges: 1, deviceCd: [0, 0, 0], deviceMax: [1, 1, 1], fuses: 3, safe: 0, aimYaw: 0, pulse: { swing: 0, hit: 0, shoot: 0, soup: 0, dodge: 0 }, ...over }) as Hero;
  const dressed = (wear: Record<string, string>, name: string) => {
    const p = freshProfile();
    Object.entries(wear).forEach(([slot, def], i) => {
      p.bag.push({ uid: i + 1, def, volts: 12, sockets: [] });
      if (slot === 'device') p.devices[0] = i + 1;
      else p.worn[slot as Exclude<Slot, 'device'>] = i + 1;
    });
    const v = new HeroView(stage);
    v.wear(new Wear(p));
    const holder = new THREE.Group();
    holder.add(v.object);
    const h = hero({});
    cells.push({ o: holder, name, tick: (dt, t) => v.pose(h, dt, t) });
  };
  if ((SLOTS as readonly string[]).includes(what)) {
    const list = ids ? ids.map(itemDef) : itemsFor(what as Slot).slice(page * per, page * per + per);
    for (const d of list) dressed({ [what]: d.id }, d.id);
  } else if (what === 'hero') {
    dressed({}, 'bare');
    // a few random outfits
    for (let i = 1; i < per; i++) {
      const o: Record<string, string> = {};
      for (const s of SLOTS) {
        const l = itemsFor(s);
        o[s] = l[(i * 7 + page * 5 + s.length * 3) % l.length].id;
      }
      dressed(o, `outfit ${i}`);
    }
  } else if (what === 'foes' || what === 'bosses') {
    const list = Object.values(FOES).filter((d) => (d.role === 'boss') === (what === 'bosses') && (!ids || ids.includes(d.kind)));
    for (const d of list) {
      const f = { x: 0, y: 0, z: 0, vx: 0, vz: walk * d.speed, wx: 0, wz: walk * d.speed, r: d.r, h: d.h, yaw: 0, hp: 1, hpMax: 1, id: 3, kind: d.kind, def: d, state: q.get('state') ?? 'idle', st: num('st', 0.2), age: 3, tell: num('tell', 0), awake: true, quirks: [], promoted: false, hyped: 0, mem: {}, ouch: 0, away: false, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 }, enc: null } as unknown as Foe;
      const v = d.view(stage, f);
      f.view = v;
      cells.push({ o: v.object, name: d.kind, tick: (dt, t) => v.pose(f, dt, t) });
    }
  } else if (what === 'props') for (const p of propGallery(stage).slice(page * per, page * per + per)) cells.push({ o: p.object, name: p.name, tick: () => {} });

  const gap = num('gap', what === 'bosses' ? 7 : what === 'props' ? 3.4 : 1.9);
  const cols = Math.ceil(Math.sqrt(cells.length * 2));
  const turns: THREE.Group[] = [];
  cells.forEach((c, i) => {
    const g = new THREE.Group();
    g.position.set((i % cols) * gap - ((cols - 1) * gap) / 2, 0, Math.floor(i / cols) * gap * 1.25);
    g.add(c.o);
    stage.scene.add(g);
    turns.push(g);
  });
  const rows = Math.ceil(cells.length / cols);
  const floor = stage.mesh(new Shape().box(80, 0.1, 80, { at: [0, -0.05, 0], color: 0x8a8078, tile: 'tilefloor', uv: 1 }), 'static');
  stage.scene.add(floor);
  let yaw = num('yaw', 0.35);
  const pitch = num('pitch', 0.92);
  const zoom = num('dist', Math.max(6, cols * gap * 1.35));
  if (q.has('clay')) (w.uAtlas.value.image as HTMLCanvasElement).getContext('2d')!.fillRect(0, 0, 512, 512);
  const size = () => stage.resize(shell.clientWidth || 1, shell.clientHeight || 1);
  size();
  const ro = new ResizeObserver(size);
  ro.observe(shell);
  let t = 0;
  const draw = (dt: number) => {
    t += dt;
    cells.forEach((c, i) => {
      turns[i].rotation.y = yaw;
      c.tick(dt, t);
    });
    const cz = ((rows - 1) * gap * 1.25) / 2;
    stage.camera.position.set(0, 0.8 + Math.sin(pitch) * zoom, cz + Math.cos(pitch) * zoom);
    stage.camera.lookAt(0, 0.8, cz);
    w.uFocus.value.set(0, 0, cz);
    w.uHole.value.set(-999, -999, 1, 0);
    stage.render(dt, t);
  };
  let drag = 0;
  canvas.addEventListener('pointerdown', (e) => ((drag = e.clientX), canvas.setPointerCapture(e.pointerId)), { signal });
  canvas.addEventListener('pointermove', (e) => e.buttons && ((yaw += (e.clientX - drag) * 0.01), (drag = e.clientX)), { signal });
  let last = performance.now();
  let raf = requestAnimationFrame(function tick(now) {
    raf = requestAnimationFrame(tick);
    if (!q.has('halt')) draw(Math.min(0.05, (now - last) / 1000));
    last = now;
  });
  (window as unknown as Record<string, unknown>).__pn = {
    names: cells.map((c) => c.name),
    set: (y: number) => (yaw = y),
    run: (s: number) => { for (let i = 0; i < s * 30; i++) draw(1 / 30); },
    png: () => (draw(0), canvas.toDataURL('image/png')),
    triangles: () => stage.renderer.info.render.triangles,
  };
  void dist;
  void (null as KitModel | null);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    stage.dispose();
  };
}
