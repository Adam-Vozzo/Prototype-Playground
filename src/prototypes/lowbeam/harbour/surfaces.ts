import * as T from 'three'
import { lettering, SIGNS } from './signs'

export type RGB = [number, number, number]
export type V = [number, number, number]
export const dye = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]
export const SEA = -14
export const YARD = SEA + 3.5

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

export const OFFICE = 0, FLATS = 1, HOTEL = 2, SHED = 3, GLASS = 4, CARGO = 5
const COLS = 24, FLOORS = 48, CELL = 16
const width = COLS * CELL, height = FLOORS * CELL

// Run this small hot loop once per room. Separating it from the RNG and
// layout keeps the first atlas generation fast on a cold browser load.
function drawRoom(pixels: Uint8Array, style: number, x: number, y: number,
                  light: RGB, intensity: number, concrete: number,
                  curtain: number, blind: number, vent: boolean) {
  const band = style === OFFICE || style === GLASS
  for (let v = 0; v < CELL; v++) {
    let i = 4 * (((style * height + y * CELL + v) * width) + x * CELL)
    for (let u = 0; u < CELL; u++, i += 4) {
      let a = concrete, f = 0
      if (style === CARGO) {
        a = (u % 3 ? 179 : 114) + (v > 13 ? 40 : v < 2 ? -65 : 0)
        if (v === 15 || u === 0) a = 51
        if (u === 1) a = 213
        if (u > 10 && v === 11 && vent) a = 250
      } else if (style === SHED) {
        a *= u % 4 ? .94 : .72
        if (v === 0 || u === 0) a *= .62
        if (v >= 9 && v <= 12 && u > 0 && u % 5) {
          a = 47
          f = intensity * .72
        }
      } else if (band) {
        const glass = style === GLASS
        const pane = v > (glass ? 1 : 4) && v < 15 && u > 0 && u !== 8
        if (pane) {
          a = (glass ? 52 : 28) + v * 2
          f = intensity * (u >= curtain || v > blind ? .24 : v > 12 ? 1 : .67)
          if (v < 7 && (u + x) % 5 < 2) f *= .28
        } else if (glass) a = v < 2 ? 66 : 121
        else if (v === 4 || v === 15) a = 77
        else if (v === 3) a = 235
      } else {
        const balcony = style === FLATS
        if (u > (balcony ? 1 : 3) && u < (balcony ? 14 : 12) && v > 3 && v < 13) {
          a = 34 + v
          f = intensity * (u === 8 || u >= curtain || v > blind ? .19 : .94)
        }
        if (balcony) {
          if (v < 5) a = v === 4 ? 228 : v === 0 ? 43 : 128
          if (v > 12) a *= .38
          if (u === 0) a *= .64
          if (v === 6 || (v < 6 && u % 3 === 0)) f *= .23
          if (u > 10 && v > 4 && v < 8 && vent) { a = 109; f = 0 }
        } else if (u === 0 || v === 0) a *= .74
      }
      pixels[i] = f * light[0]
      pixels[i + 1] = f * light[1]
      pixels[i + 2] = f * light[2]
      pixels[i + 3] = a
    }
  }
}

// A floor is the unit of variation. A bank of desks might still be working,
// a hotel's corridor might stay on, most of a residential floor is asleep.
// RGB stores the light behind the glass. Alpha is wall reflectance and AO.
// Mipmaps filter the two independently all the way down to the horizon.
function makeSurfaces() {
  const rnd = random(0xa3ce9)
  const pixels = new Uint8Array(width * height * 4 * (SIGNS+1))
  const colours: RGB[] = [
    [241, 139, 56], [244, 195, 124], [141, 193, 224], [224, 231, 216],
    [245, 115, 32], [136, 194, 165], [155, 164, 213],
  ]
  for (let style = 0; style <= CARGO; style++) {
    for (let y = 0; y < FLOORS; y++) {
      const overtime = rnd() < (style === GLASS ? .24 : .15)
      const fluorescent = rnd() < .55 ? 2 : 3
      const band = style === OFFICE || style === GLASS
      let remaining = 0
      let light = colours[0], level = 0
      for (let x = 0; x < COLS; x++) {
        if (--remaining <= 0) {
          const chance = band ? (overtime ? .8 : .112) : style === FLATS ? .147 : .224
          remaining = band ? 1 + Math.floor(rnd() * 6) : 1
          light = colours[band && rnd() < .59 ? fluorescent : Math.floor(rnd() * colours.length)]
          level = rnd() < chance ? .21 + .78 * rnd() ** 2 : 0
          if (style === HOTEL && x % 12 === 0) {
            level = .32
            light = colours[1]
          }
        }
        const intensity = level * (.64 + .36 * rnd())
        const concrete = 161 + rnd() * 42
        const curtain = rnd() < .26 ? 3 + rnd() * 8 : 15
        const blind = rnd() < .21 ? 6 + rnd() * 5 : 16
        const vent = rnd() < .34
        drawRoom(pixels,style,x,y,light,intensity,concrete,curtain,blind,vent)
      }
    }
  }
  lettering(pixels,width,height)
  const tex = new T.DataArrayTexture(pixels, width, height, SIGNS+1)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}

export const output = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

export function environment(scene: T.Scene) {
  const fog = scene.fog
  return {
    mist: { value: fog?.color ?? new T.Color(0x17202b) },
    density: { value: fog && 'density' in fog ? fog.density : .0025 },
    clock: { value: 0 },
  }
}
export type Environment = ReturnType<typeof environment>

export function cityMaterial(env: Environment) {
  const map = makeSurfaces()
  const material = new T.ShaderMaterial({
    uniforms: { ...env, frontage: { value: map } },
    vertexShader: `
      attribute vec3 tint;
      attribute vec4 surface;
      varying vec3 paint;
      varying vec4 tile;
      varying vec3 eye;
      void main(){
        vec4 vertex = vec4(position,1.);
        #ifdef USE_INSTANCING
          vertex = instanceMatrix * vertex;
        #endif
        vec4 world = modelMatrix * vertex;
        eye = cameraPosition - world.xyz;
        paint = tint;
        tile = surface;
        tile.xy /= vec2(${COLS}.0,${FLOORS}.0);
        gl_Position = projectionMatrix * viewMatrix * world;
        // Painted lettering sits millimetres off the steel in world scale.
        if (surface.z > 5.5) gl_Position.z -= 3.e-7 * gl_Position.w;
      }`,
    fragmentShader: `
      uniform highp sampler2DArray frontage;
      varying vec3 paint;
      varying vec4 tile;
      varying vec3 eye;
      uniform float density;
      uniform vec3 mist;
      void main(){
        vec3 col = paint;
        if(tile.z >= 0.){
          vec4 room = texture(frontage,tile.xyz);
          col = paint * room.a + room.rgb * tile.w;
          if(tile.z < 4.5){
            vec3 n = normalize(cross(dFdx(eye),dFdy(eye)));
            vec3 v = normalize(eye);
            float glass = 1.-smoothstep(.28,.52,room.a);
            float fresnel = pow(1.-min(1.,abs(dot(v,n))),3.);
            vec3 ray = reflect(-v,n);
            float rim = pow(max(0.,dot(ray,vec3(-.384,.241,-.891))),64.);
            col += glass*((.17+fresnel)*mist*.54 + rim*vec3(.021,.027,.036));
            vec3 p = cameraPosition-eye;
            float bounce = max(0.,1.-abs(p.y-3.)*.061);
            float pool = .5+.5*sin(.19*p.x+.16*p.z);
            col += vec3(.021,.008,.002)*bounce*bounce*pool*pool*room.a;
          }
        }
        float d = length(eye);
        // Break up the distant mask before the cell goes out of range.
        if (d > 645.){
          float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if (smoothstep(645.,850.,d) > grain) discard;
        }
        float transmission = exp(-density*density*d*d);
        gl_FragColor = vec4(mix(mist,col,transmission),1.);
        ${output}
      }`,
  })
  return { map, material }
}
