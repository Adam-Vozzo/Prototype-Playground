import * as T from 'three';
import { airGLSL } from '../air.ts';
import { sheetGLSL, valleyGLSL } from './light.ts';

// Reconstruct a ray from the active pass, including film shift. Road
// reflections may replace the depth row of the projection matrix.
const vertexShader = /* glsl */ `
varying vec3 ray;
void main() {
  vec2 scale = vec2(projectionMatrix[0].x, projectionMatrix[1].y);
  ray = vec3((position.xy + projectionMatrix[2].xy) / scale, -1.) * mat3(viewMatrix);
  gl_Position = vec4(position.xy, 1., 1.);
}
`;

const fragmentShader = airGLSL + sheetGLSL + valleyGLSL + /* glsl */ `
varying vec3 ray;
void main() {
  vec3 d = normalize(ray);
  // Below the horizon the sea is opaque. Keep the expensive samples
  // on the upper hemisphere, away from the projection's nadir.
  if (d.y<-.003) { gl_FragColor = vec4(rHaze,1.); return; }
  float h = max(d.y,0.);
  float sep = length(d-rSun);
  float glow = smoothstep(-.025,.049,rSun.y);
  float toward = max(0.,dot(d,rSun));
  float east = toward*toward*toward;
  float t = rDawn;
  float aa = max(fwidth(sep)*.5,.00013);

  // The eastern strip develops before the rest of the sky. Leave a cool
  // shoulder between the warm aerosols and the deep blue overhead.
  vec3 high = mix(vec3(.002,.004,.018),vec3(.004,.028,.102),t);
  vec3 blue = mix(vec3(.019,.042,.11),vec3(.059,.174,.287),t);
  vec3 col = mix(high,blue,exp(-h*2.6));
  vec3 violet = mix(vec3(.091,.075,.15),vec3(.164,.16,.209),t);
  col = mix(col,violet,exp(-h*7.1));
  float arc = exp(-sqr((h-.093-.005*t)/(.055+.032*t)));
  vec3 apricot = mix(vec3(1.59,.096,.009),vec3(1.15,.182,.018),t);
  col = mix(col,apricot,arc*east);
  col.b *= 1.-.3*arc*east*(1.-t);
  float core = exp(-sqr(sep*3.5));
  col *= 1. - core*glow*vec3(0.,.35,.84);
  col += vec3(1.,.302,.03) * glow * .005/(sep*sep+.0036);
  col += vec3(1.,.492,.082) * glow * .00145/(sep*sep+.00028);

  // Wind moves the two decks independently. Both camera offset and clock
  // are absolute so photo, replay, mirrors and race restarts stay in sync.
  vec3 clouds = texture2D(sheet,cloudUvAt(d,cameraPosition,rClock,0.)).rgb;
  float veil = clouds.b;
  if (fast<.5) {
    veil = texture2D(sheet,cloudUvAt(d,cameraPosition,rClock,1.)).b;
  }
  float silver = .33 + .67*east;
  vec3 silk = mix(vec3(.165,.091,.142),vec3(.71,.381,.19),t);
  col += silk*silver*veil*.27;

  // The volume bake stores opacity and premultiplied direct irradiance.
  float density = min(1.,clouds.g*(1.+.22*(1.-t)*(1.-smoothstep(.04,.13,h))));
  float sunlit = min(density,sqr(clouds.r));
  vec3 shadow = mix(vec3(.015,.019,.052),vec3(.02,.029,.058),t);
  vec3 mist = mix(vec3(.102,.112,.16),vec3(.118,.093,.12),t);
  float distant = exp(-h*8.2);
  shadow = mix(shadow,mist,(.73+.27*east)*distant);
  float light = mix(.059,.42,glow);
  vec3 amber = mix(vec3(1.,.232,.118),vec3(1.,.304,.049),t);
  vec3 rim = amber * (.20+2.75*east) * light;
  col = mix(col,shadow,density) + rim*(sunlit+density*(1.-density)*.42);
  col += vec3(1.,.255,.037)*core*glow*density*.126;
  // Soften the gap between the two capes even through a long lens.
  col = mix(col,seaMist(east),.75*(1.-smoothstep(0.,.014,h)));
  float disc = 1.-smoothstep(.0123-aa,.0123+aa,sep);
  col += vec3(14.,8.,3.)*disc*(1.-density)*smoothstep(-.01,.008,rSun.y);
  gl_FragColor = vec4(valley(col,d,30000.),1.);
}
`;

export function sky(uniforms: Record<string, T.IUniform>) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, depthWrite: false, toneMapped: false,
  }));
  mesh.name = 'Nami / first light';
  return mesh;
}

