import * as T from 'three';
import { airGLSL } from '../air.ts';
import { sheetGLSL, valleyGLSL } from './light.ts';

const vertexShader = /* glsl */ `
varying vec3 offset;
void main() {
  offset = vec3(position.x, -cameraPosition.y, position.z);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * offset, 1.);
  gl_Position.z = min(gl_Position.z, gl_Position.w);
}
`;

const fragmentShader = airGLSL + sheetGLSL + valleyGLSL + /* glsl */ `
varying vec3 offset;
uniform sampler2D grain;
void main() {
  vec3 d = normalize(offset);
  vec2 p = cameraPosition.xz + offset.xz;
  float distance = length(offset);
  float h = max(0.,-d.y);
  float toward = max(dot(d.xz,rSun.xz),0.);
  float east = toward*toward*toward;
  float t = rDawn;
  float rise = smoothstep(-.004,.04,rSun.y);

  // Crossing swells and broad slicks. Positions stay on the y=0 sheet.
  vec2 drift = vec2(-1.34,.38)*rClock;
  vec2 swell = mat2(.98,.2,-.2,.98)*p;
  vec3 longWave = texture2D(grain,(swell+drift)*vec2(.000012,.000009)).rgb-.5;
  vec3 breeze = texture2D(grain,(p+drift*1.7)*vec2(.000066,.000021)).rgb-.5;
  vec3 ripples = texture2D(grain,(swell-drift*1.14)*vec2(.00058,.00025)).rgb-.5;
  float band = longWave.r*.36+breeze.g*.39+ripples.b*.65;

  // Keep the unresolved glitter band limited at grazing angles. Blend
  // neighbouring world grids so a turn cannot reset the wave pattern.
  float foot = max(length(dFdx(p)),length(dFdy(p)));
  float level = clamp(log2(max(1.,foot)),0.,9.);
  vec2 uv = (p+drift*.67)*vec2(1.21,.64)*(exp2(-floor(level))/256.);
  vec2 facet = textureLod(grain,uv,.18).rg-.5;
  vec2 next = textureLod(grain,uv*.5,.18).rg-.5;
  facet = mix(facet,next,smoothstep(0.,1.,fract(level)));
  facet *= smoothstep(.003,.062,h);

  // Blue hour has a lavender band on the sea even with the sun hidden.
  vec3 deep = mix(vec3(.009,.016,.045),vec3(.009,.038,.055),t);
  vec3 sheen = mix(vec3(.078,.068,.175),vec3(.071,.113,.158),t);
  sheen += east*mix(vec3(.071,.045,.043),vec3(.225,.093,.029),t);
  vec3 col = mix(deep,sheen,exp(-h*5.));
  if (fast<.5) {
    vec3 bounce = normalize(vec3(d.x, h+.06+band*.092,d.z));
    float cover = textureLod(sheet,cloudUvAt(bounce,cameraPosition,rClock,0.),5.).g;
    col *= 1.-.28*cover;
  }
  col *= 1.+band*.78+facet.g*.36;

  // The bright strip above the offshore cloud bank reflects off tilted
  // wave faces before the disc itself has cleared the horizon.
  float side = d.x*rSun.z-d.z*rSun.x;
  float strip = exp(-sqr(side*3.7)-sqr((h-.11)*8.7));
  float crest = max(.0,.51+facet.r+facet.g*.53+band*.87);
  vec3 copper = mix(vec3(.12,.033,.017),vec3(.31,.11,.038),t);
  col += copper*(1.-rise*.81)*strip*east*(.23+sqr(crest)*.96);

  // The half-vector approaches a grazing highlight. Resolve the broad
  // brushed reflection and a narrower scattering of hot facets separately.
  float slope = .008+max(.0,rSun.y+h)*(.088+.064*rWet);
  float path = exp(-sqr((side+band*.013)/slope)*.63);
  float reach = exp(-abs(h-rSun.y)*8.);
  float glitter = max(.015,.82+facet.r*2.34+facet.g*.53+band*1.18);
  vec3 amber = vec3(1.,.317,.052);
  float light = east*rise*reach;
  col += amber*light*(.093*exp(-sqr(side/(slope*4.)))+path*(.13+sqr(sqr(glitter))*.62));
  col = mix(col,seaMist(east),smoothstep(9000.,38000.,distance));
  gl_FragColor = vec4(valley(col,d,distance),1.);
}
`;

export function bay(uniforms: Record<string, T.IUniform>) {
  // True sea level through the coast and out past the local far plane.
  const xyz: number[] = [0,0,0], indices: number[] = [];
  const n = 32;
  for (const radius of [240,800,1500,2100,6000,30000,2000000]) {
    const first = xyz.length/3;
    for (let i=0; i<n; i++) {
      const a = i*Math.PI*2/n;
      xyz.push(Math.cos(a)*radius,0,Math.sin(a)*radius);
      const j = first+i, k = first+(i+1)%n;
      if (first===1) indices.push(0,k,j);
      else indices.push(j-n,k-n,j, k-n,k,j);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz,3));
  geo.setIndex(indices);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, depthWrite: false, toneMapped: false,
  }));
  mesh.name = 'Nami / open water';
  return mesh;
}
