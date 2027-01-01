import {
  Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderMaterial, Vector2, Vector4,
} from 'three'
import type { Finish } from './geometry'

// sRGB base, width of the specular lobe, strength, grain. Final lighting stays linear.
export const hide: Finish = [0x35373c, .52, .46, 1]
export const vinyl: Finish = [0x42464d, .7, .37, .72]
export const rubber: Finish = [0x212327, .68, .23, .43]
export const felt: Finish = [0x323337, .97, .14, 1.3]
export const abs: Finish = [0x2d3036, .44, .48, .31]
export const gloss: Finish = [0x17191c, .22, .82, .06]
export const shadow: Finish = [0x0e1014, .89, .06, .1]
export const satin: Finish = [0x686c72, .36, .94, .22]
export const chrome: Finish = [0xa5a6a4, .14, 1.55, .07]
export const thread: Finish = [0xb76b44, .78, .36, .9]

// A texel covers just under a millimetre. Store the two slopes of one
// continuous relief in RG and independent pigment and roughness in BA.
// Wrapped neighbours keep light continuous across the edge of the tile.
function pebble() {
  const size = 128
  const data = new Uint8Array(size * size * 4)
  const height = new Uint8Array(size * size)
  let seed = 0x26a97
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 24
  }
  for (let i = 0; i < height.length; ++i) {
    height[i] = random()
    data[4*i+2] = random()
    data[4*i+3] = random()
  }
  const mask = size-1
  for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
    const i=(y*size+x)*4
    data[i]=128+(height[y*size+((x-1)&mask)]-height[y*size+((x+1)&mask)])*.49
    data[i+1]=128+(height[((y-1)&mask)*size+x]-height[((y+1)&mask)*size+x])*.49
  }
  const tile = new DataTexture(data, size, size)
  tile.wrapS = tile.wrapT = RepeatWrapping
  tile.generateMipmaps = true
  tile.minFilter = LinearMipmapLinearFilter
  tile.magFilter = LinearFilter
  tile.needsUpdate = true
  return tile
}

// A camera-attached interior needs the light *admitted* by the windows. Keep that
// response local to the cabin so no fill lights leak onto the road or other cars.
export function createFinishes(car: 'Aster' | 'Ibis' | 'Tobi' = 'Aster') {
  const grain = pebble()
  const paint = new Color(car === 'Tobi' ? 0xf59f19 : 0xc13e27)
  const defines = car === 'Tobi' ? { TOBI: 1 } : car === 'Ibis' ? { IBIS: 1 } : {}
  const road = new Vector4()
  const track = new Vector2()
  const bend = { value: 0 }
  const uniforms = { road: { value: road }, grain: { value: grain }, paint: { value: paint }, bend }
  const interior = new ShaderMaterial({
    name: car + ' / window light', uniforms: { ...uniforms, track: { value: track } }, defines,
    side: DoubleSide, vertexColors: true,
    vertexShader: `
      attribute vec3 response;
      uniform vec3 paint;
      varying vec3 p, n, tint, finish;
      varying vec3 surface, weights;
      void main() {
        p = (modelViewMatrix * vec4(position, 1.)).xyz;
        n = normal;
        tint = color;
        finish = response;
        #if defined(IBIS) || defined(TOBI)
          if (finish.z < 0.) tint *= paint;
        #endif
        surface = position * 8.;
        weights = normal * normal;
        gl_Position = projectionMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D grain;
      uniform vec4 road;
      uniform vec2 track;
      uniform mat3 normalMatrix;
      varying vec3 p, n, tint, finish;
      varying vec3 surface, weights;

      float sq(float v) { return v * v; }
      float lobe(float alignment, float width) {
        float t = (1. - alignment) / width;
        return 1. / sq(1. + t);
      }
      // Both incoming light and the reflection seen on a rounded shoulder
      // have to clear the pillars and the roof. Blur only the reflected edge.
      float screen(vec3 ray, float blur) {
        #ifdef TOBI
          const float slope = .944, top = .532, base = .718, taper = .307, centre = .31;
          const float foot = .32, edge = .0, post = .092, roof = .108;
        #else
          const float slope = .64, top = .372, base = .773, taper = .41, centre = .337;
          const float foot = .28, edge = .01, post = .12, roof = .095;
        #endif
        float depth = max(0., top + slope*p.z - p.y) / max(.04,ray.y - slope*ray.z);
        vec2 hit = p.xy + depth*ray.xy;
        float opening = base - taper * (hit.y+foot) - abs(hit.x+centre);
        return smoothstep(edge-blur,post+blur,opening) * (1. - smoothstep(roof-blur,roof+.088+blur,hit.y));
      }
      #ifdef TOBI
      // Cross the fabric's warp and weft in local millimetres. Fade
      // the fine cream pin as it drops below a pixel on the passenger side.
      vec3 tartan(vec2 q) {
        vec2 d = abs(fract(q) - .5);
        vec2 aa = max(fwidth(q)*.57, vec2(.003));
        vec2 bands = 1. - smoothstep(.138-aa, .138+aa, d);
        vec2 pins = 1. - smoothstep(.016-aa, .016+aa, abs(d-.329));
        vec2 dark = 1. - smoothstep(.066-aa, .066+aa, abs(d-.222));
        vec3 twill = mix(vec3(.47,.52,.69),vec3(1.65,.17,.14),dot(bands,vec2(.5)));
        twill *= 1.-.37*(dark.x+dark.y);
        return mix(twill,vec3(2.4,1.92,1.28),dot(pins,vec2(.43)));
      }
      #endif
      void main() {
        vec3 eye = normalize(-p);
        vec4 a = (texture2D(grain,surface.yz) - .5) * weights.x;
        vec4 b = (texture2D(grain,surface.zx) - .5) * weights.y;
        vec4 c = (texture2D(grain,surface.xy) - .5) * weights.z;
        vec4 grit = a+b+c;
        // A slope only tilts the normal in the plane in which it was sampled.
        // Rotate the relief with the wheel, including at full lock.
        vec3 slope = vec3(b.g+c.r, c.g+a.r, a.g+b.r);
        float grainScale = clamp(finish.z,0.,1.6);
        vec3 N = normalize(normalMatrix * ((gl_FrontFacing ? n : -n) + slope * (.31 * grainScale)));
        vec3 ray = reflect(-eye, N);
        float roughness = finish.x + .085 * grainScale * grit.a;
        float gloss = finish.y;
        float width = .003 + .44 * sq(roughness);
        float graze = sq(1. - abs(dot(N, eye)));
        float lamp = road.x;
        float tunnel = road.y;
        vec3 sodium = mix(vec3(1.,.56,.254), vec3(.66,.82,.75), tunnel);
        vec3 moon = mix(vec3(.48,.68,1.), vec3(.54,.69,.69), tunnel);
        vec3 source = normalize(vec3(.8 * road.z - .23 - p.x, 1.06 - p.y, road.z * 1.8 - 1.11 - p.z));
        vec3 sky = normalize(vec3(-.34,.76,-.77));
        float glass = smoothstep(-.44, -.158, p.y - .23 * p.z - .147);
        float window = .11 + .89 * glass;
        float over = max(.0, dot(N, source));
        float fill = max(.0, dot(N, sky));
        float outside = max(smoothstep(.448, .52, p.x), smoothstep(1.05, 1.28, -p.z));
        float exposure = window + outside * .84;
        // Intersect the incoming ray with the sloping screen. Its upper edge and
        // the A-posts cast a moving shadow across the coaming as a lamp passes.
        float transmission = screen(source,0.);
        float beam = mix(.19 + .81*transmission,1.,outside);
        vec3 direct = sodium * (lamp * exposure * beam);
        vec3 irradiance = moon * (.045 + (.24 + .10 * tunnel) * fill * exposure);
        irradiance += direct * (.035 + .97 * over);
        float watch = dot(ray, source);
        float line = lobe(watch, width);
        float strip = lobe(dot(ray, sky), width * 1.42);
        float rim = .032 + .39 * graze;
        vec3 reflected = (moon * (.25 * strip + .055 * fill * fill) * exposure +
          direct * (line * 2.7 + .09 * over)) * rim * gloss;
        // The long soft return along the wheel, folded spokes and vent lips
        // is the windscreen reflected in the finish. Leave the matte pad quiet.
        float opening = screen(ray,width) * smoothstep(.04,.38,ray.y) * (1.-outside);
        vec3 skylight = moon * (.25+.19*tunnel) + sodium * (.48*lamp);
        reflected += skylight * opening * rim * gloss * (1.-.79*roughness);
        // A second, narrower band through the driver's side glass reaches the
        // instrument bezels, spokes and raised lips as a lamp passes overhead.
        vec3 side = normalize(vec3(.94, .41, -.18 + .97 * road.z) - p);
        float grazing = max(.0, dot(N,side));
        float band = lobe(dot(ray,side), width * .67);
        float sideWindow = smoothstep(-.6, -.16, p.y) * (.3 + .7 * smoothstep(-.76,-.42,p.z));
        vec3 sideLight = (.28 * moon + sodium * lamp * .93) * sideWindow;
        irradiance += sideLight * (.048 + .26 * grazing);
        reflected += sideLight * gloss * (.028 + .15 * graze) * (1.8 * band + .09 * grazing);

        #if defined(IBIS) || defined(TOBI)
        #ifdef TOBI
        // Ivory backlighting catches the underside of the wheel and the
        // moulded lips. A small pool of amber light belongs to the boost pod.
        vec3 dial = vec3(sign(p.x)*.079,-.274,-.617) - p;
        vec3 pod = vec3(-.261,-.251,-.567) - p;
        irradiance += vec3(.184,.118,.06) * max(0.,dot(N,normalize(dial))) / (1.+76.*dot(dial,dial));
        irradiance += vec3(.128,.047,.012) * max(0.,dot(N,normalize(pod))) / (1.+136.*dot(pod,pod));
        vec3 base = tint * (1. + grit.b * grainScale*.28);
        if (finish.z > 2.5) {
          vec2 q = weights.x > weights.z ? surface.zy : surface.xy;
          if (weights.y > max(weights.x,weights.z)) q = surface.xz;
          base *= tartan(q * 3.2);
        }
        const float eyeHeight = 1.131;
        #else
        // Two different light sources under the same eyebrow. Keep the warm
        // tach spill on the left of the wheel and the phosphor on the right.
        vec3 dial = vec3(-.047, -.267, -.662) - p;
        vec3 display = vec3(.078, -.262, -.652) - p;
        irradiance += vec3(.21,.066,.013) * max(0.,dot(N,normalize(dial))) / (1.+73.*dot(dial,dial));
        irradiance += vec3(.023,.126,.102) * max(0.,dot(N,normalize(display))) / (1.+97.*dot(display,display));
        vec3 fascia = vec3(-.33,-.31,-.57) - p;
        irradiance += vec3(.17,.065,.021)*max(0.,dot(N,normalize(fascia)))/(1.+107.*dot(fascia,fascia));
        vec3 base = tint * (1. + grit.b * grainScale*.28);
        const float eyeHeight = 1.018;
        #endif
        // Project the lacquer reflection onto the two rows of luminaires.
        // Match the 12 m tunnel bays and 36 m viaduct spacing. Broaden the
        // image at a grazing angle so it stays quiet at motorway speed.
        if (finish.z < 0.) {
          float reach = (mix(8.29,5.965,tunnel) - eyeHeight - p.y) / max(.085,ray.y);
          vec2 hit = track + (p.xz + reach * ray.xz) * vec2(1.,-1.);
          float dx = abs(hit.x) - mix(4.76,4.6,tunnel);
          float ds = mix(mod(hit.y+10.,36.)-18.,mod(hit.y-2.,12.)-6.,tunnel);
          vec2 lens = vec2(dx,ds) / (vec2(.67,mix(1.13,2.83,tunnel)) + vec2(.018,.039)*reach);
          float glint = 1. / sq(1. + dot(lens,lens));
          float rail = 1. / (1. + sq(lens.x));
          float visible = smoothstep(.085,.19,ray.y);
          reflected += sodium * visible * (.11 + .5*graze) * (.46*glint + .055*rail);
        }
        // Paired rows of perforations in the grips. Remove them before they
        // shrink below a pixel to keep the wheel stable during steering.
        float occlusion = 1.;
        #ifdef IBIS
        if (finish.z > 1.6) {
          vec2 stamp = surface.xy*23.;
          float size = max(fwidth(stamp.x),fwidth(stamp.y));
          stamp.x += .5*mod(floor(stamp.y),2.);
          float r = length(fract(stamp)-.5);
          occlusion -= .64 * (1.-smoothstep(.095,.205,r))*(1.-smoothstep(.24,.58,size));
        }
        #endif
        #else
        // The dial wells are below the eyebrow. Green light catches the inner seam of the rim.
        vec3 cluster = vec3(0., -.284, -.676) - p;
        float well = max(0., dot(N, normalize(cluster))) / (1. + 42. * dot(cluster, cluster));
        irradiance += vec3(.019,.113,.077) * well;
        vec3 panel = vec3(-.36, -.32, -.625) - p;
        float radio = max(0., dot(N, normalize(panel))) / (1. + 186. * dot(panel, panel));
        irradiance += vec3(.076,.107,.063) * radio;
        // Ground the pressure pod on the pad, including the part hidden by the wheel.
        vec3 local = surface * .125;
        vec2 mount = local.xz - vec2(-.242,-.712);
        vec2 shade = mount + .043 * source.xz / max(.41,source.y);
        float contact = (1. - smoothstep(.036,.083,length(mount))) * .68;
        float shadow = (1. - smoothstep(.032,.063,length(shade))) * .62 * lamp * beam;
        float occlusion = 1. - max(contact,shadow) * (1. - smoothstep(-.249,-.226,local.y));
        vec3 base = tint * (1. + grit.b * grainScale*.28);
        #endif
        gl_FragColor = vec4((base * irradiance + reflected) * occlusion, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mirrors = new ShaderMaterial({
    name: car + ' / smoke glass', uniforms: { ...uniforms }, defines, side: DoubleSide,
    vertexShader: `
      varying vec2 glass;
      void main() {
        glass = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec4 road;
      uniform float bend;
      varying vec2 glass;
      uniform sampler2D rearImage;
      uniform vec3 paint;
      uniform bool live;
      float strip(float dist, float width) {
        return 1. - smoothstep(width * .25, width, abs(dist));
      }
      void main() {
        bool side = glass.x > 1.5;
        vec2 uv = glass - (side ? vec2(2.,0.) : vec2(0.));
        float curve = .047 * bend;
        float horizon = side ? .485 + .065 * uv.x : .51 + .015 * uv.x;
        vec3 lamp = mix(vec3(1.,.52,.24), vec3(.65,.86,.88), road.y);
        float y = uv.y - horizon;
        vec3 reflection;
        if (live) {
          // A rear-facing camera sees +X on its left. Flip once, then let
          // the convex door mirror pick up the lane on the driver's right.
          vec2 ray = side ? (uv - vec2(.19,.5)) * vec2(1.01,.49)
                          : (uv - .5) * vec2(1.18,.292);
          ray *= 1. + .13 * dot(ray,ray);
          vec2 sampleAt = .5 + ray / vec2(-1.8,.6);
          reflection = texture2D(rearImage,sampleAt).rgb * vec3(.74,.83,.89);
          reflection += vec3(.002,.003,.005);
        } else {
          float x = side ? uv.x - .186 - curve : 2.15 * abs(uv.x - .526 - .54 * curve);
          float d = max(0.,x);
          vec3 sky = mix(vec3(.009,.014,.023),vec3(.015,.018,.019),road.y);
          float stripe = strip(y + .21*d, .014 + .041*d);
          float rail = smoothstep(-.038,.008,y+.19*d) * (1. - smoothstep(.005,.032,y-.11*d));
          float roadEdge = strip(y+.32*d, .012+.016*d);
          float lane = strip(y+(side ? .84 : 1.15)*d, .019+.064*d);
          reflection = sky * (.42 + .49 * smoothstep(-.25,.02,y));
          reflection += (.003 + .011 * road.x) * lamp * stripe + .0018 * rail;
          reflection += (.011 + .008 * road.x) * vec3(.85,.87,.92) * (lane + roadEdge) * smoothstep(.0,.105,d);
          // Mirror blur increases toward the near edge. A full cycle is six lamp bays.
          for (int i=0; i<6; ++i) {
            float depth = fract(float(i)/6. + road.w);
            float dx = .078 / (.069 + depth);
            float flare = (.029 + .16 * dx) * (1. - smoothstep(.74,1.,depth));
            vec2 uvLamp = vec2((x - dx) * 1.99, y - dx * .76);
            reflection += lamp * flare / (1. + dot(uvLamp,uvLamp) * 1080.);
            vec2 stud = vec2((x - dx*1.57) * 1.4, y - dx * .07);
            reflection += lamp * flare * .34 / (1. + dot(stud,stud) * 2290.);
            reflection += lamp * rail * .033 * strip(x - dx*1.57,dx*.39);
          }
        }
        if (side) {
          float sidePanel = uv.x + .18*y + .48*max(y,.0) + .15*y*y;
          float body = 1. - smoothstep(.162, .18, sidePanel);
          float waist = strip(y-.018-.52*(uv.x-.17),.042);
          vec3 door = mix(vec3(.013,.018,.028), vec3(.005,.008,.012), smoothstep(.0,.045,y));
          door += (.043 + .074 * road.x) * waist * lamp;
          door += vec3(.032,.034,.04) * strip(sidePanel-.146,.022);
          #ifdef IBIS
            door += paint * (.053 + .126*road.x) * smoothstep(-.31,.04,y);
          #endif
          #ifdef TOBI
            door += paint * (.1 + .18*road.x) * (1. - smoothstep(-.05,.014,y));
            door = mix(door,vec3(.012,.014,.017),1. - smoothstep(-.25,-.21,y));
            door += vec3(.19,.018,.01) * strip(y+.236-.19*uv.x,.016);
          #endif
          reflection = mix(reflection,door,body);
        } else {
          float edge = live ? .397 : .29;
          float shade = smoothstep(edge,edge+.025,abs(uv.x-.5) + .19 * y);
          float sill = live ? -.355 : -.26;
          #ifdef IBIS
            // Shoulders of the flying buttresses framing the rear window.
            shade = smoothstep(.334,.362,abs(uv.x-.5) - .21*y);
            sill = -.295;
          #endif
          #ifdef TOBI
            // A tall rear hatch with straight pillars and the blade resting
            // at the foot of the glass. Keep the centre clear at eye level.
            shade = smoothstep(.382,.407,abs(uv.x-.5) + .072*y);
            sill = -.36;
            float blade = strip(y+.302+.169*(uv.x-.47),.022);
            reflection *= 1. - .76*blade*smoothstep(.073,.089,uv.x)*(1.-smoothstep(.592,.612,uv.x));
          #endif
          reflection *= 1. - .76 * shade;
          reflection *= .19 + .81 * smoothstep(sill-.05,sill,y);
          reflection += vec3(.004,.005,.006) * strip(y-sill,.025);
        }
        reflection *= .95 - .94 * dot(uv-.5,uv-.5);
        gl_FragColor = vec4(reflection, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const glass = new ShaderMaterial({
    name: car + ' / instrument crystals', uniforms,
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    vertexShader: `
      varying vec3 reflected;
      varying vec2 unit;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        unit = uv * 2. - 1.;
        // The dial tilt and shallow glass crown were baked into the batch.
        // The pod, radio and main binnacle face three different directions.
        vec3 n = normalize(normalMatrix * normal);
        reflected = reflect(normalize(p.xyz),n);
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec4 road;
      varying vec3 reflected;
      varying vec2 unit;
      void main() {
        vec3 ray = normalize(reflected);
        float d = ray.y - .37 * ray.x + ray.x * ray.x * .12;
        float sky = smoothstep(.32,.44,d) * (1. - smoothstep(.48,.72,d));
        float rim = smoothstep(.81,1.,dot(unit,unit));
        vec2 p = vec2(ray.x-.22 + road.z*.32, 2.6*(d - .397 - .28*road.z));
        float streak = road.x / (1. + dot(p,p)*106.);
        vec3 lamp = mix(vec3(1.,.56,.25), vec3(.62,.84,.94), road.y);
        vec3 reflection = vec3(.043,.062,.092)*sky + lamp*streak*.27;
        gl_FragColor = vec4(reflection, .043 + .065 * rim);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return {
    interior, mirrors, glass, road, bend, paint, track,
    dispose() {
      grain.dispose()
      interior.dispose()
      mirrors.dispose()
      glass.dispose()
    },
  }
}

