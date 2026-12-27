import * as T from 'three';
import type { Mason } from '../areas/mason';
import type { Zone } from '../game/solids';
import { air, fogPars } from './air';

export interface WaterLook {
  /** 0 you can see the bottom, 1 it's dye. */
  murk?: number;
  /** Froth riding on it. */
  foam?: boolean;
  /** Metres a second it runs, x and z. */
  flow?: [number, number];
  /** What it mirrors, where the sky's own colour is wrong for it: under trees, indoors. */
  mirror?: number;
  /** 0..1 light of its own, for dye: it keeps its colour in a black cellar. */
  glow?: number;
  /** Skip the swimmable zone: a gutter, a trough. */
  shallow?: boolean;
  /** It lies on a floor and stops where it likes: the sheet's square edge is eaten away by up to so many metres, and is wet and dark before it ends. */
  ragged?: number;
}

/**
 * A sheet of water, and the zone that makes it swimmable (returned). `y` is the surface, `depth` goes down.
 * It is painted, not simulated: the sky's own colours in flat patches, a few drawn-out glints, dark where you look down.
 */
export function water(m: Mason, x: number, y: number, z: number, w: number, d: number, depth: number, color = 0x3f5f5c, look: WaterLook = {}): Zone {
  const zone: Zone = look.shallow
    ? { kind: 'water', box: new T.Box3(), on: false }
    : m.zone('water', x, y - depth, z, w, depth, d, { color });
  const geo = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const at = geo.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const p = m.world(x + at.getX(i), y, z + at.getZ(i));
    at.setXYZ(i, p.x, p.y, p.z);
  }
  // How much light the place has, taken the first time it is drawn: by then every lamp is hung.
  const lit = new T.Color(1, 1, 1),
    above = m.world(x, y + 0.4, z),
    mesh = waterSheet(geo, new T.Color(color), look, lit, [w, d]);
  mesh.name = 'water';
  mesh.onBeforeRender = () => {
    const key = new T.Color();
    m.light.at(above, lit, key, new T.Vector3());
    lit.lerp(key, 0.4);
    mesh.onBeforeRender = () => {};
  };
  m.group.add(mesh);
  return zone;
}

/** The surface alone, also used for dye spreading across a floor. Ripples stay at world scale as it spreads. */
export function waterSheet(geo: T.BufferGeometry, color: T.Color, look: WaterLook, lit = new T.Color(1, 1, 1), size?: [number, number]) {
  const flow = look.flow ?? [0.06, 0.03];
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: {
        ...air,
        edge: { value: new T.Vector3((size?.[0] ?? 0) / 2, (size?.[1] ?? 0) / 2, size ? look.ragged ?? 0 : 0) },
        color: { value: color },
        lit: { value: lit },
        glow: { value: look.glow ?? 0 },
        // Alpha is how much of the sky it replaces: what is left still moves and brightens with the time.
        mirror: { value: new T.Vector4(...new T.Color(look.mirror ?? 0).toArray(), look.mirror === undefined ? 0 : 0.85) },
        run: { value: new T.Vector4(flow[0], flow[1], look.murk ?? 0.5, look.foam ? 1 : 0) },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec3 vWorld; varying vec2 vOn; void main(){ vOn = uv * 2. - 1.; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color, lit; uniform float glow; uniform vec4 run, mirror;
        uniform vec3 edge; varying vec2 vOn;
        ${fogPars}
        void main(){
          float wet = 1.;
          if(edge.z > 0.){
            // How far inside a well rounded sheet, less what the floor takes from it here.
            float round = min(edge.x, edge.y) * .8;
            vec2 off = abs(vOn) * edge.xy - edge.xy + round;
            float in_ = round - length(max(off, 0.)) - min(max(off.x, off.y), 0.) - edge.z * (airNoise(vWorld.xz * 1.3 + 3.) * .75 + airNoise(vWorld.xz * 4.1) * .3);
            if(in_ < 0.) discard;
            wet = smoothstep(.1, .16, in_);
          }
          vec3 to = vWorld - cameraPosition;
          float d = length(to);
          vec3 v = to / d;
          // Texels near by, smooth far off, like every other surface.
          vec2 p = mix((floor(vWorld.xz * 14.) + .5) / 14., vWorld.xz, smoothstep(9., 22., d));
          vec2 go = p - run.xy * uTime;
          float swell = airNoise(go * vec2(.55, .9) + uTime * .12), chop = airNoise(go * vec2(1.9, 3.3) - uTime * vec2(.21, .13)), fine = airNoise(go * vec2(5.5, 9.) + uTime * vec2(.3, -.24));
          float h = swell * .5 + chop * .33 + fine * .17;
          bool under = v.y > 0.;
          float graze = pow(1. - abs(v.y), 3.);
          // Reflection comes in patches with drawn edges, not as a gradient.
          float k = graze * 1.25 + (h - .5) * .42;
          float some = smoothstep(.08, .1, k) * .16 + smoothstep(.26, .28, k) * .22 + smoothstep(.5, .53, k) * .3;
          vec3 sky = skyTone(normalize(vec3(v.x, abs(v.y) + .12, v.z) + vec3(chop - .5, 0., fine - .5) * .3));
          sky = mix(sky, mirror.rgb, mirror.a) * mix(vec3(1.), lit, .6);
          vec3 deep = color * max(lit, vec3(glow * 1.3));
          vec3 c = mix(deep * (.62 + .16 * smoothstep(.47, .5, h)), sky, some * (under ? .5 : 1.));
          // Glints: the line where two swells pass through each other.
          float line = 1. - smoothstep(.0, .035 + .02 * graze, abs(swell - chop));
          c += sky * step(.5, line * smoothstep(.4, .62, fine)) * .22 * smoothstep(40., 12., d);
          if(run.w > .5){
            float f = airNoise(go * 1.3 + 9.) * .6 + airNoise(go * 5.) * .4;
            c = mix(c, lit * vec3(.72, .74, .66), step(.6, f) * (.35 + .4 * step(.68, f)));
          }
          float a = clamp(mix(.42, 1.05, run.z) + graze * .5 + line * .1, 0., .985);
          c = mix(deep * .3, c, wet);
          a = mix(.42, a, wet);
          gl_FragColor = vec4(airy(c), a);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.renderOrder = 2;
  return mesh;
}

/** Every sheet of water in a room's group, in the order its shape asked for them. */
export const watersOf = (group: T.Object3D) => {
  const all: T.Object3D[] = [];
  group.traverse((o) => o.name === 'water' && all.push(o));
  return all;
};
/** Lift or sink a sheet `by` metres from where the shape put it. The zone to swim in is the caller's to move with it. */
export const shiftWater = (sheet: T.Object3D, by: number) => {
  sheet.position.y = by;
};
