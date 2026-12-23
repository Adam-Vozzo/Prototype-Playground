/**
 * Materials. Nearly everything in the world is one matte plaster material that
 * reads a per-vertex tint and `aux` (glow, pattern), so whole places merge into
 * a mesh or two. Use mat() for anything that needs its own shader code.
 */
import { DoubleSide, FrontSide, ShaderMaterial, Matrix4, Vector3, Vector4, type IUniform, type Side, type Texture } from 'three';
import { AIR, COMMON, LIGHT } from './glsl';
import { paletteTexture } from './palette';

const v4 = (n: number) => Array.from({ length: n }, () => new Vector4());

/** One set of uniforms, shared by reference by every material. */
export const U = {
  uCam: { value: new Vector3() },
  uTime: { value: 0 },
  uHour: { value: 12 },
  /** Hours the whole sky has moved on by; 0 until all thirteen moments are back. */
  uShift: { value: 0 },
  uDay: { value: 1 },
  uCurl: { value: 0 },
  uSea: { value: -1e3 },
  uFar: { value: 620 },
  uCalm: { value: 0 },
  uSeam: { value: 1 },
  /** 0 on the ground, 1 a hundred metres above it: today, height shows where you have been. */
  uHigh: { value: 0 },
  uPal: { value: null as Texture | null },
  uSun: { value: new Vector3(0, 1, 0) },
  uSunOn: { value: 1 },
  uShNear: { value: null as Texture | null },
  uShFar: { value: null as Texture | null },
  uShMNear: { value: new Matrix4() },
  uShMFar: { value: new Matrix4() },
  uShPx: { value: 1 / 2048 },
  uLamp: { value: v4(4) },
  uLampC: { value: Array.from({ length: 4 }, () => new Vector3()) },
  /** Upright capsules that cast lamp shadows: xyz foot, w packs height and radius (packCap). */
  uCap: { value: v4(10) },
  /** Ring of light after a find: centre x, z, radius, strength. */
  uWave: { value: new Vector4() },
};
export const packCap = (height: number, radius: number) => Math.floor(height * 10) + Math.min(0.99, radius / 10);

const palettes: (Texture | undefined)[] = [];
export function usePalette(day: number): void {
  U.uPal.value = palettes[day] ??= paletteTexture(day);
}

const VERT_HEAD = /* glsl */ `
in vec3 tint;in vec2 aux;
out vec3 vP,vN,vB,vC,vL;out vec2 vA;
${COMMON}
`;
const VERT_BODY = (hook: string) => /* glsl */ `
  vec3 p=position,n=normal;vec3 col=tint;
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;
    #ifdef USE_INSTANCING_COLOR
      col*=instanceColor;
    #endif
  #endif
  vL=p;
  ${hook}
  vec3 w=(M*vec4(p,1.)).xyz;
`;

export interface MatOptions {
  /** GLSL run in the vertex shader on `vec3 p, n` (local), `vec3 col`; `mat4 M` is the model matrix. */
  vertex?: string;
  /** GLSL run before lighting on `vec3 alb`, `vec3 emi` (added after light), `vec3 N`; can `discard`. */
  fragment?: string;
  /** GLSL run after lighting on `vec3 c`, before fog. */
  after?: string;
  /** Extra declarations (uniforms, functions) for both stages. */
  head?: string;
  uniforms?: Record<string, IUniform>;
  side?: Side;
  /** Alpha-blended when set; write `alpha` (float) in `fragment`. */
  transparent?: boolean;
  additive?: boolean;
  depthWrite?: boolean;
}

export function mat(o: MatOptions = {}): ShaderMaterial {
  const m = new ShaderMaterial({
    glslVersion: '300 es',
    uniforms: { ...U, ...o.uniforms },
    side: o.side ?? FrontSide,
    transparent: !!o.transparent,
    depthWrite: o.depthWrite ?? !o.transparent,
    vertexShader: `${VERT_HEAD}${o.head ?? ''}
void main(){
  ${VERT_BODY(o.vertex ?? '')}
  vP=w;vC=col;vA=aux;
  /* turned and stretched, never sheared: cheaper than an inverse */
  mat3 T=mat3(M);vN=normalize(T*(n/vec3(dot(T[0],T[0]),dot(T[1],T[1]),dot(T[2],T[2]))));
  vB=bend(w);
  gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);
}`,
    fragmentShader: `
in vec3 vP,vN,vB,vC,vL;in vec2 vA;
out vec4 outColor;
${COMMON}${AIR}${LIGHT}${o.head ?? ''}
void main(){
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  vec3 P=vP,alb=vC,emi=vec3(0.);float alpha=1.;
  ${PATTERN}
  ${o.fragment ?? ''}
  /* trowel marks: plaster is never quite one colour */
  vec3 an=abs(N);vec2 tq=an.y>.6?P.xz:(an.x>an.z?P.zy:P.xy);
  alb*=.955+.05*vnoise(tq*1.3)+.04*vnoise(tq*vec2(9.,4.));
  vec3 c=light(alb,P,N);
  if(gloss>0.){vec3 V=normalize(P-uCam);vec3 R=reflect(V,N);float fr=.06+.94*pow(1.-max(dot(-V,N),0.),5.);
    c=mix(c,skyCol(R,uHour)*1.1,clamp(fr*gloss,0.,1.));float sp=max(dot(R,uSun),0.);c+=pal(SUN,uHour)*uSunOn*(smoothstep(.985,.995,sp)*.9+pow(sp,24.)*.08)*gloss;}
  c+=vC*vA.x*2.2+emi;
  ${o.after ?? ''}
  /* lights are not dimmed by distance or by midnight */
  c=mix(air(c,P,vB),c,clamp(vA.x,0.,1.)*.9);
  outColor=vec4(encode(c),alpha);
}`,
  });
  m.userData.vertex = o.vertex ?? '';
  m.userData.head = o.head ?? '';
  m.userData.extra = o.uniforms ?? {};
  return m;
}

/** aux.y picks a pattern: 0 plain, 1 stripes round, 2 checks, 3 glazed, 4 upright stripes, 5 fine hatching. */
const PATTERN = /* glsl */ `
  float gloss=0.;int pt=int(vA.y+.5);
  if(pt==1){float s=fract(vP.y*.5);alb*=mix(1.,.42,smoothstep(.49,.51,s)*(1.-smoothstep(.985,1.,s)));}
  else if(pt==2){vec3 q=floor(vP*.5+.001);alb*=mod(q.x+q.y+q.z,2.)<.5?1.:.36;}
  else if(pt==3)gloss=1.;
  else if(pt==4){float s=fract(atan(vL.z,vL.x)/PI*8.);alb*=mix(1.,.5,smoothstep(.48,.52,s));}
  else if(pt==5){float s=abs(fract((vP.x+vP.y+vP.z)*1.4)-.5);alb*=mix(.62,1.,smoothstep(.1,.16,s));}
`;

/** The everyday material. */
export const plaster = mat();
export const plasterTwoSided = mat({ side: DoubleSide });

const depthCache = new WeakMap<ShaderMaterial, ShaderMaterial>();
/** The shadow-map twin of a mat(): same vertex hook, no bend, no colour. */
export function depthOf(m: ShaderMaterial): ShaderMaterial {
  let d = depthCache.get(m);
  if (!d) {
    d = new ShaderMaterial({
      glslVersion: '300 es',
      uniforms: { ...U, ...(m.userData.extra as Record<string, IUniform>) },
      side: DoubleSide,
      vertexShader: `${VERT_HEAD}${m.userData.head ?? ''}
void main(){
  ${VERT_BODY((m.userData.vertex as string) ?? '')}
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`,
      fragmentShader: 'out vec4 o;void main(){o=vec4(1.);}',
    });
    depthCache.set(m, d);
  }
  return d;
}
