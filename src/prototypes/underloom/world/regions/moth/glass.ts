/** Blown glass. The two faces only add light, so they can share a drawing, in either order.
 * Neither face writes depth: the candle, the Lens and the little lights behind it keep their own depth. */
import * as T from 'three';
import { Mover } from '../../../game/solids';
import { air } from '../../../look/air';
import type { Room } from '../../types';

export function glassMaterial(lights: T.Vector4[] = []) {
  const material = new T.ShaderMaterial({
    uniforms: { ...air, lamps: { value: Array.from({ length: 3 }, (_, i) => lights[i] ?? new T.Vector4(0, 0, 0, 0)) } },
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 point, local, face;
      varying float rolled;
      attribute float lip;
      void main() {
        point = (modelMatrix * vec4(position, 1.)).xyz;
        local = position;
        face = mat3(modelMatrix) * normal;
        rolled = lip;
        gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 point, local, face;
      varying float rolled;
      uniform vec4 lamps[3];
      uniform vec3 uHero;
      uniform vec2 uFogRange;
      uniform float uLens;
      void main() {
        vec3 ray = point - cameraPosition;
        float d = length(ray);
        ray /= max(.001, d);
        // Keep the whole hat and scarf clear, even when the eye passes through the shoulder of the bell.
        vec3 to = uHero - cameraPosition;
        float along = dot(to, ray);
        vec3 off = to - ray * along;
        off.y *= .63;
        float clear = smoothstep(.18, .9, d) * smoothstep(.7, 1.24, length(off) + max(0., d - along));
        clear *= (1. - .75 * uLens) * (1. - smoothstep(uFogRange.x, uFogRange.y, d));
        if (clear < .001) discard;

        // A slight wave in the blowing, fixed in the glass. The catches of light travel over it.
        vec3 wave = sin(local.yzx * vec3(5., 3., 4.) + sin(local.zxy * 2.1));
        // A negative roll gives the width of a bay of leaded lights. Each
        // diamond was blown and cut separately, with a slight crown of its own.
        vec3 n = normalize(face + wave * .019);
        vec3 stain = vec3(0.);
        if (rolled < 0.) {
          vec3 across = abs(face.x) > .5 ? vec3(0., 0., -1.) : vec3(1., 0., 0.);
          vec2 p = vec2(dot(across, local) / -rolled, local.y / 2.3);
          vec2 q = fract(p) - .5;
          float cut = .5 - abs(q.x) - abs(q.y);
          float tint = .5 + .5 * sin(dot(floor(p), vec2(14.21, 2.86)));
          n = normalize(n + (across * q.x + vec3(0., q.y, 0.)) * (cut > 0. ? .21 : -.09));
          stain = mix(vec3(.25, .57, .77), vec3(1., .51, .19), tint) *
            ((cut > 0. ? .115 : .035) + .17 * exp(-16. * abs(cut)));
        }
        vec3 v = reflect(ray, n);
        float edge = 1. - abs(dot(ray, n));
        float rim = edge * edge * edge;
        vec3 glass = stain + vec3(.28, .66, .77) * (.034 + .42 * rim + .15 * max(0., rolled));
        // Broad light of the quilting above, with a narrow second return from the inner skin.
        float sky = smoothstep(.05, .85, v.y);
        float line = abs(dot(v.xz, vec2(.86, -.51)));
        float gleam = (.18 + sky) * (.24 * exp(-60. * line * line) + .36 * exp(-980. * line * line));
        glass += vec3(.68, .88, 1.) * (gleam + sky * sky * .07) * (.25 + edge);
        for (int i = 0; i < 3; ++i) {
          vec3 l = lamps[i].xyz - point;
          float a = 1. - dot(v, l / max(.001, length(l)));
          glass += vec3(1., .59, .28) * lamps[i].w * (.17 * exp(-13. * a) + 1.25 * exp(-240. * a));
        }
        gl_FragColor = vec4(glass, clear);
      }`,
  });
  material.forceSinglePass = true;
  return material;
}

/** A single skin folded out at its foot and gathered into a hollow knob. On the big bell the
 * open arch spans the same sixty degrees as the old collision, with a rolled cut edge. */
function blown(R: number, h: number, open: boolean) {
  const n = open ? 108 : 32, pos: number[] = [], lip: number[] = [], index: number[] = [];
  const profile = [
    [0, 1.01], [.008, 1.026], [.024, 1.03], [.043, 1.005], [.24, 1.02],
    [.49, 1], [.61, .968], [.705, .91], [.8, .797], [.875, .668], [.94, .478], [.982, .262],
    [.998, .12], [1, .068], [1.02, .06], [1.046, .097], [1.078, .102], [1.102, .082], [1.116, .042],
  ];
  const lintel = 5;
  const arch: T.Vector3[] = [];
  for (const [j, [y, width]] of profile.entries()) {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, inGap = open && i >= 6 && i < 24;
      const start = j * n + i, end = j * n + (i + 1) % n;
      const u = (i - 15) / 9;
      const rise = open && j === lintel && Math.abs(u) <= 1 ? .32 + .17 * Math.sqrt(1 - u * u) : y;
      pos.push(Math.sin(a) * R * width, rise * h, Math.cos(a) * R * width);
      lip.push(j < 3 || j >= 13 ? 1 : 0);
      if (j && !(inGap && j <= lintel)) index.push(start - n, end - n, end, end, start, start - n);
    }
  }
  const tip = lip.length;
  pos.push(0, h * 1.12, 0);
  lip.push(1);
  for (let i = 0; i < n; i++) index.push(tip - n + i, tip - n + (i + 1) % n, tip);
  const g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  if (open) {
    const point = (i: number, j: number) => new T.Vector3().fromArray(pos, (j * n + i) * 3);
    for (let j = 0; j < lintel; j++) arch.push(point(6, j));
    for (let i = 6; i <= 24; i++) arch.push(point(i, lintel));
    for (let j = lintel - 1; j >= 0; j--) arch.push(point(24, j));
    const edge = new T.TubeGeometry(new T.CatmullRomCurve3(arch), 84, .072, 10);
    const offset = lip.length;
    pos.push(...edge.attributes.position.array);
    index.push(...Array.from(edge.index!.array, (i) => i + offset));
    lip.push(...new Array(edge.attributes.position.count).fill(.54));
    g.setAttribute('normal', new T.Float32BufferAttribute([...g.attributes.normal.array, ...edge.attributes.normal.array], 3));
    edge.dispose();
    g.setIndex(index);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  }
  g.setAttribute('lip', new T.Float32BufferAttribute(lip, 1));
  return g;
}

export function glass(r: Room) {
  const show = (geometry: T.BufferGeometry, at: T.Vector3, size: T.Vector3) => {
    const lights = r.game.light.lamps.filter((l) => !l.live).map((l) =>
      new T.Vector4(l.at.x, l.at.y, l.at.z, Math.min(r.has('bell') ? 0.52 : 1, l.power / 3) * Math.max(0, 1 - at.distanceTo(l.at) / (l.radius + size.y)))
    ).sort((a, b) => b.w - a.w);
    const mesh = new T.Mesh(geometry, glassMaterial(lights));
    mesh.position.copy(at);
    mesh.renderOrder = 4;
    // Show and put away the glass with its plinth, including the room's first offscreen draw.
    r.m.group.add(mesh);
    r.off(() => {
      mesh.removeFromParent();
      geometry.dispose();
      mesh.material.dispose();
    });
    return mesh;
  };
  if (r.has('glass-foot')) r.marks('glass-foot').forEach(({ at }, i) => {
    const size = r.marks('glass-size')[i].at.clone().sub(at);
    const geometry = blown(size.x, size.y, r.has('bell'));
    // Put the bell's solid up after the bake, or the candle cannot light the room.
    const solid = r.game.solids.addMover(new Mover(show(geometry, at, size), geometry, 'glass'));
    // The big one stands right before the climb to the high door: the eye goes into it rather than into the hero's hat.
    solid.clear = r.has('bell');
    r.off(() => r.game.solids.removeMover(solid));
  });
  if (r.has('glass-sill')) {
    const origin = r.mark('glass-sill').at, pos: number[] = [], index: number[] = [], width: number[] = [];
    r.marks('glass-sill').forEach(({ at }, i) => {
      const a = at.clone().sub(origin), b = r.marks('glass-head')[i].at.clone().sub(origin), k = pos.length / 3;
      pos.push(a.x, a.y, a.z, b.x, a.y, b.z, b.x, b.y, b.z, a.x, b.y, a.z);
      const span = Math.hypot(a.x - b.x, a.z - b.z);
      width.push(...Array(4).fill(-span / Math.round(span / 2.2)));
      index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('lip', new T.Float32BufferAttribute(width, 1));
    g.setIndex(index);
    g.computeVertexNormals();
    show(g, origin, r.mark('glass-head').at.clone().sub(origin));
  }
}
